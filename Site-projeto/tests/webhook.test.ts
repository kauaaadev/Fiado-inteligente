import assert from 'node:assert/strict'
import test from 'node:test'
import {
  classificarTopico,
  comparacaoConstante,
  hmacSha256Hex,
  montarManifesto,
  validarAssinaturaWebhook,
} from '../supabase/functions/_shared/webhook.ts'

const SECRET = 'segredo-de-teste-webhook'

async function cabecalhoValido(dataId: string, requestId: string, ts = '1704908010') {
  const manifesto = montarManifesto(dataId.toLowerCase(), requestId, ts)
  const v1 = await hmacSha256Hex(SECRET, manifesto)
  return `ts=${ts},v1=${v1}`
}

test('classifica os tópicos oficiais de assinatura e pagamento', () => {
  assert.equal(classificarTopico('subscription_preapproval'), 'subscription_preapproval')
  assert.equal(classificarTopico('subscription_authorized_payment'), 'subscription_authorized_payment')
  assert.equal(classificarTopico('subscription_preapproval_plan'), 'subscription_preapproval_plan')
  assert.equal(classificarTopico('payment'), 'payment')
  assert.equal(classificarTopico('payment.updated'), 'payment')
})

test('não trata authorized_payment nem plano como preapproval', () => {
  assert.notEqual(classificarTopico('subscription_authorized_payment'), 'payment')
  assert.notEqual(classificarTopico('subscription_preapproval_plan'), 'subscription_preapproval')
})

test('recusa webhook quando o segredo está vazio', async () => {
  const resultado = await validarAssinaturaWebhook({
    secret: '',
    xSignature: 'ts=1,v1=abc',
    xRequestId: 'req-1',
    dataId: 'abc123',
  })
  assert.equal(resultado.ok, false)
  assert.equal(resultado.motivo, 'segredo_ausente')
})

test('aceita assinatura oficial com data.id da query em minúsculas', async () => {
  const dataId = 'ABC123XYZ'
  const requestId = 'req-99'
  const resultado = await validarAssinaturaWebhook({
    secret: SECRET,
    xSignature: await cabecalhoValido(dataId, requestId),
    xRequestId: requestId,
    dataId,
  })
  assert.equal(resultado.ok, true)
})

test('recusa assinatura adulterada', async () => {
  const resultado = await validarAssinaturaWebhook({
    secret: SECRET,
    xSignature: 'ts=1704908010,v1=0000000000000000000000000000000000000000000000000000000000000000',
    xRequestId: 'req-99',
    dataId: 'abc123xyz',
  })
  assert.equal(resultado.ok, false)
  assert.equal(resultado.motivo, 'assinatura_invalida')
})

test('comparação em tempo constante diferencia hashes', () => {
  assert.equal(comparacaoConstante('abcd', 'abcd'), true)
  assert.equal(comparacaoConstante('abcd', 'abce'), false)
  assert.equal(comparacaoConstante('abcd', 'abc'), false)
})
