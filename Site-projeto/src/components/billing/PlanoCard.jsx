import { formatarMoeda } from '../../utils/format.js'
import { economiaAnual, precoDoCiclo } from '../../utils/planos.js'

function PlanoCard({ plano, ciclo, planoAtual, pendente = false, onEscolher }) {
  const preco = precoDoCiclo(plano, ciclo)
  const atual = plano.id === planoAtual && !(pendente && plano.id === 'gratis')
  const economia = economiaAnual(plano)

  return (
    <article className={`plano-card ${plano.destaque ? 'destaque' : ''} ${atual ? 'atual' : ''}`}>
      <span className={`plano-selo ${plano.destaque ? '' : 'plano-selo-vazio'}`}>
        {plano.destaque ? 'Mais escolhido · 30 dias grátis' : 'Plano'}
      </span>
      <h3>{plano.nome}</h3>
      <p>{plano.resumo}</p>
      <strong className="plano-preco">
        {preco === 0 ? 'R$ 0,00' : formatarMoeda(preco)}
        <small>{ciclo === 'anual' ? '/ano' : '/mês'}</small>
      </strong>
      {ciclo === 'anual' && economia > 0 ? (
        <span className="economia">Economia de {economia}% no anual</span>
      ) : null}
      <ul>
        {plano.recursos.map((recurso) => (
          <li key={recurso}>{recurso}</li>
        ))}
      </ul>
      <button
        type="button"
        className={`botao ${atual ? 'botao-secundario' : 'botao-primario'}`}
        onClick={() => onEscolher(plano)}
        disabled={atual}
      >
        {atual ? 'Plano atual' : plano.trialDias ? 'Começar 30 dias grátis' : pendente ? 'Voltar ao Grátis' : 'Continuar no Grátis'}
      </button>
    </article>
  )
}

export default PlanoCard
