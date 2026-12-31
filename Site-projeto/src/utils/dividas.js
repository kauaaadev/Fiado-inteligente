import { normalizarTexto } from './format.js'

export const STATUS = {
  ABERTO: 'aberto',
  PARCIAL: 'parcial',
  PAGO: 'pago',
}

export function numeroSeguro(valor) {
  const numero = Number(valor)
  return Number.isFinite(numero) ? numero : 0
}

export function normalizarDivida(registro = {}) {
  const valor = numeroSeguro(registro.valor)
  let valorPago = numeroSeguro(registro.valor_pago)
  let status = registro.status || STATUS.ABERTO

  if (!registro.status) {
    if (valorPago >= valor && valor > 0) status = STATUS.PAGO
    else if (valorPago > 0) status = STATUS.PARCIAL
    else status = STATUS.ABERTO
  }

  if (status === STATUS.PAGO && valorPago <= 0) {
    valorPago = valor
  }

  if (status === STATUS.PAGO) {
    valorPago = Math.max(valorPago, valor)
  }

  return {
    ...registro,
    valor,
    valor_pago: valorPago,
    status,
    observacao: registro.observacao || '',
    telefone: registro.telefone || '',
    cliente_id: registro.cliente_id ?? null,
    pago_em: registro.pago_em || null,
    vencimento: registro.vencimento || '',
  }
}

export function saldoAberto(divida) {
  const item = normalizarDivida(divida)
  if (item.status === STATUS.PAGO) return 0
  return Math.max(0, item.valor - item.valor_pago)
}

export function valorRecebido(divida) {
  const item = normalizarDivida(divida)
  if (item.status === STATUS.PAGO) return item.valor
  return Math.min(item.valor, item.valor_pago)
}

export function percentualPago(divida) {
  const item = normalizarDivida(divida)
  if (item.valor <= 0) return 0
  return Math.min(100, Math.round((valorRecebido(item) / item.valor) * 100))
}

export function chaveCliente(divida) {
  if (divida?.cliente_id) return `id:${divida.cliente_id}`
  return `nome:${normalizarTexto(divida?.nome)}`
}

export function calcularKpis(dividas) {
  const lista = (dividas || []).map(normalizarDivida)
  const clientesDevendo = new Set()

  let totalAberto = 0
  let totalRecebido = 0

  for (const divida of lista) {
    totalAberto += saldoAberto(divida)
    totalRecebido += valorRecebido(divida)
    if (saldoAberto(divida) > 0) {
      clientesDevendo.add(chaveCliente(divida))
    }
  }

  return {
    totalAberto,
    totalRecebido,
    clientesDevendo: clientesDevendo.size,
  }
}

export function contarPorStatus(dividas) {
  const lista = (dividas || []).map(normalizarDivida)
  return {
    aberto: lista.filter((item) => item.status === STATUS.ABERTO).length,
    parcial: lista.filter((item) => item.status === STATUS.PARCIAL).length,
    pago: lista.filter((item) => item.status === STATUS.PAGO).length,
    todas: lista.length,
  }
}

export function filtrarDividas(dividas, { busca, status, ordenacao }) {
  const termo = normalizarTexto(busca)
  let lista = (dividas || []).map(normalizarDivida)

  if (status && status !== 'todas') {
    lista = lista.filter((item) => item.status === status)
  }

  if (termo) {
    lista = lista.filter((item) => {
      const nome = normalizarTexto(item.nome)
      const produto = normalizarTexto(item.produto)
      const observacao = normalizarTexto(item.observacao)
      return nome.includes(termo) || produto.includes(termo) || observacao.includes(termo)
    })
  }

  const copia = [...lista]
  if (ordenacao === 'saldo') {
    copia.sort((a, b) => saldoAberto(b) - saldoAberto(a) || String(b.id).localeCompare(String(a.id)))
  } else if (ordenacao === 'nome') {
    copia.sort((a, b) => normalizarTexto(a.nome).localeCompare(normalizarTexto(b.nome), 'pt-BR'))
  } else {
    copia.sort((a, b) => {
      const dataA = new Date(a.created_at || a.data || 0).getTime()
      const dataB = new Date(b.created_at || b.data || 0).getTime()
      if (dataA !== dataB) return dataB - dataA
      return Number(b.id) - Number(a.id)
    })
  }

  return copia
}

export function statusAposPagamento(valor, valorPago) {
  if (valorPago >= valor && valor > 0) return STATUS.PAGO
  if (valorPago > 0) return STATUS.PARCIAL
  return STATUS.ABERTO
}

export function rotuloStatus(status) {
  if (status === STATUS.PAGO) return 'Paga'
  if (status === STATUS.PARCIAL) return 'Parcial'
  return 'Em aberto'
}
