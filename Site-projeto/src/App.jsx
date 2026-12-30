import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Login from './components/auth/Login.jsx'
import ToastStack from './components/ui/ToastStack.jsx'
import CookieConsentBanner from './components/legal/CookieConsentBanner.jsx'
import AppShell from './components/layout/AppShell.jsx'
import LegalShell from './components/layout/LegalShell.jsx'
import ConfiguracaoPendente from './pages/ConfiguracaoPendente.jsx'
import DividasPage from './pages/DividasPage.jsx'
import ClientesPage from './pages/ClientesPage.jsx'
import PaymentsPage from './pages/PaymentsPage.jsx'
import RelatoriosPage from './pages/RelatoriosPage.jsx'
import CheckoutPage from './pages/CheckoutPage.jsx'
import RedefinirSenhaPage from './pages/RedefinirSenhaPage.jsx'
import PrivacyPolicyPage from './pages/PrivacyPolicyPage.jsx'
import LgpdPage from './pages/LgpdPage.jsx'
import TermsPage from './pages/TermsPage.jsx'
import RefundPolicyPage from './pages/RefundPolicyPage.jsx'
import SkipLink from './components/layout/SkipLink.jsx'
import { useAuth } from './hooks/useAuth.js'
import { useFiado } from './hooks/useFiado.js'
import { useBilling } from './hooks/useBilling.js'
import { useToast } from './hooks/useToast.js'
import { supabaseConfigurado } from './services/supabase.js'
import { registrarConsentimento, limparCacheLocal } from './services/lgpdService.js'
import { comPreview } from './utils/rotas.js'
import { MENSAGEM_RECUPERACAO_NEUTRA, segundosDeEspera } from './utils/recuperacaoSenha.js'
import { limparRecuperacao } from './services/recuperacaoSenha.js'

function previewAtivo() {
  if (!import.meta.env.DEV) return false
  return new URLSearchParams(window.location.search).get('preview') === '1'
}

function App() {
  const preview = previewAtivo()
  const location = useLocation()
  const toast = useToast()
  const auth = useAuth()
  const [previewDados, setPreviewDados] = useState(null)
  const [authCarregando, setAuthCarregando] = useState(false)
  const [authErro, setAuthErro] = useState('')
  const [authAviso, setAuthAviso] = useState('')
  const [esperaRecuperacao, setEsperaRecuperacao] = useState(0)
  const [pedirNovoLink, setPedirNovoLink] = useState(false)

  useEffect(() => {
    if (!preview) return undefined
    let ativo = true
    if (import.meta.env.DEV) {
      import('./preview/dadosExemplo.js').then((modulo) => {
        if (!ativo) return
        setPreviewDados({
          user: modulo.usuarioExemplo,
          dividas: modulo.dividasExemplo,
          clientes: modulo.clientesExemplo,
          cobranca: {
            assinatura: modulo.assinaturaExemplo,
            faturas: modulo.faturasExemplo,
          },
        })
      })
    }
    return () => {
      ativo = false
    }
  }, [preview])

  const user = preview ? previewDados?.user : auth.user
  const fiado = useFiado(user, preview ? previewDados : null)
  const billing = useBilling(user, preview, preview ? previewDados?.cobranca : null)
  const telaCarregando = preview ? !previewDados : auth.carregando
  const rotaLegal = ['/privacidade', '/lgpd', '/termos', '/reembolso'].includes(location.pathname)

  useEffect(() => {
    if (esperaRecuperacao <= 0) return undefined
    const timer = window.setTimeout(() => setEsperaRecuperacao((atual) => Math.max(0, atual - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [esperaRecuperacao])

  useEffect(() => {
    const titulos = {
      '/': 'Dívidas',
      '/clientes': 'Clientes',
      '/relatorios': 'Relatórios',
      '/checkout': 'Checkout',
      '/pagamentos': 'Pagamentos',
      '/privacidade': 'Política de Privacidade',
      '/lgpd': 'Portal LGPD',
      '/termos': 'Termos de Uso',
      '/reembolso': 'Política de Reembolso',
      '/redefinir-senha': 'Redefinir senha',
    }
    const pagina = titulos[location.pathname]
    document.title = pagina ? `${pagina} · Fiado Inteligente` : 'Fiado Inteligente'
  }, [location.pathname])

  async function sair() {
    const userId = user?.id
    if (preview) {
      window.location.assign('/')
      return
    }
    await auth.sair()
    limparCacheLocal(userId)
  }

  const paginasLegais = (
    <LegalShell preview={preview} logado={Boolean(user)}>
      <Routes>
        <Route path="/privacidade" element={<PrivacyPolicyPage />} />
        <Route
          path="/lgpd"
          element={
            <LgpdPage
              user={user}
              preview={preview}
              previewDados={previewDados}
              billing={billing}
              toast={toast}
              onSair={sair}
              onSalvarNome={preview ? null : auth.atualizarNome}
            />
          }
        />
        <Route path="/termos" element={<TermsPage preview={preview} />} />
        <Route path="/reembolso" element={<RefundPolicyPage preview={preview} />} />
      </Routes>
    </LegalShell>
  )

  let conteudo = null

  if (telaCarregando && !rotaLegal) {
    conteudo = (
      <div className="tela-carregando">
        <div className="spinner" />
        <p>Carregando o Fiado Inteligente...</p>
      </div>
    )
  } else if (rotaLegal) {
    conteudo = paginasLegais
  } else if (!preview && !supabaseConfigurado) {
    conteudo = <ConfiguracaoPendente />
  } else if (!preview && (auth.recuperacao || location.pathname === '/redefinir-senha') && !pedirNovoLink) {
    conteudo = (
      <RedefinirSenhaPage
        preview={preview}
        estado={auth.recuperacao || (location.pathname === '/redefinir-senha' ? '' : '')}
        carregando={authCarregando}
        erro={authErro}
        onPedirOutro={() => {
          limparRecuperacao()
          setPedirNovoLink(true)
          setAuthErro('')
          setAuthAviso('')
        }}
        onSalvar={async (senha) => {
          setAuthCarregando(true)
          setAuthErro('')
          try {
            await auth.redefinirSenha(senha)
            window.history.replaceState({}, '', '/')
            toast.mostrar('Senha atualizada. Você já pode usar o sistema.', 'sucesso')
          } catch (error) {
            setAuthErro(traduzirErroAuth(error.message))
          } finally {
            setAuthCarregando(false)
          }
        }}
      />
    )
  } else if (!user || pedirNovoLink) {
    conteudo = (
      <Login
        preview={preview}
        modoInicial={pedirNovoLink ? 'recuperar' : 'entrar'}
        carregando={authCarregando}
        erro={authErro}
        aviso={authAviso}
        esperaRecuperacao={esperaRecuperacao}
        onRecuperar={async (email) => {
          setAuthCarregando(true)
          setAuthErro('')
          setAuthAviso('')
          try {
            await auth.pedirRecuperacao(email)
            setAuthAviso(MENSAGEM_RECUPERACAO_NEUTRA)
          } catch (error) {
            const espera = error.status === 429 ? (segundosDeEspera(error.message) || 60) : segundosDeEspera(error.message)
            if (espera > 0) {
              setEsperaRecuperacao(espera)
              setAuthErro(`Muitos pedidos de link. Aguarde ${espera} segundos para enviar de novo.`)
            } else {
              setAuthErro(traduzirErroAuth(error.message))
            }
          } finally {
            setAuthCarregando(false)
          }
        }}
        onEntrar={async (email, senha) => {
          setAuthCarregando(true)
          setAuthErro('')
          setAuthAviso('')
          try {
            await auth.entrar(email, senha)
          } catch (error) {
            setAuthErro(traduzirErroAuth(error.message))
          } finally {
            setAuthCarregando(false)
          }
        }}
        onCadastrar={async (email, senha, nome, sobrenome) => {
          setAuthCarregando(true)
          setAuthErro('')
          setAuthAviso('')
          try {
            const data = await auth.cadastrar(email, senha, nome, sobrenome)
            const novoUsuario = data?.user || data?.session?.user
            if (novoUsuario?.id) {
              try {
                await registrarConsentimento(novoUsuario.id, email)
              } catch {
                // consentimento local já foi aceito no formulário
              }
            }
            if (data?.session) {
              toast.mostrar('Conta criada. Você já pode usar o sistema.', 'sucesso')
            } else {
              setAuthAviso('Conta criada. Confirme o e-mail se o Supabase pedir e depois entre.')
            }
          } catch (error) {
            setAuthErro(traduzirErroAuth(error.message))
          } finally {
            setAuthCarregando(false)
          }
        }}
      />
    )
  } else {
    conteudo = (
      <Routes>
        <Route
          element={
            <AppShell
              user={user}
              preview={preview}
              fiado={fiado}
              billing={billing}
              onSair={sair}
              onSalvarNome={preview ? null : auth.atualizarNome}
            />
          }
        >
          <Route path="/" element={<DividasPage fiado={fiado} billing={billing} toast={toast} preview={preview} />} />
          <Route path="/clientes" element={<ClientesPage fiado={fiado} billing={billing} toast={toast} preview={preview} />} />
          <Route path="/relatorios" element={<RelatoriosPage fiado={fiado} billing={billing} preview={preview} />} />
          <Route path="/checkout" element={<CheckoutPage billing={billing} user={user} preview={preview} />} />
          <Route
            path="/pagamentos"
            element={<PaymentsPage fiado={fiado} billing={billing} toast={toast} preview={preview} />}
          />
          <Route path="*" element={<Navigate to={comPreview('/', preview)} replace />} />
        </Route>
      </Routes>
    )
  }

  return (
    <>
      <SkipLink />
      {conteudo}
      <CookieConsentBanner preview={preview} />
      <ToastStack toasts={toast.toasts} onRemover={toast.remover} />
    </>
  )
}

function traduzirErroAuth(mensagem) {
  const texto = String(mensagem || '').toLowerCase()
  if (texto.includes('invalid login')) return 'E-mail ou senha incorretos.'
  if (texto.includes('already registered') || texto.includes('already been registered')) {
    return 'Este e-mail já está cadastrado. Tente entrar.'
  }
  if (texto.includes('email not confirmed')) return 'Confirme o e-mail antes de entrar.'
  if (texto.includes('password')) return 'A senha não atende aos requisitos mínimos.'
  if (texto.includes('failed to fetch') || texto.includes('network')) {
    return 'Não foi possível conectar ao servidor. Tente de novo.'
  }
  return mensagem || 'Não foi possível autenticar agora.'
}

export default App
