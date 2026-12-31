import { formatarData, formatarDataPagamento, formatarMoeda, formatarTelefone } from '../../utils/format.js'
import {
  percentualPago,
  rotuloStatus,
  saldoAberto,
  STATUS,
} from '../../utils/dividas.js'

function DividaCard({
  divida,
  onAbater,
  onQuitar,
  onEditar,
  onReabrir,
  onExcluir,
  onCobrar,
  permiteParcial = true,
  atrasada = false,
}) {
  const saldo = saldoAberto(divida)
  const progresso = percentualPago(divida)
  const paga = divida.status === STATUS.PAGO

  return (
    <article className={`divida-card status-${divida.status} ${atrasada ? 'atrasada' : ''}`}>
      <div className="divida-topo">
        <div>
          <h3>{divida.nome}</h3>
          <p>{divida.produto}</p>
        </div>
        <div className="selos-divida">
          {atrasada ? <span className="selo selo-atraso">Atrasada</span> : null}
          <span className={`selo selo-${divida.status}`}>{rotuloStatus(divida.status)}</span>
        </div>
      </div>

      <div className="divida-valores">
        <div>
          <small>Valor da compra</small>
          <strong>{formatarMoeda(divida.valor)}</strong>
        </div>
        <div>
          <small>{paga ? 'Recebido' : 'Saldo em aberto'}</small>
          <strong>{formatarMoeda(paga ? divida.valor : saldo)}</strong>
        </div>
        <div>
          <small>Data</small>
          <strong>{formatarData(divida.data)}</strong>
        </div>
      </div>

      {divida.status === STATUS.PARCIAL ? (
        <div className="progresso">
          <div className="progresso-trilho">
            <div className="progresso-barra" style={{ width: `${progresso}%` }} />
          </div>
          <span>
            {progresso}% pago · já recebeu {formatarMoeda(divida.valor_pago)}
          </span>
        </div>
      ) : null}

      {divida.observacao ? <p className="divida-obs">{divida.observacao}</p> : null}
      {divida.telefone ? <p className="divida-tel">WhatsApp: {formatarTelefone(divida.telefone)}</p> : null}
      {divida.vencimento ? <p className="divida-tel">Vencimento: {formatarData(divida.vencimento)}</p> : null}
      {paga && divida.pago_em ? <p className="divida-tel">Quitada em {formatarDataPagamento(divida.pago_em)}</p> : null}

      <div className="divida-acoes">
        {!paga ? (
          <>
            <button type="button" className="botao botao-whatsapp" onClick={() => onCobrar(divida)}>
              Cobrar no WhatsApp
            </button>
            {permiteParcial ? (
              <button type="button" className="botao botao-secundario" onClick={() => onAbater(divida)}>
                Abater valor
              </button>
            ) : (
              <button type="button" className="botao botao-secundario" onClick={() => onAbater(divida)}>
                Abater valor (VIP)
              </button>
            )}
            <button type="button" className="botao botao-primario" onClick={() => onQuitar(divida)}>
              Quitar / Já pagou
            </button>
          </>
        ) : (
          <button type="button" className="botao botao-secundario" onClick={() => onReabrir(divida)}>
            Reabrir dívida
          </button>
        )}
        <button type="button" className="botao botao-fantasma" onClick={() => onEditar(divida)}>
          Editar
        </button>
        <button type="button" className="botao botao-fantasma perigo" onClick={() => onExcluir(divida)}>
          Excluir
        </button>
      </div>
    </article>
  )
}

export default DividaCard
