export const PLANOS = [
  {
    id: 'gratis',
    nome: 'Grátis',
    resumo: 'Para usar o fiado da loja sem mensalidade, com limites claros.',
    precoMensal: 0,
    precoAnual: 0,
    limites: { clientes: 15, dividasAbertas: 30 },
    beneficios: {
      clientesIlimitados: false,
      dividasIlimitadas: false,
      whatsappPersonalizado: false,
      pagamentosParciais: false,
      historicoCompleto: false,
      alertasAtraso: false,
      exportacaoCsv: false,
      resumoAvancado: false,
      semAnuncios: false,
    },
    recursos: [
      'Até 15 clientes',
      'Até 30 dívidas em aberto',
      'Cadastro, quitação e busca',
      'Cobrança simples no WhatsApp',
    ],
  },
  {
    id: 'vip',
    nome: 'Plano VIP',
    resumo: 'O plano principal da loja, com 30 dias grátis para testar.',
    precoMensal: 39.9,
    precoAnual: 399,
    destaque: true,
    trialDias: 30,
    limites: { clientes: null, dividasAbertas: null },
    beneficios: {
      clientesIlimitados: true,
      dividasIlimitadas: true,
      whatsappPersonalizado: true,
      pagamentosParciais: true,
      historicoCompleto: true,
      alertasAtraso: true,
      exportacaoCsv: true,
      resumoAvancado: true,
      semAnuncios: true,
    },
    recursos: [
      'Clientes e dívidas ilimitados',
      'Sem anúncios',
      'WhatsApp em 1 clique com nome da loja',
      'Abater valor e histórico completo',
      'Alertas de atraso acima de 30 dias',
      'Exportação CSV e resumo financeiro',
      '30 dias grátis com renovação automática',
    ],
  },
  {
    id: 'loja_pro',
    nome: 'Loja Pro',
    resumo: 'Para a loja que quer relatórios, extrato do cliente e suporte prioritário.',
    precoMensal: 89.9,
    precoAnual: 899,
    trialDias: 30,
    limites: { clientes: null, dividasAbertas: null },
    beneficios: {
      clientesIlimitados: true,
      dividasIlimitadas: true,
      whatsappPersonalizado: true,
      pagamentosParciais: true,
      historicoCompleto: true,
      alertasAtraso: true,
      exportacaoCsv: true,
      resumoAvancado: true,
      semAnuncios: true,
    },
    recursos: [
      'Tudo do Plano VIP',
      'Relatórios da loja',
      'Extrato do cliente no WhatsApp',
      'Suporte prioritário no WhatsApp',
      'Troca do VIP para o Loja Pro sem perder o período já liberado',
    ],
  },
]

export function testeGratisDisponivel(assinatura) {
  return !assinatura?.trial_used_at && !assinatura?.trial_started_at
}

const APELIDOS = {
  gratuito: 'gratis',
  gratis: 'gratis',
  profissional: 'vip',
  vip: 'vip',
  empresarial: 'loja_pro',
  loja_pro: 'loja_pro',
}

export function normalizarPlanoId(planoId) {
  return APELIDOS[planoId] || 'gratis'
}

export function obterPlano(planoId) {
  const id = normalizarPlanoId(planoId)
  return PLANOS.find((plano) => plano.id === id) || PLANOS[0]
}

export function precoDoCiclo(plano, ciclo) {
  return ciclo === 'anual' ? plano.precoAnual : plano.precoMensal
}

export function economiaAnual(plano) {
  if (!plano.precoMensal) return 0
  const cheio = plano.precoMensal * 12
  return Math.max(0, Math.round((1 - plano.precoAnual / cheio) * 100))
}

export function rotuloLimite(valor) {
  return valor == null ? 'Ilimitado' : String(valor)
}

export function adicionarDias(data, dias) {
  const proxima = new Date(data)
  proxima.setDate(proxima.getDate() + dias)
  return proxima
}

export function assinaturaPadrao() {
  return {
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
    origem: 'fallback',
  }
}

export function planoDaAssinatura(assinatura) {
  return obterPlano(assinatura?.plan || assinatura?.plano)
}

export function assinaturaVipAtiva(assinatura) {
  const plano = planoDaAssinatura(assinatura)
  if (plano.id === 'gratis') return false
  if (assinatura?.status === 'cancelada' || assinatura?.status === 'pendente' || assinatura?.status === 'atrasada') {
    return false
  }
  if (assinatura?.status === 'trial' && assinatura.trial_ends_at) {
    return new Date(assinatura.trial_ends_at).getTime() >= Date.now()
  }
  if (assinatura?.status === 'ativa' && assinatura.auto_renew === false && assinatura.next_billing_date) {
    return new Date(assinatura.next_billing_date).getTime() >= Date.now()
  }
  return assinatura?.status === 'ativa' || assinatura?.status === 'trial'
}

export function pendenciaExpirada(assinatura, agora = Date.now()) {
  if (assinatura?.status !== 'pendente' || !assinatura?.updated_at) return false
  const inicio = new Date(assinatura.updated_at).getTime()
  if (!Number.isFinite(inicio)) return false
  return agora - inicio > 24 * 60 * 60 * 1000
}

export function checkoutPendenteVisivel(assinatura) {
  return assinatura?.status === 'pendente' && !pendenciaExpirada(assinatura)
}

export function planoEfetivo(assinatura) {
  if (pendenciaExpirada(assinatura)) return obterPlano('gratis')
  return assinaturaVipAtiva(assinatura) ? planoDaAssinatura(assinatura) : obterPlano('gratis')
}

export function beneficiosDaAssinatura(assinatura) {
  if (!assinaturaVipAtiva(assinatura)) return obterPlano('gratis').beneficios
  return planoDaAssinatura(assinatura).beneficios
}

export function diasRestantesTrial(assinatura) {
  if (!assinatura?.trial_ends_at) return 0
  const diff = new Date(assinatura.trial_ends_at).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}

export function rotuloAssinatura(assinatura) {
  if (pendenciaExpirada(assinatura)) return obterPlano('gratis').nome
  const plano = planoDaAssinatura(assinatura)
  if (assinatura?.status === 'trial' && assinaturaVipAtiva(assinatura)) {
    return `${plano.nome} (Teste grátis — ${diasRestantesTrial(assinatura)} dias restantes)`
  }
  return plano.nome
}

export function usoDoLimite(atual, limite) {
  if (limite == null) return { atual, limite: null, percentual: 0, perto: false, cheio: false }
  const percentual = Math.min(100, Math.round((atual / limite) * 100))
  return {
    atual,
    limite,
    percentual,
    perto: percentual >= 80 && atual < limite,
    cheio: atual >= limite,
  }
}
