import { formatarData, formatarMoeda } from '../../utils/format.js'
import { obterPlano, precoDoCiclo, rotuloLimite } from '../../utils/planos.js'

function statusRotulo(status) {
  if (status === 'pendente') return 'Pagamento pendente'
  if (status === 'cancelada') return 'Cancelada'
  if (status === 'atrasada') return 'Em atraso'
  return 'Ativa'
}

function PlanoAtualBanner({ assinatura, uso }) {
  const plano = obterPlano(assinatura.plano)
  const preco = precoDoCiclo(plano, assinatura.ciclo)

  return (
    <section className="plano-atual">
      <div>
        <p className="plano-kicker">Plano atual</p>
        <h2>{plano.nome}</h2>
        <p>
          {assinatura.ciclo === 'anual' ? 'Cobrança anual' : 'Cobrança mensal'} ·{' '}
          {preco === 0 ? 'Sem mensalidade' : formatarMoeda(preco)}
        </p>
      </div>
      <div className="plano-atual-meta">
        <span className={`selo ${assinatura.status === 'ativa' ? 'selo-pago' : 'selo-aberto'}`}>
          {statusRotulo(assinatura.status)}
        </span>
        <p>Renovação em {formatarData(assinatura.renovacao_em)}</p>
        <p>
          Uso: {uso.clientes}/{rotuloLimite(plano.limites.clientes)} clientes ·{' '}
          {uso.dividasAbertas}/{rotuloLimite(plano.limites.dividasAbertas)} dívidas em aberto
        </p>
      </div>
    </section>
  )
}

export default PlanoAtualBanner
