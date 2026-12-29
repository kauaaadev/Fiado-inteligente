import { useEffect, useState } from 'react'
import ThemeToggle from '../ui/ThemeToggle.jsx'
import { montarSaudacao } from '../../utils/saudacao.js'

function Header({ user, onSair, onEditarNome, preview = false }) {
  const [agora, setAgora] = useState(() => new Date())
  const saudacao = montarSaudacao(user, agora)
  const saudacaoCurta = montarSaudacao(user, agora, { curto: true })

  useEffect(() => {
    const timer = window.setInterval(() => setAgora(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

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
        <div className="topo-conta">
          <p className="topo-saudacao" title={saudacao}>
            <span className="saudacao-completa">{saudacao}</span>
            <span className="saudacao-curta">{saudacaoCurta}</span>
          </p>
          {onEditarNome ? (
            <button type="button" className="botao-link topo-editar-nome" onClick={onEditarNome}>
              Editar nome
            </button>
          ) : null}
        </div>
        <ThemeToggle />
        <button type="button" className="botao botao-secundario" onClick={onSair}>
          Sair
        </button>
      </div>
    </header>
  )
}

export default Header
