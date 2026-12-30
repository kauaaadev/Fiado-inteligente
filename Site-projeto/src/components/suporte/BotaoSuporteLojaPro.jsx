import { linkSuporteLojaPro, lojaProAtivo } from '../../utils/lojaPro.js'

function BotaoSuporteLojaPro({ assinatura, preview = false }) {
  if (!lojaProAtivo(assinatura)) return null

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
    >
      Suporte prioritário
    </a>
  )
}

export default BotaoSuporteLojaPro
