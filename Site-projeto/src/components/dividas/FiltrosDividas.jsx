function FiltrosDividas({ busca, status, ordenacao, contagens, onBusca, onStatus, onOrdenacao }) {
  const pills = [
    { id: 'aberto', rotulo: 'Em aberto', total: contagens.aberto },
    { id: 'parcial', rotulo: 'Parciais', total: contagens.parcial },
    { id: 'pago', rotulo: 'Pagas', total: contagens.pago },
    { id: 'todas', rotulo: 'Todas', total: contagens.todas },
  ]

  return (
    <section className="filtros">
      <div className="filtros-linha">
        <label className="busca">
          <span className="sr-only">Buscar dívidas</span>
          <input
            type="search"
            placeholder="Buscar por cliente ou produto"
            value={busca}
            onChange={(event) => onBusca(event.target.value)}
          />
        </label>
        <label className="ordenar">
          <span>Ordenar</span>
          <select value={ordenacao} onChange={(event) => onOrdenacao(event.target.value)}>
            <option value="recentes">Mais recentes</option>
            <option value="saldo">Maior saldo em aberto</option>
            <option value="nome">Nome A–Z</option>
          </select>
        </label>
      </div>
      <div className="pills" role="group" aria-label="Filtrar por status">
        {pills.map((pill) => (
          <button
            key={pill.id}
            type="button"
            className={`pill ${status === pill.id ? 'ativa' : ''}`}
            onClick={() => onStatus(pill.id)}
            aria-pressed={status === pill.id}
          >
            {pill.rotulo}
            <span>{pill.total}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

export default FiltrosDividas
