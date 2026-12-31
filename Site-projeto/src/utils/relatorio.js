import { formatarData, formatarDataPagamento, formatarMoeda } from './format.js'
import { normalizarDivida, saldoAberto, valorRecebido } from './dividas.js'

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

export function resumoMensal(dividas) {
  const agora = new Date()
  const mes = agora.getMonth()
  const ano = agora.getFullYear()
  let recebidoMes = 0
  let abertoMes = 0

  for (const item of (dividas || []).map(normalizarDivida)) {
    const dataBase = item.pago_em || item.created_at || item.data
    const data = new Date(dataBase)
    const noMes = !Number.isNaN(data.getTime()) && data.getMonth() === mes && data.getFullYear() === ano
    if (noMes) recebidoMes += valorRecebido(item)
    abertoMes += saldoAberto(item)
  }

  return { recebidoMes, abertoMes }
}

export function dividaAtrasada(divida, dias = 30) {
  const item = normalizarDivida(divida)
  if (saldoAberto(item) <= 0) return false
  const data = new Date(item.created_at || item.data)
  if (Number.isNaN(data.getTime())) return false
  const diff = Date.now() - data.getTime()
  return diff > dias * 24 * 60 * 60 * 1000
}

export function linhaDoTempo(dividas) {
  return (dividas || [])
    .map(normalizarDivida)
    .filter((item) => item.valor_pago > 0 || item.status === 'pago')
    .sort((a, b) => new Date(b.pago_em || b.created_at || 0) - new Date(a.pago_em || a.created_at || 0))
}
