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

function detalheDeErro(tabela, error) {
  if (!error) return ''
  const codigo = error.code || 'sem-codigo'
  const mensagem = error.message || error.details || error.hint || 'erro sem mensagem'
  return `${tabela}: [${codigo}] ${mensagem}`
}

export async function detectarCapacidades() {
  const capacidades = {
    colunasCompletas: true,
    tabelaClientes: true,
    colunaVencimento: true,
    tabelaPagamentos: true,
    detalheErro: '',
    verificado: false,
  }

  if (!supabase) {
    capacidades.verificado = true
    return capacidades
  }

  const { error: erroDividas } = await supabase
    .from('dividas')
    .select(`id, ${COLUNAS_NOVAS}`)
    .limit(1)

  if (erroDividas) capacidades.colunasCompletas = false

  const { error: erroClientes } = await supabase
    .from('clientes')
    .select('id, user_id, nome, telefone, observacao')
    .limit(1)

  if (erroClientes) capacidades.tabelaClientes = false

  const { error: erroVencimento } = await supabase
    .from('dividas')
    .select('id, vencimento')
    .limit(1)

  if (erroVencimento) capacidades.colunaVencimento = false

  const { error: erroPagamentos } = await supabase
    .from('pagamentos')
    .select('id')
    .limit(1)

  if (erroPagamentos) capacidades.tabelaPagamentos = false

  if (erroDividas || erroClientes) {
    console.warn('[Fiado] Erro ao verificar schema no Supabase:', {
      dividas: erroDividas?.code || null,
      clientes: erroClientes?.code || null,
    })
    capacidades.detalheErro = [detalheDeErro('dividas', erroDividas), detalheDeErro('clientes', erroClientes)]
      .filter(Boolean)
      .join(' · ')
  }

  capacidades.verificado = true
  return capacidades
}
