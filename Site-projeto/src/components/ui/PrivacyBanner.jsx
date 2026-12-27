import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { comPreview } from '../../utils/rotas.js'

const CHAVE = 'fiado-aviso-privacidade'

function PrivacyBanner({ preview = false }) {
  const [visivel, setVisivel] = useState(false)

  useEffect(() => {
    try {
      setVisivel(localStorage.getItem(CHAVE) !== 'visto')
    } catch {
      setVisivel(true)
    }
  }, [])

  if (!visivel) return null

  function aceitar() {
    try {
      localStorage.setItem(CHAVE, 'visto')
    } catch {
      // segue sem persistir
    }
    setVisivel(false)
  }

  return (
    <div className="aviso-privacidade" role="dialog" aria-label="Aviso de privacidade e armazenamento local">
      <div>
        <strong>Aviso de Privacidade e Armazenamento Local</strong>
        <p>
          Usamos só armazenamento essencial: sessão de autenticação e preferência de tema. Não há rastreadores de anúncio.
          Leia a <Link to={comPreview('/privacidade', preview)}>Política de Privacidade</Link> e o{' '}
          <Link to={comPreview('/lgpd', preview)}>Portal LGPD</Link>.
        </p>
      </div>
      <button type="button" className="botao botao-primario" onClick={aceitar}>
        Entendi
      </button>
    </div>
  )
}

export default PrivacyBanner
