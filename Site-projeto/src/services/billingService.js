import { supabase } from './supabase.js'
import { assinaturaPadrao, obterPlano, precoDoCiclo } from '../utils/planos.js'

function exigirCliente() {
  if (!supabase) {
    throw new Error('Configure o arquivo .env com os dados do Supabase.')
  }
}

export async function detectarCobranca() {
  if (!supabase) {
    return { tabelaAssinaturas: false, tabelaFaturas: false }
  }

  const { error: erroAssinaturas } = await supabase
    .from('assinaturas')
    .select('id, user_id, plano, ciclo, status, renovacao_em')
    .limit(1)

  const { error: erroFaturas } = await supabase
    .from('faturas')
    .select('id, user_id, plano, valor, status, emitida_em')
    .limit(1)

  return {
    tabelaAssinaturas: !erroAssinaturas,
    tabelaFaturas: !erroFaturas,
  }
}

export async function carregarAssinatura(userId, capacidades) {
  if (!capacidades?.tabelaAssinaturas) {
    return assinaturaPadrao()
  }

  exigirCliente()
  const { data, error } = await supabase
    .from('assinaturas')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  if (!data) return { ...assinaturaPadrao(), origem: 'padrao' }
  return { ...data, origem: 'banco' }
}

export async function carregarFaturas(userId, capacidades) {
  if (!capacidades?.tabelaFaturas) return []

  exigirCliente()
  const { data, error } = await supabase
    .from('faturas')
    .select('*')
    .eq('user_id', userId)
    .order('emitida_em', { ascending: false })

  if (error) throw error
  return data || []
}

export async function garantirAssinatura(userId, capacidades) {
  if (!capacidades?.tabelaAssinaturas) return assinaturaPadrao()

  const atual = await carregarAssinatura(userId, capacidades)
  if (atual.origem === 'banco') return atual

  exigirCliente()
  const padrao = assinaturaPadrao()
  const { data, error } = await supabase
    .from('assinaturas')
    .insert({
      user_id: userId,
      plano: padrao.plano,
      ciclo: padrao.ciclo,
      status: padrao.status,
      renovacao_em: padrao.renovacao_em,
    })
    .select('*')
    .single()

  if (error) throw error
  return { ...data, origem: 'banco' }
}

export function montarCheckout({ planoId, ciclo }) {
  const plano = obterPlano(planoId)
  const valor = precoDoCiclo(plano, ciclo)

  return {
    provedoresPreparados: ['mercado_pago', 'stripe', 'asaas'],
    planoId: plano.id,
    planoNome: plano.nome,
    ciclo,
    valor,
    checkoutUrl: null,
    coletaCartaoNoFrontend: false,
    mensagem:
      'O checkout será aberto no provedor de pagamento. Nenhum número de cartão é digitado nesta tela.',
  }
}

export async function iniciarCheckout({ userId, planoId, ciclo, capacidades }) {
  if (capacidades?.tabelaAssinaturas && userId) {
    await garantirAssinatura(userId, capacidades)
  }

  return montarCheckout({ planoId, ciclo })
}
