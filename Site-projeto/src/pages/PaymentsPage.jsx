import { useMemo, useState } from 'react'
import Banner from '../components/ui/Banner.jsx'
import Skeleton from '../components/ui/Skeleton.jsx'
import PlanoAtualBanner from '../components/billing/PlanoAtualBanner.jsx'
import CicloToggle from '../components/billing/CicloToggle.jsx'
import PlanoCard from '../components/billing/PlanoCard.jsx'
import CheckoutModal from '../components/billing/CheckoutModal.jsx'
import FaturasTabela from '../components/billing/FaturasTabela.jsx'
import FaqCobranca from '../components/billing/FaqCobranca.jsx'
import { PLANOS } from '../utils/planos.js'
import { formatarMoeda } from '../utils/format.js'
import { saldoAberto } from '../utils/dividas.js'

function PaymentsPage({ fiado, billing, toast, preview }) {
  const [ciclo, setCiclo] = useState(billing.assinatura.ciclo || 'mensal')
  const [planoEscolhido, setPlanoEscolhido] = useState(null)
  const [salvando, setSalvando] = useState(false)

  const uso = useMemo(
    () => ({
      clientes: fiado.clientes.length,
      dividasAbertas: fiado.dividas.filter((divida) => saldoAberto(divida) > 0).length,
    }),
    [fiado.clientes.length, fiado.dividas],
  )

  const cobrancaPendente = !billing.capacidades.tabelaAssinaturas || !billing.capacidades.tabelaFaturas

  async function confirmarCheckout() {
    setSalvando(true)
    try {
      const checkout = await billing.pedirCheckout(planoEscolhido.id, ciclo)
      setPlanoEscolhido(null)
      if (checkout.checkoutUrl) {
        window.location.assign(checkout.checkoutUrl)
        return
      }
      toast.mostrar(
        'Checkout preparado. Quando Mercado Pago, Stripe ou Asaas estiver ligado, o pagamento abre no provedor.',
        'sucesso',
      )
      await billing.recarregar()
    } catch (error) {
      toast.mostrar(error.message || 'Não foi possível iniciar o checkout.', 'erro')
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
          <p>Acompanhe a assinatura da loja, compare os planos e veja o histórico de faturas.</p>
        </div>
      </div>

      {cobrancaPendente && !preview ? (
        <Banner titulo="A cobrança completa ainda não está no banco">
          Rode <code>supabase/migrations/0002_complete_mvp.sql</code> no SQL Editor para criar as tabelas
          <code> assinaturas</code> e <code>faturas</code>. Enquanto isso, a página mostra o plano Gratuito.
        </Banner>
      ) : null}

      {billing.erro ? <Banner titulo="Não foi possível carregar a assinatura">{billing.erro}</Banner> : null}

      {billing.carregando ? (
        <Skeleton linhas={2} />
      ) : (
        <>
          <PlanoAtualBanner assinatura={billing.assinatura} uso={uso} />

          <div className="planos-cabecalho">
            <div>
              <h2>Escolha o plano da loja</h2>
              <p>Valores em reais. O anual sai mais barato que pagar 12 meses avulsos.</p>
            </div>
            <CicloToggle ciclo={ciclo} onChange={setCiclo} />
          </div>

          <section className="planos-grid">
            {PLANOS.map((plano) => (
              <PlanoCard
                key={plano.id}
                plano={plano}
                ciclo={ciclo}
                planoAtual={billing.assinatura.plano}
                onEscolher={setPlanoEscolhido}
              />
            ))}
          </section>

          <section className="faturas-secao">
            <h2>Histórico de faturas</h2>
            <FaturasTabela faturas={billing.faturas} onRecibo={verRecibo} />
          </section>

          <FaqCobranca />
        </>
      )}

      <CheckoutModal
        aberto={Boolean(planoEscolhido)}
        planoId={planoEscolhido?.id}
        ciclo={ciclo}
        planoAtual={billing.assinatura.plano}
        carregando={salvando}
        onFechar={() => setPlanoEscolhido(null)}
        onConfirmar={confirmarCheckout}
      />
    </>
  )
}

export default PaymentsPage
