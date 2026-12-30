// Access Token: APP_USR-<app id numérico>-<MMDDYY>-<hash>-<user id>
// Public Key válida: APP_USR-<uuid>
const ACCESS_TOKEN = /^APP_USR-\d+-\d{6}-[A-Za-z0-9]+-\d+$/

export function chavePublicaPareceAccessToken(valor) {
  return ACCESS_TOKEN.test(String(valor || '').trim())
}

export function garantirChavePublicaSegura(valor) {
  if (!chavePublicaPareceAccessToken(valor)) return
  throw new Error(
    'VITE_MP_PUBLIC_KEY parece um Access Token do Mercado Pago. Use a Public Key, no formato APP_USR-uuid. O valor não foi exibido.',
  )
}
