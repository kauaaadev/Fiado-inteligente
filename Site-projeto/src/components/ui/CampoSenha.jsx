import { useState } from 'react'
import { estadoSenhaVisivel } from '../../utils/senhaVisivel.js'

function IconeOlho({ riscado }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.5 12s3.4-6.5 9.5-6.5S21.5 12 21.5 12 18.1 18.5 12 18.5 2.5 12 2.5 12Z"
      />
      <circle cx="12" cy="12" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.8" />
      {riscado ? (
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          d="M4 20 20 4"
        />
      ) : null}
    </svg>
  )
}

function CampoSenha({
  id,
  label,
  value,
  onChange,
  erro,
  dica = 'Mínimo de 6 caracteres.',
  autoComplete,
  placeholder,
  maxLength = 72,
}) {
  const [visivel, setVisivel] = useState(false)
  const estado = estadoSenhaVisivel(visivel)

  return (
    <div className={`campo ${erro ? 'campo-erro' : ''}`}>
      <label className="campo-label" htmlFor={id}>{label}</label>
      <div className="campo-senha">
        <input
          id={id}
          type={estado.tipo}
          autoComplete={autoComplete}
          placeholder={placeholder}
          maxLength={maxLength}
          value={value}
          aria-invalid={erro ? 'true' : undefined}
          aria-describedby={erro ? `${id}-erro` : dica ? `${id}-dica` : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          className="campo-senha-olho"
          aria-label={estado.rotulo}
          aria-pressed={estado.pressionado}
          onClick={() => setVisivel((atual) => !atual)}
        >
          <IconeOlho riscado={visivel} />
        </button>
      </div>
      {dica && !erro ? <small id={`${id}-dica`} className="campo-dica">{dica}</small> : null}
      {erro ? <small id={`${id}-erro`} className="campo-mensagem">{erro}</small> : null}
    </div>
  )
}

export default CampoSenha
