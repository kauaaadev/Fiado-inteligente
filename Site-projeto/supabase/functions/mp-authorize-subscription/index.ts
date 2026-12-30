import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0'
import { respostaCors, respostaOptions } from '../_shared/cors.ts'
import {
  assinaturaPagaAtiva,
  decidirEstadoAssinatura,
  mensagemMercadoPago,
  trialJaUsado,
} from '../_shared/cobranca.ts'
import { montarPayloadAutorizado } from '../_shared/checkoutTransparente.ts'
import { cancelarPreapproval } from '../_shared/mercadoPago.ts'
import { diasTesteUpgrade, planoVipAtual } from '../_shared/upgrade.ts'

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
    if (authError || !authData.user?.email) {
      return respostaCors(req, { erro: 'Sessão inválida. Entre de novo para continuar.' }, 401)
    }

    const corpo = await req.json().catch(() => ({}))
    if (corpo.numeroCartao || corpo.cvv || corpo.cardNumber || corpo.securityCode) {
      return respostaCors(req, { erro: 'O cartão não pode ser enviado ao servidor. Use o formulário seguro.' }, 400)
    }

    const planoId = String(corpo.planoId || '')
    const ciclo = corpo.ciclo === 'anual' ? 'anual' : 'mensal'
    const cardTokenId = String(corpo.cardTokenId || '')
    if (!['vip', 'loja_pro'].includes(planoId)) {
      return respostaCors(req, { erro: 'Escolha o Plano VIP ou o Loja Pro.' }, 400)
    }
    if (!cardTokenId || corpo.aceite !== true) {
      return respostaCors(req, { erro: 'Confirme o cartão e aceite os termos antes de assinar.' }, 400)
    }

    const admin = createClient(supabaseUrl, serviceKey)
    const { data: atual, error: erroLeitura } = await admin
      .from('assinaturas')
      .select('id, plan, plano, ciclo, status, trial_started_at, trial_ends_at, trial_used_at, next_billing_date, renovacao_em, mp_preapproval_id, mp_status, auto_renew')
      .eq('user_id', authData.user.id)
      .maybeSingle()

    if (erroLeitura) {
      console.error('[mp-authorize-subscription] falha ao ler assinatura', erroLeitura.code || 'sem-codigo')
      return respostaCors(req, { erro: 'Não foi possível ler a assinatura agora.' }, 500)
    }

    const planoAtual = String(atual?.plan || atual?.plano || '')
    if (assinaturaPagaAtiva(atual) && planoAtual === planoId && String(atual?.ciclo || 'mensal') === ciclo) {
      return respostaCors(req, {
        ok: true,
        jaAtiva: true,
        status: atual?.status,
        mensagem: 'Esta assinatura já está ativa nesta conta.',
      })
    }

    const upgrade = planoId === 'loja_pro' && planoVipAtual(atual) && assinaturaPagaAtiva(atual)
    if (assinaturaPagaAtiva(atual) && !upgrade) {
      return respostaCors(req, {
        erro: 'Já existe uma assinatura ativa nesta conta. Cancele a renovação antes de abrir outra.',
      }, 409)
    }

    const diasGratis = upgrade ? diasTesteUpgrade(atual) : 30
    const oferecerTrial = upgrade ? diasGratis > 0 : !trialJaUsado(atual)
    const payload = montarPayloadAutorizado({
      planoId,
      ciclo,
      userId: authData.user.id,
      email: authData.user.email,
      appUrl,
      cardTokenId,
      oferecerTrial,
      diasGratis: upgrade ? diasGratis : 30,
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
    if (!mpResposta.ok || !mpDados.id) {
      console.error('[mp-authorize-subscription] Mercado Pago recusou a assinatura', mpResposta.status)
      return respostaCors(req, { erro: mensagemMercadoPago(mpDados) }, 502)
    }

    if (upgrade && atual?.mp_preapproval_id) {
      try {
        await cancelarPreapproval(atual.mp_preapproval_id, mpToken)
      } catch {
        try {
          await cancelarPreapproval(String(mpDados.id), mpToken)
        } catch {
          console.error('[mp-authorize-subscription] troca autorizada sem cancelar o VIP antigo')
        }
        return respostaCors(req, {
          erro: 'O Loja Pro foi autorizado, mas o VIP antigo ainda não cancelou. Tente de novo em instantes.',
        }, 502)
      }
    }

    const agora = new Date()
    const estado = decidirEstadoAssinatura({
      atual: upgrade ? atual : atual,
      statusMp: String(mpDados.status || 'authorized'),
      pagamentoAprovado: false,
      pagamentoRecusado: false,
      temTrialNoMp: Boolean(mpDados?.auto_recurring?.free_trial),
      proximaCobranca: mpDados.next_payment_date || null,
      agora,
    })

    const registro = {
      user_id: authData.user.id,
      plano: planoId,
      plan: planoId,
      ciclo,
      status: estado.status,
      gateway: 'mercado_pago',
      mp_preapproval_id: String(mpDados.id),
      mp_preapproval_anterior_id: upgrade ? atual?.mp_preapproval_id || null : null,
      mp_status: String(mpDados.status || 'authorized'),
      checkout_url: null,
      auto_renew: estado.autoRenew,
      payment_method_configured: true,
      payment_method_type: 'mercado_pago',
      payment_method_label: 'Cartão no Mercado Pago',
      trial_started_at: estado.trialStartedAt,
      trial_ends_at: estado.trialEndsAt,
      trial_used_at: estado.trialUsedAt,
      next_billing_date: estado.nextBillingDate,
      renovacao_em: estado.nextBillingDate,
      upgrade_preapproval_id: null,
      upgrade_checkout_url: null,
      updated_at: agora.toISOString(),
    }

    let gravacao = await admin.from('assinaturas').upsert(registro, { onConflict: 'user_id' })
    if (gravacao.error) {
      const { mp_preapproval_anterior_id, upgrade_preapproval_id, upgrade_checkout_url, ...basico } = registro
      gravacao = await admin.from('assinaturas').upsert(basico, { onConflict: 'user_id' })
    }
    if (gravacao.error) {
      console.error('[mp-authorize-subscription] falha ao gravar assinatura', gravacao.error.code || 'sem-codigo')
      return respostaCors(req, { erro: 'A assinatura foi autorizada, mas o sistema não gravou o plano. Tente de novo.' }, 500)
    }

    return respostaCors(req, {
      ok: true,
      status: estado.status,
      plano: planoId,
      proximaCobranca: estado.nextBillingDate,
      mensagem: estado.status === 'trial'
        ? 'Teste liberado. A primeira cobrança fica para o fim do período grátis.'
        : 'Assinatura autorizada.',
    })
  } catch (error) {
    console.error('[mp-authorize-subscription] falha inesperada', error instanceof Error ? error.name : 'erro')
    return respostaCors(req, { erro: 'Não foi possível concluir a assinatura agora.' }, 500)
  }
})
