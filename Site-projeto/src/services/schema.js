import { supabase } from './supabase.js'

const COLUNAS_NOVAS = 'status, valor_pago, pago_em, observacao, telefone, cliente_id'

function mensagemDeErro(error) {
  return String(error?.message || error?.details || error?.hint || '').toLowerCase()
}

export function erroDeColunaAusente(error) {
  const texto = mensagemDeErro(error)
  return (
    texto.includes('column') ||
    texto.includes('schema cache') ||
    texto.includes('could not find') ||
    error?.code === 'PGRST204' ||
    error?.code === '42703'
  )
}

export function erroDeTabelaAusente(error) {
  const texto = mensagemDeErro(error)
  return (
    texto.includes('does not exist') ||
    texto.includes('schema cache') ||
    texto.includes('could not find the table') ||
    error?.code === 'PGRST205' ||
    error?.code === '42P01'
  )
}

export async function detectarCapacidades() {
  const capacidades = {
    colunasCompletas: false,
    tabelaClientes: false,
  }

  if (!supabase) return capacidades

  const { error: erroDividas } = await supabase
    .from('dividas')
    .select(`id, ${COLUNAS_NOVAS}`)
    .limit(1)

  capacidades.colunasCompletas = !erroDividas

  const { error: erroClientes } = await supabase
    .from('clientes')
    .select('id, user_id, nome, telefone, observacao')
    .limit(1)

  capacidades.tabelaClientes = !erroClientes

  return capacidades
}
