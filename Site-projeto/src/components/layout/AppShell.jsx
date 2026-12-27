import { Outlet } from 'react-router-dom'
import Header from './Header.jsx'
import AppNav from './AppNav.jsx'
import Banner from '../ui/Banner.jsx'
import LegalFooter from './LegalFooter.jsx'
import VipWelcomePopup from '../billing/VipWelcomePopup.jsx'

function AppShell({ user, preview, fiado, billing, onSair }) {
  const migracaoPendente =
    fiado.capacidades.verificado &&
    !fiado.carregando &&
    (!fiado.capacidades.colunasCompletas || !fiado.capacidades.tabelaClientes)

  return (
    <div className="app-shell">
      <Header email={user.email} onSair={onSair} preview={preview} />
      <VipWelcomePopup billing={billing} preview={preview} />
      <main id="conteudo-principal" className="conteudo" tabIndex={-1}>
        {migracaoPendente && !preview ? (
          <Banner titulo="Atualize o banco para liberar o sistema completo">
            No SQL Editor do Supabase, execute o arquivo <code>supabase/migrations/0002_complete_mvp.sql</code>.
            Enquanto isso, o aplicativo continua listando e cadastrando dívidas com os campos básicos.
            {fiado.capacidades.detalheErro ? (
              <small className="banner-detalhe">
                <code>{fiado.capacidades.detalheErro}</code>
              </small>
            ) : null}
          </Banner>
        ) : null}

        {fiado.erroCarga ? (
          <Banner titulo="Não foi possível carregar os dados">{fiado.erroCarga}</Banner>
        ) : null}

        <AppNav
          preview={preview}
          totais={{ dividas: fiado.dividas.length, clientes: fiado.clientes.length }}
        />

        <div className="pagina-spa">
          <Outlet />
        </div>
      </main>
      <LegalFooter preview={preview} />
    </div>
  )
}

export default AppShell
