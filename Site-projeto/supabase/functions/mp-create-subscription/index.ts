import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0'
import { respostaCors, respostaOptions } from '../_shared/cors.ts'
import {
  PLANOS,
  assinaturaPagaAtiva,
  checkoutPendenteReutilizavel,
  escolherCheckoutUrl,
  mensagemMercadoPago,
  montarPayloadPreapproval,
  trialJaUsado,
} from '../_shared/cobranca.ts'
import { buscarMercadoPago, cancelarPreapproval } from '../_shared/mercadoPago.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return respostaOptions(req)
  if (req.method !== 'POST') return respostaCors(req, { erro: 'Método não permitido.' }, 405)

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || ''
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    const mpToken = Deno.env.get('MP_ACCESS_TOKEN') || ''
    const appUrl = (Deno.env.get('APP_URL') || '').replace(/\/$/, '')

    if (!supabaseUrl || !anonKey || !serviceKey || !mpToken || !appUrl) {
      return respostaCors(req, { erro: 'Faltam MP_ACCESS_TOKEN, APP_URL ou as chaves do Supabase nas Edge Functions.' }, 500)
    }

    const authHeader = req.headers.get('Authorization') || ''
    if (!authHeader.startsWith('Bearer ')) {
      return respostaCors(req, { erro: 'Faça login para assinar um plano.' }, 401)
    }

    const clienteUsuario = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: authData, error: authError } = await clienteUsuario.auth.getUser()
    if (authError || !authData.user) {
      return respostaCors(req, { erro: 'Sessão inválida. Entre de novo para continuar.' }, 401)
    }

    const user = authData.user
    if (!user.email) {
      return respostaCors(req, { erro: 'A conta precisa de um e-mail para abrir o checkout.' }, 400)
    }

    const corpo = await req.json().catch(() => ({}))
    const planoId = String(corpo.planoId || '')
    const ciclo = corpo.ciclo === 'anual' ? 'anual' : 'mensal'
    if (!PLANOS[planoId]) return respostaCors(req, { erro: 'Escolha o Plano VIP ou o Loja Pro.' }, 400)

    const admin = createClient(supabaseUrl, serviceKey)
    const { data: atual, error: erroLeitura } = await admin
      .from('assinaturas')
      .select('id, plan, plano, ciclo, status, trial_started_at, trial_ends_at, trial_used_at, next_billing_date, renovacao_em, mp_preapproval_id, mp_status, checkout_url, auto_renew, updated_at')
      .eq('user_id', user.id)
      .maybeSingle()

    if (erroLeitura) {
      console.error('[mp-create-subscription] falha ao ler assinatura', erroLeitura.code || 'sem-codigo')
      return respostaCors(req, { erro: 'Não foi possível ler a assinatura agora. Tente de novo.' }, 500)
    }

    if (assinaturaPagaAtiva(atual)) {
      return respostaCors(req, {
        erro: 'Já existe uma assinatura ativa nesta conta. Cancele a renovação antes de abrir outro checkout.',
      }, 409)
    }

    if (checkoutPendenteReutilizavel(atual, planoId, ciclo) && atual?.mp_preapproval_id) {
      try {
        const pendente = await buscarMercadoPago(`/preapproval/${atual.mp_preapproval_id}`, mpToken)
        if (String(pendente.status || '') === 'pending' && atual.checkout_url) {
          return respostaCors(req, {
            checkoutUrl: atual.checkout_url,
            preapprovalId: atual.mp_preapproval_id,
            reutilizado: true,
            teste: mpToken.startsWith('TEST-'),
          })
        }
      } catch {
        // se a consulta falhar, segue para um checkout novo
      }
    }

    if (atual?.mp_preapproval_id && String(atual.mp_status || '') === 'pending') {
      try {
        await cancelarPreapproval(atual.mp_preapproval_id, mpToken)
      } catch {
        console.error('[mp-create-subscription] não cancelou checkout pendente anterior')
      }
    }

    const payload = montarPayloadPreapproval({
      planoId,
      ciclo,
      userId: user.id,
      email: user.email,
      appUrl,
      oferecerTrial: !trialJaUsado(atual),
    })

    const mpResposta = await fetch('https://api.mercadopago.com/preapproval', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${mpToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
    const mpDados = await mpResposta.json().catch(() => ({}))
    if (!mpResposta.ok) {
      console.error('[mp-create-subscription] Mercado Pago recusou o checkout', mpResposta.status)
      return respostaCors(req, { erro: mensagemMercadoPago(mpDados) }, 502)
    }

    const checkoutUrl = escolherCheckoutUrl(mpToken, mpDados)
    if (!checkoutUrl) {
      return respostaCors(req, { erro: 'O Mercado Pago não devolveu o endereço do checkout.' }, 502)
    }

    const registro = {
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
    }

    const { error: erroGravacao } = await admin.from('assinaturas').upsert(registro, { onConflict: 'user_id' })
    if (erroGravacao) {
      console.error('[mp-create-subscription] falha ao gravar checkout', erroGravacao.code || 'sem-codigo')
      if (mpDados.id) {
        try {
          await cancelarPreapproval(String(mpDados.id), mpToken)
        } catch {
          console.error('[mp-create-subscription] checkout criado sem gravar e sem cancelar')
        }
      }
      return respostaCors(req, { erro: 'O checkout abriu no Mercado Pago, mas o sistema não gravou a assinatura. Tente de novo.' }, 500)
    }

    return respostaCors(req, {
      checkoutUrl,
      preapprovalId: mpDados.id || null,
      teste: mpToken.startsWith('TEST-'),
      trialDisponivel: !trialJaUsado(atual),
    })
  } catch (error) {
    console.error('[mp-create-subscription] falha inesperada', error instanceof Error ? error.name : 'erro')
    return respostaCors(req, { erro: 'Não foi possível iniciar o checkout.' }, 500)
  }
})
