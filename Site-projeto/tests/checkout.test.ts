import assert from 'node:assert/strict'
import test from 'node:test'
import { montarPayloadAutorizado, pagamentoDeValidacao } from '../supabase/functions/_shared/checkoutTransparente.ts'

test('checkout transparente calcula preço e teste só no servidor', () => {
  const payload = montarPayloadAutorizado({
    planoId: 'vip',
    ciclo: 'mensal',
    userId: 'user-1',
    email: 'loja@exemplo.com',
    appUrl: 'https://fiado-inteligente.vercel.app',
    cardTokenId: 'tok_teste',
    oferecerTrial: true,
  })
  assert.equal(payload.status, 'authorized')
  assert.equal(payload.card_token_id, 'tok_teste')
  assert.equal(payload.payer_email, 'loja@exemplo.com')
  assert.equal(payload.auto_recurring.transaction_amount, 39.9)
  assert.deepEqual(payload.auto_recurring.free_trial, { frequency: 30, frequency_type: 'days' })
  assert.equal('start_date' in payload.auto_recurring, false)

  const longo = montarPayloadAutorizado({
    planoId: 'loja_pro',
    ciclo: 'anual',
    userId: 'user-1',
    email: 'loja@exemplo.com',
    appUrl: 'https://fiado-inteligente.vercel.app',
    cardTokenId: 'tok_teste',
    oferecerTrial: true,
    diasGratis: 320,
  })
  assert.deepEqual(longo.auto_recurring.free_trial, { frequency: 320, frequency_type: 'days' })
  assert.equal('start_date' in longo.auto_recurring, false)

  const acimaDoLimite = montarPayloadAutorizado({
    planoId: 'loja_pro',
    ciclo: 'anual',
    userId: 'user-1',
    email: 'loja@exemplo.com',
    appUrl: 'https://fiado-inteligente.vercel.app',
    cardTokenId: 'tok_teste',
    oferecerTrial: true,
    diasGratis: 720,
  })
  assert.equal('free_trial' in acimaDoLimite.auto_recurring, false)
  assert.equal(typeof acimaDoLimite.auto_recurring.start_date, 'string')
})

test('cobrança de validação do cartão é reconhecida e não vira fatura', () => {
  assert.equal(pagamentoDeValidacao({ description: 'Recurring payment validation' }), true)
  assert.equal(pagamentoDeValidacao({ description: 'Plano VIP' }), false)
})
