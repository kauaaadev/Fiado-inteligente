import { cloneElement, isValidElement } from 'react'

function Campo({ id, label, erro, children, dica }) {
  const campo = isValidElement(children)
    ? cloneElement(children, {
        'aria-invalid': erro ? 'true' : undefined,
        'aria-describedby': erro ? `${id}-erro` : dica ? `${id}-dica` : undefined,
      })
    : children

  return (
    <label className={`campo ${erro ? 'campo-erro' : ''}`} htmlFor={id}>
      <span className="campo-label">{label}</span>
      {campo}
      {dica && !erro ? <small id={`${id}-dica`} className="campo-dica">{dica}</small> : null}
      {erro ? <small id={`${id}-erro`} className="campo-mensagem">{erro}</small> : null}
    </label>
  )
}

export default Campo
