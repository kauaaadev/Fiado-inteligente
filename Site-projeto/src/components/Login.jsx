function Login({ email, senha, onEmailChange, onSenhaChange, onEntrar, onCadastrarConta }) {
  return (
    <div className="container">
      <h1>💰 Fiado Inteligente</h1>
      <p>Faça login pra ver suas dívidas</p>
      <input placeholder="Seu email" value={email} onChange={onEmailChange} />
      <input type="password" placeholder="Sua senha" value={senha} onChange={onSenhaChange} />
      <button onClick={onEntrar}>Entrar</button>
      <button onClick={onCadastrarConta} style={{ background: '#3b82f6', marginTop: '8px' }}>Criar Conta Nova</button>
    </div>
  )
}

export default Login
