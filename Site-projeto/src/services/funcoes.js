import { supabase } from './supabase.js'

function mensagemNaoPublicada(nome) {
  if (nome === 'delete-account') {
    return 'A exclusão completa da conta ainda não foi publicada no Supabase. Publique a função delete-account e tente de novo.'
  }
  if (nome === 'mp-authorize-subscription') {
    return 'A assinatura com cartão no site ainda não foi publicada no Supabase. Publique a função mp-authorize-subscription e tente de novo.'
  }
  if (nome === 'mp-cancel-subscription') {
    return 'O cancelamento da renovação ainda não foi publicado no Supabase. Publique a função mp-cancel-subscription e tente de novo.'
  }
  return 'O checkout do Mercado Pago ainda não foi publicado no Supabase. Publique a função mp-create-subscription e tente de novo.'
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
    throw new Error('Configure o arquivo .env com os dados do Supabase.')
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
