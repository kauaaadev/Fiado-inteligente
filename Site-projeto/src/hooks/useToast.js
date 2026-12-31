import { useCallback, useState } from 'react'

let proximoId = 1

export function useToast() {
  const [toasts, setToasts] = useState([])

  const remover = useCallback((id) => {
    setToasts((atuais) => atuais.filter((toast) => toast.id !== id))
  }, [])

  const mostrar = useCallback(
    (mensagem, tipo = 'sucesso') => {
      const id = proximoId++
      setToasts((atuais) => [...atuais, { id, mensagem, tipo }])
      window.setTimeout(() => remover(id), 4200)
    },
    [remover],
  )

  return { toasts, mostrar, remover }
}
