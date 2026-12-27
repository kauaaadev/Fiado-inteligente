import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Banner from '../components/ui/Banner.jsx'
import Skeleton from '../components/ui/Skeleton.jsx'
import PlanoAtualBanner from '../components/billing/PlanoAtualBanner.jsx'
import CicloToggle from '../components/billing/CicloToggle.jsx'
import PlanoCard from '../components/billing/PlanoCard.jsx'
import TrialModal from '../components/billing/TrialModal.jsx'
import FaturasTabela from '../components/billing/FaturasTabela.jsx'
import FaqCobranca from '../components/billing/FaqCobranca.jsx'
import UsoLimites from '../components/billing/UsoLimites.jsx'
import ComparativoPlanos from '../components/billing/ComparativoPlanos.jsx'
import { PLANOS, planoDaAssinatura } from '../utils/planos.js'
import { formatarMoeda } from '../utils/format.js'
import { saldoAberto } from '../utils/dividas.js'
import { comPreview } from '../utils/rotas.js'

function PaymentsPage({ fiado, billing, toast, preview }) {
  const [ciclo, setCiclo] = useState(billing.assinatura.ciclo || 'mensal')
  const [planoTrial, setPlanoTrial] = useState(null)
  const [modoTrial, setModoTrial] = useState('ativar')
  const [salvando, setSalvando] = useState(false)
  const [nomeLoja, setNomeLoja] = useState(billing.assinatura.store_name || '')
  const [searchParams, setSearchParams] = useSearchParams()

  useEffect(() => {
    const retorno = searchParams.get('mp') || searchParams.get('status') || searchParams.get('collection_status')
    if (!retorno) return undefined

    const mapa = {
      retorno: 'Você voltou do Mercado Pago. O plano é atualizado assim que o pagamento for confirmado.',
      sucesso: 'Pagamento recebido. Estamos confirmando a assinatura.',
      approved: 'Pagamento aprovado. Estamos confirmando a assinatura.',
      success: 'Pagamento aprovado. Estamos confirmando a assinatura.',
      pendente: 'O pagamento ficou pendente. Assim que o Mercado Pago confirmar, o plano é atualizado.',
      pending: 'O pagamento ficou pendente. Assim que o Mercado Pago confirmar, o plano é atualizado.',
      falha: 'O checkout não foi concluído. Você pode tentar de novo quando quiser.',
      failure: 'O checkout não foi concluído. Você pode tentar de novo quando quiser.',
      rejected: 'O pagamento foi recusado. Tente outro meio no Mercado Pago.',
    }
    toast.mostrar(mapa[retorno] || 'Retorno do Mercado Pago recebido. Atualizando a assinatura.', retorno === 'falha' || retorno === 'failure' || retorno === 'rejected' ? 'erro' : 'sucesso')
    billing.recarregar()

    const proximos = new URLSearchParams(searchParams)
    ;['mp', 'status', 'collection_status', 'preapproval_id', 'payment_id', 'preference_id'].forEach((chave) => {
      proximos.delete(chave)
    })
    setSearchParams(proximos, { replace: true })
    return undefined
  }, [])

  const uso = useMemo(
    () => ({
      clientes: fiado.clientes.length,
      dividasAbertas: fiado.dividas.filter((divida) => saldoAberto(divida) > 0).length,
    }),
    [fiado.clientes.length, fiado.dividas],
  )

  const plano = planoDaAssinatura(billing.assinatura)
  const cobrancaPendente =
    !billing.capacidades.tabelaAssinaturas ||
    !billing.capacidades.tabelaFaturas ||
    !billing.capacidades.camposVip

  async function ativarTrial(metodo) {
    setSalvando(true)
    try {
      if (!preview) {
        await abrirCheckout(planoTrial?.id)
        return
      }
      if (modoTrial === 'trocar') {
        await billing.salvarMetodo(metodo)
        toast.mostrar('Método de pagamento atualizado.', 'sucesso')
      } else {
        await billing.ativarTrial({
          planoId: planoTrial.id,
          ciclo,
          metodo,
          storeName: nomeLoja,
        })
        toast.mostrar('Teste grátis ativado. Os benefícios VIP já estão liberados.', 'sucesso')
      }
      setPlanoTrial(null)
    } catch (error) {
      toast.mostrar(error.message || 'Não foi possível ativar o teste.', 'erro')
    } finally {
      setSalvando(false)
    }
  }

  async function abrirCheckout(planoId) {
    if (!planoId || planoId === 'gratis') return
    setSalvando(true)
    try {
      const checkout = await billing.pedirCheckout(planoId, ciclo)
      if (!checkout?.checkoutUrl) {
        throw new Error('O Mercado Pago não devolveu o endereço do checkout.')
      }
      window.location.assign(checkout.checkoutUrl)
    } catch (error) {
      toast.mostrar(error.message || 'Não foi possível abrir o checkout do Mercado Pago.', 'erro')
    } finally {
      setSalvando(false)
    }
  }

  function verRecibo(fatura) {
    if (fatura.recibo_url) {
      window.open(fatura.recibo_url, '_blank', 'noopener,noreferrer')
      return
    }
    toast.mostrar(
      `Recibo de ${formatarMoeda(fatura.valor)} em ${fatura.plano}. O arquivo oficial virá do provedor de pagamento.`,
      'sucesso',
    )
  }

  return (
    <>
      <div className="secao-topo">
        <div>
          <h1>Planos e pagamentos</h1>
          <p>Use o Grátis no dia a dia ou ative o Plano VIP com 30 dias grátis.</p>
        </div>
      </div>

      {cobrancaPendente && !preview ? (
        <Banner titulo="A cobrança completa ainda não está no banco">
          Rode <code>supabase/migrations/0002_complete_mvp.sql</code> no SQL Editor. Enquanto isso, o plano e o
          método de pagamento ficam salvos neste navegador, sem gravar cartão.
        </Banner>
      ) : null}

      {billing.erro ? <Banner titulo="Não foi possível carregar a assinatura">{billing.erro}</Banner> : null}

      {billing.carregando ? (
        <Skeleton linhas={2} />
      ) : (
        <>
          <PlanoAtualBanner assinatura={billing.assinatura} />
          <UsoLimites plano={plano} uso={uso} />

          {billing.assinatura.status === 'trial' ? (
            <section className="gestao-assinatura">
              <h2>Gerenciar teste e renovação</h2>
              <p>
                Método atual: {billing.assinatura.payment_method_label || 'não configurado'}. A cobrança automática
                acontece no vencimento, se a renovação continuar ligada.
              </p>
              <div className="acoes-modal">
                <button
                  type="button"
                  className="botao botao-secundario"
                  onClick={() => {
                    setModoTrial('trocar')
                    setPlanoTrial(plano)
                  }}
                >
                  Trocar método de pagamento
                </button>
                {billing.assinatura.auto_renew ? (
                  <button
                    type="button"
                    className="botao botao-fantasma perigo"
                    onClick={async () => {
                      try {
                        await billing.cancelarAutoRenew()
                        toast.mostrar('Renovação automática cancelada. O VIP segue até o fim do teste.', 'sucesso')
                      } catch (error) {
                        toast.mostrar(error.message || 'Não foi possível cancelar a renovação.', 'erro')
                      }
                    }}
                  >
                    Cancelar renovação automática
                  </button>
                ) : null}
              </div>
            </section>
          ) : null}

          {billing.beneficios.whatsappPersonalizado ? (
            <section className="gestao-assinatura">
              <h2>Nome da loja no WhatsApp</h2>
              <label className="campo">
                <span className="campo-label">Como a loja aparece na cobrança</span>
                <input
                  value={nomeLoja}
                  onChange={(event) => setNomeLoja(event.target.value)}
                  placeholder="Ex.: Mercadinho da Maria"
                />
              </label>
              <button
                type="button"
                className="botao botao-primario"
                onClick={async () => {
                  await billing.salvarNomeLoja(nomeLoja.trim())
                  toast.mostrar('Nome da loja salvo para as cobranças.', 'sucesso')
                }}
              >
                Salvar nome da loja
              </button>
            </section>
          ) : null}

          <div className="planos-cabecalho">
            <div>
              <h2>Escolha o plano da loja</h2>
              <p>O plano Grátis não tem mensalidade. O VIP e o Loja Pro começam com 30 dias de teste.</p>
            </div>
            <CicloToggle ciclo={ciclo} onChange={setCiclo} />
          </div>

          <section className="planos-grid">
            {PLANOS.map((item) => (
              <PlanoCard
                key={item.id}
                plano={item}
                ciclo={ciclo}
                planoAtual={plano.id}
                onEscolher={(escolhido) => {
                  if (escolhido.id === 'gratis') return
                  if (preview) {
                    setModoTrial('ativar')
                    setPlanoTrial(escolhido)
                    return
                  }
                  abrirCheckout(escolhido.id)
                }}
              />
            ))}
          </section>

          <ComparativoPlanos />

          <section className="faturas-secao">
            <h2>Histórico de faturas</h2>
            <FaturasTabela faturas={billing.faturas} onRecibo={verRecibo} />
          </section>

          <FaqCobranca />

          <p className="aviso-reembolso">
            Cancelamento, teste de 30 dias e direito de arrependimento estão na{' '}
            <Link to={comPreview('/reembolso', preview)}>Política de Reembolso e Cancelamento</Link>.
          </p>
        </>
      )}

      <TrialModal
        aberto={Boolean(planoTrial)}
        planoId={planoTrial?.id}
        ciclo={ciclo}
        modo={modoTrial}
        carregando={salvando}
        onFechar={() => setPlanoTrial(null)}
        onAtivar={ativarTrial}
      />
    </>
  )
}

export default PaymentsPage
