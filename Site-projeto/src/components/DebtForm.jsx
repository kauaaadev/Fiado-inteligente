function DebtForm({ nome, produto, valor, onNomeChange, onProdutoChange, onValorChange, onCadastrar }) {
  return (
    <>
      <input placeholder="Nome do cliente" value={nome} onChange={onNomeChange} />
      <input placeholder="O que comprou?" value={produto} onChange={onProdutoChange} />
      <input type="number" placeholder="Valor R$" value={valor} onChange={onValorChange} />
      <button onClick={onCadastrar}>Cadastrar Dívida</button>
    </>
  )
}

export default DebtForm
