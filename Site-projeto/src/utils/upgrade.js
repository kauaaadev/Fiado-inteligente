export function diasAte(dataIso, agora = new Date()) {
  if (!dataIso) return 0
  const fim = new Date(dataIso).getTime()
  if (!Number.isFinite(fim)) return 0
  return Math.max(0, Math.ceil((fim - agora.getTime()) / 86400000))
}

export function diasTesteUpgrade(atual, agora = new Date()) {
  if (!atual) return 0
  if (String(atual.status || '') === 'trial') return diasAte(atual.trial_ends_at, agora)
  return diasAte(atual.next_billing_date || atual.renovacao_em, agora)
}
