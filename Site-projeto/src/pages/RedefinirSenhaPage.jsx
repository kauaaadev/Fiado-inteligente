import { useState } from 'react'
import ThemeToggle from '../components/ui/ThemeToggle.jsx'
import CampoSenha from '../components/ui/CampoSenha.jsx'
import LegalFooter from '../components/layout/LegalFooter.jsx'
import { temErros, validarSenha } from '../utils/validacao.js'
import { validarConfirmacaoSenha } from '../utils/recuperacaoSenha.js'

function RedefinirSenhaPage({ estado, carregando, erro, onSalvar, onPedirOutro, onVoltarLogin, onIrPainel, preview = false }) {
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erros, setErros] = useState({})
  const sucesso = estado === 'sucesso'
  const invalido = !sucesso && (estado === 'invalido' || estado === '')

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
        <p>O link do e-mail vale por pouco tempo. Depois de salvar, entre de novo com a senha nova.</p>
      </section>

      <section id="conteudo-principal" className="login-cartao" tabIndex={-1}>
        <div className="login-tema">
          <ThemeToggle />
        </div>
        <h2>{sucesso ? 'Senha atualizada' : invalido ? 'Link inválido ou expirado' : 'Redefinir senha'}</h2>
        {sucesso ? (
          <>
            <p className="alerta-ok" role="status">A senha nova foi salva. Entre de novo com ela.</p>
            <button type="button" className="botao botao-primario botao-bloco" onClick={onVoltarLogin}>
              Ir para o login
            </button>
            <button type="button" className="botao botao-secundario botao-bloco" onClick={onIrPainel}>
              Ir para o painel
            </button>
          </>
        ) : invalido ? (
          <>
            <p className="login-ajuda">
              Este link não vale mais. Peça outro e-mail e abra o link mais recente.
            </p>
            <button type="button" className="botao botao-primario botao-bloco" onClick={onPedirOutro}>
              Pedir outro link
            </button>
            <button type="button" className="botao-link" onClick={onVoltarLogin}>
              Voltar para o login
            </button>
          </>
        ) : (
          <form onSubmit={enviar} noValidate>
            <p className="login-ajuda">Escolha a nova senha e confirme.</p>
            <CampoSenha
              id="nova-senha"
              label="Nova senha"
              value={senha}
              onChange={setSenha}
              erro={erros.senha}
              autoComplete="new-password"
            />
            <CampoSenha
              id="confirmar-senha"
              label="Confirmar senha"
              value={confirmacao}
              onChange={setConfirmacao}
              erro={erros.confirmacao}
              autoComplete="new-password"
            />
            {erro ? <p className="alerta-erro" role="alert">{erro}</p> : null}
            <button type="submit" className="botao botao-primario botao-bloco" disabled={carregando}>
              {carregando ? 'Salvando...' : 'Salvar nova senha'}
            </button>
            <button type="button" className="botao-link" onClick={onVoltarLogin}>
              Voltar para o login
            </button>
          </form>
        )}
        <LegalFooter preview={preview} />
      </section>
    </div>
  )
}

export default RedefinirSenhaPage
