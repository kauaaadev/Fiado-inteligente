import { useEffect } from 'react'
import { linkSuporteLojaPro, lojaProAtivo } from '../../utils/lojaPro.js'

function BotaoSuporteLojaPro({ assinatura, preview = false }) {
  const visivel = lojaProAtivo(assinatura)

  useEffect(() => {
    document.body.classList.toggle('suporte-loja-pro', visivel)
    return () => document.body.classList.remove('suporte-loja-pro')
  }, [visivel])

  if (!visivel) return null

  const link = linkSuporteLojaPro()
  if (!link && !preview) return null

  if (!link) {
    return (
      <button type="button" className="botao-suporte" disabled>
        Suporte Loja Pro indisponível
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
      <span className="botao-suporte-texto">Suporte prioritário</span>
      <span className="botao-suporte-curto" aria-hidden="true">Suporte</span>
    </a>
  )
}

export default BotaoSuporteLojaPro
