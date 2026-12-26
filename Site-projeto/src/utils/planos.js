export const PLANOS = [
  {
    id: 'gratuito',
    nome: 'Gratuito',
    resumo: 'Para começar a anotar o fiado sem mensalidade.',
    precoMensal: 0,
    precoAnual: 0,
    limites: { clientes: 20, dividasAbertas: 50 },
    recursos: [
      'Até 20 clientes',
      'Até 50 dívidas em aberto',
      'Pagamento parcial e histórico',
      'Cobrança pelo WhatsApp',
    ],
  },
  {
    id: 'profissional',
    nome: 'Profissional',
    resumo: 'Para a loja que já controla o fiado todo dia.',
    precoMensal: 29.9,
    precoAnual: 299,
    destaque: true,
    limites: { clientes: 200, dividasAbertas: 800 },
    recursos: [
      'Até 200 clientes',
      'Até 800 dívidas em aberto',
      'Tudo do plano Gratuito',
      'Prioridade no suporte',
    ],
  },
  {
    id: 'empresarial',
    nome: 'Empresarial',
    resumo: 'Para redes, vários caixas e volume alto de fiado.',
    precoMensal: 79.9,
    precoAnual: 799,
    limites: { clientes: null, dividasAbertas: null },
    recursos: [
      'Clientes ilimitados',
      'Dívidas ilimitadas',
      'Tudo do plano Profissional',
      'Atendimento dedicado',
    ],
  },
]

export function obterPlano(planoId) {
  return PLANOS.find((plano) => plano.id === planoId) || PLANOS[0]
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

export function assinaturaPadrao() {
  const renovacao = new Date()
  renovacao.setMonth(renovacao.getMonth() + 1)
  return {
    plano: 'gratuito',
    ciclo: 'mensal',
    status: 'ativa',
    renovacao_em: renovacao.toISOString(),
    origem: 'fallback',
  }
}
