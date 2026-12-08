import { useState } from 'react'
import './App.css'

function App() {
  const [nome, setNome] = useState('')
  const [produto, setProduto] = useState('')
  const [valor, setValor] = useState('')
  const [dividas, setDividas] = useState(() => {
    try {
      const salvo = localStorage.getItem('fiado')
      return salvo ? JSON.parse(salvo) : []
    } catch {
      return []
    }
  })

  function cadastrar() {
    if (!nome || !produto || !valor) return alert('Bem vindo, ao fiado inteligente!')
    
    const nova = { nome, produto, valor: Number(valor), data: new Date().toLocaleDateString() }
    const novaLista = [...dividas, nova]
    setDividas(novaLista)
    localStorage.setItem('fiado', JSON.stringify(novaLista))
    setNome(''); setProduto(''); setValor('')
  }

  function pagar(indexParaApagar) {
    const novaLista = dividas.filter((_, i) => i !== indexParaApagar)
    setDividas(novaLista)
    localStorage.setItem('fiado', JSON.stringify(novaLista))
  }

  return (
    <div className="container">
      <h1>💰 Fiado Inteligente</h1>
      <p>Controle de fiado da sua loja</p>

      <input placeholder="Nome do cliente" value={nome} onChange={e => setNome(e.target.value)} />
      <input placeholder="O que comprou?" value={produto} onChange={e => setProduto(e.target.value)} />
      <input type="number" placeholder="Valor R$" value={valor} onChange={e => setValor(e.target.value)} />
      
      <button onClick={cadastrar}>Cadastrar Dívida</button>

      <h2>Devedores: {dividas.length}</h2>
      {dividas.map((d, i) => (
        <div key={i} className="card">
          <b>{d.nome}</b> - {d.produto} - <b>R$ {d.valor}</b> <br/>
          <small>{d.data}</small> <br/>
          <button onClick={() => pagar(i)} style={{background: '#ef4444', marginTop: '8px', padding: '8px 12px', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer'}}>Já Pagou / Apagar</button>
        </div>
      ))}
    </div>
  )
}

export default App