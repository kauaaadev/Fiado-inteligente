import { dataLocalDeHorario, formatarData, formatarDataPagamento, formatarMoeda } from './format.js'
import { normalizarDivida, saldoAberto, valorRecebido } from './dividas.js'

function dataDeCalendario(valor) {
  if (!valor) return null
  const local = dataLocalDeHorario(valor)
  if (local) return local
  if (valor instanceof Date) {
    return Number.isNaN(valor.getTime()) ? null : new Date(valor.getFullYear(), valor.getMonth(), valor.getDate())
  }
  const texto = String(valor)
  const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
  const br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  if (br) return new Date(Number(br[3]), Number(br[2]) - 1, Number(br[1]))
  return null
}

function csvEscape(valor) {
  const texto = String(valor ?? '')
  if (/[",\n;]/.test(texto)) return `"${texto.replace(/"/g, '""')}"`
  return texto
}

export function montarCsvDividas(dividas) {
  const linhas = [
    ['Cliente', 'Produto', 'Valor', 'Valor pago', 'Saldo', 'Status', 'Data', 'Pago em', 'WhatsApp', 'Observacao'],
  ]

  for (const item of (dividas || []).map(normalizarDivida)) {
    linhas.push([
      item.nome,
      item.produto,
      formatarMoeda(item.valor),
      formatarMoeda(item.valor_pago),
      formatarMoeda(saldoAberto(item)),
      item.status,
      formatarData(item.data),
      item.pago_em ? formatarDataPagamento(item.pago_em) : '',
      item.telefone || '',
      item.observacao || '',
    ])
  }

  return linhas.map((linha) => linha.map(csvEscape).join(';')).join('\n')
}

export function baixarCsvDividas(dividas, nomeArquivo = 'fiado-inteligente-relatorio.csv') {
  const csv = `\uFEFF${montarCsvDividas(dividas)}`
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

export function resumoMensal(dividas, agora = new Date()) {
  const mes = agora.getMonth()
  const ano = agora.getFullYear()
  let recebidoMes = 0
  let abertoMes = 0

  for (const item of (dividas || []).map(normalizarDivida)) {
    const data = dataDeCalendario(item.pago_em) || dataDeCalendario(item.created_at) || dataDeCalendario(item.data)
    const noMes = Boolean(data) && data.getMonth() === mes && data.getFullYear() === ano
    if (noMes) recebidoMes += valorRecebido(item)
    abertoMes += saldoAberto(item)
  }

  return { recebidoMes, abertoMes }
}

export function dividaAtrasada(divida, dias = 30, agora = new Date()) {
  const item = normalizarDivida(divida)
  if (saldoAberto(item) <= 0) return false

  if (item.vencimento) {
    const vencimento = dataDeCalendario(item.vencimento)
    if (!vencimento) return false
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
    return hoje.getTime() > vencimento.getTime()
  }

  const data = new Date(item.created_at || item.data)
  if (Number.isNaN(data.getTime())) return false
  const diff = agora.getTime() - data.getTime()
  return diff > dias * 24 * 60 * 60 * 1000
}

export function resumoFinanceiroVip(dividas, pagamentos, agora = new Date()) {
  const lista = (dividas || []).map(normalizarDivida)
  let totalReceber = 0
  let totalVencido = 0

  for (const item of lista) {
    const saldo = saldoAberto(item)
    totalReceber += saldo
    if (saldo > 0 && dividaAtrasada(item, 30, agora)) totalVencido += saldo
  }

  const mes = agora.getMonth()
  const ano = agora.getFullYear()
  let recebidoMes = 0

  if (Array.isArray(pagamentos) && pagamentos.length > 0) {
    for (const pagamento of pagamentos) {
      const data = dataDeCalendario(pagamento.pago_em)
      if (data && data.getMonth() === mes && data.getFullYear() === ano) {
        recebidoMes += Number(pagamento.valor) || 0
      }
    }
  } else {
    recebidoMes = resumoMensal(lista, agora).recebidoMes
  }

  return { totalReceber, totalVencido, recebidoMes }
}

export function linhaDoTempo(dividas, pagamentos) {
  const porId = new Map((dividas || []).map((item) => [String(item.id), normalizarDivida(item)]))

  if (Array.isArray(pagamentos) && pagamentos.length > 0) {
    return pagamentos
      .map((pagamento) => {
        const divida = porId.get(String(pagamento.divida_id))
        return {
          id: pagamento.id,
          nome: divida?.nome || 'Cliente',
          produto: divida?.produto || 'dívida',
          valor: Number(pagamento.valor) || 0,
          pago_em: pagamento.pago_em || pagamento.created_at,
        }
      })
      .sort((a, b) => new Date(b.pago_em || 0) - new Date(a.pago_em || 0))
  }

  return (dividas || [])
    .map(normalizarDivida)
    .filter((item) => item.valor_pago > 0 || item.status === 'pago')
    .map((item) => ({
      id: item.id,
      nome: item.nome,
      produto: item.produto,
      valor: item.valor_pago,
      pago_em: item.pago_em || item.data,
    }))
    .sort((a, b) => new Date(b.pago_em || 0) - new Date(a.pago_em || 0))
}
