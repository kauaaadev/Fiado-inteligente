import assert from 'node:assert/strict'
import test from 'node:test'
import {
  cumprimentoPorHora,
  limparNome,
  montarSaudacao,
  nomeAPartirDoEmail,
  nomeCompleto,
  primeiroNome,
  validarNome,
  validarSobrenome,
} from '../src/utils/saudacao.js'

test('cumprimento segue a hora local', () => {
  assert.equal(cumprimentoPorHora(5), 'Bom dia')
  assert.equal(cumprimentoPorHora(11), 'Bom dia')
  assert.equal(cumprimentoPorHora(12), 'Boa tarde')
  assert.equal(cumprimentoPorHora(17), 'Boa tarde')
  assert.equal(cumprimentoPorHora(18), 'Boa noite')
  assert.equal(cumprimentoPorHora(23), 'Boa noite')
  assert.equal(cumprimentoPorHora(0), 'Boa noite')
  assert.equal(cumprimentoPorHora(4), 'Boa noite')
})

test('primeiro nome limpa espaços, HTML e pega só a primeira palavra', () => {
  assert.equal(primeiroNome('  Kauã Silva  '), 'Kauã')
  assert.equal(primeiroNome('<b>Maria</b> Souza'), 'Maria')
  assert.equal(limparNome('<b>Ana</b>'), 'Ana')
  assert.equal(validarNome(''), 'Informe o nome.')
  assert.equal(validarSobrenome(''), 'Informe o sobrenome.')
  assert.equal(validarNome('Kauã'), '')
  assert.equal(validarSobrenome('Pereira'), '')
})

test('saudação usa nome e sobrenome, e no modo curto só o primeiro nome', () => {
  const user = {
    email: 'kaua@exemplo.com',
    user_metadata: { nome: 'Kauã', sobrenome: 'Pereira' },
  }
  assert.equal(nomeCompleto(user), 'Kauã Pereira')
  assert.equal(montarSaudacao(user, new Date('2026-12-29T21:00:00')), 'Boa noite, Kauã Pereira')
  assert.equal(montarSaudacao(user, new Date('2026-12-29T21:00:00'), { curto: true }), 'Boa noite, Kauã')
})

test('fallback do e-mail capitaliza a parte antes do arroba sem números nem pontos', () => {
  assert.equal(nomeAPartirDoEmail('kaua.dev99@exemplo.com'), 'Kaua')
  assert.equal(nomeAPartirDoEmail('maria.loja@exemplo.com'), 'Maria')
  assert.equal(
    montarSaudacao({ email: '123@exemplo.com', user_metadata: {} }, new Date('2026-12-29T21:00:00')),
    'Boa noite!',
  )
})
