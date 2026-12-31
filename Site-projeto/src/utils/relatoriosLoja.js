import { dataLocalDeHorario, formatarData, formatarDataPagamento, formatarMoeda } from './format.js'
import { normalizarDivida, saldoAberto, valorRecebido } from './dividas.js'

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export function lerDataRelatorio(valor) {
  if (!valor) return null
  if (valor instanceof Date) return Number.isNaN(valor.getTime()) ? null : valor
  const texto = String(valor)
  const local = dataLocalDeHorario(texto)
  if (local) return local
  const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
  const br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  if (br) return new Date(Number(br[3]), Number(br[2]) - 1, Number(br[1]))
  const data = new Date(texto)
  return Number.isNaN(data.getTime()) ? null : data
}

export function dataDaDivida(divida) {
  return lerDataRelatorio(divida?.data) || lerDataRelatorio(divida?.created_at)
}

function inicioDoDia(data) {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate())
}

function fimDoDia(data) {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate(), 23, 59, 59, 999)
}

export function intervaloDoPeriodo(periodo, agora = new Date(), personalizado = {}) {
  const hoje = inicioDoDia(agora)
  if (periodo === 'mes') {
    return { inicio: new Date(hoje.getFullYear(), hoje.getMonth(), 1), fim: fimDoDia(hoje) }
  }
  if (periodo === 'mes_passado') {
    const inicio = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1)
    const fim = new Date(hoje.getFullYear(), hoje.getMonth(), 0, 23, 59, 59, 999)
    return { inicio, fim }
  }
  if (periodo === '3' || periodo === '6' || periodo === '12') {
    const meses = Number(periodo)
    const inicio = new Date(hoje.getFullYear(), hoje.getMonth() - (meses - 1), 1)
    return { inicio, fim: fimDoDia(hoje) }
  }
  const inicio = lerDataRelatorio(personalizado.inicio) || new Date(hoje.getFullYear(), hoje.getMonth(), 1)
  const fimBase = lerDataRelatorio(personalizado.fim) || hoje
  return { inicio: inicioDoDia(inicio), fim: fimDoDia(fimBase) }
}

function dentro(data, intervalo) {
  if (!data) return false
  return data.getTime() >= intervalo.inicio.getTime() && data.getTime() <= intervalo.fim.getTime()
}

export function montarRelatorio(dividas, intervalo, agora = new Date()) {
  const lista = (dividas || []).map(normalizarDivida)
  const noPeriodo = lista.filter((item) => dentro(dataDaDivida(item), intervalo))

  let vendido = 0
  let recebidoComData = 0
  let recebidoSemData = 0
  const produtos = new Map()
  const clientes = new Map()

  for (const item of lista) {
    const recebido = valorRecebido(item)
    if (recebido > 0 && !item.pago_em) recebidoSemData += recebido
    if (item.pago_em && dentro(lerDataRelatorio(item.pago_em), intervalo)) {
      recebidoComData += recebido
    }
  }

  for (const item of noPeriodo) {
    vendido += item.valor
    const produto = String(item.produto || 'Sem descrição').trim() || 'Sem descrição'
    const atualProduto = produtos.get(produto) || { produto, quantidade: 0, vendido: 0 }
    atualProduto.quantidade += 1
    atualProduto.vendido += item.valor
    produtos.set(produto, atualProduto)

    const chave = item.cliente_id ? `id:${item.cliente_id}` : `nome:${item.nome}`
    const atualCliente = clientes.get(chave) || {
      nome: item.nome || 'Cliente',
      saldo: 0,
      dividaMaisAntiga: null,
      diasAtraso: 0,
    }
    const saldo = saldoAberto(item)
    atualCliente.saldo += saldo
    if (saldo > 0) {
      const data = dataDaDivida(item)
      if (data && (!atualCliente.dividaMaisAntiga || data < atualCliente.dividaMaisAntiga)) {
        atualCliente.dividaMaisAntiga = data
        atualCliente.diasAtraso = Math.max(0, Math.floor((agora.getTime() - data.getTime()) / 86400000))
      }
    }
    clientes.set(chave, atualCliente)
  }

  const rankingSaldo = [...clientes.values()]
    .filter((item) => item.saldo > 0)
    .sort((a, b) => b.saldo - a.saldo || a.nome.localeCompare(b.nome, 'pt-BR'))
    .slice(0, 8)

  const rankingAtraso = [...clientes.values()]
    .filter((item) => item.saldo > 0 && item.dividaMaisAntiga)
    .sort((a, b) => b.diasAtraso - a.diasAtraso || b.saldo - a.saldo)
    .slice(0, 8)

  const produtosMaisVendidos = [...produtos.values()]
    .sort((a, b) => b.vendido - a.vendido || b.quantidade - a.quantidade)
    .slice(0, 8)

  return {
    vendido,
    recebidoComData,
    recebidoSemData,
    quantidadeDividas: noPeriodo.length,
    rankingSaldo,
    rankingAtraso,
    produtosMaisVendidos,
    dividasDoPeriodo: noPeriodo,
  }
}

export function serieUltimosMeses(dividas, meses = 6, agora = new Date()) {
  const lista = (dividas || []).map(normalizarDivida)
  const serie = []
  for (let indice = meses - 1; indice >= 0; indice -= 1) {
    const inicio = new Date(agora.getFullYear(), agora.getMonth() - indice, 1)
    const fim = new Date(agora.getFullYear(), agora.getMonth() - indice + 1, 0, 23, 59, 59, 999)
    let vendido = 0
    let recebido = 0
    for (const item of lista) {
      if (dentro(dataDaDivida(item), { inicio, fim })) vendido += item.valor
      if (item.pago_em && dentro(lerDataRelatorio(item.pago_em), { inicio, fim })) {
        recebido += valorRecebido(item)
      }
    }
    serie.push({
      chave: `${inicio.getFullYear()}-${inicio.getMonth()}`,
      rotulo: `${MESES[inicio.getMonth()]}/${String(inicio.getFullYear()).slice(2)}`,
      vendido,
      recebido,
    })
  }
  return serie
}

export function celulaCsvSegura(valor) {
  let texto = String(valor ?? '')
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`
  if (/[",\n;]/.test(texto)) return `"${texto.replace(/"/g, '""')}"`
  return texto
}

export function montarCsvRelatorio(relatorio) {
  const linhas = [
    ['Cliente', 'Produto', 'Valor', 'Abatido', 'Saldo', 'Data da dívida', 'Recebido em'],
  ]
  for (const item of relatorio.dividasDoPeriodo || []) {
    linhas.push([
      item.nome,
      item.produto,
      formatarMoeda(item.valor),
      formatarMoeda(valorRecebido(item)),
      formatarMoeda(saldoAberto(item)),
      formatarData(item.data),
      item.pago_em ? formatarDataPagamento(item.pago_em) : valorRecebido(item) > 0 ? 'Sem data de recebimento' : '',
    ])
  }
  if (relatorio.recebidoSemData > 0) {
    linhas.push([])
    linhas.push([
      'Recebido em partes',
      'Não entram no gráfico mensal porque o pagamento parcial não grava pago_em',
      '',
      formatarMoeda(relatorio.recebidoSemData),
      '',
      '',
      '',
    ])
  }
  return linhas.map((linha) => linha.map(celulaCsvSegura).join(';')).join('\n')
}

export function baixarCsvRelatorio(relatorio, nomeArquivo = 'fiado-relatorio-loja-pro.csv') {
  const csv = `\uFEFF${montarCsvRelatorio(relatorio)}`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nomeArquivo
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
