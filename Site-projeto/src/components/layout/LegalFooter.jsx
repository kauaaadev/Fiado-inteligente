import { Link } from 'react-router-dom'
import { abrirPreferenciasCookies } from '../../utils/cookieConsent.js'
import { comPreview } from '../../utils/rotas.js'

function LegalFooter({ preview = false }) {
  return (
    <footer className="rodape-legal">
      <Link to={comPreview('/privacidade', preview)}>Privacidade</Link>
      <Link to={comPreview('/lgpd', preview)}>LGPD</Link>
      <Link to={comPreview('/termos', preview)}>Termos de Uso</Link>
      <Link to={comPreview('/reembolso', preview)}>Reembolso</Link>
      <button type="button" className="botao-link" onClick={abrirPreferenciasCookies}>
        Gerenciar cookies
      </button>
    </footer>
  )
}

export default LegalFooter
