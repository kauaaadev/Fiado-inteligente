import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  EVENTO_PREFERENCIAS_COOKIES,
  lerConsentimentoCookies,
  salvarConsentimentoCookies,
  useCookieConsent,
} from '../../utils/cookieConsent.js'
import { comPreview } from '../../utils/rotas.js'

function CookieConsentBanner({ preview = false }) {
  const consentimento = useCookieConsent()
  const [aberto, setAberto] = useState(() => !lerConsentimentoCookies())
  const [preferencias, setPreferencias] = useState(false)
  const [anuncios, setAnuncios] = useState(Boolean(consentimento?.anuncios))

  useEffect(() => {
    function abrir() {
      const atual = lerConsentimentoCookies()
      setAnuncios(Boolean(atual?.anuncios))
      setPreferencias(true)
      setAberto(true)
    }

    window.addEventListener(EVENTO_PREFERENCIAS_COOKIES, abrir)
    return () => window.removeEventListener(EVENTO_PREFERENCIAS_COOKIES, abrir)
  }, [])

  const visivel = aberto || !consentimento

  useEffect(() => {
    document.body.classList.toggle('cookies-abertos', visivel)
    return () => document.body.classList.remove('cookies-abertos')
  }, [visivel])

  useEffect(() => {
    if (!visivel) return undefined

    function onKey(event) {
      if (event.key === 'Escape' && preferencias) {
        setPreferencias(false)
      }
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [visivel, preferencias])

  if (!visivel) return null

  function gravar(aceitaAnuncios) {
    salvarConsentimentoCookies({ anuncios: aceitaAnuncios })
    setAnuncios(Boolean(aceitaAnuncios))
    setPreferencias(false)
    setAberto(false)
  }

  return (
    <div
      className="aviso-cookies"
      role="dialog"
      aria-modal="false"
      aria-labelledby="aviso-cookies-titulo"
      aria-label="Aceitação de cookies"
      aria-live="polite"
    >
      <div className="aviso-cookies-texto">
        <strong id="aviso-cookies-titulo">Aceitação de Cookies</strong>
        <p>
          Cookies essenciais mantêm a sessão, a segurança e o tema. No plano Grátis, o Google AdSense
          pode usar cookies de anúncio. Leia a{' '}
          <Link to={comPreview('/privacidade', preview)}>Política de Privacidade</Link> e o{' '}
          <Link to={comPreview('/lgpd', preview)}>Portal LGPD</Link>.
        </p>

        {preferencias ? (
          <div className="aviso-cookies-preferencias">
            <label>
              <input type="checkbox" checked disabled />
              <span>Cookies essenciais (sempre ativos): sessão, segurança e tema.</span>
            </label>
            <label>
              <input
                type="checkbox"
                checked={anuncios}
                onChange={(event) => setAnuncios(event.target.checked)}
              />
              <span>Cookies de anúncio do Google AdSense no plano Grátis.</span>
            </label>
          </div>
        ) : null}
      </div>

      <div className="aviso-cookies-acoes">
        {preferencias ? (
          <button type="button" className="botao botao-primario" onClick={() => gravar(anuncios)}>
            Salvar preferências
          </button>
        ) : (
          <>
            <button type="button" className="botao botao-primario" onClick={() => gravar(true)}>
              Aceitar todos
            </button>
            <button type="button" className="botao botao-secundario" onClick={() => gravar(false)}>
              Apenas essenciais
            </button>
            <button
              type="button"
              className="botao botao-fantasma"
              onClick={() => {
                setAnuncios(Boolean(consentimento?.anuncios))
                setPreferencias(true)
              }}
            >
              Preferências
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default CookieConsentBanner
