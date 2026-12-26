import { formatarMoeda } from '../../utils/format.js'

function KpiCards({ kpis }) {
  return (
    <section className="kpis" aria-label="Resumo do fiado">
      <article className="kpi kpi-aberto">
        <span>Total em aberto</span>
        <strong>{formatarMoeda(kpis.totalAberto)}</strong>
        <small>Saldo que ainda falta receber</small>
      </article>
      <article className="kpi kpi-recebido">
        <span>Total recebido</span>
        <strong>{formatarMoeda(kpis.totalRecebido)}</strong>
        <small>Valores já pagos, inclusive parciais</small>
      </article>
      <article className="kpi kpi-clientes">
        <span>Clientes devendo</span>
        <strong>{kpis.clientesDevendo}</strong>
        <small>Pessoas com saldo em aberto</small>
      </article>
    </section>
  )
}

export default KpiCards
