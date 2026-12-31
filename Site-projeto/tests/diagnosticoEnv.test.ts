import assert from 'node:assert/strict'
import test from 'node:test'
import { montarDiagnosticoEnv, nomesParecidos } from '../src/config/diagnosticoEnv.js'

const SEGREDO = 'valor-que-nao-pode-aparecer'

test('diagnóstico diz só presente ou ausente e não inclui valor', () => {
  const diagnostico = montarDiagnosticoEnv({
    processEnv: {
      VITE_SUPABASE_URL: SEGREDO,
      VERCEL_ENV: 'preview',
      VERCEL_GIT_COMMIT_REF: 'cursor/diagnostico-env-vercel-35d9',
      VERCEL_GIT_COMMIT_SHA: 'abcdef1234567890',
    },
    envArquivo: {},
  })

  const texto = diagnostico.linhas.join('\n')
  assert.match(texto, /VITE_SUPABASE_URL: presente/)
  assert.match(texto, /VITE_SUPABASE_ANON_KEY: ausente/)
  assert.match(texto, /VITE_MP_PUBLIC_KEY: ausente/)
  assert.match(texto, /VERCEL_ENV: preview/)
  assert.match(texto, /VERCEL_GIT_COMMIT_SHA: abcdef1/)
  assert.equal(texto.includes(SEGREDO), false)
  assert.equal(texto.includes(String(SEGREDO.length)), false)
  assert.equal(diagnostico.deveFalhar, false)
})

test('produção falha só quando falta variável obrigatória do Supabase', () => {
  const faltando = montarDiagnosticoEnv({
    processEnv: { VERCEL_ENV: 'production', VITE_MP_PUBLIC_KEY: SEGREDO },
    envArquivo: {},
  })
  assert.equal(faltando.deveFalhar, true)
  assert.match(faltando.mensagemFalha, /VITE_SUPABASE_URL/)
  assert.match(faltando.mensagemFalha, /VITE_SUPABASE_ANON_KEY/)
  assert.match(faltando.mensagemFalha, /Redeploy sem cache/)
  assert.equal(faltando.mensagemFalha.includes(SEGREDO), false)

  const completo = montarDiagnosticoEnv({
    processEnv: { VERCEL_ENV: 'production' },
    envArquivo: {
      VITE_SUPABASE_URL: SEGREDO,
      VITE_SUPABASE_ANON_KEY: SEGREDO,
    },
  })
  assert.equal(completo.deveFalhar, false)
})

test('build local ou Docker sem VERCEL_ENV não falha', () => {
  const diagnostico = montarDiagnosticoEnv({ processEnv: {}, envArquivo: {} })
  assert.equal(diagnostico.deveFalhar, false)
})

test('nome parecido mostra o nome com espaço e não o valor', () => {
  const nomes = nomesParecidos({
    'VITE_SUPABASE_URL ': SEGREDO,
    vite_mp_public_key: SEGREDO,
    VITE_SUPABASE_ANON_KEY: SEGREDO,
  })
  assert.deepEqual(nomes.sort(), ['VITE_SUPABASE_URL ', 'vite_mp_public_key'])
})
