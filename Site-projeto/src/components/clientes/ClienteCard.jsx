import { formatarMoeda, formatarTelefone } from '../../utils/format.js'

function ClienteCard({ cliente, onEditar, onCobrar, onExcluir, onExtrato }) {
  const deve = cliente.saldoAberto > 0

  return (
    <article className={`cliente-card ${deve ? 'devendo' : ''}`}>
      <div className="divida-topo">
        <div>
          <h3>{cliente.nome}</h3>
          <p>{cliente.telefone ? formatarTelefone(cliente.telefone) : 'WhatsApp ainda não cadastrado'}</p>
        </div>
        <span className={`selo ${deve ? 'selo-aberto' : 'selo-pago'}`}>
          {deve ? 'Devendo' : 'Em dia'}
        </span>
      </div>
      <div className="divida-valores">
        <div>
          <small>Saldo em aberto</small>
          <strong>{formatarMoeda(cliente.saldoAberto)}</strong>
        </div>
        <div>
          <small>Dívidas</small>
          <strong>{cliente.quantidadeDividas}</strong>
        </div>
        <div>
          <small>Em aberto</small>
          <strong>{cliente.quantidadeAbertas}</strong>
        </div>
      </div>
      {cliente.observacao ? <p className="divida-obs">{cliente.observacao}</p> : null}
      <div className="divida-acoes">
        {deve ? (
          <button type="button" className="botao botao-whatsapp" onClick={() => onCobrar(cliente)}>
            Cobrar no WhatsApp
          </button>
        ) : null}
        {onExtrato ? (
          <button type="button" className="botao botao-secundario" onClick={() => onExtrato(cliente)}>
            Extrato no WhatsApp
          </button>
        ) : null}
        <button type="button" className="botao botao-secundario" onClick={() => onEditar(cliente)}>
          {cliente.origem === 'cadastro' ? 'Editar' : 'Completar cadastro'}
        </button>
        <button type="button" className="botao botao-fantasma perigo" onClick={() => onExcluir(cliente)}>
          Excluir
        </button>
      </div>
    </article>
  )
}

export default ClienteCard
