import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { linkSuporteLojaPro, lojaProAtivo } from '../../utils/lojaPro.js'

function BotaoSuporteLojaPro({ assinatura, preview = false }) {
  const location = useLocation()
  const noCheckout = location.pathname === '/checkout'
  const visivel = lojaProAtivo(assinatura) && !noCheckout

  useEffect(() => {
    document.body.classList.toggle('suporte-loja-pro', visivel)
    return () => document.body.classList.remove('suporte-loja-pro')
  }, [visivel])

  if (!visivel) return null

  const link = linkSuporteLojaPro()
  if (!link && !preview) return null

  const icone = (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12.04 2C6.58 2 2.15 6.4 2.15 11.83c0 1.74.46 3.44 1.34 4.94L2 22l5.38-1.4a10 10 0 0 0 4.66 1.18h.01c5.46 0 9.89-4.4 9.89-9.84C21.94 6.4 17.5 2 12.04 2zm5.76 13.98c-.24.68-1.4 1.25-1.94 1.33-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.26-4.79-4.2-4.93-4.39-.14-.19-1.15-1.53-1.15-2.92 0-1.39.73-2.07.99-2.35.26-.28.57-.35.76-.35h.55c.17 0 .41-.07.64.49.24.58.82 2 .89 2.15.07.15.12.32.02.51-.1.19-.15.31-.3.48-.15.17-.31.37-.44.5-.15.15-.3.31-.13.6.17.28.76 1.25 1.63 2.03 1.12 1 2.07 1.31 2.36 1.46.29.15.46.12.63-.07.17-.19.73-.85.93-1.14.2-.29.39-.24.66-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.7-.17 1.38z"
      />
    </svg>
  )

  if (!link) {
    return (
      <button type="button" className="botao-suporte" disabled aria-label="Suporte prioritário do Loja Pro indisponível">
        {icone}
      </button>
    )
  }

  return (
    <a
      className="botao-suporte"
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Suporte prioritário do Loja Pro no WhatsApp"
    >
      {icone}
    </a>
  )
}

export default BotaoSuporteLojaPro
