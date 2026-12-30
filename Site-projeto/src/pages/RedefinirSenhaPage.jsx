import { useState } from 'react'
import ThemeToggle from '../components/ui/ThemeToggle.jsx'
import LegalFooter from '../components/layout/LegalFooter.jsx'
import { temErros, validarSenha } from '../utils/validacao.js'
import { validarConfirmacaoSenha } from '../utils/recuperacaoSenha.js'

function CampoSenha({ id, label, valor, onChange, visivel, onAlternar, erro, autoComplete }) {
  return (
    <div className={`campo ${erro ? 'campo-erro' : ''}`}>
      <label className="campo-label" htmlFor={id}>{label}</label>
      <div className="campo-senha">
        <input
          id={id}
          type={visivel ? 'text' : 'password'}
          autoComplete={autoComplete}
          maxLength={72}
          value={valor}
          aria-invalid={erro ? 'true' : undefined}
          aria-describedby={erro ? `${id}-erro` : `${id}-dica`}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          type="button"
          className="botao botao-secundario"
          aria-pressed={visivel}
          aria-label={visivel ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`}
          onClick={onAlternar}
        >
          {visivel ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
      {!erro ? <small id={`${id}-dica`} className="campo-dica">Mínimo de 6 caracteres.</small> : null}
      {erro ? <small id={`${id}-erro`} className="campo-mensagem">{erro}</small> : null}
    </div>
  )
}

function RedefinirSenhaPage({ estado, carregando, erro, onSalvar, onPedirOutro, preview = false }) {
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [verConfirmacao, setVerConfirmacao] = useState(false)
  const [erros, setErros] = useState({})
  const invalido = estado === 'invalido' || estado === ''

  async function enviar(event) {
    event.preventDefault()
    const proximos = {
      senha: validarSenha(senha),
      confirmacao: validarConfirmacaoSenha(senha, confirmacao),
    }
    setErros(proximos)
    if (temErros(proximos)) return
    await onSalvar(senha)
  }

  return (
    <div className="login-pagina">
      <section className="login-painel">
        <div className="marca marca-clara">
          <span className="marca-selo" aria-hidden="true">Fi</span>
          <div>
            <strong>Fiado Inteligente</strong>
            <small>O caderno de fiado, agora no celular</small>
          </div>
        </div>
        <h1>Crie uma senha nova para voltar à loja.</h1>
        <p>O link do e-mail vale por pouco tempo. Depois de salvar, você entra direto no sistema.</p>
      </section>

      <section id="conteudo-principal" className="login-cartao" tabIndex={-1}>
        <div className="login-tema">
          <ThemeToggle />
        </div>
        <h2>{invalido ? 'Link inválido ou expirado' : 'Redefinir senha'}</h2>
        {invalido ? (
          <>
            <p className="login-ajuda">
              Este link não vale mais. Peça outro e-mail e abra o link mais recente.
            </p>
            <button type="button" className="botao botao-primario botao-bloco" onClick={onPedirOutro}>
              Pedir outro link
            </button>
          </>
        ) : (
          <form onSubmit={enviar} noValidate>
            <p className="login-ajuda">Escolha a nova senha e confirme.</p>
            <CampoSenha
              id="nova-senha"
              label="Nova senha"
              valor={senha}
              onChange={setSenha}
              visivel={verSenha}
              onAlternar={() => setVerSenha((atual) => !atual)}
              erro={erros.senha}
              autoComplete="new-password"
            />
            <CampoSenha
              id="confirmar-senha"
              label="Confirmar senha"
              valor={confirmacao}
              onChange={setConfirmacao}
              visivel={verConfirmacao}
              onAlternar={() => setVerConfirmacao((atual) => !atual)}
              erro={erros.confirmacao}
              autoComplete="new-password"
            />
            {erro ? <p className="alerta-erro" role="alert">{erro}</p> : null}
            <button type="submit" className="botao botao-primario botao-bloco" disabled={carregando}>
              {carregando ? 'Salvando...' : 'Salvar nova senha'}
            </button>
          </form>
        )}
        <LegalFooter preview={preview} />
      </section>
    </div>
  )
}

export default RedefinirSenhaPage
