import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { assinaturaVipAtiva } from '../../utils/planos.js'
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

  if (!visivel) return null

  return (
    <aside className="vip-popup" role="dialog" aria-labelledby="vip-popup-titulo">
      <div>
        <p className="plano-kicker">Plano VIP</p>
        <h2 id="vip-popup-titulo">Leve a loja para o VIP</h2>
        <ul>
          <li>Clientes e dívidas ilimitados</li>
          <li>Zero anúncios no sistema</li>
          <li>30 dias grátis com renovação automática</li>
        </ul>
      </div>
      <div className="vip-popup-acoes">
        <Link className="botao botao-primario" to={comPreview('/pagamentos', preview)} onClick={() => setVisivel(false)}>
          Ver Plano VIP
        </Link>
        <button type="button" className="botao botao-secundario" onClick={() => setVisivel(false)}>
          Agora não
        </button>
      </div>
    </aside>
  )
}

export default VipWelcomePopup
