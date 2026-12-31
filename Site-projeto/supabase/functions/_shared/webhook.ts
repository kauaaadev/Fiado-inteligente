export function hex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function comparacaoConstante(a: string, b: string) {
  const esquerda = String(a || '')
  const direita = String(b || '')
  const tamanho = Math.max(esquerda.length, direita.length)
  let diferenca = esquerda.length === direita.length ? 0 : 1
  for (let i = 0; i < tamanho; i += 1) {
    diferenca |= (esquerda.charCodeAt(i) || 0) ^ (direita.charCodeAt(i) || 0)
  }
  return diferenca === 0
}

export function extrairPartesAssinatura(cabecalho: string) {
  const partes: Record<string, string> = {}
  for (const pedaco of String(cabecalho || '').split(',')) {
    const indice = pedaco.indexOf('=')
    if (indice <= 0) continue
    const chave = pedaco.slice(0, indice).trim()
    const valor = pedaco.slice(indice + 1).trim()
    if (chave) partes[chave] = valor
  }
  return partes
}

export function normalizarDataId(dataId: string) {
  const valor = String(dataId || '').trim()
  if (!valor) return ''
  return /^[a-zA-Z0-9]+$/.test(valor) ? valor.toLowerCase() : valor
}

export function montarManifesto(dataId: string, requestId: string, ts: string) {
  const partes: string[] = []
  if (dataId) partes.push(`id:${dataId};`)
  if (requestId) partes.push(`request-id:${requestId};`)
  if (ts) partes.push(`ts:${ts};`)
  return partes.join('')
}

export async function hmacSha256Hex(secret: string, manifesto: string) {
  const chave = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  return hex(await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode(manifesto)))
}

export async function validarAssinaturaWebhook(opcoes: {
  secret: string
  xSignature: string
  xRequestId: string
  dataId: string
}) {
  const secret = String(opcoes.secret || '')
  if (!secret) {
    return { ok: false, motivo: 'segredo_ausente' as const }
  }

  const partes = extrairPartesAssinatura(opcoes.xSignature)
  const dataId = normalizarDataId(opcoes.dataId)
  if (!partes.ts || !partes.v1 || !dataId) {
    return { ok: false, motivo: 'cabecalho_incompleto' as const }
  }

  const manifesto = montarManifesto(dataId, String(opcoes.xRequestId || ''), partes.ts)
  const digest = await hmacSha256Hex(secret, manifesto)
  if (!comparacaoConstante(digest, partes.v1.toLowerCase())) {
    return { ok: false, motivo: 'assinatura_invalida' as const }
  }

  return { ok: true, motivo: 'ok' as const }
}

export function dataIdDaQuery(url: URL) {
  return String(url.searchParams.get('data.id') || url.searchParams.get('data_id') || '')
}

export type TopicoWebhook =
  | 'subscription_preapproval'
  | 'subscription_authorized_payment'
  | 'subscription_preapproval_plan'
  | 'payment'
  | 'desconhecido'

export function classificarTopico(tipo: string): TopicoWebhook {
  const valor = String(tipo || '').trim().toLowerCase()
  if (valor === 'subscription_preapproval_plan' || valor.includes('preapproval_plan')) {
    return 'subscription_preapproval_plan'
  }
  if (valor === 'subscription_authorized_payment' || valor.includes('authorized_payment')) {
    return 'subscription_authorized_payment'
  }
  if (valor === 'subscription_preapproval' || valor === 'preapproval') {
    return 'subscription_preapproval'
  }
  if (valor === 'payment' || valor.startsWith('payment.')) {
    return 'payment'
  }
  return 'desconhecido'
}
