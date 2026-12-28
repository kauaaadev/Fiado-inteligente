export async function buscarMercadoPago(caminho: string, token: string) {
  const resposta = await fetch(`https://api.mercadopago.com${caminho}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const dados = await resposta.json().catch(() => ({}))
  if (!resposta.ok) {
    const erro = new Error('consulta_mercado_pago')
    ;(erro as Error & { status?: number }).status = resposta.status
    throw erro
  }
  return dados as Record<string, unknown>
}

export async function cancelarPreapproval(preapprovalId: string, token: string) {
  if (!preapprovalId) return { ok: true, ignorado: true }

  const atual = await fetch(`https://api.mercadopago.com/preapproval/${preapprovalId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const dadosAtuais = await atual.json().catch(() => ({}))
  if (atual.status === 404) return { ok: true, ignorado: true }
  if (!atual.ok) {
    throw new Error('Não foi possível consultar a assinatura no Mercado Pago.')
  }
  if (String(dadosAtuais.status || '') === 'cancelled') {
    return { ok: true, jaCancelada: true }
  }

  const resposta = await fetch(`https://api.mercadopago.com/preapproval/${preapprovalId}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status: 'cancelled' }),
  })
  const dados = await resposta.json().catch(() => ({}))
  if (!resposta.ok) {
    const mensagem = String(dados?.message || '')
    if (/cancelled preapproval/i.test(mensagem)) return { ok: true, jaCancelada: true }
    throw new Error('Não foi possível cancelar a assinatura no Mercado Pago.')
  }
  return { ok: true, jaCancelada: false }
}
