import { Link } from 'react-router-dom'
import { comPreview } from '../../utils/rotas.js'

function LegalFooter({ preview = false }) {
  return (
    <footer className="rodape-legal">
      <Link to={comPreview('/privacidade', preview)}>Privacidade</Link>
      <Link to={comPreview('/lgpd', preview)}>LGPD</Link>
      <Link to={comPreview('/termos', preview)}>Termos de Uso</Link>
    </footer>
  )
}

export default LegalFooter
