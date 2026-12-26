function Tabs({ aba, onChange, totais }) {
  return (
    <nav className="abas" aria-label="Seções do sistema">
      <button
        type="button"
        className={`aba ${aba === 'dividas' ? 'ativa' : ''}`}
        onClick={() => onChange('dividas')}
      >
        Dívidas
        <span>{totais.dividas}</span>
      </button>
      <button
        type="button"
        className={`aba ${aba === 'clientes' ? 'ativa' : ''}`}
        onClick={() => onChange('clientes')}
      >
        Clientes
        <span>{totais.clientes}</span>
      </button>
    </nav>
  )
}

export default Tabs
