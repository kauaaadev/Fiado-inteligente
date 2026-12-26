import { useState, useEffect } from 'react'
import { supabase } from './services/supabase.js'
import './App.css'
import Login from './components/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'

function App() {
  const [user, setUser] = useState(null)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState('')
  const [produto, setProduto] = useState('')
  const [valor, setValor] = useState('')
  const [dividas, setDividas] = useState([])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (user) buscarDividas()
  }, [user])

  async function buscarDividas() {
    const { data } = await supabase
      .from('dividas')
      .select('*')
      .eq('user_id', user.id)
      .order('id', { ascending: false })
    setDividas(data || [])
  }

  async function cadastrarConta() {
    const { error } = await supabase.auth.signUp({ email, password: senha })
    if (error) alert(error.message)
    else alert('Conta criada! Agora clica em Entrar')
  }

  async function entrar() {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
    if (error) alert(error.message)
  }

  async function sair() {
    await supabase.auth.signOut()
    setDividas([])
  }

  async function cadastrar() {
    if (!nome || !produto || !valor) return alert('Preenche tudo!')
    const { error } = await supabase.from('dividas').insert({ nome, produto, valor: Number(valor), data: new Date().toLocaleDateString(), user_id: user.id })
    if (error) alert(error.message)
    else { setNome(''); setProduto(''); setValor(''); buscarDividas() }
  }

  async function pagar(id) {
    await supabase.from('dividas').delete().eq('id', id).eq('user_id', user.id)
    buscarDividas()
  }

  if (!user) {
    return (
      <Login
        email={email}
        senha={senha}
        onEmailChange={e => setEmail(e.target.value)}
        onSenhaChange={e => setSenha(e.target.value)}
        onEntrar={entrar}
        onCadastrarConta={cadastrarConta}
      />
    )
  }

  return (
    <Dashboard
      user={user}
      nome={nome}
      produto={produto}
      valor={valor}
      dividas={dividas}
      onSair={sair}
      onNomeChange={e => setNome(e.target.value)}
      onProdutoChange={e => setProduto(e.target.value)}
      onValorChange={e => setValor(e.target.value)}
      onCadastrar={cadastrar}
      onPagar={pagar}
    />
  )
}

export default App
