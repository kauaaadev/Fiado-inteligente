import assert from 'node:assert/strict'
import test from 'node:test'
import {
  assinaturaPagaAtiva,
  checkoutPendenteReutilizavel,
  decidirEstadoAssinatura,
  montarPayloadPreapproval,
  trialJaUsado,
  podeVoltarAoGratis,
  pendenciaExpirada,
  registroVoltaAoGratis,
} from '../supabase/functions/_shared/cobranca.ts'

test('payload do preapproval não envia notification_url e inclui teste só quando liberado', () => {
  const comTrial = montarPayloadPreapproval({
    planoId: 'vip',
    ciclo: 'mensal',
    userId: 'user-1',
    email: 'loja@exemplo.com',
    appUrl: 'https://fiado-inteligente.vercel.app',
    oferecerTrial: true,
  })
  assert.equal('notification_url' in comTrial, false)
  assert.equal(comTrial.status, 'pending')
  assert.equal(comTrial.back_url, 'https://fiado-inteligente.vercel.app/pagamentos?mp=retorno')
  assert.deepEqual(comTrial.auto_recurring.free_trial, { frequency: 30, frequency_type: 'days' })

  const semTrial = montarPayloadPreapproval({
    planoId: 'loja_pro',
    ciclo: 'anual',
    userId: 'user-1',
    email: 'loja@exemplo.com',
    appUrl: 'https://fiado-inteligente.vercel.app/',
    oferecerTrial: false,
  })
  assert.equal('free_trial' in semTrial.auto_recurring, false)
  assert.equal(semTrial.auto_recurring.frequency, 12)
})

test('não reinicia o teste quando a assinatura já tem datas gravadas', () => {
  const agora = new Date('2026-12-28T12:00:00.000Z')
  const estado = decidirEstadoAssinatura({
    atual: {
      status: 'trial',
      trial_started_at: '2026-12-20T12:00:00.000Z',
      trial_ends_at: '2027-01-19T12:00:00.000Z',
      trial_used_at: '2026-12-20T12:00:00.000Z',
    },
    statusMp: 'authorized',
    pagamentoAprovado: false,
    pagamentoRecusado: false,
    temTrialNoMp: true,
    agora,
  })

  assert.equal(estado.status, 'trial')
  assert.equal(estado.trialStartedAt, '2026-12-20T12:00:00.000Z')
  assert.equal(estado.trialEndsAt, '2027-01-19T12:00:00.000Z')
})

test('pagamento aprovado ativa o plano sem apagar o teste já usado', () => {
  const estado = decidirEstadoAssinatura({
    atual: {
      status: 'trial',
      trial_started_at: '2026-11-01T12:00:00.000Z',
      trial_ends_at: '2026-12-01T12:00:00.000Z',
      trial_used_at: '2026-11-01T12:00:00.000Z',
    },
    statusMp: 'authorized',
    pagamentoAprovado: true,
    pagamentoRecusado: false,
    temTrialNoMp: true,
    proximaCobranca: '2027-01-28T12:00:00.000Z',
    agora: new Date('2026-12-28T12:00:00.000Z'),
  })

  assert.equal(estado.status, 'ativa')
  assert.equal(estado.trialUsedAt, '2026-11-01T12:00:00.000Z')
  assert.equal(estado.nextBillingDate, '2027-01-28T12:00:00.000Z')
})

test('cancelar no teste mantém o acesso até o fim dos 30 dias', () => {
  const estado = decidirEstadoAssinatura({
    atual: {
      status: 'trial',
      trial_started_at: '2026-12-20T12:00:00.000Z',
      trial_ends_at: '2027-01-19T12:00:00.000Z',
    },
    statusMp: 'cancelled',
    pagamentoAprovado: false,
    pagamentoRecusado: false,
    temTrialNoMp: true,
    agora: new Date('2026-12-28T12:00:00.000Z'),
  })

  assert.equal(estado.status, 'trial')
  assert.equal(estado.autoRenew, false)
})

test('não reaproveita checkout quando já existe assinatura paga ativa', () => {
  const atual = {
    status: 'ativa',
    plan: 'vip',
    ciclo: 'mensal',
    mp_status: 'pending',
    mp_preapproval_id: 'pre-1',
    checkout_url: 'https://www.mercadopago.com.br/checkout',
  }
  assert.equal(assinaturaPagaAtiva(atual), true)
  assert.equal(checkoutPendenteReutilizavel(atual, 'vip', 'mensal'), false)
})

test('reusa checkout pendente do mesmo plano e ciclo', () => {
  const atual = {
    status: 'pendente',
    plan: 'vip',
    ciclo: 'mensal',
    mp_status: 'pending',
    mp_preapproval_id: 'pre-1',
    checkout_url: 'https://www.mercadopago.com.br/checkout',
  }
  assert.equal(checkoutPendenteReutilizavel(atual, 'vip', 'mensal'), true)
  assert.equal(checkoutPendenteReutilizavel(atual, 'loja_pro', 'mensal'), false)
})

test('marca o teste como usado depois da primeira ativação', () => {
  assert.equal(trialJaUsado({ trial_started_at: '2026-12-01T00:00:00.000Z' }), true)
  assert.equal(trialJaUsado({ trial_used_at: '2026-12-01T00:00:00.000Z' }), true)
  assert.equal(trialJaUsado({ status: 'pendente' }), false)
})

test('voltar ao grátis só vale para checkout pendente e não consome o teste', () => {
  const pendente = {
    status: 'pendente',
    plan: 'vip',
    trial_used_at: null,
    trial_started_at: null,
    mp_preapproval_id: 'pre-1',
  }
  assert.equal(podeVoltarAoGratis(pendente), true)
  assert.equal(podeVoltarAoGratis({ status: 'trial', plan: 'vip', trial_ends_at: '2027-01-19T12:00:00.000Z' }), false)
  assert.equal(podeVoltarAoGratis({ status: 'ativa', plan: 'vip' }), false)

  const registro = registroVoltaAoGratis(pendente, new Date('2026-12-29T12:00:00.000Z'))
  assert.equal(registro.plan, 'gratis')
  assert.equal(registro.status, 'ativa')
  assert.equal(registro.trial_used_at, null)
  assert.equal(registro.checkout_url, null)
})

test('pendência com mais de 24 horas é tratada como expirada', () => {
  const agora = new Date('2026-12-29T12:00:00.000Z')
  assert.equal(
    pendenciaExpirada({ status: 'pendente', updated_at: '2026-12-28T11:00:00.000Z' }, agora),
    true,
  )
  assert.equal(
    pendenciaExpirada({ status: 'pendente', updated_at: '2026-12-29T10:00:00.000Z' }, agora),
    false,
  )
  assert.equal(podeVoltarAoGratis({ status: 'pendente', updated_at: '2026-12-27T12:00:00.000Z' }), true)
})
