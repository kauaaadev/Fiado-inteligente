const agora = new Date()

function isoDiasAtras(dias) {
  const data = new Date(agora)
  data.setDate(agora.getDate() - dias)
  return data.toISOString()
}

function dataDiasAtras(dias) {
  const data = new Date(agora)
  data.setDate(agora.getDate() - dias)
  const dia = String(data.getDate()).padStart(2, '0')
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  return `${dia}/${mes}/${data.getFullYear()}`
}

export const usuarioExemplo = {
  id: 'preview-user',
  email: 'maria.loja@exemplo.com',
  user_metadata: {
    nome: 'Maria',
    sobrenome: 'Souza',
  },
}

export const clientesExemplo = [
  {
    id: 1,
    user_id: 'preview-user',
    nome: 'Ana Souza',
    telefone: '11987654321',
    observacao: 'Prefere pagar no sábado.',
    created_at: isoDiasAtras(20),
  },
  {
    id: 2,
    user_id: 'preview-user',
    nome: 'Carlos Mendes',
    telefone: '21999887766',
    observacao: '',
    created_at: isoDiasAtras(12),
  },
  {
    id: 3,
    user_id: 'preview-user',
    nome: 'Juliana Lima',
    telefone: '',
    observacao: 'Anotar o WhatsApp na próxima visita.',
    created_at: isoDiasAtras(4),
  },
]

export const dividasExemplo = [
  {
    id: 101,
    user_id: 'preview-user',
    cliente_id: 1,
    nome: 'Ana Souza',
    telefone: '11987654321',
    produto: 'Cesta básica + leite',
    valor: 86.5,
    valor_pago: 0,
    status: 'aberto',
    data: dataDiasAtras(2),
    vencimento: dataDiasAtras(-5),
    observacao: 'Pediu para anotar no caderno também.',
    pago_em: null,
    created_at: isoDiasAtras(2),
  },
  {
    id: 102,
    user_id: 'preview-user',
    cliente_id: 2,
    nome: 'Carlos Mendes',
    telefone: '21999887766',
    produto: 'Ração 15kg',
    valor: 149.9,
    valor_pago: 50,
    status: 'parcial',
    data: dataDiasAtras(6),
    vencimento: dataDiasAtras(2),
    observacao: 'Pagou R$ 50,00 em duas vezes.',
    pago_em: null,
    created_at: isoDiasAtras(6),
  },
  {
    id: 103,
    user_id: 'preview-user',
    cliente_id: 3,
    nome: 'Juliana Lima',
    telefone: '',
    produto: 'Material escolar',
    valor: 42,
    valor_pago: 0,
    status: 'aberto',
    data: dataDiasAtras(1),
    observacao: '',
    pago_em: null,
    created_at: isoDiasAtras(1),
  },
  {
    id: 104,
    user_id: 'preview-user',
    cliente_id: 1,
    nome: 'Ana Souza',
    telefone: '11987654321',
    produto: 'Gás de cozinha',
    valor: 110,
    valor_pago: 110,
    status: 'pago',
    data: dataDiasAtras(15),
    observacao: '',
    pago_em: isoDiasAtras(8),
    created_at: isoDiasAtras(15),
  },
  {
    id: 105,
    user_id: 'preview-user',
    cliente_id: 2,
    nome: 'Carlos Mendes',
    telefone: '21999887766',
    produto: 'Areia para gato',
    valor: 28.9,
    valor_pago: 28.9,
    status: 'pago',
    data: dataDiasAtras(18),
    observacao: 'Pago em dinheiro.',
    pago_em: isoDiasAtras(10),
    created_at: isoDiasAtras(18),
  },
  {
    id: 106,
    user_id: 'preview-user',
    cliente_id: 3,
    nome: 'Juliana Lima',
    telefone: '',
    produto: 'Caderno e canetas',
    valor: 35,
    valor_pago: 0,
    status: 'aberto',
    data: dataDiasAtras(41),
    observacao: 'Combinou de pagar no mês passado.',
    pago_em: null,
    created_at: isoDiasAtras(41),
  },
]

export const pagamentosExemplo = [
  {
    id: 201,
    user_id: 'preview-user',
    divida_id: 102,
    valor: 20,
    pago_em: isoDiasAtras(4),
    created_at: isoDiasAtras(4),
  },
  {
    id: 202,
    user_id: 'preview-user',
    divida_id: 102,
    valor: 30,
    pago_em: isoDiasAtras(1),
    created_at: isoDiasAtras(1),
  },
  {
    id: 203,
    user_id: 'preview-user',
    divida_id: 104,
    valor: 110,
    pago_em: isoDiasAtras(8),
    created_at: isoDiasAtras(8),
  },
  {
    id: 204,
    user_id: 'preview-user',
    divida_id: 105,
    valor: 28.9,
    pago_em: isoDiasAtras(10),
    created_at: isoDiasAtras(10),
  },
]

export const assinaturaExemplo = {
  id: 1,
  user_id: 'preview-user',
  plano: 'gratis',
  plan: 'gratis',
  ciclo: 'mensal',
  status: 'ativa',
  trial_started_at: null,
  trial_ends_at: null,
  next_billing_date: null,
  renovacao_em: null,
  payment_method_type: null,
  payment_method_label: null,
  payment_method_configured: false,
  auto_renew: false,
  store_name: '',
  origem: 'preview',
}

export const faturasExemplo = [
  {
    id: 503,
    user_id: 'preview-user',
    plano: 'gratis',
    ciclo: 'mensal',
    valor: 0,
    status: 'paga',
    emitida_em: isoDiasAtras(20),
    recibo_url: '',
  },
]
