import assert from 'node:assert/strict'
import test from 'node:test'
import { DADOS_EMPRESA } from '../src/config/dadosEmpresa.js'

test('dados da empresa não ficam com marcador interno', () => {
  for (const valor of Object.values(DADOS_EMPRESA)) {
    const texto = String(valor)
    assert.equal(texto.startsWith('['), false)
    assert.equal(texto.includes('PREENCHER'), false)
  }
})
