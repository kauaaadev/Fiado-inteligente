function ToastStack({ toasts, onRemover }) {
  if (!toasts.length) return null

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.tipo}`}>
          <span>{toast.mensagem}</span>
          <button type="button" className="toast-fechar" onClick={() => onRemover(toast.id)} aria-label="Fechar aviso">
            ×
          </button>
        </div>
      ))}
    </div>
  )
}

export default ToastStack
