import { formatarMoeda } from '../../utils/format.js'
import { economiaAnual, precoDoCiclo } from '../../utils/planos.js'

function PlanoCard({ plano, ciclo, planoAtual, pendente = false, testeDisponivel = true, onEscolher }) {
  const preco = precoDoCiclo(plano, ciclo)
  const atual = plano.id === planoAtual && !(pendente && plano.id === 'gratis')
  const economia = economiaAnual(plano)
  const mostraTeste = Boolean(plano.trialDias) && testeDisponivel
  const recursos = (plano.recursos || []).filter((recurso) => mostraTeste || !/30 dias/i.test(recurso))
  const resumo = mostraTeste || !plano.trialDias
    ? plano.resumo
    : plano.id === 'vip'
      ? 'O plano principal da loja, com clientes e dívidas ilimitados.'
      : plano.resumo

  return (
    <article className={`plano-card ${plano.destaque ? 'destaque' : ''} ${atual ? 'atual' : ''}`}>
      <span className={`plano-selo ${plano.destaque ? '' : 'plano-selo-vazio'}`}>
        {plano.destaque ? (mostraTeste ? 'Mais escolhido · 30 dias grátis' : 'Mais escolhido') : 'Plano'}
      </span>
      <h3>{plano.nome}</h3>
      <p>{resumo}</p>
      <strong className="plano-preco">
        {preco === 0 ? 'R$ 0,00' : formatarMoeda(preco)}
        <small>{ciclo === 'anual' ? '/ano' : '/mês'}</small>
      </strong>
      {ciclo === 'anual' && economia > 0 ? (
        <span className="economia">Economia de {economia}% no anual</span>
      ) : null}
      <ul>
        {recursos.map((recurso) => (
          <li key={recurso}>{recurso}</li>
        ))}
      </ul>
      <button
        type="button"
        className={`botao ${atual ? 'botao-secundario' : 'botao-primario'}`}
        onClick={() => onEscolher(plano)}
        disabled={atual}
      >
        {atual ? 'Plano atual' : mostraTeste ? 'Começar 30 dias grátis' : plano.trialDias ? 'Assinar' : pendente ? 'Voltar ao Grátis' : 'Continuar no Grátis'}
      </button>
    </article>
  )
}

export default PlanoCard
