const VARIAVEIS = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'VITE_MP_PUBLIC_KEY']
const OBRIGATORIAS_PRODUCAO = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']

function texto(valor) {
  return String(valor ?? '').trim()
}

function presente(nome, processEnv, envArquivo) {
  return Boolean(texto(processEnv?.[nome]) || texto(envArquivo?.[nome]))
}

export function nomesParecidos(processEnv = {}) {
  const achados = []
  for (const nome of Object.keys(processEnv)) {
    const normalizado = nome.trim().toUpperCase()
    if (VARIAVEIS.includes(normalizado) && nome !== normalizado) {
      achados.push(nome)
    }
  }
  return achados
}

export function montarDiagnosticoEnv({ processEnv = {}, envArquivo = {} } = {}) {
  const linhas = []
  const situacao = {}

  for (const nome of VARIAVEIS) {
    const ok = presente(nome, processEnv, envArquivo)
    situacao[nome] = ok
    linhas.push(`[diagnostico-env] ${nome}: ${ok ? 'presente' : 'ausente'}`)
  }

  for (const nome of ['VERCEL_ENV', 'VERCEL_GIT_COMMIT_REF']) {
    const valor = texto(processEnv[nome])
    if (valor) linhas.push(`[diagnostico-env] ${nome}: ${valor}`)
  }

  const sha = texto(processEnv.VERCEL_GIT_COMMIT_SHA)
  if (sha) linhas.push(`[diagnostico-env] VERCEL_GIT_COMMIT_SHA: ${sha.slice(0, 7)}`)

  for (const nome of nomesParecidos(processEnv)) {
    linhas.push(`[diagnostico-env] nome parecido: ${JSON.stringify(nome)}`)
  }

  const faltando = OBRIGATORIAS_PRODUCAO.filter((nome) => !situacao[nome])
  const producao = texto(processEnv.VERCEL_ENV) === 'production'
  const deveFalhar = producao && faltando.length > 0
  const mensagemFalha = deveFalhar
    ? `Build de produção interrompido: falta ${faltando.join(' e ')}. Cadastre em Vercel > Settings > Environment Variables > Production e depois faça Redeploy sem cache.`
    : ''

  return { linhas, situacao, faltando, deveFalhar, mensagemFalha }
}

export function aplicarDiagnosticoEnv(opcoes = {}) {
  const diagnostico = montarDiagnosticoEnv(opcoes)
  for (const linha of diagnostico.linhas) console.log(linha)
  if (diagnostico.deveFalhar) throw new Error(diagnostico.mensagemFalha)
  return diagnostico
}
