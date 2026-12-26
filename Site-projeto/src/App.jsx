import { useEffect, useMemo, useState } from 'react'
import Login from './components/auth/Login.jsx'
import ToastStack from './components/ui/ToastStack.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ConfiguracaoPendente from './pages/ConfiguracaoPendente.jsx'
import { useAuth } from './hooks/useAuth.js'
import { useFiado } from './hooks/useFiado.js'
import { useToast } from './hooks/useToast.js'
import { supabaseConfigurado } from './services/supabase.js'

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
        })
      })
    }
    return () => {
      ativo = false
    }
  }, [preview])

  const user = preview ? previewDados?.user : auth.user
  const fiado = useFiado(user, preview ? previewDados : null)

  const telaCarregando = preview ? !previewDados : auth.carregando

  const conteudo = useMemo(() => {
    if (!preview && !supabaseConfigurado) {
      return <ConfiguracaoPendente />
    }

    if (telaCarregando) {
      return (
        <div className="tela-carregando">
          <div className="spinner" />
          <p>Carregando o Fiado Inteligente...</p>
        </div>
      )
    }

    if (!user) {
      return (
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
    }

    return (
      <Dashboard
        user={user}
        preview={preview}
        fiado={fiado}
        toast={toast}
        onSair={async () => {
          if (preview) {
            window.location.search = ''
            return
          }
          await auth.sair()
        }}
      />
    )
  }, [auth, authAviso, authCarregando, authErro, fiado, preview, telaCarregando, toast, user])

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
