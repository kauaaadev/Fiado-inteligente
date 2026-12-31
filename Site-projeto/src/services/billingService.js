import { supabase } from './supabase.js'
import { chamarFuncao } from './funcoes.js'
import {
  adicionarDias,
  assinaturaPadrao,
  normalizarPlanoId,
  obterPlano,
  precoDoCiclo,
} from '../utils/planos.js'

const CAMPOS_NOVOS =
  'plan, trial_started_at, trial_ends_at, next_billing_date, payment_method_type, payment_method_label, payment_method_configured, auto_renew, store_name'

function exigirCliente() {
  if (!supabase) {
    throw new Error('Não foi possível conectar agora. Tente de novo mais tarde.')
  }
}

function chaveLocal(userId) {
  return `fiado-assinatura-${userId || 'anon'}`
}

export function lerAssinaturaLocal(userId) {
  try {
    const bruto = localStorage.getItem(chaveLocal(userId))
    return bruto ? { ...assinaturaPadrao(), ...JSON.parse(bruto), origem: 'local' } : null
  } catch {
    return null
  }
}

export function salvarAssinaturaLocal(userId, assinatura) {
  const limpa = { ...assinatura }
  delete limpa.origem
  localStorage.setItem(chaveLocal(userId), JSON.stringify(limpa))
  return { ...assinaturaPadrao(), ...limpa, origem: 'local' }
}

function normalizarAssinatura(registro = {}) {
  const plano = normalizarPlanoId(registro.plan || registro.plano)
  return {
    ...assinaturaPadrao(),
    ...registro,
    plano,
    plan: plano,
    payment_method_configured: Boolean(registro.payment_method_configured),
    auto_renew: Boolean(registro.auto_renew),
    store_name: registro.store_name || '',
  }
}

export async function detectarCobranca() {
  if (!supabase) {
    return { tabelaAssinaturas: false, tabelaFaturas: false, camposVip: false }
  }

  const { error: erroAssinaturas } = await supabase
    .from('assinaturas')
    .select('id, user_id, plano, ciclo, status, renovacao_em')
    .limit(1)

  const { error: erroCampos } = await supabase
    .from('assinaturas')
    .select(`id, ${CAMPOS_NOVOS}`)
    .limit(1)

  const { error: erroFaturas } = await supabase
    .from('faturas')
    .select('id, user_id, plano, valor, status, emitida_em')
    .limit(1)

  return {
    tabelaAssinaturas: !erroAssinaturas,
    camposVip: !erroCampos,
    tabelaFaturas: !erroFaturas,
  }
}

export async function carregarAssinatura(userId, capacidades) {
  if (!capacidades?.tabelaAssinaturas) {
    return lerAssinaturaLocal(userId) || assinaturaPadrao()
  }

  exigirCliente()
  const { data, error } = await supabase
    .from('assinaturas')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  if (!data) return { ...(lerAssinaturaLocal(userId) || assinaturaPadrao()), origem: 'padrao' }
  return { ...normalizarAssinatura(data), origem: 'banco' }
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

function chaveNomeLoja(userId) {
  return `fiado-nome-loja-${userId || 'anon'}`
}

export function lerNomeLojaLocal(userId) {
  try {
    return localStorage.getItem(chaveNomeLoja(userId)) || ''
  } catch {
    return ''
  }
}

export async function garantirAssinatura(userId, capacidades) {
  const atual = await carregarAssinatura(userId, capacidades)
  const nomeLocal = lerNomeLojaLocal(userId)
  if (atual.origem === 'banco' || atual.origem === 'local') {
    return { ...atual, store_name: atual.store_name || nomeLocal }
  }

  return {
    ...assinaturaPadrao(),
    store_name: nomeLocal,
    origem: capacidades?.tabelaAssinaturas ? 'padrao' : 'local',
  }
}

export function montarCheckout({ planoId, ciclo }) {
  const plano = obterPlano(planoId)
  return {
    provedoresPreparados: ['mercado_pago', 'stripe', 'asaas'],
    planoId: plano.id,
    planoNome: plano.nome,
    ciclo,
    valor: precoDoCiclo(plano, ciclo),
    checkoutUrl: null,
    coletaCartaoNoFrontend: false,
    mensagem:
      'O checkout será aberto no provedor de pagamento. Nenhum número de cartão é digitado nesta tela.',
  }
}

export async function salvarAssinatura(userId, dados, capacidades) {
  const atual = await garantirAssinatura(userId, capacidades)
  return normalizarAssinatura({ ...atual, ...dados, origem: atual.origem || 'padrao' })
}

export async function configurarMetodoPagamento(userId, metodo, capacidades) {
  if (!metodo?.tipo || !metodo?.label) {
    throw new Error('Escolha um método de pagamento antes de continuar.')
  }

  return salvarAssinatura(
    userId,
    {
      payment_method_type: metodo.tipo,
      payment_method_label: metodo.label,
      payment_method_configured: true,
    },
    capacidades,
  )
}

export async function ativarTrialVip({ userId, planoId, ciclo, metodo, storeName, capacidades }) {
  if (!metodo?.tipo || !metodo?.label) {
    throw new Error('Configure um método de pagamento antes de ativar o teste grátis.')
  }

  const plano = obterPlano(planoId)
  if (!plano.trialDias) {
    throw new Error('Este plano não possui teste grátis.')
  }

  const inicio = new Date()
  const fim = adicionarDias(inicio, plano.trialDias)

  return salvarAssinatura(
    userId,
    {
      plano: plano.id,
      plan: plano.id,
      ciclo: ciclo || 'mensal',
      status: 'trial',
      trial_started_at: inicio.toISOString(),
      trial_ends_at: fim.toISOString(),
      next_billing_date: fim.toISOString(),
      renovacao_em: fim.toISOString(),
      payment_method_type: metodo.tipo,
      payment_method_label: metodo.label,
      payment_method_configured: true,
      auto_renew: true,
      store_name: storeName || '',
    },
    capacidades,
  )
}

export async function cancelarRenovacao() {
  const dados = await chamarFuncao('mp-cancel-subscription', {})
  return dados
}

export async function voltarAoGratis() {
  const dados = await chamarFuncao('mp-cancel-subscription', { acao: 'voltar_gratis' })
  return dados
}

export async function atualizarNomeLoja(userId, storeName) {
  const nome = String(storeName || '').trim()
  localStorage.setItem(chaveNomeLoja(userId), nome)
  const atual = await garantirAssinatura(userId, { tabelaAssinaturas: true })
  return { ...atual, store_name: nome }
}

export async function iniciarCheckout({ planoId, ciclo }) {
  const plano = obterPlano(planoId)
  if (plano.id === 'gratis') {
    throw new Error('O plano Grátis não precisa de checkout.')
  }

  const dados = await chamarFuncao('mp-create-subscription', {
    planoId: plano.id,
    ciclo: ciclo || 'mensal',
  })

  if (!dados?.checkoutUrl) {
    throw new Error('O Mercado Pago não devolveu o endereço do checkout.')
  }

  return {
    ...montarCheckout({ planoId: plano.id, ciclo }),
    checkoutUrl: dados.checkoutUrl,
    teste: Boolean(dados.teste),
  }
}
