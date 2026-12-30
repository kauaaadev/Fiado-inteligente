import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Header from './Header.jsx'
import NomeModal from './NomeModal.jsx'
import AppNav from './AppNav.jsx'
import Banner from '../ui/Banner.jsx'
import LegalFooter from './LegalFooter.jsx'
import VipWelcomePopup from '../billing/VipWelcomePopup.jsx'
import BotaoSuporteLojaPro from '../suporte/BotaoSuporteLojaPro.jsx'
import { precisaPedirNome } from '../../utils/saudacao.js'

function chaveNomePedido(userId) {
  return `fiado-nome-pedido-${userId || 'anon'}`
}

function jaPediuNome(userId) {
  try {
    return localStorage.getItem(chaveNomePedido(userId)) === 'visto'
  } catch {
    return false
  }
}

function marcarNomePedido(userId) {
  try {
    localStorage.setItem(chaveNomePedido(userId), 'visto')
  } catch {
    // a sessão segue sem persistir o aviso
  }
}

function AppShell({ user, preview, fiado, billing, onSair, onSalvarNome }) {
  const [editandoNome, setEditandoNome] = useState(false)
  const [salvandoNome, setSalvandoNome] = useState(false)
  const [erroNome, setErroNome] = useState('')
  const [pedidoDispensado, setPedidoDispensado] = useState(() => jaPediuNome(user?.id))
  const pedirNome = !preview && precisaPedirNome(user) && !pedidoDispensado
  const migracaoPendente =
    fiado.capacidades.verificado &&
    !fiado.carregando &&
    (!fiado.capacidades.colunasCompletas || !fiado.capacidades.tabelaClientes)

  async function salvarNome(nome, sobrenome) {
    if (!onSalvarNome) return
    setSalvandoNome(true)
    setErroNome('')
    try {
      await onSalvarNome(nome, sobrenome)
      marcarNomePedido(user.id)
      setPedidoDispensado(true)
      setEditandoNome(false)
    } catch (error) {
      setErroNome(error.message || 'Não foi possível salvar o nome.')
    } finally {
      setSalvandoNome(false)
    }
  }

  return (
    <div className="app-shell">
      <Header
        user={user}
        onSair={onSair}
        preview={preview}
        onEditarNome={onSalvarNome ? () => setEditandoNome(true) : null}
      />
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

        {erroNome ? <Banner titulo="Não foi possível salvar o nome">{erroNome}</Banner> : null}

        <AppNav
          preview={preview}
          totais={{ dividas: fiado.dividas.length, clientes: fiado.clientes.length }}
        />

        <div className="pagina-spa">
          <Outlet />
        </div>
      </main>
      <LegalFooter preview={preview} />
      <BotaoSuporteLojaPro assinatura={billing.assinatura} preview={preview} />

      <NomeModal
        aberto={pedirNome || editandoNome}
        user={user}
        obrigatorio={pedirNome && !editandoNome}
        salvando={salvandoNome}
        onSalvar={salvarNome}
        onFechar={() => {
          if (pedirNome) {
            marcarNomePedido(user.id)
            setPedidoDispensado(true)
          }
          setEditandoNome(false)
        }}
      />
    </div>
  )
}

export default AppShell
