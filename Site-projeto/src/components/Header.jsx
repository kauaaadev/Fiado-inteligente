function Header({ email, onSair }) {
  return (
    <>
      <h1>💰 Fiado Inteligente</h1>
      <p>Logado como: {email}</p>
      <button onClick={onSair} style={{ background: '#6b7280' }}>Sair</button>
      <hr />
    </>
  )
}

export default Header
