import { supabase } from './supabase.js'

function mensagemNaoPublicada(nome) {
  if (nome === 'delete-account') {
    return 'A exclusão da conta não está disponível agora. Tente de novo mais tarde.'
  }
  if (nome === 'mp-authorize-subscription') {
    return 'A assinatura com cartão não está disponível agora. Tente de novo mais tarde.'
  }
  if (nome === 'mp-cancel-subscription') {
    return 'O cancelamento da renovação não está disponível agora. Tente de novo mais tarde.'
  }
  return 'O checkout do Mercado Pago não está disponível agora. Tente de novo mais tarde.'
}

function textoDoCorpo(corpo) {
  if (!corpo || typeof corpo !== 'object') return ''
  return corpo.erro || ''
}

async function lerCorpoDoErro(error) {
  const contexto = error?.context
  if (!contexto || typeof contexto.json !== 'function') {
    return { status: null, corpo: null }
  }

  const status = typeof contexto.status === 'number' ? contexto.status : null
  try {
    const corpo = await contexto.json()
    return { status, corpo }
  } catch {
    return { status, corpo: null }
  }
}

function falhaDeRede(error) {
  const nome = String(error?.name || '')
  const texto = String(error?.message || '').toLowerCase()
  return (
    nome === 'FunctionsFetchError' ||
    texto.includes('failed to send') ||
    texto.includes('failed to fetch') ||
    texto.includes('network')
  )
}

function registrarFalha(nome, status, error) {
  console.error('[Fiado] Falha na função', {
    nome,
    status: status || null,
    tipo: error?.name || 'erro',
  })
}

export async function chamarFuncao(nome, body = {}) {
  if (!supabase) {
    throw new Error('Não foi possível conectar agora. Tente de novo mais tarde.')
  }

  const { data, error } = await supabase.functions.invoke(nome, { body })
  if (!error && !data?.erro) return data

  const { status, corpo } = await lerCorpoDoErro(error)
  const detalhe = textoDoCorpo(corpo) || data?.erro || ''

  if (status === 404 || (!status && falhaDeRede(error))) {
    registrarFalha(nome, status, error)
    throw new Error(mensagemNaoPublicada(nome))
  }

  registrarFalha(nome, status, error)

  if (detalhe) throw new Error(detalhe)
  if (status) throw new Error(`Não foi possível concluir a operação (HTTP ${status}).`)
  throw new Error('Não foi possível concluir a operação.')
}
