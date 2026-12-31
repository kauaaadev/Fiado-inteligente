import assert from 'node:assert/strict'
import test from 'node:test'
import {
  clienteSalvoNoBanco,
  idsDasDividasDoCliente,
  mensagemExclusaoCliente,
} from '../src/utils/clientes.js'
import { checkoutPendenteVisivel, pendenciaExpirada, planoEfetivo } from '../src/utils/planos.js'

test('a exclusão do cliente inclui as dívidas ligadas e avisa na confirmação', () => {
  const cliente = {
    id: 12,
    nome: 'Joana',
    origem: 'cadastro',
    dividas: [{ id: 1 }, { id: 2 }],
  }

  assert.equal(clienteSalvoNoBanco(cliente), true)
  assert.deepEqual(idsDasDividasDoCliente(cliente), [1, 2])
  assert.match(mensagemExclusaoCliente(cliente), /2 dívidas/)
  assert.match(mensagemExclusaoCliente({ nome: 'Joana', dividas: [] }), /será apagado/)
})

test('cliente só derivado de dívida não é tratado como cadastro salvo', () => {
  assert.equal(clienteSalvoNoBanco({ id: 'tmp-joana', origem: 'divida' }), false)
})

test('plano efetivo trata pendência antiga como grátis', () => {
  const antiga = {
    plan: 'vip',
    status: 'pendente',
    updated_at: new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(),
  }
  const recente = {
    plan: 'vip',
    status: 'pendente',
    updated_at: new Date().toISOString(),
  }

  assert.equal(pendenciaExpirada(antiga), true)
  assert.equal(planoEfetivo(antiga).id, 'gratis')
  assert.equal(checkoutPendenteVisivel(recente), true)
  assert.equal(checkoutPendenteVisivel(antiga), false)
})
