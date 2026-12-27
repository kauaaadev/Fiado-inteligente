import { supabase } from './supabase.js'

function mensagemDeFalha(nome, error, data) {
  const texto = String(error?.message || data?.erro || '').toLowerCase()
  if (
    texto.includes('not found') ||
    texto.includes('404') ||
    texto.includes('failed to send') ||
    texto.includes('failed to fetch') ||
    texto.includes('edge function')
  ) {
    if (nome === 'delete-account') {
      return 'A exclusão completa da conta ainda não foi publicada no Supabase. Publique a função delete-account e tente de novo.'
    }
    return 'O checkout do Mercado Pago ainda não foi publicado no Supabase. Publique a função mp-create-subscription e tente de novo.'
  }
  return data?.erro || error?.message || 'Não foi possível concluir a operação.'
}

export async function chamarFuncao(nome, body = {}) {
  if (!supabase) {
    throw new Error('Configure o arquivo .env com os dados do Supabase.')
  }

  const { data, error } = await supabase.functions.invoke(nome, { body })
  if (error || data?.erro) {
    throw new Error(mensagemDeFalha(nome, error, data))
  }
  return data
}
