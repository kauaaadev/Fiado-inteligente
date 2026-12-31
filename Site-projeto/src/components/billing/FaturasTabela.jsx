import { formatarData, formatarMoeda } from '../../utils/format.js'
import { obterPlano } from '../../utils/planos.js'

function statusFatura(status) {
  if (status === 'pendente') return 'Pendente'
  if (status === 'falhou') return 'Falhou'
  if (status === 'estornada') return 'Estornada'
  return 'Paga'
}

function FaturasTabela({ faturas, onRecibo }) {
  if (!faturas.length) {
    return (
      <div className="estado-vazio estado-vazio-compacto">
        <h3>Nenhuma fatura ainda</h3>
        <p>Quando houver cobrança do plano, o histórico aparece aqui com data, valor e recibo.</p>
      </div>
    )
  }

  return (
    <>
    <div className="faturas-cards">
      {faturas.map((fatura) => (
        <article key={fatura.id} className="fatura-card">
          <div>
            <strong>{obterPlano(fatura.plano).nome}</strong>
            <p>{formatarData(fatura.emitida_em)}</p>
          </div>
          <div>
            <strong>{formatarMoeda(fatura.valor)}</strong>
            <span className={`selo ${fatura.status === 'paga' ? 'selo-pago' : 'selo-aberto'}`}>
              {statusFatura(fatura.status)}
            </span>
          </div>
          <button type="button" className="botao botao-secundario" onClick={() => onRecibo(fatura)}>
            Ver recibo
          </button>
        </article>
      ))}
    </div>
    <div className="tabela-wrap">
      <table className="tabela-faturas">
        <thead>
          <tr>
            <th>Data</th>
            <th>Plano</th>
            <th>Valor</th>
            <th>Status</th>
            <th>Recibo</th>
          </tr>
        </thead>
        <tbody>
          {faturas.map((fatura) => (
            <tr key={fatura.id}>
              <td>{formatarData(fatura.emitida_em)}</td>
              <td>{obterPlano(fatura.plano).nome}</td>
              <td>{formatarMoeda(fatura.valor)}</td>
              <td>
                <span className={`selo ${fatura.status === 'paga' ? 'selo-pago' : 'selo-aberto'}`}>
                  {statusFatura(fatura.status)}
                </span>
              </td>
              <td>
                <button type="button" className="botao botao-fantasma" onClick={() => onRecibo(fatura)}>
                  Ver recibo
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  )
}

export default FaturasTabela
