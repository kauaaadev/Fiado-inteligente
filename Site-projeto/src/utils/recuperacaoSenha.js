export const CHAVE_RECUPERACAO = 'fiado-recuperacao-senha'
export const MENSAGEM_RECUPERACAO_NEUTRA =
  'Se este e-mail estiver cadastrado, enviamos um link para redefinir a senha. Confira a caixa de entrada e o spam.'

export function parametrosAuthDaUrl(href) {
  const url = new URL(href, 'https://fiado-inteligente.local')
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''))
  const ler = (chave) => hash.get(chave) || url.searchParams.get(chave) || ''
  return {
    type: ler('type'),
    error: ler('error'),
    errorCode: ler('error_code'),
  }
}

export function urlDeRecuperacao(href) {
  return parametrosAuthDaUrl(href).type === 'recovery'
}

export function urlDeLinkInvalido(href) {
  const parametros = parametrosAuthDaUrl(href)
  return parametros.errorCode === 'otp_expired' || parametros.error === 'access_denied'
}

export function segundosDeEspera(mensagem) {
  const texto = String(mensagem || '')
  const segundos = texto.match(/(\d+)\s*seconds?/i) || texto.match(/(\d+)\s*segundos?/i)
  if (segundos) return Math.max(1, Number(segundos[1]))
  if (/rate limit|too many|429|only request this after/i.test(texto)) return 60
  return 0
}

export function validarConfirmacaoSenha(senha, confirmacao) {
  if (!String(confirmacao || '')) return 'Confirme a nova senha.'
  if (senha !== confirmacao) return 'As senhas não são iguais.'
  return ''
}
