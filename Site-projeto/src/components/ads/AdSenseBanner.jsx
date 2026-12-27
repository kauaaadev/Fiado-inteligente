import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  adsenseConfigurado,
  carregarScriptAdSense,
  clienteAdSense,
  preencherSlotAdSense,
  slotPrincipalAdSense,
} from '../../services/adsense.js'
import { assinaturaVipAtiva } from '../../utils/planos.js'
import { useCookieConsent } from '../../utils/cookieConsent.js'
import { comPreview } from '../../utils/rotas.js'

function AdSenseBanner({ billing, preview = false }) {
  const consentimento = useCookieConsent()
  const slotRef = useRef(null)
  const [scriptPronto, setScriptPronto] = useState(false)
  const vip = assinaturaVipAtiva(billing.assinatura)
  const mostrar = !billing.carregando && !vip && Boolean(consentimento)
  const configurado = adsenseConfigurado()

  useEffect(() => {
    if (!mostrar || !configurado) return undefined

    let ativo = true
    carregarScriptAdSense({ personalizado: Boolean(consentimento.anuncios) })
      .then(() => {
        if (ativo) setScriptPronto(true)
      })
      .catch(() => {
        if (ativo) setScriptPronto(false)
      })

    return () => {
      ativo = false
    }
  }, [mostrar, configurado, consentimento])

  useEffect(() => {
    if (!mostrar || !configurado || !scriptPronto || !slotRef.current) return
    if (slotRef.current.getAttribute('data-adsbygoogle-status')) return
    preencherSlotAdSense()
  }, [mostrar, configurado, scriptPronto, consentimento])

  if (!mostrar) return null

  if (!configurado) {
    return (
      <aside className="anuncio-slot anuncio-placeholder" aria-label="Espaço de anúncio do plano Grátis">
        <small>Anúncio · Plano Grátis</small>
        <p>Este espaço exibe o Google AdSense quando as chaves do anúncio estiverem configuradas.</p>
        <Link to={comPreview('/pagamentos', preview)}>Remover anúncios com o Plano VIP</Link>
      </aside>
    )
  }

  return (
    <aside className="anuncio-slot" aria-label="Anúncio">
      <small>Anúncio</small>
      <ins
        key={consentimento.anuncios ? 'personalizado' : 'essencial'}
        ref={slotRef}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={clienteAdSense()}
        data-ad-slot={slotPrincipalAdSense()}
        data-ad-format="auto"
        data-full-width-responsive="true"
        data-npa={consentimento.anuncios ? '0' : '1'}
      />
      <Link to={comPreview('/pagamentos', preview)}>Remover anúncios com o Plano VIP</Link>
    </aside>
  )
}

export default AdSenseBanner
