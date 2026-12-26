import ThemeToggle from '../ui/ThemeToggle.jsx'

function Header({ email, onSair, preview = false }) {
  return (
    <header className="topo">
      <div className="marca">
        <span className="marca-selo" aria-hidden="true">Fi</span>
        <div>
          <strong>Fiado Inteligente</strong>
          <small>{preview ? 'Pré-visualização local' : 'Controle de fiado da loja'}</small>
        </div>
      </div>
      <div className="topo-acoes">
        <span className="topo-email" title={email}>{email}</span>
        <ThemeToggle />
        <button type="button" className="botao botao-secundario" onClick={onSair}>
          Sair
        </button>
      </div>
    </header>
  )
}

export default Header
