import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0'
import { respostaCors, respostaOptions } from '../_shared/cors.ts'

const PLANOS: Record<string, { nome: string; mensal: number; anual: number; trialDias: number }> = {
  vip: { nome: 'Plano VIP', mensal: 39.9, anual: 399, trialDias: 30 },
  loja_pro: { nome: 'Loja Pro', mensal: 89.9, anual: 899, trialDias: 30 },
}

function tokenDeTeste(token: string) {
  return token.startsWith('TEST-')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return respostaOptions()
  if (req.method !== 'POST') return respostaCors({ erro: 'Método não permitido.' }, 405)

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || ''
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    const mpToken = Deno.env.get('MP_ACCESS_TOKEN') || ''
    const appUrl = (Deno.env.get('APP_URL') || '').replace(/\/$/, '')

    if (!supabaseUrl || !anonKey || !mpToken || !appUrl) {
      return respostaCors({ erro: 'Faltam MP_ACCESS_TOKEN, APP_URL ou as chaves do Supabase nas Edge Functions.' }, 500)
    }

    const authHeader = req.headers.get('Authorization') || ''
    if (!authHeader.startsWith('Bearer ')) {
      return respostaCors({ erro: 'Faça login para assinar um plano.' }, 401)
    }

    const clienteUsuario = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: authData, error: authError } = await clienteUsuario.auth.getUser()
    if (authError || !authData.user) {
      return respostaCors({ erro: 'Sessão inválida. Entre de novo para continuar.' }, 401)
    }

    const corpo = await req.json().catch(() => ({}))
    const planoId = String(corpo.planoId || '')
    const ciclo = corpo.ciclo === 'anual' ? 'anual' : 'mensal'
    const plano = PLANOS[planoId]
    if (!plano) return respostaCors({ erro: 'Escolha o Plano VIP ou o Loja Pro.' }, 400)

    const valor = ciclo === 'anual' ? plano.anual : plano.mensal
    const user = authData.user
    const payload = {
      reason: `${plano.nome} · Fiado Inteligente`,
      external_reference: user.id,
      payer_email: user.email,
      back_url: `${appUrl}/pagamentos?mp=retorno`,
      notification_url: `${supabaseUrl}/functions/v1/mp-webhook`,
      status: 'pending',
      auto_recurring: {
        frequency: ciclo === 'anual' ? 12 : 1,
        frequency_type: 'months',
        transaction_amount: valor,
        currency_id: 'BRL',
        free_trial: {
          frequency: plano.trialDias,
          frequency_type: 'days',
        },
      },
    }

    const mpResposta = await fetch('https://api.mercadopago.com/preapproval', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${mpToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
    const mpDados = await mpResposta.json()
    if (!mpResposta.ok) {
      return respostaCors({
        erro: mpDados?.message || 'O Mercado Pago não abriu o checkout agora.',
        detalhe: mpDados,
      }, 502)
    }

    const checkoutUrl = tokenDeTeste(mpToken)
      ? (mpDados.sandbox_init_point || mpDados.init_point)
      : (mpDados.init_point || mpDados.sandbox_init_point)

    if (!checkoutUrl) {
      return respostaCors({ erro: 'O Mercado Pago não devolveu o endereço do checkout.' }, 502)
    }

    if (serviceKey) {
      const admin = createClient(supabaseUrl, serviceKey)
      await admin.from('assinaturas').upsert({
        user_id: user.id,
        plano: planoId,
        plan: planoId,
        ciclo,
        status: 'pendente',
        gateway: 'mercado_pago',
        mp_preapproval_id: mpDados.id || null,
        mp_status: mpDados.status || 'pending',
        checkout_url: checkoutUrl,
        auto_renew: true,
        payment_method_configured: false,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' })
    }

    return respostaCors({
      checkoutUrl,
      init_point: mpDados.init_point || null,
      sandbox_init_point: mpDados.sandbox_init_point || null,
      preapprovalId: mpDados.id || null,
      teste: tokenDeTeste(mpToken),
    })
  } catch (error) {
    return respostaCors({ erro: error instanceof Error ? error.message : 'Não foi possível iniciar o checkout.' }, 500)
  }
})
