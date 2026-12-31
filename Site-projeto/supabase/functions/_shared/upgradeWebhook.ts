import { cancelarPreapproval } from './mercadoPago.ts'
import { avisoDoUpgrade, type AssinaturaUpgrade } from './upgrade.ts'

function texto(valor: unknown) {
  return valor == null ? '' : String(valor)
}

export async function concluirUpgradeSeAutorizado(opcoes: {
  admin: { from: (tabela: string) => any }
  atual: (AssinaturaUpgrade & { user_id?: string }) | null
  preapproval: Record<string, unknown> | null
  preapprovalId: string
  mpToken: string
  userId: string
}) {
  if (!opcoes.atual || !avisoDoUpgrade(opcoes.atual, opcoes.preapprovalId)) return { tratado: false as const }

  const statusMp = texto(opcoes.preapproval?.status).toLowerCase()
  if (!['authorized', 'active'].includes(statusMp)) {
    if (['cancelled', 'canceled'].includes(statusMp)) {
      await opcoes.admin
        .from('assinaturas')
        .update({
          upgrade_preapproval_id: null,
          upgrade_checkout_url: null,
          upgrade_ciclo: null,
          upgrade_started_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', opcoes.userId)
    }
    return { tratado: true as const, ignorado: true }
  }

  const antigo = texto(opcoes.atual.mp_preapproval_id)
  if (antigo && antigo !== opcoes.preapprovalId) {
    await cancelarPreapproval(antigo, opcoes.mpToken)
  }

  const agora = new Date()
  const emTeste = String(opcoes.atual.status || '') === 'trial'
  const fimTeste = opcoes.atual.trial_ends_at || null
  const fimPago = opcoes.atual.next_billing_date || opcoes.atual.renovacao_em || null
  const proxima = texto(opcoes.preapproval?.next_payment_date) || (emTeste ? fimTeste : fimPago)

  const { error } = await opcoes.admin
    .from('assinaturas')
    .update({
      plan: 'loja_pro',
      plano: 'loja_pro',
      ciclo: opcoes.atual.upgrade_ciclo === 'anual' ? 'anual' : 'mensal',
      status: emTeste ? 'trial' : 'ativa',
      mp_preapproval_anterior_id: antigo || null,
      mp_preapproval_id: opcoes.preapprovalId,
      mp_status: statusMp,
      auto_renew: true,
      payment_method_configured: true,
      payment_method_type: 'mercado_pago',
      payment_method_label: 'Mercado Pago',
      trial_ends_at: emTeste ? fimTeste : opcoes.atual.trial_ends_at || null,
      trial_started_at: opcoes.atual.trial_started_at || null,
      trial_used_at: opcoes.atual.trial_used_at || opcoes.atual.trial_started_at || null,
      next_billing_date: proxima,
      renovacao_em: proxima,
      upgrade_preapproval_id: null,
      upgrade_checkout_url: null,
      upgrade_ciclo: null,
      upgrade_started_at: null,
      updated_at: agora.toISOString(),
    })
    .eq('user_id', opcoes.userId)

  if (error) throw new Error('Não foi possível gravar a troca para o Loja Pro.')
  return { tratado: true as const, ignorado: false }
}
