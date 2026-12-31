export function traduzirErroAuth(mensagem) {
  const texto = String(mensagem || '').toLowerCase()
  if (texto.includes('invalid login')) return 'E-mail ou senha incorretos.'
  if (texto.includes('already registered') || texto.includes('already been registered')) {
    return 'Este e-mail já está cadastrado. Tente entrar.'
  }
  if (texto.includes('email not confirmed')) return 'Confirme o e-mail antes de entrar.'
  if (texto.includes('different from the old password')) {
    return 'A nova senha precisa ser diferente da senha anterior.'
  }
  if (texto.includes('password')) return 'A senha não atende aos requisitos mínimos.'
  if (texto.includes('failed to fetch') || texto.includes('network')) {
    return 'Não foi possível conectar ao servidor. Tente de novo.'
  }
  return mensagem || 'Não foi possível autenticar agora.'
}
