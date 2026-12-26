function Campo({ id, label, erro, children, dica }) {
  return (
    <label className={`campo ${erro ? 'campo-erro' : ''}`} htmlFor={id}>
      <span className="campo-label">{label}</span>
      {children}
      {dica && !erro ? <small className="campo-dica">{dica}</small> : null}
      {erro ? <small className="campo-mensagem">{erro}</small> : null}
    </label>
  )
}

export default Campo
