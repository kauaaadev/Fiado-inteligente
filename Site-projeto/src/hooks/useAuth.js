import { useEffect, useState } from 'react'
import { supabase, supabaseConfigurado } from '../services/supabase.js'
import {
  assinarRecuperacao,
  estadoRecuperacao,
  limparRecuperacao,
} from '../services/recuperacaoSenha.js'
import { limparNome, validarNome, validarSobrenome } from '../utils/saudacao.js'

export function useAuth() {
  const [user, setUser] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [recuperacao, setRecuperacao] = useState(() => estadoRecuperacao())

  useEffect(() => assinarRecuperacao(setRecuperacao), [])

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

  async function cadastrar(email, senha, nomeInformado, sobrenomeInformado) {
    const erroNome = validarNome(nomeInformado)
    if (erroNome) throw new Error(erroNome)
    const erroSobrenome = validarSobrenome(sobrenomeInformado)
    if (erroSobrenome) throw new Error(erroSobrenome)

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: {
        data: {
          nome: limparNome(nomeInformado),
          sobrenome: limparNome(sobrenomeInformado),
          lgpd_consent_version: '2026-12-27',
          lgpd_consent_at: new Date().toISOString(),
        },
      },
    })
    if (error) throw error
    return data
  }

  async function atualizarNome(nomeInformado, sobrenomeInformado) {
    const erroNome = validarNome(nomeInformado)
    if (erroNome) throw new Error(erroNome)
    const erroSobrenome = validarSobrenome(sobrenomeInformado)
    if (erroSobrenome) throw new Error(erroSobrenome)

    const { data, error } = await supabase.auth.updateUser({
      data: {
        nome: limparNome(nomeInformado),
        sobrenome: limparNome(sobrenomeInformado),
      },
    })
    if (error) throw error
    if (data?.user) setUser(data.user)
    return data?.user || null
  }

  async function pedirRecuperacao(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    })
    if (error) {
      const falha = new Error(error.message || 'Não foi possível enviar o link agora.')
      falha.status = error.status
      throw falha
    }
  }

  async function redefinirSenha(senha) {
    const { data, error } = await supabase.auth.updateUser({ password: senha })
    if (error) throw error
    limparRecuperacao()
    if (data?.user) setUser(data.user)
    return data?.user || null
  }

  async function sair() {
    if (!supabase) return
    limparRecuperacao()
    await supabase.auth.signOut()
    setUser(null)
  }

  return {
    user,
    carregando,
    recuperacao,
    entrar,
    cadastrar,
    atualizarNome,
    pedirRecuperacao,
    redefinirSenha,
    sair,
  }
}
