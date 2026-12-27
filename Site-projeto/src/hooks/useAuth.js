import { useEffect, useState } from 'react'
import { supabase, supabaseConfigurado } from '../services/supabase.js'

export function useAuth() {
  const [user, setUser] = useState(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    if (!supabaseConfigurado || !supabase) {
      setCarregando(false)
      return undefined
    }

    let ativo = true

    supabase.auth.getSession().then(({ data }) => {
      if (!ativo) return
      setUser(data.session?.user ?? null)
      setCarregando(false)
    })

    const { data } = supabase.auth.onAuthStateChange((_evento, session) => {
      setUser(session?.user ?? null)
      setCarregando(false)
    })

    return () => {
      ativo = false
      data.subscription.unsubscribe()
    }
  }, [])

  async function entrar(email, senha) {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    })
    if (error) throw error
  }

  async function cadastrar(email, senha) {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: {
        data: {
          lgpd_consent_version: '2026-12-27',
          lgpd_consent_at: new Date().toISOString(),
        },
      },
    })
    if (error) throw error
    return data
  }

  async function sair() {
    if (!supabase) return
    await supabase.auth.signOut()
    setUser(null)
  }

  return { user, carregando, entrar, cadastrar, sair }
}
