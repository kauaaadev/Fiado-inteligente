import assert from 'node:assert/strict'
import test from 'node:test'
import { planoEfetivo } from '../src/utils/planos.js'
import { linkSuporteLojaPro, lojaProAtivo, montarExtratoCliente, numeroSuporteLojaPro } from '../src/utils/lojaPro.js'
import {
  celulaCsvSegura,
  montarCsvRelatorio,
  montarRelatorio,
  serieUltimosMeses,
} from '../src/utils/relatoriosLoja.js'
import { DADOS_EMPRESA } from '../src/config/dadosEmpresa.js'
import { avisoDoUpgrade, diasTesteUpgrade, podeIniciarUpgrade } from '../supabase/functions/_shared/upgrade.ts'

const agora = new Date('2026-12-30T12:00:00.000Z')

test('Loja Pro vale para plano ativo, teste válido e alias empresarial', () => {
  assert.equal(lojaProAtivo({ plan: 'loja_pro', status: 'ativa' }), true)
  assert.equal(lojaProAtivo({ plano: 'empresarial', status: 'trial', trial_ends_at: '2027-01-20T12:00:00.000Z' }), true)
  assert.equal(lojaProAtivo({ plan: 'vip', status: 'ativa' }), false)
  assert.equal(planoEfetivo({ plan: 'loja_pro', status: 'cancelada' }).id, 'gratis')
})

test('relatório usa data da dívida, pago_em e não inventa data de abatimento parcial', () => {
  const dividas = [
    {
      nome: 'Ana',
      produto: 'Cesta',
      valor: 100,
      valor_pago: 40,
      status: 'parcial',
      data: '10/12/2026',
      pago_em: null,
    },
    {
      nome: 'Bia',
      produto: 'Cesta',
      valor: 50,
      valor_pago: 50,
      status: 'pago',
      data: '02/12/2026',
      pago_em: '2026-12-15T12:00:00.000Z',
    },
    {
      nome: '=CMD',
      produto: 'Gás',
      valor: 80,
      valor_pago: 0,
      status: 'aberto',
      data: '20/11/2026',
      pago_em: null,
    },
  ]
  const intervalo = {
    inicio: new Date(2026, 11, 1),
    fim: new Date(2026, 11, 31, 23, 59, 59),
  }
  const relatorio = montarRelatorio(dividas, intervalo, agora)
  assert.equal(relatorio.vendido, 150)
  assert.equal(relatorio.recebidoComData, 50)
  assert.equal(relatorio.recebidoSemData, 40)
  assert.equal(relatorio.rankingSaldo[0].nome, 'Ana')
  assert.equal(relatorio.produtosMaisVendidos[0].produto, 'Cesta')

  const serie = serieUltimosMeses(dividas, 6, agora)
  const dezembro = serie.find((item) => item.rotulo.startsWith('dez'))
  assert.equal(dezembro?.vendido, 150)
  assert.equal(dezembro?.recebido, 50)
})

test('CSV do relatório protege contra fórmula', () => {
  assert.equal(celulaCsvSegura('=1+1'), "'=1+1")
  assert.equal(celulaCsvSegura('+55'), "'+55")
  const csv = montarCsvRelatorio({
    recebidoSemData: 0,
    dividasDoPeriodo: [{ nome: '@loja', produto: 'Pão', valor: 10, valor_pago: 0, status: 'aberto', data: '01/12/2026' }],
  })
  assert.match(csv, /'@loja/)
})

test('extrato do cliente lista dívida, abatido e saldo', () => {
  const texto = montarExtratoCliente({
    nome: 'Ana Souza',
    nomeLoja: 'Mercadinho',
    dividas: [{ produto: 'Gás', valor: 110, valor_pago: 40, status: 'parcial', data: '10/12/2026' }],
  })
  assert.match(texto, /Gás/)
  assert.match(texto, /abatido/)
  assert.match(texto, /Saldo em aberto/)
})

test('suporte usa só o número configurado', () => {
  assert.equal(DADOS_EMPRESA.whatsappSuporte, '5581991524628')
  assert.equal(numeroSuporteLojaPro(), '5581991524628')
  assert.match(linkSuporteLojaPro(), /^https:\/\/wa\.me\/5581991524628\?text=/)
})

test('troca de VIP mantém os dias restantes e só reconhece o preapproval da troca', () => {
  const trial = {
    plan: 'vip',
    status: 'trial',
    trial_ends_at: '2027-01-09T12:00:00.000Z',
    mp_preapproval_id: 'vip-1',
    upgrade_preapproval_id: 'pro-1',
  }
  assert.equal(podeIniciarUpgrade(trial, agora), true)
  assert.equal(diasTesteUpgrade(trial, agora), 10)
  assert.equal(avisoDoUpgrade(trial, 'pro-1'), true)
  assert.equal(avisoDoUpgrade(trial, 'vip-1'), false)
  assert.equal(podeIniciarUpgrade({ plan: 'loja_pro', status: 'ativa' }, agora), false)

  const pago = {
    plan: 'vip',
    status: 'ativa',
    next_billing_date: '2027-01-04T12:00:00.000Z',
  }
  assert.equal(diasTesteUpgrade(pago, agora), 5)
})
