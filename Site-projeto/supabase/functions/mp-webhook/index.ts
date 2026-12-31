import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0'
import { respostaCors, respostaOptions } from '../_shared/cors.ts'
import { avisoDePreapprovalAntigo, decidirEstadoAssinatura, planoDaAssinatura } from '../_shared/cobranca.ts'
import { buscarMercadoPago } from '../_shared/mercadoPago.ts'
import { concluirUpgradeSeAutorizado } from '../_shared/upgradeWebhook.ts'
import { pagamentoDeValidacao } from '../_shared/checkoutTransparente.ts'
import { classificarTopico, dataIdDaQuery, validarAssinaturaWebhook } from '../_shared/webhook.ts'

function texto(valor: unknown) {
  return valor == null ? '' : String(valor)
}

async function gravarOuFalhar(resultado: { error: { code?: string; message?: string } | null }, acao: string) {
  if (resultado.error) {
    console.error(`[mp-webhook] falha ao ${acao}`, resultado.error.code || 'sem-codigo')
    throw new Error('Não foi possível gravar a atualização da assinatura.')
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return respostaOptions(req)

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    const mpToken = Deno.env.get('MP_ACCESS_TOKEN') || ''
    const secret = Deno.env.get('MP_WEBHOOK_SECRET') || ''

    if (!secret) {
      console.error('[mp-webhook] MP_WEBHOOK_SECRET ausente')
      return respostaCors(req, { erro: 'Webhook sem MP_WEBHOOK_SECRET. Configure o segredo antes de receber avisos.' }, 500)
    }
    if (!supabaseUrl || !serviceKey || !mpToken) {
      return respostaCors(req, { erro: 'Webhook sem SUPABASE_SERVICE_ROLE_KEY ou MP_ACCESS_TOKEN.' }, 500)
    }

    const url = new URL(req.url)
    const corpo = req.method === 'POST' ? await req.json().catch(() => ({})) : {}
    const tipo = texto(corpo.type || corpo.topic || url.searchParams.get('type') || url.searchParams.get('topic'))
    const dataIdQuery = dataIdDaQuery(url)
    const dataId = dataIdQuery || texto(corpo?.data?.id || corpo.id || url.searchParams.get('id'))

    const validacao = await validarAssinaturaWebhook({
      secret,
      xSignature: req.headers.get('x-signature') || '',
      xRequestId: req.headers.get('x-request-id') || '',
      dataId: dataIdQuery,
    })
    if (!validacao.ok) {
      return respostaCors(req, { erro: 'Assinatura do webhook inválida.' }, 401)
    }

    if (!dataId) return respostaCors(req, { ok: true, ignorado: true })

    const topico = classificarTopico(tipo)
    if (topico === 'subscription_preapproval_plan' || topico === 'desconhecido') {
      return respostaCors(req, { ok: true, ignorado: true })
    }

    const admin = createClient(supabaseUrl, serviceKey)
    let preapproval: Record<string, unknown> | null = null
    let pagamento: Record<string, unknown> | null = null
    let cobranca: Record<string, unknown> | null = null

    if (topico === 'subscription_authorized_payment') {
      cobranca = await buscarMercadoPago(`/authorized_payments/${dataId}`, mpToken)
      const preapprovalId = texto(cobranca.preapproval_id)
      if (preapprovalId) preapproval = await buscarMercadoPago(`/preapproval/${preapprovalId}`, mpToken)
      const pagamentoId = texto((cobranca.payment as { id?: unknown } | undefined)?.id)
      if (pagamentoId) pagamento = await buscarMercadoPago(`/v1/payments/${pagamentoId}`, mpToken)
    } else if (topico === 'payment') {
      pagamento = await buscarMercadoPago(`/v1/payments/${dataId}`, mpToken)
      const preapprovalId = texto(
        (pagamento.metadata as { preapproval_id?: string } | undefined)?.preapproval_id ||
          (pagamento.point_of_interaction as { transaction_data?: { subscription_id?: string } } | undefined)
            ?.transaction_data?.subscription_id ||
          '',
      )
      if (preapprovalId) preapproval = await buscarMercadoPago(`/preapproval/${preapprovalId}`, mpToken)
    } else {
      preapproval = await buscarMercadoPago(`/preapproval/${dataId}`, mpToken)
    }

    if (pagamentoDeValidacao(pagamento)) {
      return respostaCors(req, { ok: true, ignorado: true, validacao: true })
    }

    const referencia = texto(
      preapproval?.external_reference ||
        cobranca?.external_reference ||
        pagamento?.external_reference ||
        '',
    )
    if (!referencia) return respostaCors(req, { ok: true, semUsuario: true })

    const camposBase =
      'id, plan, plano, ciclo, status, trial_started_at, trial_ends_at, trial_used_at, next_billing_date, renovacao_em, mp_preapproval_id, auto_renew'
    const camposUpgrade =
      `${camposBase}, upgrade_preapproval_id, upgrade_checkout_url, upgrade_ciclo, upgrade_started_at, mp_preapproval_anterior_id`
    let leitura = await admin.from('assinaturas').select(camposUpgrade).eq('user_id', referencia).maybeSingle()
    if (leitura.error) {
      leitura = await admin.from('assinaturas').select(camposBase).eq('user_id', referencia).maybeSingle()
    }
    const atual = leitura.data
    const erroLeitura = leitura.error

    if (erroLeitura) {
      console.error('[mp-webhook] falha ao ler assinatura', erroLeitura.code || 'sem-codigo')
      return respostaCors(req, { erro: 'Não foi possível ler a assinatura.' }, 500)
    }

    const preapprovalId = texto(preapproval?.id || '')
    const upgrade = await concluirUpgradeSeAutorizado({
      admin,
      atual,
      preapproval,
      preapprovalId,
      mpToken,
      userId: referencia,
    })
    if (upgrade.tratado) {
      return respostaCors(req, { ok: true, upgrade: true, ignorado: Boolean(upgrade.ignorado) })
    }

    if (
      (atual as { mp_preapproval_anterior_id?: string | null } | null)?.mp_preapproval_anterior_id &&
      preapprovalId &&
      preapprovalId === String((atual as { mp_preapproval_anterior_id?: string | null }).mp_preapproval_anterior_id)
    ) {
      return respostaCors(req, { ok: true, ignorado: true })
    }

    if (avisoDePreapprovalAntigo(atual, preapprovalId)) {
      return respostaCors(req, { ok: true, ignorado: true })
    }

    const valor = Number(
      (preapproval?.auto_recurring as { transaction_amount?: number } | undefined)?.transaction_amount ||
        cobranca?.transaction_amount ||
        pagamento?.transaction_amount ||
        0,
    )
    const planoInfo = planoDaAssinatura(atual, valor)
    const statusMp = texto(preapproval?.status || '')
    const statusPagamento = texto(
      pagamento?.status || (cobranca?.payment as { status?: string } | undefined)?.status || '',
    )
    const agora = new Date()
    const estado = decidirEstadoAssinatura({
      atual,
      statusMp,
      pagamentoAprovado: statusPagamento === 'approved',
      pagamentoRecusado: ['rejected', 'cancelled'].includes(statusPagamento),
      pagamentoEstornado: ['refunded', 'charged_back'].includes(statusPagamento),
      temTrialNoMp: Boolean((preapproval?.auto_recurring as { free_trial?: unknown } | undefined)?.free_trial),
      proximaCobranca: texto(preapproval?.next_payment_date) || null,
      agora,
    })

    const registro = {
      user_id: referencia,
      plano: planoInfo.plano,
      plan: planoInfo.plano,
      ciclo: planoInfo.ciclo,
      status: estado.status,
      gateway: 'mercado_pago',
      mp_preapproval_id: texto(preapproval?.id || atual?.mp_preapproval_id || ''),
      mp_payment_id: pagamento?.id ? texto(pagamento.id) : null,
      mp_status: statusMp || statusPagamento,
      auto_renew: estado.autoRenew,
      payment_method_configured: estado.status === 'trial' || estado.status === 'ativa',
      payment_method_type: 'mercado_pago',
      payment_method_label: 'Mercado Pago',
      trial_started_at: estado.trialStartedAt,
      trial_ends_at: estado.trialEndsAt,
      trial_used_at: estado.trialUsedAt,
      next_billing_date: estado.nextBillingDate,
      renovacao_em: estado.nextBillingDate,
      updated_at: agora.toISOString(),
    }

    await gravarOuFalhar(
      await admin.from('assinaturas').upsert(registro, { onConflict: 'user_id' }),
      'gravar assinatura',
    )

    if (pagamento?.id && statusPagamento === 'approved') {
      const paymentId = texto(pagamento.id)
      const { data: faturaExistente, error: erroFatura } = await admin
        .from('faturas')
        .select('id')
        .eq('mp_payment_id', paymentId)
        .maybeSingle()

      if (erroFatura) {
        console.error('[mp-webhook] falha ao ler fatura', erroFatura.code || 'sem-codigo')
        return respostaCors(req, { erro: 'Não foi possível conferir a fatura.' }, 500)
      }

      if (!faturaExistente) {
        await gravarOuFalhar(
          await admin.from('faturas').insert({
            user_id: referencia,
            plano: registro.plan,
            ciclo: registro.ciclo,
            valor: Number(pagamento.transaction_amount || valor || 0),
            status: 'paga',
            emitida_em: agora.toISOString(),
            recibo_url:
              (pagamento.transaction_details as { external_resource_url?: string } | undefined)?.external_resource_url ||
              null,
            gateway: 'mercado_pago',
            mp_payment_id: paymentId,
            mp_preapproval_id: registro.mp_preapproval_id,
          }),
          'gravar fatura',
        )
      }
    }

    return respostaCors(req, { ok: true })
  } catch (error) {
    console.error('[mp-webhook] falha ao processar', error instanceof Error ? error.name : 'erro')
    return respostaCors(req, { erro: 'Falha ao processar o webhook.' }, 500)
  }
})
