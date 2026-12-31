import { dataInputParaArmazenar } from '../utils/format.js'
import { STATUS, normalizarDivida, statusAposPagamento } from '../utils/dividas.js'
import { supabase } from './supabase.js'
import { erroDeColunaAusente } from './schema.js'
import { apagarPagamentosDaDivida, registrarLinhaPagamento } from './pagamentos.js'

function exigirCliente() {
  if (!supabase) {
    throw new Error('Não foi possível conectar agora. Tente de novo mais tarde.')
  }
}

export async function listarDividas(userId) {
  exigirCliente()
  const { data, error } = await supabase
    .from('dividas')
    .select('*')
    .eq('user_id', userId)
    .order('id', { ascending: false })

  if (error) throw error
  return (data || []).map(normalizarDivida)
}

function payloadBasico({ nome, produto, valor, data, userId }) {
  return {
    nome,
    produto,
    valor,
    data: dataInputParaArmazenar(data),
    user_id: userId,
  }
}

function payloadCompleto(form, userId, capacidades = {}) {
  const payload = {
    ...payloadBasico({ ...form, userId }),
    telefone: form.telefone || null,
    observacao: form.observacao || null,
    cliente_id: form.cliente_id || null,
    status: form.status || STATUS.ABERTO,
    valor_pago: form.valor_pago ?? 0,
    pago_em: form.pago_em ?? null,
  }
  if (capacidades.colunaVencimento) {
    payload.vencimento = form.vencimento ? dataInputParaArmazenar(form.vencimento) : null
  }
  return payload
}

export async function criarDivida(form, userId, capacidades) {
  exigirCliente()
  const payload = capacidades.colunasCompletas
    ? payloadCompleto({ ...form, status: STATUS.ABERTO, valor_pago: 0, pago_em: null }, userId, capacidades)
    : payloadBasico({ ...form, userId })

  const { data, error } = await supabase.from('dividas').insert(payload).select('*').single()
  if (error) throw error
  return normalizarDivida(data)
}

export async function atualizarDivida(id, form, userId, capacidades) {
  exigirCliente()
  const payload = capacidades.colunasCompletas
    ? {
        nome: form.nome,
        produto: form.produto,
        valor: form.valor,
        data: dataInputParaArmazenar(form.data),
        telefone: form.telefone || null,
        observacao: form.observacao || null,
        cliente_id: form.cliente_id || null,
      }
    : payloadBasico({ ...form, userId })

  if (capacidades.colunasCompletas && capacidades.colunaVencimento) {
    payload.vencimento = form.vencimento ? dataInputParaArmazenar(form.vencimento) : null
  }

  delete payload.user_id

  const { data, error } = await supabase
    .from('dividas')
    .update(payload)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw error
  return normalizarDivida(data)
}

export async function registrarPagamento(divida, valorPagoNovo, userId, capacidades) {
  exigirCliente()
  if (!capacidades.colunasCompletas) {
    const erro = new Error('MIGRACAO_PENDENTE')
    erro.code = 'MIGRACAO_PENDENTE'
    throw erro
  }

  const valor = Number(divida.valor) || 0
  const anterior = Number(divida.valor_pago) || 0
  const valorPago = Math.min(valor, Math.max(0, Number(valorPagoNovo) || 0))
  const status = statusAposPagamento(valor, valorPago)
  const agora = new Date().toISOString()
  const pagoEm = status === STATUS.PAGO ? agora : null
  const delta = Math.max(0, valorPago - anterior)

  const { data, error } = await supabase
    .from('dividas')
    .update({
      valor_pago: valorPago,
      status,
      pago_em: pagoEm,
    })
    .eq('id', divida.id)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw error

  if (delta > 0 && capacidades.tabelaPagamentos) {
    await registrarLinhaPagamento({
      userId,
      dividaId: divida.id,
      valor: delta,
      pagoEm: agora,
    })
  }

  return normalizarDivida(data)
}

export async function quitarDivida(divida, userId, capacidades) {
  return registrarPagamento(divida, Number(divida.valor) || 0, userId, capacidades)
}

export async function reabrirDivida(divida, userId, capacidades) {
  exigirCliente()
  if (!capacidades.colunasCompletas) {
    const erro = new Error('MIGRACAO_PENDENTE')
    erro.code = 'MIGRACAO_PENDENTE'
    throw erro
  }

  const { data, error } = await supabase
    .from('dividas')
    .update({
      status: STATUS.ABERTO,
      valor_pago: 0,
      pago_em: null,
    })
    .eq('id', divida.id)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw error
  if (capacidades.tabelaPagamentos) {
    await apagarPagamentosDaDivida(divida.id, userId)
  }
  return normalizarDivida(data)
}

export async function excluirDivida(id, userId) {
  exigirCliente()
  await apagarPagamentosDaDivida(id, userId)
  const { error } = await supabase.from('dividas').delete().eq('id', id).eq('user_id', userId)
  if (error) throw error
}

export async function atualizarTelefoneDividas(nome, telefone, userId, capacidades) {
  if (!capacidades.colunasCompletas) return
  exigirCliente()
  const { error } = await supabase
    .from('dividas')
    .update({ telefone })
    .eq('user_id', userId)
    .eq('nome', nome)

  if (error && !erroDeColunaAusente(error)) throw error
}
