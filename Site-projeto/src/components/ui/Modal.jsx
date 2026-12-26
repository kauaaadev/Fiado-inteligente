import { useEffect } from 'react'

function Modal({ aberto, titulo, descricao, onFechar, children, tamanho = 'md' }) {
  useEffect(() => {
    if (!aberto) return undefined

    function onKey(event) {
      if (event.key === 'Escape') onFechar()
    }

    document.addEventListener('keydown', onKey)
    document.body.classList.add('modal-aberto')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.classList.remove('modal-aberto')
    }
  }, [aberto, onFechar])

  if (!aberto) return null

  return (
    <div className="modal-fundo" onClick={onFechar} role="presentation">
      <div
        className={`modal-caixa modal-${tamanho}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-titulo"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-cabecalho">
          <div>
            <h2 id="modal-titulo">{titulo}</h2>
            {descricao ? <p>{descricao}</p> : null}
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
