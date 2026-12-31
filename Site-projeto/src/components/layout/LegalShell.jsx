import { Link } from 'react-router-dom'
import ThemeToggle from '../ui/ThemeToggle.jsx'
import LegalFooter from './LegalFooter.jsx'
import { comPreview } from '../../utils/rotas.js'

function LegalShell({ preview = false, logado = false, children }) {
  return (
    <div className="app-shell legal-shell">
      <header className="topo">
        <Link to={comPreview(logado ? '/' : '/', preview)} className="marca marca-link">
          <span className="marca-selo" aria-hidden="true">Fi</span>
          <div>
            <strong>Fiado Inteligente</strong>
            <small>Privacidade, LGPD e termos</small>
          </div>
        </Link>
        <div className="topo-acoes">
          <ThemeToggle />
          <Link className="botao botao-secundario" to={comPreview(logado ? '/' : '/', preview)}>
            {logado ? 'Voltar ao sistema' : 'Ir para o login'}
          </Link>
        </div>
      </header>
      <main id="conteudo-principal" className="conteudo pagina-legal" tabIndex={-1}>{children}</main>
      <LegalFooter preview={preview} />
    </div>
  )
}

export default LegalShell
