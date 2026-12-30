import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { obterPlano, precoDoCiclo } from '../utils/planos.js'
import { formatarData, formatarMoeda } from '../utils/format.js'
import { comPreview } from '../utils/rotas.js'
import { chamarFuncao } from '../services/funcoes.js'
import '../styles/checkout.css'

const CHAVE_PUBLICA = import.meta.env.VITE_MP_PUBLIC_KEY || ''

function dataPrimeiraCobranca(temTeste) {
  const data = new Date()
  if (temTeste) data.setDate(data.getDate() + 30)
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

function CheckoutPage({ billing, preview }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const plano = obterPlano(params.get('plano') || 'vip')
  const ciclo = params.get('ciclo') === 'anual' ? 'anual' : 'mensal'
  const preco = precoDoCiclo(plano, ciclo)
  const temTeste = Boolean(plano.trialDias) && !billing.assinatura.trial_used_at && !billing.assinatura.trial_started_at
  const primeira = useMemo(() => dataPrimeiraCobranca(temTeste), [temTeste])
  const [aceite, setAceite] = useState(false)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [sucesso, setSucesso] = useState(null)
  const [formPronto, setFormPronto] = useState(preview || !CHAVE_PUBLICA)
  const enviando = useRef(false)
  const cardFormRef = useRef(null)

  useEffect(() => {
    if (preview || !CHAVE_PUBLICA || plano.id === 'gratis') return undefined
    let ativo = true
    carregarSdk()
      .then(() => {
        if (!ativo) return
        const mp = new window.MercadoPago(CHAVE_PUBLICA, { locale: 'pt-BR' })
        cardFormRef.current = mp.cardForm({
          amount: String(preco),
          iframe: true,
          form: {
            id: 'form-checkout',
            cardNumber: { id: 'form-checkout__cardNumber', placeholder: 'Número do cartão' },
            expirationDate: { id: 'form-checkout__expirationDate', placeholder: 'MM/AA' },
            securityCode: { id: 'form-checkout__securityCode', placeholder: 'CVV' },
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
              if (erroMontagem) setErro('Não foi possível abrir os campos seguros do cartão.')
              else setFormPronto(true)
            },
            onSubmit: (event) => {
              event.preventDefault()
            },
          },
        })
      })
      .catch((falha) => {
        if (ativo) setErro(falha.message)
      })
    return () => {
      ativo = false
    }
  }, [preview, plano.id, preco])

  async function assinar(event) {
    event.preventDefault()
    if (enviando.current) return
    if (!aceite) {
      setErro('Aceite os termos e a política de reembolso para continuar.')
      return
    }
    enviando.current = true
    setCarregando(true)
    setErro('')
    try {
      if (preview) {
        setSucesso({
          status: temTeste ? 'trial' : 'ativa',
          mensagem: 'Pré-visualização: nenhum cartão foi enviado ao Mercado Pago.',
        })
        return
      }
      const token = cardFormRef.current?.getCardFormData()?.token
      if (!token) throw new Error('Confira os dados do cartão e tente de novo.')
      const resultado = await chamarFuncao('mp-authorize-subscription', {
        planoId: plano.id,
        ciclo,
        cardTokenId: token,
        aceite: true,
      })
      await billing.recarregar()
      setSucesso(resultado)
    } catch (falha) {
      setErro(falha.message || 'Não foi possível concluir a assinatura.')
    } finally {
      enviando.current = false
      setCarregando(false)
    }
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
          <h2>Resumo</h2>
          <p>{plano.nome}</p>
          <strong>{formatarMoeda(preco)}</strong>
          <span>{ciclo === 'anual' ? 'Cobrança anual' : 'Cobrança mensal'}</span>
          <p>Primeira cobrança: {temTeste ? formatarData(primeira) : 'na autorização do cartão'}.</p>
          <p>
            A renovação é automática no fim de cada ciclo. Para cancelar, abra Pagamentos e use
            Cancelar renovação automática antes da próxima cobrança.
          </p>
        </section>

        <form id="form-checkout" className="checkout-formulario" onSubmit={assinar}>
          {preview || !CHAVE_PUBLICA ? (
            <p className="checkout-aviso">
              {preview
                ? 'Modo preview: os campos abaixo são só exemplo e não chamam o Mercado Pago.'
                : 'A chave pública ainda não foi configurada. Use o checkout do Mercado Pago na página de pagamentos.'}
            </p>
          ) : null}

          <label className="campo">
            <span className="campo-label">Número do cartão</span>
            <div id="form-checkout__cardNumber" className="campo-seguro">{preview || !CHAVE_PUBLICA ? '•••• •••• •••• 4242' : null}</div>
          </label>
          <div className="form-duplo">
            <label className="campo">
              <span className="campo-label">Validade</span>
              <div id="form-checkout__expirationDate" className="campo-seguro">{preview || !CHAVE_PUBLICA ? '12/30' : null}</div>
            </label>
            <label className="campo">
              <span className="campo-label">CVV</span>
              <div id="form-checkout__securityCode" className="campo-seguro">{preview || !CHAVE_PUBLICA ? '•••' : null}</div>
            </label>
          </div>
          <label className="campo">
            <span className="campo-label">Nome no cartão</span>
            <input id="form-checkout__cardholderName" defaultValue={preview ? 'MARIA SOUZA' : ''} autoComplete="cc-name" />
          </label>
          <label className="campo">
            <span className="campo-label">E-mail</span>
            <input id="form-checkout__cardholderEmail" type="email" defaultValue={preview ? 'maria.loja@exemplo.com' : ''} />
          </label>
          <label className="campo">
            <span className="campo-label">Documento</span>
            <div className="form-duplo">
              <select id="form-checkout__identificationType" defaultValue="CPF" aria-label="Tipo de documento" />
              <input id="form-checkout__identificationNumber" inputMode="numeric" placeholder="Número" />
            </div>
          </label>
          <select id="form-checkout__issuer" className="sr-only" aria-hidden="true" tabIndex={-1} />
          <select id="form-checkout__installments" className="sr-only" aria-hidden="true" tabIndex={-1} />

          <label className="checkout-aceite">
            <input type="checkbox" checked={aceite} onChange={(event) => setAceite(event.target.checked)} />
            <span>
              Li e aceito os <Link to={comPreview('/termos', preview)}>Termos de Uso</Link> e a{' '}
              <Link to={comPreview('/reembolso', preview)}>Política de Reembolso</Link>.
            </span>
          </label>

          {erro ? <p className="alerta-erro" role="alert">{erro}</p> : null}

          <button type="submit" className="botao botao-primario" disabled={carregando || !formPronto}>
            {carregando ? 'Confirmando...' : 'Assinar agora'}
          </button>
          <button type="button" className="botao botao-secundario" onClick={() => navigate(comPreview('/pagamentos', preview))}>
            Voltar
          </button>
          {!CHAVE_PUBLICA && !preview ? (
            <p className="checkout-aviso">Sem a chave pública, o pagamento continua no site do Mercado Pago.</p>
          ) : null}
        </form>
      </div>
    </div>
  )
}

export default CheckoutPage
