import { Link } from 'react-router-dom'
import { comPreview } from '../../utils/rotas.js'

function AvisoLimite({ preview, texto }) {
  return (
    <div className="banner">
      <strong>Limite do plano Grátis</strong>
      <div>
        {texto}{' '}
        <Link to={comPreview('/pagamentos', preview)}>Ver Plano VIP</Link>
      </div>
    </div>
  )
}

export default AvisoLimite
