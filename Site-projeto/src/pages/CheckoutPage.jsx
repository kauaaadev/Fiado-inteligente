import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { obterPlano, precoDoCiclo } from '../utils/planos.js'
import { formatarData, formatarMoeda } from '../utils/format.js'
import { comPreview } from '../utils/rotas.js'
import { chamarFuncao } from '../services/funcoes.js'
import { diasTesteUpgrade } from '../utils/upgrade.js'
import '../styles/checkout.css'

const CHAVE_PUBLICA = import.meta.env.VITE_MP_PUBLIC_KEY || ''

const ERROS_CAMPO = {
  cardNumber: 'Confira o número do cartão.',
  expirationDate: 'Confira a validade do cartão.',
  securityCode: 'Confira o código de segurança.',
  cardholderName: 'Informe o nome impresso no cartão.',
  identificationNumber: 'Confira o número do documento.',
  identificationType: 'Escolha o tipo de documento.',
}

function somarDias(dias) {
  const data = new Date()
  data.setDate(data.getDate() + dias)
  return data
}

function carregarSdk() {
  if (window.MercadoPago) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://sdk.mercadopago.com/js/v2'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Não foi possível carregar o formulário seguro do Mercado Pago.'))
    document.body.appendChild(script)
  })
}

function estiloCampos() {
  const escuro = document.documentElement.getAttribute('data-theme') === 'dark'
  return {
    fontSize: '16px',
    height: '44px',
    color: escuro ? '#eef6f1' : '#173028',
    placeholderColor: escuro ? '#b7c7bf' : '#5c6f66',
  }
}

function CheckoutPage({ billing, user, preview }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const plano = obterPlano(params.get('plano') || 'vip')
  const ciclo = params.get('ciclo') === 'anual' ? 'anual' : 'mensal'
  const preco = precoDoCiclo(plano, ciclo)
  const emailConta = user?.email || ''
  const upgrade = plano.id === 'loja_pro' && ['vip', 'profissional'].includes(String(billing.assinatura?.plan || billing.assinatura?.plano || ''))
  const diasUpgrade = upgrade ? diasTesteUpgrade(billing.assinatura) : 0
  const temTeste = upgrade
    ? diasUpgrade > 0
    : Boolean(plano.trialDias) && !billing.assinatura.trial_used_at && !billing.assinatura.trial_started_at
  const diasGratis = upgrade ? diasUpgrade : 30
  const primeira = useMemo(() => (temTeste ? somarDias(diasGratis) : new Date()), [temTeste, diasGratis])
  const [aceite, setAceite] = useState(false)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [sucesso, setSucesso] = useState(null)
  const [formPronto, setFormPronto] = useState(preview || !CHAVE_PUBLICA)
  const [falhouFormulario, setFalhouFormulario] = useState(false)
  const aceiteRef = useRef(false)
  const estadoRef = useRef({ plano, ciclo, preview, temTeste, billing })
  const enviando = useRef(false)
  const cardFormRef = useRef(null)
  const chaveRef = useRef(crypto.randomUUID())

  useEffect(() => {
    aceiteRef.current = aceite
  }, [aceite])

  useEffect(() => {
    estadoRef.current = { plano, ciclo, preview, temTeste, billing }
  }, [plano, ciclo, preview, temTeste, billing])

  useEffect(() => {
    if (preview || !CHAVE_PUBLICA || plano.id === 'gratis' || billing.carregando) return undefined
    let ativo = true
    carregarSdk()
      .then(() => {
        if (!ativo) return
        const mp = new window.MercadoPago(CHAVE_PUBLICA, { locale: 'pt-BR' })
        const cardForm = mp.cardForm({
          amount: String(preco),
          iframe: true,
          style: estiloCampos(),
          form: {
            id: 'form-checkout',
            cardNumber: { id: 'form-checkout__cardNumber', placeholder: 'Número do cartão', style: estiloCampos() },
            expirationDate: { id: 'form-checkout__expirationDate', placeholder: 'MM/AA', style: estiloCampos() },
            securityCode: { id: 'form-checkout__securityCode', placeholder: 'CVV', style: estiloCampos() },
            cardholderName: { id: 'form-checkout__cardholderName', placeholder: 'Nome impresso no cartão' },
            issuer: { id: 'form-checkout__issuer', placeholder: 'Banco emissor' },
            installments: { id: 'form-checkout__installments', placeholder: 'Parcelas' },
            identificationType: { id: 'form-checkout__identificationType', placeholder: 'Documento' },
            identificationNumber: { id: 'form-checkout__identificationNumber', placeholder: 'Número do documento' },
            cardholderEmail: { id: 'form-checkout__cardholderEmail', placeholder: 'E-mail' },
          },
          callbacks: {
            onFormMounted: (erroMontagem) => {
              if (!ativo) return
              if (erroMontagem) {
                setErro('Não foi possível abrir os campos seguros do cartão.')
                setFalhouFormulario(true)
              } else setFormPronto(true)
            },
            onError: (erros) => {
              if (!ativo) return
              const lista = Array.isArray(erros) ? erros : [erros]
              const mensagens = lista
                .map((item) => ERROS_CAMPO[item?.field] || item?.message || '')
                .filter(Boolean)
              setErro(mensagens[0] || 'Confira os dados do cartão e tente de novo.')
              setCarregando(false)
              enviando.current = false
            },
            onSubmit: async (event) => {
              event.preventDefault()
              if (enviando.current) return
              if (!aceiteRef.current) {
                setErro('Aceite os termos e a política de reembolso para continuar.')
                return
              }
              enviando.current = true
              setCarregando(true)
              setErro('')
              try {
                const token = cardForm.getCardFormData()?.token
                if (!token) throw new Error('Confira os dados do cartão e tente de novo.')
                const atual = estadoRef.current
                const resultado = await chamarFuncao('mp-authorize-subscription', {
                  planoId: atual.plano.id,
                  ciclo: atual.ciclo,
                  cardTokenId: token,
                  aceite: true,
                  idempotencyKey: chaveRef.current,
                })
                await atual.billing.recarregar()
                setSucesso(resultado)
              } catch (falha) {
                setErro(falha.message || 'Não foi possível concluir a assinatura.')
                setFalhouFormulario(true)
              } finally {
                enviando.current = false
                setCarregando(false)
              }
            },
          },
        })
        cardFormRef.current = cardForm
      })
      .catch((falha) => {
        if (ativo) {
          setErro(falha.message)
          setFalhouFormulario(true)
        }
      })
    return () => {
      ativo = false
      try {
        cardFormRef.current?.unmount?.()
      } catch {
        // O SDK já pode ter desmontado os campos.
      }
      cardFormRef.current = null
    }
  }, [preview, plano.id, preco, billing.carregando])

  async function assinarPreview(event) {
    event.preventDefault()
    if (!aceite) {
      setErro('Aceite os termos e a política de reembolso para continuar.')
      return
    }
    setSucesso({
      status: temTeste ? 'trial' : 'ativa',
      mensagem: 'Pré-visualização: nenhum cartão foi enviado ao Mercado Pago.',
    })
  }

  if (billing.carregando) {
    return (
      <section className="checkout-pagina">
        <h1>Assinar {plano.nome}</h1>
        <p>Carregando os dados do plano...</p>
      </section>
    )
  }

  if (plano.id === 'gratis') {
    return (
      <section className="checkout-pagina">
        <h1>Plano Grátis</h1>
        <p>O plano Grátis não precisa de cartão.</p>
        <Link className="botao botao-primario" to={comPreview('/pagamentos', preview)}>Voltar aos planos</Link>
      </section>
    )
  }

  if (sucesso) {
    return (
      <section className="checkout-pagina checkout-sucesso">
        <h1>Assinatura confirmada</h1>
        <p>{sucesso.mensagem || 'O plano foi atualizado.'}</p>
        <Link className="botao botao-primario" to={comPreview('/pagamentos', preview)}>Ver meu plano</Link>
      </section>
    )
  }

  const modoLocal = preview || !CHAVE_PUBLICA

  return (
    <div className="checkout-pagina">
      <div className="secao-topo">
        <div>
          <h1>Assinar {plano.nome}</h1>
          <p>O número do cartão e o CVV ficam nos campos seguros do Mercado Pago.</p>
        </div>
      </div>

      <div className="checkout-grade">
        <section className="checkout-resumo-card">
          {temTeste ? <p className="checkout-selo">{diasGratis} dias grátis</p> : null}
          <h2>{plano.nome}</h2>
          <p className="checkout-hoje">Hoje: {formatarMoeda(temTeste ? 0 : preco)}</p>
          <strong>{formatarMoeda(preco)}</strong>
          <span>{ciclo === 'anual' ? 'Depois, cobrança anual' : 'Depois, cobrança mensal'}</span>
          <p>Primeira cobrança: {formatarData(primeira)}.</p>
          <p>A assinatura renova automaticamente. Cancele quando quiser em Pagamentos.</p>
          <ul className="checkout-beneficios">
            {(plano.recursos || [])
              .filter((item) => temTeste || !/30 dias/i.test(item))
              .slice(0, 4)
              .map((item) => (
                <li key={item}>{item}</li>
              ))}
          </ul>
          <p className="checkout-seguro">Pagamento seguro pelo Mercado Pago</p>
        </section>

        <form id="form-checkout" className="checkout-formulario" onSubmit={modoLocal ? assinarPreview : undefined}>
          {modoLocal ? (
            <p className="checkout-aviso">
              {preview
                ? 'Modo preview: os campos abaixo são só exemplo e não chamam o Mercado Pago.'
                : 'A chave pública ainda não foi configurada. Use o checkout do Mercado Pago na página de pagamentos.'}
            </p>
          ) : null}

          <label className="campo">
            <span className="campo-label">Número do cartão</span>
            <div id="form-checkout__cardNumber" className="campo-seguro">{modoLocal ? '•••• •••• •••• 4242' : null}</div>
          </label>
          <div className="form-duplo">
            <label className="campo">
              <span className="campo-label">Validade</span>
              <div id="form-checkout__expirationDate" className="campo-seguro">{modoLocal ? '12/30' : null}</div>
            </label>
            <label className="campo">
              <span className="campo-label">CVV</span>
              <div id="form-checkout__securityCode" className="campo-seguro">{modoLocal ? '•••' : null}</div>
            </label>
          </div>
          <label className="campo">
            <span className="campo-label">Nome no cartão</span>
            <input id="form-checkout__cardholderName" defaultValue={preview ? 'MARIA SOUZA' : ''} autoComplete="cc-name" />
          </label>
          <p className="checkout-email">
            E-mail da conta: <strong>{emailConta || (preview ? 'maria.loja@exemplo.com' : 'o e-mail do seu login')}</strong>
          </p>
          <input
            id="form-checkout__cardholderEmail"
            className="checkout-oculto"
            type="email"
            value={emailConta || 'maria.loja@exemplo.com'}
            readOnly
            tabIndex={-1}
            aria-hidden="true"
          />
          <label className="campo">
            <span className="campo-label">Documento</span>
            <div className="form-duplo">
              <select id="form-checkout__identificationType" defaultValue="CPF" aria-label="Tipo de documento">
                {modoLocal ? <option value="CPF">CPF</option> : null}
              </select>
              <input id="form-checkout__identificationNumber" inputMode="numeric" placeholder="Número" />
            </div>
          </label>
          <div className="checkout-oculto" aria-hidden="true">
            <select id="form-checkout__issuer" tabIndex={-1} />
            <select id="form-checkout__installments" tabIndex={-1} />
          </div>

          <label className="checkout-aceite">
            <input type="checkbox" checked={aceite} onChange={(event) => setAceite(event.target.checked)} />
            <span>
              Li e aceito os{' '}
              <a href={comPreview('/termos', preview)} target="_blank" rel="noopener noreferrer">Termos de Uso</a>
              {' '}e a{' '}
              <a href={comPreview('/reembolso', preview)} target="_blank" rel="noopener noreferrer">Política de Reembolso</a>.
            </span>
          </label>

          {erro ? <p className="alerta-erro" role="alert">{erro}</p> : null}

          <button type="submit" className="botao botao-primario" disabled={carregando || !formPronto}>
            {carregando ? 'Confirmando...' : temTeste ? 'Começar teste grátis' : 'Assinar agora'}
          </button>
          <button type="button" className="botao botao-secundario" onClick={() => navigate(comPreview('/pagamentos', preview))}>
            Voltar
          </button>
          {falhouFormulario || (!CHAVE_PUBLICA && !preview) ? (
            <p className="checkout-aviso">
              Se o formulário não abrir,{' '}
              <Link to={comPreview('/pagamentos', preview)}>use o checkout do Mercado Pago</Link>.
            </p>
          ) : null}
        </form>
      </div>
    </div>
  )
}

export default CheckoutPage
