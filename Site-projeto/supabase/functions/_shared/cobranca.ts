export const PLANOS: Record<string, { nome: string; mensal: number; anual: number; trialDias: number }> = {
  vip: { nome: 'Plano VIP', mensal: 39.9, anual: 399, trialDias: 30 },
  loja_pro: { nome: 'Loja Pro', mensal: 89.9, anual: 899, trialDias: 30 },
}

export type AssinaturaAtual = {
  id?: number
  plan?: string | null
  plano?: string | null
  ciclo?: string | null
  status?: string | null
  trial_started_at?: string | null
  trial_ends_at?: string | null
  trial_used_at?: string | null
  next_billing_date?: string | null
  renovacao_em?: string | null
  mp_preapproval_id?: string | null
  mp_status?: string | null
  checkout_url?: string | null
  auto_renew?: boolean | null
  updated_at?: string | null
}

const PLANOS_PAGOS = new Set(['vip', 'loja_pro', 'profissional', 'empresarial'])

export function planoPago(atual: AssinaturaAtual | null) {
  const plano = String(atual?.plan || atual?.plano || '')
  return PLANOS_PAGOS.has(plano)
}

export function tokenDeTeste(token: string) {
  return String(token || '').startsWith('TEST-')
}

export function planoPeloValor(valor: number) {
  if (valor >= 800) return { plano: 'loja_pro', ciclo: 'anual' }
  if (valor >= 300) return { plano: 'vip', ciclo: 'anual' }
  if (valor >= 80) return { plano: 'loja_pro', ciclo: 'mensal' }
  return { plano: 'vip', ciclo: 'mensal' }
}

export function planoDaAssinatura(atual: AssinaturaAtual | null, valor: number) {
  const planoAtual = String(atual?.plan || atual?.plano || '')
  if (planoAtual === 'vip' || planoAtual === 'loja_pro') {
    return {
      plano: planoAtual,
      ciclo: atual?.ciclo === 'anual' ? 'anual' : 'mensal',
    }
  }
  return planoPeloValor(valor)
}

export function trialJaUsado(atual: AssinaturaAtual | null) {
  return Boolean(atual?.trial_used_at || atual?.trial_started_at)
}

export const HORAS_PENDENCIA = 24

export function pendenciaExpirada(
  atual: { status?: string | null; updated_at?: string | null } | null,
  agora = new Date(),
) {
  if (!atual || String(atual.status || '') !== 'pendente') return false
  if (!atual.updated_at) return false
  const inicio = new Date(atual.updated_at).getTime()
  if (!Number.isFinite(inicio)) return false
  return agora.getTime() - inicio > HORAS_PENDENCIA * 60 * 60 * 1000
}

export function podeVoltarAoGratis(atual: AssinaturaAtual | null) {
  if (!atual) return false
  const status = String(atual.status || '')
  if (status === 'trial' || status === 'ativa') {
    const plano = String(atual.plan || atual.plano || '')
    if (plano === 'vip' || plano === 'loja_pro') return false
  }
  return status === 'pendente' || status === 'cancelada' || pendenciaExpirada(atual)
}

export function registroVoltaAoGratis(atual: AssinaturaAtual | null, agora = new Date()) {
  return {
    plano: 'gratis',
    plan: 'gratis',
    ciclo: 'mensal',
    status: 'ativa',
    gateway: null,
    mp_status: atual?.mp_preapproval_id ? 'cancelled' : null,
    checkout_url: null,
    auto_renew: false,
    payment_method_configured: false,
    payment_method_type: null,
    payment_method_label: null,
    mp_preapproval_id: null,
    next_billing_date: null,
    renovacao_em: null,
    trial_started_at: atual?.trial_started_at || null,
    trial_ends_at: atual?.trial_ends_at || null,
    trial_used_at: atual?.trial_used_at || null,
    updated_at: agora.toISOString(),
  }
}

export function assinaturaPagaAtiva(atual: AssinaturaAtual | null, agora = new Date()) {
  if (!atual || !planoPago(atual)) return false
  const status = String(atual.status || '')
  if (status === 'trial' && atual.trial_ends_at) {
    return new Date(atual.trial_ends_at).getTime() >= agora.getTime()
  }
  if (status === 'ativa') {
    if (atual.auto_renew === false && atual.next_billing_date) {
      return new Date(atual.next_billing_date).getTime() >= agora.getTime()
    }
    return true
  }
  return false
}

export function avisoDePreapprovalAntigo(
  atual: AssinaturaAtual | null,
  preapprovalId: string | null | undefined,
) {
  const recebido = String(preapprovalId || '')
  if (!atual || !recebido) return false
  const atualId = String(atual.mp_preapproval_id || '')
  if (atualId) return atualId !== recebido
  const plano = String(atual.plan || atual.plano || '')
  return plano === 'gratis' || plano === ''
}

export function checkoutPendenteReutilizavel(
  atual: AssinaturaAtual | null,
  planoId: string,
  ciclo: string,
) {
  if (!atual) return false
  if (assinaturaPagaAtiva(atual)) return false
  if (pendenciaExpirada(atual)) return false
  if (String(atual.status || '') !== 'pendente') return false
  if (String(atual.mp_status || '') !== 'pending') return false
  if (!atual.checkout_url || !atual.mp_preapproval_id) return false
  const planoAtual = String(atual.plan || atual.plano || '')
  const cicloAtual = atual.ciclo === 'anual' ? 'anual' : 'mensal'
  return planoAtual === planoId && cicloAtual === ciclo
}

export function montarPayloadPreapproval(opcoes: {
  planoId: string
  ciclo: string
  userId: string
  email: string
  appUrl: string
  oferecerTrial: boolean
}) {
  const plano = PLANOS[opcoes.planoId]
  if (!plano) throw new Error('Plano inválido.')

  const ciclo = opcoes.ciclo === 'anual' ? 'anual' : 'mensal'
  const valor = ciclo === 'anual' ? plano.anual : plano.mensal
  const autoRecurring: Record<string, unknown> = {
    frequency: ciclo === 'anual' ? 12 : 1,
    frequency_type: 'months',
    transaction_amount: valor,
    currency_id: 'BRL',
  }

  if (opcoes.oferecerTrial) {
    autoRecurring.free_trial = {
      frequency: plano.trialDias,
      frequency_type: 'days',
    }
  }

  return {
    reason: `${plano.nome} · Fiado Inteligente`.slice(0, 60),
    external_reference: opcoes.userId,
    payer_email: opcoes.email,
    back_url: `${opcoes.appUrl.replace(/\/$/, '')}/pagamentos?mp=retorno`,
    status: 'pending',
    auto_recurring: autoRecurring,
  }
}

export function escolherCheckoutUrl(token: string, dados: { init_point?: string; sandbox_init_point?: string }) {
  if (tokenDeTeste(token)) return dados.sandbox_init_point || dados.init_point || ''
  return dados.init_point || dados.sandbox_init_point || ''
}

function adicionarDias(data: Date, dias: number) {
  const proxima = new Date(data)
  proxima.setDate(proxima.getDate() + dias)
  return proxima
}

function dataFutura(valor: string | null | undefined, agora: Date) {
  if (!valor) return false
  return new Date(valor).getTime() >= agora.getTime()
}

export function decidirEstadoAssinatura(opcoes: {
  atual: AssinaturaAtual | null
  statusMp: string
  pagamentoAprovado: boolean
  pagamentoRecusado: boolean
  pagamentoEstornado?: boolean
  temTrialNoMp: boolean
  proximaCobranca?: string | null
  agora?: Date
}) {
  const agora = opcoes.agora || new Date()
  const atual = opcoes.atual
  const statusMp = String(opcoes.statusMp || '').toLowerCase()
  const trialFimExistente = atual?.trial_ends_at || null
  const trialAindaVale = dataFutura(trialFimExistente, agora)
  const periodoPagoVale = dataFutura(atual?.next_billing_date || atual?.renovacao_em, agora)

  if (opcoes.pagamentoEstornado && !trialAindaVale) {
    return {
      status: 'cancelada',
      autoRenew: false,
      trialStartedAt: atual?.trial_started_at || null,
      trialEndsAt: atual?.trial_ends_at || null,
      trialUsedAt: atual?.trial_used_at || atual?.trial_started_at || null,
      nextBillingDate: null,
    }
  }

  if (['cancelled', 'canceled', 'paused'].includes(statusMp)) {
    if (trialAindaVale) {
      return {
        status: 'trial',
        autoRenew: false,
        trialStartedAt: atual?.trial_started_at || null,
        trialEndsAt: trialFimExistente,
        trialUsedAt: atual?.trial_used_at || atual?.trial_started_at || agora.toISOString(),
        nextBillingDate: trialFimExistente,
      }
    }
    if (atual?.status === 'ativa' && periodoPagoVale) {
      return {
        status: 'ativa',
        autoRenew: false,
        trialStartedAt: atual?.trial_started_at || null,
        trialEndsAt: atual?.trial_ends_at || null,
        trialUsedAt: atual?.trial_used_at || atual?.trial_started_at || null,
        nextBillingDate: atual?.next_billing_date || atual?.renovacao_em || null,
      }
    }
    return {
      status: 'cancelada',
      autoRenew: false,
      trialStartedAt: atual?.trial_started_at || null,
      trialEndsAt: atual?.trial_ends_at || null,
      trialUsedAt: atual?.trial_used_at || atual?.trial_started_at || null,
      nextBillingDate: null,
    }
  }

  if (opcoes.pagamentoRecusado && !trialAindaVale) {
    return {
      status: 'atrasada',
      autoRenew: true,
      trialStartedAt: atual?.trial_started_at || null,
      trialEndsAt: atual?.trial_ends_at || null,
      trialUsedAt: atual?.trial_used_at || atual?.trial_started_at || null,
      nextBillingDate: atual?.next_billing_date || null,
    }
  }

  if (opcoes.pagamentoAprovado) {
    return {
      status: 'ativa',
      autoRenew: true,
      trialStartedAt: atual?.trial_started_at || null,
      trialEndsAt: atual?.trial_ends_at || null,
      trialUsedAt: atual?.trial_used_at || atual?.trial_started_at || (trialAindaVale ? agora.toISOString() : null),
      nextBillingDate: opcoes.proximaCobranca || atual?.next_billing_date || null,
    }
  }

  if (['authorized', 'active'].includes(statusMp)) {
    if (trialAindaVale || (!trialJaUsado(atual) && opcoes.temTrialNoMp)) {
      const inicio = atual?.trial_started_at || agora.toISOString()
      const fim =
        trialFimExistente ||
        opcoes.proximaCobranca ||
        adicionarDias(agora, 30).toISOString()
      return {
        status: 'trial',
        autoRenew: true,
        trialStartedAt: inicio,
        trialEndsAt: fim,
        trialUsedAt: atual?.trial_used_at || inicio,
        nextBillingDate: fim,
      }
    }

    return {
      status: 'ativa',
      autoRenew: true,
      trialStartedAt: atual?.trial_started_at || null,
      trialEndsAt: atual?.trial_ends_at || null,
      trialUsedAt: atual?.trial_used_at || atual?.trial_started_at || null,
      nextBillingDate: opcoes.proximaCobranca || atual?.next_billing_date || null,
    }
  }

  return {
    status: atual?.status === 'trial' || atual?.status === 'ativa' ? atual.status : 'pendente',
    autoRenew: atual?.auto_renew !== false,
    trialStartedAt: atual?.trial_started_at || null,
    trialEndsAt: atual?.trial_ends_at || null,
    trialUsedAt: atual?.trial_used_at || atual?.trial_started_at || null,
    nextBillingDate: atual?.next_billing_date || null,
  }
}

export function mensagemMercadoPago(dados: { message?: string } | null) {
  const texto = String(dados?.message || '').trim()
  if (!texto) return 'O Mercado Pago não concluiu a operação agora.'
  if (/invalid|unauthorized|forbidden/i.test(texto)) {
    return 'O Mercado Pago recusou a solicitação. Confira as credenciais e tente de novo.'
  }
  return 'O Mercado Pago não concluiu a operação agora.'
}
