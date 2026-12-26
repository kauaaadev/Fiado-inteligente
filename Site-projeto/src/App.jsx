import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Login from './components/auth/Login.jsx'
import ToastStack from './components/ui/ToastStack.jsx'
import AppShell from './components/layout/AppShell.jsx'
import ConfiguracaoPendente from './pages/ConfiguracaoPendente.jsx'
import DividasPage from './pages/DividasPage.jsx'
import ClientesPage from './pages/ClientesPage.jsx'
import PaymentsPage from './pages/PaymentsPage.jsx'
import { useAuth } from './hooks/useAuth.js'
import { useFiado } from './hooks/useFiado.js'
import { useBilling } from './hooks/useBilling.js'
import { useToast } from './hooks/useToast.js'
import { supabaseConfigurado } from './services/supabase.js'
import { comPreview } from './utils/rotas.js'

function previewAtivo() {
  if (!import.meta.env.DEV) return false
  return new URLSearchParams(window.location.search).get('preview') === '1'
}

function App() {
  const preview = previewAtivo()
  const toast = useToast()
  const auth = useAuth()
  const [previewDados, setPreviewDados] = useState(null)
  const [authCarregando, setAuthCarregando] = useState(false)
  const [authErro, setAuthErro] = useState('')
  const [authAviso, setAuthAviso] = useState('')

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

  async function sair() {
    if (preview) {
      window.location.assign('/')
      return
    }
    await auth.sair()
  }

  let conteudo = null

  if (!preview && !supabaseConfigurado) {
    conteudo = <ConfiguracaoPendente />
  } else if (telaCarregando) {
    conteudo = (
      <div className="tela-carregando">
        <div className="spinner" />
        <p>Carregando o Fiado Inteligente...</p>
      </div>
    )
  } else if (!user) {
    conteudo = (
      <Login
        carregando={authCarregando}
        erro={authErro}
        aviso={authAviso}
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
        onCadastrar={async (email, senha) => {
          setAuthCarregando(true)
          setAuthErro('')
          setAuthAviso('')
          try {
            const data = await auth.cadastrar(email, senha)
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
          element={<AppShell user={user} preview={preview} fiado={fiado} onSair={sair} />}
        >
          <Route path="/" element={<DividasPage fiado={fiado} billing={billing} toast={toast} preview={preview} />} />
          <Route path="/clientes" element={<ClientesPage fiado={fiado} billing={billing} toast={toast} preview={preview} />} />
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
      {conteudo}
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
  return mensagem || 'Não foi possível autenticar agora.'
}

export default App
