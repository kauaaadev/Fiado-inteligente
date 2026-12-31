import assert from 'node:assert/strict'
import test from 'node:test'
import { formatarData, formatarDataPagamento } from '../src/utils/format.js'
import { montarCsvDividas } from '../src/utils/relatorio.js'
import {
  intervaloDoPeriodo,
  montarCsvRelatorio,
  montarRelatorio,
  serieUltimosMeses,
} from '../src/utils/relatoriosLoja.js'

test('quitações usam o dia local, inclusive na virada do ano', () => {
  const horarioAnterior = process.env.TZ
  process.env.TZ = 'America/Recife'
  try {
    const horarios = [
      '2027-01-01T00:30:00.000Z',
      '2027-01-01T00:30:00.123456+00:00',
      '2027-01-01 00:30:00+00',
    ]
    for (const pago_em of horarios) {
      assert.equal(formatarDataPagamento(pago_em), '31/12/2026')
      const dividas = [{
        nome: 'Cliente', produto: 'Produto', valor: 100, valor_pago: 100,
        status: 'pago', data: '31/12/2026', pago_em,
      }]
      const noite = new Date('2026-12-31T22:00:00-03:00')
      const dezembro = montarRelatorio(dividas, intervaloDoPeriodo('mes', noite), noite)
      assert.equal(dezembro.recebidoComData, 100)
      assert.ok(montarCsvRelatorio(dezembro).includes('31/12/2026;31/12/2026'))
      assert.equal(montarCsvDividas(dividas).split('\n')[1].split(';')[6], '31/12/2026')

      const janeiro = new Date('2027-01-01T10:00:00-03:00')
      assert.equal(montarRelatorio(dividas, intervaloDoPeriodo('mes', janeiro), janeiro).recebidoComData, 0)
      assert.equal(montarRelatorio(dividas, intervaloDoPeriodo('mes_passado', janeiro), janeiro).recebidoComData, 100)
      assert.deepEqual(
        serieUltimosMeses(dividas, 2, janeiro).map((mes) => [mes.rotulo, mes.recebido]),
        [['dez/26', 100], ['jan/27', 0]],
      )
    }

    assert.equal(formatarDataPagamento('2026-12-31T23:59:00.000Z'), '31/12/2026')
    assert.equal(formatarDataPagamento('2027-01-01T03:00:00.000Z'), '01/01/2027')
    assert.equal(formatarDataPagamento('2026-12-31'), '31/12/2026')
    assert.equal(formatarDataPagamento('31/12/2026'), '31/12/2026')
    assert.equal(formatarData('2027-01-01'), '01/01/2027')

    const semHorario = [{ nome: 'Cliente', produto: 'Produto', valor: 20, status: 'aberto', data: '2027-01-01' }]
    const janeiro = new Date('2027-01-01T10:00:00-03:00')
    assert.equal(montarRelatorio(semHorario, intervaloDoPeriodo('mes', janeiro), janeiro).vendido, 20)
  } finally {
    if (horarioAnterior === undefined) delete process.env.TZ
    else process.env.TZ = horarioAnterior
  }
})
