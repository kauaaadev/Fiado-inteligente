import { NavLink } from 'react-router-dom'
import { comPreview } from '../../utils/rotas.js'

function AppNav({ preview, totais }) {
  const links = [
    { to: '/', rotulo: 'Dívidas', total: totais.dividas },
    { to: '/clientes', rotulo: 'Clientes', total: totais.clientes },
    { to: '/relatorios', rotulo: 'Relatórios' },
    { to: '/pagamentos', rotulo: 'Pagamentos' },
  ]

  return (
    <nav className="abas" aria-label="Seções do sistema">
      {links.map((link) => (
        <NavLink
          key={link.to}
          to={comPreview(link.to, preview)}
          end={link.to === '/'}
          className={({ isActive }) => `aba ${isActive ? 'ativa' : ''}`}
        >
          {link.rotulo}
          {typeof link.total === 'number' ? <span>{link.total}</span> : null}
        </NavLink>
      ))}
    </nav>
  )
}

export default AppNav
