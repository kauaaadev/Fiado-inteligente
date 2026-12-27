import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0'
import { respostaCors, respostaOptions } from '../_shared/cors.ts'

function hex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function assinaturaValida(req: Request, dataId: string) {
  const secret = Deno.env.get('MP_WEBHOOK_SECRET') || ''
  if (!secret) return true

  const signature = req.headers.get('x-signature') || ''
  const requestId = req.headers.get('x-request-id') || ''
  const partes = Object.fromEntries(
    signature.split(',').map((parte) => {
      const [chave, valor] = parte.split('=')
      return [chave.trim(), (valor || '').trim()]
    }),
  )
  if (!partes.ts || !partes.v1 || !dataId) return false

  const manifesto = `id:${dataId};request-id:${requestId};ts:${partes.ts};`
  const chave = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const digest = hex(await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode(manifesto)))
  return digest === partes.v1
}

async function buscarMercadoPago(caminho: string, token: string) {
  const resposta = await fetch(`https://api.mercadopago.com${caminho}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const dados = await resposta.json()
  if (!resposta.ok) {
    throw new Error(dados?.message || `Mercado Pago recusou a consulta ${caminho}.`)
  }
  return dados
}

function planoPeloValor(valor: number) {
  if (valor >= 800) return { plano: 'loja_pro', ciclo: 'anual' }
  if (valor >= 300) return { plano: 'vip', ciclo: 'anual' }
  if (valor >= 80) return { plano: 'loja_pro', ciclo: 'mensal' }
  return { plano: 'vip', ciclo: 'mensal' }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return respostaOptions()

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    const mpToken = Deno.env.get('MP_ACCESS_TOKEN') || ''
    if (!supabaseUrl || !serviceKey || !mpToken) {
      return respostaCors({ erro: 'Webhook sem SUPABASE_SERVICE_ROLE_KEY ou MP_ACCESS_TOKEN.' }, 500)
    }

    const url = new URL(req.url)
    const corpo = req.method === 'POST' ? await req.json().catch(() => ({})) : {}
    const tipo = String(corpo.type || corpo.topic || url.searchParams.get('type') || url.searchParams.get('topic') || '')
    const dataId = String(corpo?.data?.id || corpo.id || url.searchParams.get('data.id') || url.searchParams.get('id') || '')

    if (!dataId) return respostaCors({ ok: true, ignorado: true })
    if (!(await assinaturaValida(req, dataId))) {
      return respostaCors({ erro: 'Assinatura do webhook inválida.' }, 401)
    }

    const admin = createClient(supabaseUrl, serviceKey)
    let preapproval: Record<string, unknown> | null = null
    let pagamento: Record<string, unknown> | null = null

    if (tipo.includes('payment') && !tipo.includes('preapproval')) {
      pagamento = await buscarMercadoPago(`/v1/payments/${dataId}`, mpToken)
      const preapprovalId = String(
        (pagamento as { metadata?: { preapproval_id?: string } }).metadata?.preapproval_id ||
          (pagamento as { point_of_interaction?: { transaction_data?: { subscription_id?: string } } }).point_of_interaction
            ?.transaction_data?.subscription_id ||
          '',
      )
      if (preapprovalId) {
        preapproval = await buscarMercadoPago(`/preapproval/${preapprovalId}`, mpToken)
      }
    } else {
      preapproval = await buscarMercadoPago(`/preapproval/${dataId}`, mpToken)
    }

    const referencia = String(
      preapproval?.external_reference ||
        pagamento?.external_reference ||
        '',
    )
    if (!referencia) return respostaCors({ ok: true, semUsuario: true })

    const valor = Number(
      (preapproval?.auto_recurring as { transaction_amount?: number } | undefined)?.transaction_amount ||
        pagamento?.transaction_amount ||
        0,
    )
    const planoInfo = planoPeloValor(valor)
    const statusMp = String(preapproval?.status || pagamento?.status || '')
    const agora = new Date()
    const trialFim = new Date(agora)
    trialFim.setDate(trialFim.getDate() + 30)

    let status = 'pendente'
    if (['authorized', 'active'].includes(statusMp) || pagamento?.status === 'approved') {
      status = pagamento?.status === 'approved' ? 'ativa' : 'trial'
    }
    if (['cancelled', 'canceled', 'paused'].includes(statusMp)) status = 'cancelada'

    const { data: atual } = await admin
      .from('assinaturas')
      .select('id, plan, plano, ciclo, trial_ends_at')
      .eq('user_id', referencia)
      .maybeSingle()

    const registro = {
      user_id: referencia,
      plano: atual?.plan || atual?.plano || planoInfo.plano,
      plan: atual?.plan || atual?.plano || planoInfo.plano,
      ciclo: atual?.ciclo || planoInfo.ciclo,
      status,
      gateway: 'mercado_pago',
      mp_preapproval_id: String(preapproval?.id || dataId),
      mp_payment_id: pagamento?.id ? String(pagamento.id) : null,
      mp_status: statusMp,
      auto_renew: status !== 'cancelada',
      payment_method_configured: status === 'trial' || status === 'ativa',
      payment_method_type: 'mercado_pago',
      payment_method_label: 'Mercado Pago',
      trial_started_at: status === 'trial' ? agora.toISOString() : undefined,
      trial_ends_at: status === 'trial' ? trialFim.toISOString() : atual?.trial_ends_at || null,
      next_billing_date: status === 'trial' ? trialFim.toISOString() : null,
      renovacao_em: status === 'trial' ? trialFim.toISOString() : null,
      updated_at: agora.toISOString(),
    }

    await admin.from('assinaturas').upsert(registro, { onConflict: 'user_id' })

    if (pagamento?.id && pagamento.status === 'approved') {
      const paymentId = String(pagamento.id)
      const { data: faturaExistente } = await admin
        .from('faturas')
        .select('id')
        .eq('mp_payment_id', paymentId)
        .maybeSingle()

      if (!faturaExistente) {
        await admin.from('faturas').insert({
          user_id: referencia,
          plano: registro.plan,
          ciclo: registro.ciclo,
          valor: Number(pagamento.transaction_amount || valor || 0),
          status: 'paga',
          emitida_em: agora.toISOString(),
          recibo_url: (pagamento.transaction_details as { external_resource_url?: string } | undefined)?.external_resource_url || null,
          gateway: 'mercado_pago',
          mp_payment_id: paymentId,
          mp_preapproval_id: registro.mp_preapproval_id,
        })
      }
    }

    return respostaCors({ ok: true })
  } catch (error) {
    return respostaCors({ erro: error instanceof Error ? error.message : 'Falha ao processar o webhook.' }, 500)
  }
})
