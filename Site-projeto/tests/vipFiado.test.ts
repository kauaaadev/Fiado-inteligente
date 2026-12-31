import assert from 'node:assert/strict'
import test from 'node:test'
import { testeGratisDisponivel } from '../src/utils/planos.js'
import { dividaAtrasada, linhaDoTempo, resumoFinanceiroVip } from '../src/utils/relatorio.js'

test('histórico separa cada pagamento e usa o dia local', () => {
  const horarioAnterior = process.env.TZ
  process.env.TZ = 'America/Recife'
  try {
    const dividas = [{
      id: 7,
      nome: 'Carlos',
      produto: 'Ração',
      valor: 100,
      valor_pago: 50,
      status: 'parcial',
      data: '20/12/2026',
    }]
    const pagamentos = [
      { id: 1, divida_id: 7, valor: 20, pago_em: '2027-01-01T00:30:00.000Z' },
      { id: 2, divida_id: 7, valor: 30, pago_em: '2026-12-30T15:00:00.000Z' },
    ]
    const historico = linhaDoTempo(dividas, pagamentos)
    assert.equal(historico.length, 2)
    assert.deepEqual(historico.map((item) => item.valor), [20, 30])
    assert.equal(historico[0].nome, 'Carlos')
  } finally {
    if (horarioAnterior === undefined) delete process.env.TZ
    else process.env.TZ = horarioAnterior
  }
})

test('atraso usa o vencimento e, sem ele, mantém os 30 dias do cadastro', () => {
  const agora = new Date('2026-12-31T12:00:00-03:00')
  const comVencimento = {
    valor: 40,
    valor_pago: 0,
    status: 'aberto',
    created_at: '2026-12-28T12:00:00.000Z',
    vencimento: '30/12/2026',
  }
  const semVencimentoRecente = {
    valor: 40,
    valor_pago: 0,
    status: 'aberto',
    created_at: '2026-12-20T12:00:00.000Z',
    data: '20/12/2026',
  }
  const semVencimentoAntiga = {
    valor: 40,
    valor_pago: 0,
    status: 'aberto',
    created_at: '2026-11-20T12:00:00.000Z',
    data: '20/11/2026',
  }

  assert.equal(dividaAtrasada(comVencimento, 30, agora), true)
  assert.equal(dividaAtrasada({ ...comVencimento, vencimento: '31/12/2026' }, 30, agora), false)
  assert.equal(dividaAtrasada(semVencimentoRecente, 30, agora), false)
  assert.equal(dividaAtrasada(semVencimentoAntiga, 30, agora), true)
})

test('resumo do VIP soma a receber, vencido e recebido no mês local', () => {
  const horarioAnterior = process.env.TZ
  process.env.TZ = 'America/Recife'
  try {
    const agora = new Date('2026-12-31T22:00:00-03:00')
    const dividas = [
      {
        id: 1,
        valor: 80,
        valor_pago: 0,
        status: 'aberto',
        vencimento: '30/12/2026',
        created_at: '2026-12-01T12:00:00.000Z',
      },
      {
        id: 2,
        valor: 50,
        valor_pago: 20,
        status: 'parcial',
        created_at: '2026-12-20T12:00:00.000Z',
      },
    ]
    const pagamentos = [
      { id: 1, divida_id: 2, valor: 20, pago_em: '2027-01-01T00:30:00.000Z' },
      { id: 2, divida_id: 2, valor: 10, pago_em: '2026-11-30T15:00:00.000Z' },
    ]
    const resumo = resumoFinanceiroVip(dividas, pagamentos, agora)
    assert.equal(resumo.totalReceber, 110)
    assert.equal(resumo.totalVencido, 80)
    assert.equal(resumo.recebidoMes, 20)
  } finally {
    if (horarioAnterior === undefined) delete process.env.TZ
    else process.env.TZ = horarioAnterior
  }
})

test('teste grátis some depois de trial_used_at', () => {
  assert.equal(testeGratisDisponivel({ trial_used_at: null, trial_started_at: null }), true)
  assert.equal(testeGratisDisponivel({ trial_used_at: '2026-12-01T00:00:00.000Z' }), false)
  assert.equal(testeGratisDisponivel({ trial_started_at: '2026-12-01T00:00:00.000Z' }), false)
})
