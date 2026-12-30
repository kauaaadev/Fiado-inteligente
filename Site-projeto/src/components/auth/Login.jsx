import { useState } from 'react'
import { Link } from 'react-router-dom'
import Campo from '../ui/Campo.jsx'
import ThemeToggle from '../ui/ThemeToggle.jsx'
import LegalFooter from '../layout/LegalFooter.jsx'
import { temErros, validarEmail, validarSenha } from '../../utils/validacao.js'
import { validarNome, validarSobrenome } from '../../utils/saudacao.js'
import { comPreview } from '../../utils/rotas.js'

function Login({ onEntrar, onCadastrar, onRecuperar, carregando, erro, aviso, esperaRecuperacao = 0, modoInicial = 'entrar', preview = false }) {
  const [nome, setNome] = useState('')
  const [sobrenome, setSobrenome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [modo, setModo] = useState(modoInicial)
  const [aceitouTermos, setAceitouTermos] = useState(false)
  const [erros, setErros] = useState({})

  async function enviar(event) {
    event.preventDefault()
    const proximos = {
      email: validarEmail(email),
      senha: validarSenha(senha),
    }
    if (modo === 'cadastrar') {
      proximos.nome = validarNome(nome)
      proximos.sobrenome = validarSobrenome(sobrenome)
      if (!aceitouTermos) {
        proximos.termos = 'Para criar a conta, aceite os Termos de Uso e a Política de Privacidade.'
      }
    }
    if (modo === 'recuperar') {
      setErros({ email: validarEmail(email) })
      if (validarEmail(email)) return
      await onRecuperar(email)
      return
    }
    setErros(proximos)
    if (temErros(proximos)) return

    if (modo === 'entrar') await onEntrar(email, senha)
    else if (modo === 'recuperar') await onRecuperar(email)
    else await onCadastrar(email, senha, nome, sobrenome)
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

      <section id="conteudo-principal" className="login-cartao" tabIndex={-1}>
        <div className="login-tema">
          <ThemeToggle />
        </div>
        <h2>{modo === 'entrar' ? 'Entrar na loja' : modo === 'recuperar' ? 'Esqueci minha senha' : 'Criar conta'}</h2>
        <p className="login-ajuda">
          {modo === 'entrar'
            ? 'Use o e-mail e a senha cadastrados.'
            : modo === 'recuperar'
              ? 'Informe o e-mail da conta. Se ele estiver cadastrado, enviamos um link para criar uma senha nova.'
              : 'Crie sua conta para começar a anotar o fiado.'}
        </p>

        <form onSubmit={enviar} noValidate>
          {modo === 'cadastrar' ? (
            <>
              <Campo id="nome" label="Nome" erro={erros.nome}>
                <input
                  id="nome"
                  type="text"
                  autoComplete="given-name"
                  placeholder="Seu nome"
                  maxLength={80}
                  value={nome}
                  onChange={(event) => setNome(event.target.value)}
                />
              </Campo>
              <Campo id="sobrenome" label="Sobrenome" erro={erros.sobrenome}>
                <input
                  id="sobrenome"
                  type="text"
                  autoComplete="family-name"
                  placeholder="Seu sobrenome"
                  maxLength={80}
                  value={sobrenome}
                  onChange={(event) => setSobrenome(event.target.value)}
                />
              </Campo>
            </>
          ) : null}
          <Campo id="email" label="E-mail" erro={erros.email}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="seu@email.com"
              maxLength={120}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Campo>
          {modo === 'recuperar' ? null : (
            <Campo id="senha" label="Senha" erro={erros.senha} dica="Mínimo de 6 caracteres.">
              <input
                id="senha"
                type="password"
                autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
                placeholder="Sua senha"
                maxLength={72}
                value={senha}
                onChange={(event) => setSenha(event.target.value)}
              />
            </Campo>
          )}

          {modo === 'cadastrar' ? (
            <label className={`consentimento-lgpd ${erros.termos ? 'campo-erro' : ''}`}>
              <input
                type="checkbox"
                checked={aceitouTermos}
                onChange={(event) => setAceitouTermos(event.target.checked)}
              />
              <span>
                Li e concordo com os{' '}
                <Link to={comPreview('/termos', preview)} target="_blank" rel="noopener noreferrer">Termos de Uso</Link> e a{' '}
                <Link to={comPreview('/privacidade', preview)} target="_blank" rel="noopener noreferrer">Política de Privacidade</Link> (LGPD)
              </span>
            </label>
          ) : null}
          {erros.termos ? <small className="campo-mensagem">{erros.termos}</small> : null}

          {erro ? <p className="alerta-erro">{erro}</p> : null}
          {aviso ? <p className="alerta-ok">{aviso}</p> : null}

          <button
            type="submit"
            className="botao botao-primario botao-bloco"
            disabled={carregando || (modo === 'recuperar' && esperaRecuperacao > 0)}
          >
            {carregando
              ? 'Aguarde...'
              : modo === 'recuperar' && esperaRecuperacao > 0
                ? `Aguarde ${esperaRecuperacao}s`
                : modo === 'entrar'
                  ? 'Entrar'
                  : modo === 'recuperar'
                    ? 'Enviar link'
                    : 'Criar conta'}
          </button>
        </form>

        {modo === 'entrar' ? (
          <button
            type="button"
            className="botao-link"
            onClick={() => {
              setModo('recuperar')
              setErros({})
            }}
          >
            Esqueci minha senha
          </button>
        ) : null}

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
        <LegalFooter preview={preview} />
      </section>
    </div>
  )
}

export default Login
