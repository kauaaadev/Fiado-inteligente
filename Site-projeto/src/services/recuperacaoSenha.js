import { supabase } from './supabase.js'
import {
  CHAVE_RECUPERACAO,
  urlDeLinkInvalido,
  urlDeRecuperacao,
} from '../utils/recuperacaoSenha.js'

const ouvintes = new Set()

function lerEstado() {
  try {
    return sessionStorage.getItem(CHAVE_RECUPERACAO) || ''
  } catch {
    return ''
  }
}

function gravarEstado(valor) {
  try {
    if (valor) sessionStorage.setItem(CHAVE_RECUPERACAO, valor)
    else sessionStorage.removeItem(CHAVE_RECUPERACAO)
  } catch {
    // A recuperação segue só nesta abertura da página.
  }
  ouvintes.forEach((ouvinte) => ouvinte(valor))
}

export function estadoRecuperacao() {
  return lerEstado()
}

export function marcarRecuperacao(valor = 'pronta') {
  gravarEstado(valor)
}

export function limparRecuperacao() {
  gravarEstado('')
}

export function assinarRecuperacao(ouvinte) {
  ouvintes.add(ouvinte)
  return () => ouvintes.delete(ouvinte)
}

export function capturarRetornoDeRecuperacao(href = typeof window === 'undefined' ? '' : window.location.href) {
  if (!href) return lerEstado()
  if (urlDeLinkInvalido(href)) {
    gravarEstado('invalido')
    return 'invalido'
  }
  if (urlDeRecuperacao(href)) {
    gravarEstado('pronta')
    return 'pronta'
  }
  return lerEstado()
}

capturarRetornoDeRecuperacao()

if (supabase) {
  supabase.auth.onAuthStateChange((evento) => {
    if (evento === 'PASSWORD_RECOVERY') gravarEstado('pronta')
  })
}
