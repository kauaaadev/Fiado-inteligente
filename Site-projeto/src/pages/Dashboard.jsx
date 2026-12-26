import Header from '../components/Header.jsx'
import DebtForm from '../components/DebtForm.jsx'
import DebtCard from '../components/DebtCard.jsx'

function Dashboard({
  user,
  nome,
  produto,
  valor,
  dividas,
  onSair,
  onNomeChange,
  onProdutoChange,
  onValorChange,
  onCadastrar,
  onPagar,
}) {
  const total = dividas.reduce((soma, divida) => soma + Number(divida.valor), 0)

  return (
    <div className="container">
      <Header email={user.email} onSair={onSair} />
      <DebtForm
        nome={nome}
        produto={produto}
        valor={valor}
        onNomeChange={onNomeChange}
        onProdutoChange={onProdutoChange}
        onValorChange={onValorChange}
        onCadastrar={onCadastrar}
      />
      <h2>Devedores: {dividas.length} | Total: R$ {total}</h2>
      {dividas.map((divida) => (
        <DebtCard key={divida.id} divida={divida} onPagar={onPagar} />
      ))}
    </div>
  )
}

export default Dashboard
