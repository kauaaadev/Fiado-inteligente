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

async function lerPreapproval(id: string, token: string) {
  const resposta = await fetch(`https://api.mercadopago.com/preapproval/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!resposta.ok) return null
  return await resposta.json().catch(() => null)
}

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
    const chaveIdempotencia = String(corpo.idempotencyKey || req.headers.get('X-Idempotency-Key') || '').slice(0, 80)
    if (!['vip', 'loja_pro'].includes(planoId)) {
      return respostaCors(req, { erro: 'Escolha o Plano VIP ou o Loja Pro.' }, 400)
    }
    if (!cardTokenId || corpo.aceite !== true) {
      return respostaCors(req, { erro: 'Confirme o cartão e aceite os termos antes de assinar.' }, 400)
    }

    const admin = createClient(supabaseUrl, serviceKey)
    const agoraIso = new Date().toISOString()
    const travaAte = new Date(Date.now() + 45_000).toISOString()
    const trava = await admin
      .from('assinaturas')
      .update({ checkout_lock_until: travaAte, checkout_idempotency_key: chaveIdempotencia || null })
      .eq('user_id', authData.user.id)
      .or(`checkout_lock_until.is.null,checkout_lock_until.lt."${agoraIso}"`)
      .select('id')
      .maybeSingle()

    if (trava.error && !/checkout_lock_until|checkout_idempotency_key/i.test(trava.error.message || '')) {
      console.error('[mp-authorize-subscription] falha ao travar checkout', trava.error.code || 'sem-codigo')
      return respostaCors(req, { erro: 'Não foi possível iniciar a assinatura agora.' }, 500)
    }
    if (!trava.error && !trava.data) {
      const { data: existente } = await admin
        .from('assinaturas')
        .select('id, checkout_lock_until')
        .eq('user_id', authData.user.id)
        .maybeSingle()
      if (existente?.checkout_lock_until && new Date(existente.checkout_lock_until).getTime() > Date.now()) {
        return respostaCors(req, { erro: 'Já existe uma confirmação de cartão em andamento. Aguarde alguns segundos.' }, 409)
      }
      if (existente?.id) {
        return respostaCors(req, { erro: 'Já existe uma confirmação de cartão em andamento. Aguarde alguns segundos.' }, 409)
      }
    }

    const liberarTrava = async () => {
      await admin.from('assinaturas').update({ checkout_lock_until: null }).eq('user_id', authData.user.id)
    }

    const { data: atual, error: erroLeitura } = await admin
      .from('assinaturas')
      .select('id, plan, plano, ciclo, status, trial_started_at, trial_ends_at, trial_used_at, next_billing_date, renovacao_em, mp_preapproval_id, mp_status, auto_renew')
      .eq('user_id', authData.user.id)
      .maybeSingle()

    if (erroLeitura) {
      await liberarTrava()
      console.error('[mp-authorize-subscription] falha ao ler assinatura', erroLeitura.code || 'sem-codigo')
      return respostaCors(req, { erro: 'Não foi possível ler a assinatura agora.' }, 500)
    }

    const planoAtual = String(atual?.plan || atual?.plano || '')
    if (assinaturaPagaAtiva(atual) && planoAtual === planoId && String(atual?.ciclo || 'mensal') === ciclo) {
      await liberarTrava()
      return respostaCors(req, {
        ok: true,
        jaAtiva: true,
        status: atual?.status,
        mensagem: 'Esta assinatura já está ativa nesta conta.',
      })
    }

    const upgrade = planoId === 'loja_pro' && planoVipAtual(atual) && assinaturaPagaAtiva(atual)
    if (assinaturaPagaAtiva(atual) && !upgrade) {
      await liberarTrava()
      return respostaCors(req, {
        erro: 'Já existe uma assinatura ativa nesta conta. Cancele a renovação antes de abrir outra.',
      }, 409)
    }

    if (atual?.mp_preapproval_id && !assinaturaPagaAtiva(atual)) {
      const anterior = await lerPreapproval(String(atual.mp_preapproval_id), mpToken)
      const statusAnterior = String(anterior?.status || atual.mp_status || '')
      if (statusAnterior === 'authorized' && String(anterior?.external_reference || '') === authData.user.id) {
        const estadoAnterior = decidirEstadoAssinatura({
          atual,
          statusMp: 'authorized',
          pagamentoAprovado: false,
          pagamentoRecusado: false,
          temTrialNoMp: Boolean(anterior?.auto_recurring?.free_trial),
          proximaCobranca: anterior?.next_payment_date || null,
          agora: new Date(),
        })
        await admin.from('assinaturas').update({
          status: estadoAnterior.status,
          mp_status: 'authorized',
          checkout_lock_until: null,
          updated_at: new Date().toISOString(),
        }).eq('user_id', authData.user.id)
        return respostaCors(req, {
          ok: true,
          status: estadoAnterior.status,
          mensagem: 'A assinatura já tinha sido autorizada e foi sincronizada com a sua conta.',
        })
      }
      if (statusAnterior === 'pending') {
        try {
          await cancelarPreapproval(String(atual.mp_preapproval_id), mpToken)
        } catch {
          await liberarTrava()
          return respostaCors(req, { erro: 'Há um checkout anterior ainda aberto. Tente de novo em instantes.' }, 409)
        }
      }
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
        ...(chaveIdempotencia ? { 'X-Idempotency-Key': chaveIdempotencia } : {}),
      },
      body: JSON.stringify(payload),
    })
    const mpDados = await mpResposta.json().catch(() => ({}))
    if (!mpResposta.ok || !mpDados.id) {
      await liberarTrava()
      console.error('[mp-authorize-subscription] Mercado Pago recusou a assinatura', mpResposta.status)
      return respostaCors(req, { erro: mensagemMercadoPago(mpDados) }, 502)
    }

    if (String(mpDados.status || '') !== 'authorized') {
      try {
        await cancelarPreapproval(String(mpDados.id), mpToken)
      } catch {
        console.error('[mp-authorize-subscription] assinatura não autorizada e o cancelamento falhou')
      }
      await liberarTrava()
      return respostaCors(req, { erro: 'O Mercado Pago não autorizou o cartão. Confira os dados e tente de novo.' }, 502)
    }

    const agora = new Date()
    const estado = decidirEstadoAssinatura({
      atual,
      statusMp: 'authorized',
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
      mp_status: 'authorized',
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
      checkout_lock_until: null,
      updated_at: agora.toISOString(),
    }

    let gravacao = await admin.from('assinaturas').upsert(registro, { onConflict: 'user_id' })
    if (gravacao.error) {
      const {
        mp_preapproval_anterior_id: _anterior,
        upgrade_preapproval_id: _upgradeId,
        upgrade_checkout_url: _upgradeUrl,
        checkout_lock_until: _trava,
        ...basico
      } = registro
      gravacao = await admin.from('assinaturas').upsert(basico, { onConflict: 'user_id' })
    }
    if (gravacao.error) {
      try {
        await cancelarPreapproval(String(mpDados.id), mpToken)
      } catch {
        console.error('[mp-authorize-subscription] gravação falhou e o cancelamento da assinatura nova também falhou')
      }
      await liberarTrava()
      console.error('[mp-authorize-subscription] falha ao gravar assinatura', gravacao.error.code || 'sem-codigo')
      return respostaCors(req, {
        erro: 'A assinatura não foi gravada e a cobrança nova foi cancelada. Tente de novo.',
      }, 500)
    }

    if (upgrade && atual?.mp_preapproval_id) {
      try {
        await cancelarPreapproval(atual.mp_preapproval_id, mpToken)
      } catch {
        console.error('[mp-authorize-subscription] Loja Pro gravado e o VIP antigo ainda não cancelou')
        return respostaCors(req, {
          erro: 'O Loja Pro foi liberado, mas o VIP antigo ainda não cancelou. Abra Pagamentos e tente de novo em instantes.',
        }, 502)
      }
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
