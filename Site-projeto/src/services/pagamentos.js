import { supabase } from './supabase.js'
import { erroDeTabelaAusente } from './schema.js'

function exigirCliente() {
  if (!supabase) {
    throw new Error('Não foi possível conectar agora. Tente de novo mais tarde.')
  }
}

export async function listarPagamentos(userId) {
  exigirCliente()
  const { data, error } = await supabase
    .from('pagamentos')
    .select('id, user_id, divida_id, valor, pago_em, created_at')
    .eq('user_id', userId)
    .order('pago_em', { ascending: false })

  if (error) {
    if (erroDeTabelaAusente(error)) return []
    throw error
  }
  return data || []
}

export async function registrarLinhaPagamento({ userId, dividaId, valor, pagoEm }) {
  exigirCliente()
  const quantia = Number(valor) || 0
  if (quantia <= 0) return null

  const { data, error } = await supabase
    .from('pagamentos')
    .insert({
      user_id: userId,
      divida_id: dividaId,
      valor: quantia,
      pago_em: pagoEm || new Date().toISOString(),
    })
    .select('id, user_id, divida_id, valor, pago_em, created_at')
    .single()

  if (error) {
    if (erroDeTabelaAusente(error)) return null
    throw error
  }
  return data
}

export async function apagarPagamentosDaDivida(dividaId, userId) {
  exigirCliente()
  const { error } = await supabase
    .from('pagamentos')
    .delete()
    .eq('divida_id', dividaId)
    .eq('user_id', userId)

  if (error && !erroDeTabelaAusente(error)) throw error
}
