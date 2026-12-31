import { useEffect, useRef } from 'react'

const SELETOR_FOCO =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function Modal({ aberto, titulo, descricao, onFechar, children, tamanho = 'md' }) {
  const caixaRef = useRef(null)

  useEffect(() => {
    if (!aberto) return undefined

    const anterior = document.activeElement
    const caixa = caixaRef.current
    const primeiro = caixa?.querySelector(SELETOR_FOCO)
    primeiro?.focus()

    function onKey(event) {
      if (event.key === 'Escape') {
        onFechar()
        return
      }

      if (event.key !== 'Tab' || !caixa) return
      const focaveis = [...caixa.querySelectorAll(SELETOR_FOCO)]
      if (focaveis.length === 0) return
      const inicio = focaveis[0]
      const fim = focaveis[focaveis.length - 1]
      if (event.shiftKey && document.activeElement === inicio) {
        event.preventDefault()
        fim.focus()
      } else if (!event.shiftKey && document.activeElement === fim) {
        event.preventDefault()
        inicio.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    document.body.classList.add('modal-aberto')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.classList.remove('modal-aberto')
      if (anterior && typeof anterior.focus === 'function') anterior.focus()
    }
  }, [aberto, onFechar])

  if (!aberto) return null

  return (
    <div className="modal-fundo" onClick={onFechar} role="presentation">
      <div
        ref={caixaRef}
        className={`modal-caixa modal-${tamanho}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-titulo"
        aria-describedby={descricao ? 'modal-descricao' : undefined}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-cabecalho">
          <div>
            <h2 id="modal-titulo">{titulo}</h2>
            {descricao ? <p id="modal-descricao">{descricao}</p> : null}
          </div>
          <button type="button" className="botao-icone" onClick={onFechar} aria-label="Fechar">
            ×
          </button>
        </div>
        <div className="modal-corpo">{children}</div>
      </div>
    </div>
  )
}

export default Modal
