export type AssinaturaUpgrade = {
  plan?: string | null
  plano?: string | null
  status?: string | null
  ciclo?: string | null
  trial_ends_at?: string | null
  next_billing_date?: string | null
  renovacao_em?: string | null
  mp_preapproval_id?: string | null
  upgrade_preapproval_id?: string | null
  upgrade_checkout_url?: string | null
  upgrade_ciclo?: string | null
  upgrade_started_at?: string | null
  trial_started_at?: string | null
  trial_used_at?: string | null
}

const PLANOS_VIP = new Set(['vip', 'profissional'])

export function planoVipAtual(atual: AssinaturaUpgrade | null) {
  const plano = String(atual?.plan || atual?.plano || '')
  return PLANOS_VIP.has(plano)
}

export function diasAte(dataIso: string | null | undefined, agora = new Date()) {
  if (!dataIso) return 0
  const fim = new Date(dataIso).getTime()
  if (!Number.isFinite(fim)) return 0
  return Math.max(0, Math.ceil((fim - agora.getTime()) / 86400000))
}

export function diasTesteUpgrade(atual: AssinaturaUpgrade | null, agora = new Date()) {
  if (!atual) return 0
  if (String(atual.status || '') === 'trial') return diasAte(atual.trial_ends_at, agora)
  return diasAte(atual.next_billing_date || atual.renovacao_em, agora)
}

export function podeIniciarUpgrade(atual: AssinaturaUpgrade | null, agora = new Date()) {
  if (!atual || !planoVipAtual(atual)) return false
  const status = String(atual.status || '')
  if (status === 'trial') return diasAte(atual.trial_ends_at, agora) > 0
  if (status !== 'ativa') return false
  if (atual.next_billing_date && diasAte(atual.next_billing_date, agora) <= 0 && !atual.renovacao_em) {
    return false
  }
  return true
}

export function avisoDoUpgrade(atual: AssinaturaUpgrade | null, preapprovalId: string | null | undefined) {
  const recebido = String(preapprovalId || '')
  const pendente = String(atual?.upgrade_preapproval_id || '')
  return Boolean(recebido && pendente && recebido === pendente)
}

export function montarPayloadUpgrade(opcoes: {
  ciclo: string
  userId: string
  email: string
  appUrl: string
  diasGratis: number
}) {
  const ciclo = opcoes.ciclo === 'anual' ? 'anual' : 'mensal'
  const autoRecurring: Record<string, unknown> = {
    frequency: ciclo === 'anual' ? 12 : 1,
    frequency_type: 'months',
    transaction_amount: ciclo === 'anual' ? 899 : 89.9,
    currency_id: 'BRL',
  }
  if (opcoes.diasGratis > 0) {
    autoRecurring.free_trial = {
      frequency: opcoes.diasGratis,
      frequency_type: 'days',
    }
  }
  return {
    reason: 'Loja Pro · Fiado Inteligente',
    external_reference: opcoes.userId,
    payer_email: opcoes.email,
    back_url: `${opcoes.appUrl.replace(/\/$/, '')}/pagamentos?mp=retorno`,
    status: 'pending',
    auto_recurring: autoRecurring,
  }
}
