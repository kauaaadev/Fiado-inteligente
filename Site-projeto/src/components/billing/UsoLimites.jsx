import { rotuloLimite, usoDoLimite } from '../../utils/planos.js'

function BarraUso({ rotulo, atual, limite }) {
  const uso = usoDoLimite(atual, limite)
  return (
    <div className="uso-limite">
      <div className="uso-limite-topo">
        <span>{rotulo}</span>
        <strong>
          {atual}/{rotuloLimite(limite)}
        </strong>
      </div>
      <div className="progresso-trilho">
        <div
          className={`progresso-barra ${uso.cheio ? 'limite-cheio' : uso.perto ? 'limite-perto' : ''}`}
          style={{ width: `${limite == null ? 12 : uso.percentual}%` }}
        />
      </div>
    </div>
  )
}

function UsoLimites({ plano, uso }) {
  return (
    <section className="uso-limites">
      <h2>Uso do plano</h2>
      <BarraUso rotulo="Clientes cadastrados" atual={uso.clientes} limite={plano.limites.clientes} />
      <BarraUso rotulo="Dívidas em aberto" atual={uso.dividasAbertas} limite={plano.limites.dividasAbertas} />
    </section>
  )
}

export default UsoLimites
