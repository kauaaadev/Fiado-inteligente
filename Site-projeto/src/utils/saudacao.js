const LIMITE_NOME = 80

export function limparNome(valor) {
  return String(valor || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, LIMITE_NOME)
}

function validarParte(valor, rotulo) {
  const nome = limparNome(valor)
  if (!nome) return `Informe ${rotulo}.`
  if (nome.length < 2) return `${rotulo} precisa ter pelo menos 2 letras.`
  if (String(valor || '').trim().length > LIMITE_NOME) return `${rotulo} pode ter no máximo 80 caracteres.`
  if (!/\p{L}/u.test(nome)) return `Use letras em ${rotulo.toLowerCase()}.`
  return ''
}

export function validarNome(valor) {
  return validarParte(valor, 'o nome')
}

export function validarSobrenome(valor) {
  return validarParte(valor, 'o sobrenome')
}

export function primeiroNome(valor) {
  const nome = limparNome(valor)
  if (!nome) return ''
  return nome.split(' ')[0]
}

export function cumprimentoPorHora(hora) {
  const numero = Number(hora)
  if (!Number.isFinite(numero)) return 'Olá'
  if (numero >= 5 && numero < 12) return 'Bom dia'
  if (numero >= 12 && numero < 18) return 'Boa tarde'
  return 'Boa noite'
}

export function nomeAPartirDoEmail(email) {
  const local = String(email || '').split('@')[0] || ''
  const limpo = local
    .replace(/[0-9._+-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!limpo) return ''
  const primeiro = limpo.split(' ')[0]
  return primeiro.charAt(0).toLocaleUpperCase('pt-BR') + primeiro.slice(1).toLocaleLowerCase('pt-BR')
}

export function partesDoNome(user) {
  const metadata = user?.user_metadata || {}
  const nome = limparNome(metadata.nome || '')
  const sobrenome = limparNome(metadata.sobrenome || '')
  if (nome && sobrenome) return { nome: primeiroNome(nome), sobrenome }
  if (nome.includes(' ')) {
    const partes = nome.split(' ')
    return { nome: partes[0], sobrenome: partes.slice(1).join(' ') }
  }
  return { nome: nome || nomeAPartirDoEmail(user?.email), sobrenome }
}

export function nomeCompleto(user) {
  const { nome, sobrenome } = partesDoNome(user)
  return [nome, sobrenome].filter(Boolean).join(' ')
}

export function montarSaudacao(user, agora = new Date(), { curto = false } = {}) {
  const cumprimento = cumprimentoPorHora(agora.getHours())
  const partes = partesDoNome(user)
  const nome = curto ? partes.nome : nomeCompleto(user)
  return nome ? `${cumprimento}, ${nome}` : `${cumprimento}!`
}

export function precisaPedirNome(user) {
  if (!user?.id) return false
  const metadata = user.user_metadata || {}
  return !limparNome(metadata.nome) || !limparNome(metadata.sobrenome)
}
