import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MENSAGEM_RECUPERACAO_NEUTRA,
  segundosDeEspera,
  urlDeLinkInvalido,
  urlDeRecuperacao,
  validarConfirmacaoSenha,
} from '../src/utils/recuperacaoSenha.js'

test('reconhece recuperação e link expirado na URL sem ler token', () => {
  assert.equal(urlDeRecuperacao('https://fiado-inteligente.vercel.app/redefinir-senha#type=recovery'), true)
  assert.equal(urlDeRecuperacao('https://fiado-inteligente.vercel.app/redefinir-senha?type=recovery'), true)
  assert.equal(urlDeLinkInvalido('https://fiado-inteligente.vercel.app/redefinir-senha#error_code=otp_expired'), true)
  assert.equal(urlDeRecuperacao('https://fiado-inteligente.vercel.app/'), false)
})

test('resposta de recuperação não revela se o e-mail existe', () => {
  assert.match(MENSAGEM_RECUPERACAO_NEUTRA, /Se este e-mail estiver cadastrado/)
  assert.equal(MENSAGEM_RECUPERACAO_NEUTRA.toLowerCase().includes('não encontrado'), false)
})

test('limite de envio vira tempo de espera e confirmação exige a mesma senha', () => {
  assert.equal(segundosDeEspera('For security purposes, you can only request this after 51 seconds.'), 51)
  assert.equal(segundosDeEspera('email rate limit exceeded'), 60)
  assert.equal(validarConfirmacaoSenha('abcdef', 'abcdef'), '')
  assert.equal(validarConfirmacaoSenha('abcdef', 'outra'), 'As senhas não são iguais.')
})
