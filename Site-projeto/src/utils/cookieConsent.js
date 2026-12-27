import { useEffect, useState } from 'react'

export const VERSAO_COOKIES = '2026-12-27'
export const CHAVE_COOKIES = 'fiado-cookie-consent'
export const EVENTO_COOKIES = 'fiado-cookie-consent'
export const EVENTO_PREFERENCIAS_COOKIES = 'fiado-cookie-preferencias'

export function lerConsentimentoCookies() {
  try {
    const bruto = localStorage.getItem(CHAVE_COOKIES)
    if (!bruto) return null
    const dados = JSON.parse(bruto)
    if (!dados || dados.versao !== VERSAO_COOKIES) return null
    return {
      versao: dados.versao,
      escolha: dados.anuncios ? 'todos' : 'essenciais',
      anuncios: Boolean(dados.anuncios),
      aceito_em: dados.aceito_em || null,
    }
  } catch {
    return null
  }
}

export function salvarConsentimentoCookies({ anuncios }) {
  const registro = {
    versao: VERSAO_COOKIES,
    escolha: anuncios ? 'todos' : 'essenciais',
    anuncios: Boolean(anuncios),
    aceito_em: new Date().toISOString(),
  }

  try {
    localStorage.setItem(CHAVE_COOKIES, JSON.stringify(registro))
  } catch {
    // segue com o estado em memória desta visita
  }

  window.dispatchEvent(new CustomEvent(EVENTO_COOKIES, { detail: registro }))
  return registro
}

export function ouvirConsentimentoCookies(callback) {
  function tratar(event) {
    callback(event.detail || lerConsentimentoCookies())
  }

  window.addEventListener(EVENTO_COOKIES, tratar)
  return () => window.removeEventListener(EVENTO_COOKIES, tratar)
}

export function abrirPreferenciasCookies() {
  window.dispatchEvent(new CustomEvent(EVENTO_PREFERENCIAS_COOKIES))
}

export function useCookieConsent() {
  const [consentimento, setConsentimento] = useState(() => {
    if (typeof window === 'undefined') return null
    return lerConsentimentoCookies()
  })

  useEffect(() => ouvirConsentimentoCookies(setConsentimento), [])

  return consentimento
}
