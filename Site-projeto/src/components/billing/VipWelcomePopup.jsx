import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { assinaturaVipAtiva, testeGratisDisponivel } from '../../utils/planos.js'
import { comPreview } from '../../utils/rotas.js'

const CHAVE_SESSAO = 'fiado-vip-popup'

function jaViuNestaSessao() {
  try {
    return sessionStorage.getItem(CHAVE_SESSAO) === 'visto'
  } catch {
    return false
  }
}

function marcarVisto() {
  try {
    sessionStorage.setItem(CHAVE_SESSAO, 'visto')
  } catch {
    // a sessão segue sem persistir
  }
}

function VipWelcomePopup({ billing, preview = false }) {
  const [visivel, setVisivel] = useState(false)

  useEffect(() => {
    if (billing.carregando) return
    if (assinaturaVipAtiva(billing.assinatura)) {
      setVisivel(false)
      return
    }
    if (jaViuNestaSessao()) return
    marcarVisto()
    setVisivel(true)
  }, [billing.carregando, billing.assinatura])

  useEffect(() => {
    if (!visivel) return undefined

    function onKey(event) {
      if (event.key === 'Escape') setVisivel(false)
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [visivel])

  if (!visivel) return null

  const testeDisponivel = testeGratisDisponivel(billing.assinatura)

  return (
    <aside
      className="vip-popup"
      role="dialog"
      aria-modal="false"
      aria-labelledby="vip-popup-titulo"
      aria-label="Aviso do Plano VIP"
    >
      <div>
        <p className="plano-kicker">Plano VIP</p>
        <h2 id="vip-popup-titulo">Leve a loja para o VIP</h2>
        <ul>
          <li>Clientes e dívidas ilimitados</li>
          <li>Zero anúncios no sistema</li>
          <li>{testeDisponivel ? '30 dias grátis com renovação automática' : 'Assinatura com renovação automática'}</li>
        </ul>
      </div>
      <div className="vip-popup-acoes">
        <Link className="botao botao-primario" to={comPreview('/pagamentos', preview)} onClick={() => setVisivel(false)}>
          {testeDisponivel ? 'Ver Plano VIP' : 'Assinar'}
        </Link>
        <button type="button" className="botao botao-secundario" onClick={() => setVisivel(false)}>
          Agora não
        </button>
      </div>
    </aside>
  )
}

export default VipWelcomePopup
