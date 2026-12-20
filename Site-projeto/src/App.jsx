import { useState, useEffect } from 'react'
import { supabase } from './services/supabase.js'
import './App.css'
import DebtCard from'./componets/DebtCard.jsx'
import DebtForm from'./componets/DebtForm.jsx'
import Header from'./components/Header.jsx'
import Login from'./components/Login.jsx'
import Dashbord from'./pages/Dahsbord.jsx'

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
    supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null))
  }, [])

  useEffect(() => {
    if (user) buscarDividas()
  }, [user])

  async function buscarDividas() {
    const { data } = await supabase.from('dividas').select('*').order('id', { ascending: false })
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
    await supabase.from('dividas').delete().eq('id', id)
    buscarDividas()
  }

  if (!user) {
    return (
      <div className="container">
        <h1>💰 Fiado Inteligente</h1>
        <p>Faça login pra ver suas dívidas</p>
        <input placeholder="Seu email" value={email} onChange={e => setEmail(e.target.value)} />
        <input type="password" placeholder="Sua senha" value={senha} onChange={e => setSenha(e.target.value)} />
        <button onClick={entrar}>Entrar</button>
        <button onClick={cadastrarConta} style={{ background: '#3b82f6', marginTop: '8px' }}>Criar Conta Nova</button>
      </div>
    )
  }

  return (
    <div className="container">
      <h1>💰 Fiado Inteligente</h1>
      <p>Logado como: {user.email}</p>
      <button onClick={sair} style={{ background: '#6b7280' }}>Sair</button>
      <hr />
      <input placeholder="Nome do cliente" value={nome} onChange={e => setNome(e.target.value)} />
      <input placeholder="O que comprou?" value={produto} onChange={e => setProduto(e.target.value)} />
      <input type="number" placeholder="Valor R$" value={valor} onChange={e => setValor(e.target.value)} />
      <button onClick={cadastrar}>Cadastrar Dívida</button>
      <h2>Devedores: {dividas.length} | Total: R$ {dividas.reduce((s, d) => s + Number(d.valor), 0)}</h2>
      {dividas.map((d) => (
        <div key={d.id} className="card">
          <b>{d.nome}</b> - {d.produto} - <b>R$ {d.valor}</b><br /><small>{d.data}</small><br />
          <button onClick={() => pagar(d.id)} style={{ background: '#ef4444', marginTop: '8px', padding: '8px' }}>Já Pagou</button>
        </div>
      ))}
    </div>
  )
}

export default App