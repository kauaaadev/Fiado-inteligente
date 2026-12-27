const SCRIPT_ID = 'fiado-adsense-script'

function textoEnv(valor) {
  return String(valor || '').trim()
}

export function clienteAdSense() {
  return textoEnv(import.meta.env.VITE_ADSENSE_CLIENT_ID)
}

export function slotPrincipalAdSense() {
  return textoEnv(import.meta.env.VITE_ADSENSE_SLOT_MAIN)
}

export function adsenseConfigurado() {
  const cliente = clienteAdSense()
  const slot = slotPrincipalAdSense()
  return /^ca-pub-\d+$/.test(cliente) && /^\d+$/.test(slot)
}

export function aplicarPersonalizacaoAnuncios(personalizado) {
  if (typeof window === 'undefined') return
  window.adsbygoogle = window.adsbygoogle || []
  window.adsbygoogle.requestNonPersonalizedAds = personalizado ? 0 : 1
}

export function carregarScriptAdSense({ personalizado }) {
  if (typeof document === 'undefined' || !adsenseConfigurado()) {
    return Promise.resolve(false)
  }

  aplicarPersonalizacaoAnuncios(personalizado)

  const existente = document.getElementById(SCRIPT_ID)
  if (existente) return Promise.resolve(true)

  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.id = SCRIPT_ID
    script.async = true
    script.crossOrigin = 'anonymous'
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clienteAdSense())}`
    script.onload = () => resolve(true)
    script.onerror = () => reject(new Error('Não foi possível carregar o Google AdSense.'))
    document.head.appendChild(script)
  })
}

export function preencherSlotAdSense() {
  if (typeof window === 'undefined') return
  try {
    window.adsbygoogle = window.adsbygoogle || []
    window.adsbygoogle.push({})
  } catch {
    // o slot continua visível mesmo se o Google ainda não preencheu
  }
}
