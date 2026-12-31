import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatarData, formatarMoeda } from '../utils/format.js'
import { lojaProAtivo } from '../utils/lojaPro.js'
import {
  baixarCsvRelatorio,
  intervaloDoPeriodo,
  montarRelatorio,
  serieUltimosMeses,
} from '../utils/relatoriosLoja.js'
import { comPreview } from '../utils/rotas.js'
import '../styles/relatorios.css'

const PERIODOS = [
  { id: 'mes', rotulo: 'Este mês' },
  { id: 'mes_passado', rotulo: 'Mês passado' },
  { id: '3', rotulo: '3 meses' },
  { id: '6', rotulo: '6 meses' },
  { id: '12', rotulo: '12 meses' },
  { id: 'personalizado', rotulo: 'Personalizado' },
]

function GraficoMeses({ serie }) {
  const maior = Math.max(1, ...serie.flatMap((item) => [item.vendido, item.recebido]))
  return (
    <div className="grafico-meses" role="img" aria-label="Vendido no fiado e recebido nos últimos 6 meses">
      {serie.map((item) => (
        <div key={item.chave} className="grafico-coluna">
          <div className="grafico-barras">
            <span
              className="grafico-barra vendido"
              style={{ height: `${Math.max(4, (item.vendido / maior) * 100)}%` }}
              title={`Vendido ${formatarMoeda(item.vendido)}`}
            />
            <span
              className="grafico-barra recebido"
              style={{ height: `${Math.max(4, (item.recebido / maior) * 100)}%` }}
              title={`Recebido ${formatarMoeda(item.recebido)}`}
            />
          </div>
          <small>{item.rotulo}</small>
        </div>
      ))}
    </div>
  )
}

function RelatoriosPage({ fiado, billing, preview }) {
  const liberado = lojaProAtivo(billing.assinatura)
  const [periodo, setPeriodo] = useState('mes')
  const [inicio, setInicio] = useState('')
  const [fim, setFim] = useState('')

  const intervalo = useMemo(
    () => intervaloDoPeriodo(periodo, new Date(), { inicio, fim }),
    [periodo, inicio, fim],
  )
  const relatorio = useMemo(
    () => (liberado ? montarRelatorio(fiado.dividas, intervalo) : null),
    [liberado, fiado.dividas, intervalo],
  )
  const serie = useMemo(
    () => (liberado ? serieUltimosMeses(fiado.dividas, 6) : []),
    [liberado, fiado.dividas],
  )

  if (!liberado) {
    return (
      <section className="relatorio-bloqueado">
        <p className="plano-selo">Loja Pro</p>
        <h1>Relatórios da loja</h1>
        <p>
          A página de relatórios é exclusiva do Loja Pro ativo ou em teste válido.
          Os números da loja não aparecem neste plano.
        </p>
        <div className="relatorio-previa" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <Link className="botao botao-primario" to={comPreview('/pagamentos', preview)}>
          Conhecer o Loja Pro
        </Link>
      </section>
    )
  }

  return (
    <div className="relatorio-pagina">
      <div className="secao-topo">
        <div>
          <h1>Relatórios</h1>
          <p>Vendas no fiado, recebimentos, clientes e produtos do período escolhido.</p>
        </div>
        <div className="relatorio-acoes">
          <button type="button" className="botao botao-secundario" onClick={() => baixarCsvRelatorio(relatorio)}>
            Exportar CSV
          </button>
          <button type="button" className="botao botao-primario" onClick={() => window.print()}>
            Imprimir ou salvar PDF
          </button>
        </div>
      </div>

      <section className="relatorio-filtros" aria-label="Período do relatório">
        {PERIODOS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`pill ${periodo === item.id ? 'ativa' : ''}`}
            onClick={() => setPeriodo(item.id)}
          >
            {item.rotulo}
          </button>
        ))}
      </section>

      {periodo === 'personalizado' ? (
        <div className="form-duplo relatorio-datas">
          <label className="campo">
            <span className="campo-label">Início</span>
            <input type="date" value={inicio} onChange={(event) => setInicio(event.target.value)} />
          </label>
          <label className="campo">
            <span className="campo-label">Fim</span>
            <input type="date" value={fim} onChange={(event) => setFim(event.target.value)} />
          </label>
        </div>
      ) : null}

      <p className="relatorio-nota">
        As vendas entram no mês em que a dívida foi feita. O que você recebeu entra no mês em que a dívida foi quitada.
        Pagamento parcial sem a data da quitação aparece no total, mas não entra no gráfico do mês.
        {relatorio.recebidoSemData > 0
          ? ` Há ${formatarMoeda(relatorio.recebidoSemData)} recebidos em partes, ainda sem a data da quitação.`
          : ' Neste momento não há pagamento parcial sem data.'}
      </p>

      <section className="kpis relatorio-kpis">
        <article className="kpi">
          <span>Vendido no período</span>
          <strong>{formatarMoeda(relatorio.vendido)}</strong>
          <small>{relatorio.quantidadeDividas} dívidas pela data da venda</small>
        </article>
        <article className="kpi">
          <span>Recebido com data</span>
          <strong>{formatarMoeda(relatorio.recebidoComData)}</strong>
          <small>Somente quitações com data de recebimento</small>
        </article>
        <article className="kpi">
          <span>Recebido em partes</span>
          <strong>{formatarMoeda(relatorio.recebidoSemData)}</strong>
          <small>Pagamento parcial ainda sem a data da quitação</small>
        </article>
      </section>

      <section className="relatorio-bloco">
        <h2>Últimos 6 meses</h2>
        <p className="relatorio-legenda">
          <span className="legenda-vendido">Vendido no fiado</span>
          <span className="legenda-recebido">Recebido com data</span>
        </p>
        <GraficoMeses serie={serie} />
      </section>

      <div className="relatorio-duas">
        <section className="relatorio-bloco">
          <h2>Quem mais deve</h2>
          {relatorio.rankingSaldo.length === 0 ? (
            <p>Nenhum saldo em aberto nas dívidas deste período.</p>
          ) : (
            <ol>
              {relatorio.rankingSaldo.map((item) => (
                <li key={item.nome}>
                  <span>{item.nome}</span>
                  <strong>{formatarMoeda(item.saldo)}</strong>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="relatorio-bloco">
          <h2>Mais atrasados</h2>
          <p className="relatorio-ajuda">O atraso conta a partir da data da dívida ainda em aberto.</p>
          {relatorio.rankingAtraso.length === 0 ? (
            <p>Nenhuma dívida em aberto neste período.</p>
          ) : (
            <ol>
              {relatorio.rankingAtraso.map((item) => (
                <li key={item.nome}>
                  <span>
                    {item.nome}
                    <small> desde {formatarData(item.dividaMaisAntiga)}</small>
                  </span>
                  <strong>{item.diasAtraso} {item.diasAtraso === 1 ? 'dia' : 'dias'}</strong>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="relatorio-bloco">
        <h2>Produtos mais vendidos no fiado</h2>
        {relatorio.produtosMaisVendidos.length === 0 ? (
          <p>Nenhuma venda no fiado neste período.</p>
        ) : (
          <ol>
            {relatorio.produtosMaisVendidos.map((item) => (
              <li key={item.produto}>
                <span>
                  {item.produto}
                  <small> {item.quantidade} {item.quantidade === 1 ? 'lançamento' : 'lançamentos'}</small>
                </span>
                <strong>{formatarMoeda(item.vendido)}</strong>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

export default RelatoriosPage
