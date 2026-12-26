import { useState } from 'react'
import Campo from '../ui/Campo.jsx'
import ThemeToggle from '../ui/ThemeToggle.jsx'
import { temErros, validarEmail, validarSenha } from '../../utils/validacao.js'

function Login({ onEntrar, onCadastrar, carregando, erro, aviso }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [modo, setModo] = useState('entrar')
  const [erros, setErros] = useState({})

  async function enviar(event) {
    event.preventDefault()
    const proximos = {
      email: validarEmail(email),
      senha: validarSenha(senha),
    }
    setErros(proximos)
    if (temErros(proximos)) return

    if (modo === 'entrar') await onEntrar(email, senha)
    else await onCadastrar(email, senha)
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
        <h1>Controle quem deve, quanto falta e quem já pagou.</h1>
        <p>
          Cadastre clientes, registre compras fiado, abata valores e cobre pelo WhatsApp
          sem perder o histórico da loja.
        </p>
        <ul className="login-lista">
          <li>Resumo do que está em aberto e do que já entrou</li>
          <li>Pagamento parcial com saldo restante</li>
          <li>Cobrança educada direto no WhatsApp</li>
        </ul>
      </section>

      <section className="login-cartao">
        <div className="login-tema">
          <ThemeToggle />
        </div>
        <h2>{modo === 'entrar' ? 'Entrar na loja' : 'Criar conta'}</h2>
        <p className="login-ajuda">
          {modo === 'entrar'
            ? 'Use o e-mail e a senha cadastrados.'
            : 'Crie sua conta para começar a anotar o fiado.'}
        </p>

        <form onSubmit={enviar} noValidate>
          <Campo id="email" label="E-mail" erro={erros.email}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Campo>
          <Campo id="senha" label="Senha" erro={erros.senha} dica="Mínimo de 6 caracteres.">
            <input
              id="senha"
              type="password"
              autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
              placeholder="Sua senha"
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
            />
          </Campo>

          {erro ? <p className="alerta-erro">{erro}</p> : null}
          {aviso ? <p className="alerta-ok">{aviso}</p> : null}

          <button type="submit" className="botao botao-primario botao-bloco" disabled={carregando}>
            {carregando ? 'Aguarde...' : modo === 'entrar' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>

        <button
          type="button"
          className="botao-link"
          onClick={() => {
            setModo(modo === 'entrar' ? 'cadastrar' : 'entrar')
            setErros({})
          }}
        >
          {modo === 'entrar' ? 'Ainda não tem conta? Criar agora' : 'Já tenho conta. Entrar'}
        </button>
      </section>
    </div>
  )
}

export default Login
