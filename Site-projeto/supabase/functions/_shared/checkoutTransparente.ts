import { PLANOS } from './cobranca.ts'

export function pagamentoDeValidacao(pagamento: Record<string, unknown> | null) {
  if (!pagamento) return false
  const descricao = String(pagamento.description || '')
  const detalhe = String(pagamento.status_detail || '')
  return /recurring payment validation/i.test(descricao) || /card.?validation/i.test(detalhe)
}

export function montarPayloadAutorizado(opcoes: {
  planoId: string
  ciclo: string
  userId: string
  email: string
  appUrl: string
  cardTokenId: string
  oferecerTrial: boolean
  diasGratis?: number
}) {
  const plano = PLANOS[opcoes.planoId]
  if (!plano) throw new Error('Plano inválido.')
  const ciclo = opcoes.ciclo === 'anual' ? 'anual' : 'mensal'
  const dias = opcoes.diasGratis ?? plano.trialDias
  const autoRecurring: Record<string, unknown> = {
    frequency: ciclo === 'anual' ? 12 : 1,
    frequency_type: 'months',
    transaction_amount: ciclo === 'anual' ? plano.anual : plano.mensal,
    currency_id: 'BRL',
  }
  if (opcoes.oferecerTrial && dias > 0) {
    // A documentação aceita free_trial com status authorized e limita o adiamento a 2 anos.
    if (dias > 700) {
      const inicio = new Date()
      inicio.setDate(inicio.getDate() + dias)
      autoRecurring.start_date = inicio.toISOString()
    } else {
      autoRecurring.free_trial = { frequency: dias, frequency_type: 'days' }
    }
  }
  return {
    reason: `${plano.nome} · Fiado Inteligente`.slice(0, 60),
    external_reference: opcoes.userId,
    payer_email: opcoes.email,
    back_url: `${opcoes.appUrl.replace(/\/$/, '')}/pagamentos?mp=retorno`,
    card_token_id: opcoes.cardTokenId,
    status: 'authorized',
    auto_recurring: autoRecurring,
  }
}
