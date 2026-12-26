function DebtCard({ divida, onPagar }) {
  return (
    <div className="card">
      <b>{divida.nome}</b> - {divida.produto} - <b>R$ {divida.valor}</b><br /><small>{divida.data}</small><br />
      <button onClick={() => onPagar(divida.id)} style={{ background: '#ef4444', marginTop: '8px', padding: '8px' }}>Já Pagou</button>
    </div>
  )
}

export default DebtCard
