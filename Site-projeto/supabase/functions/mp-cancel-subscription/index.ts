import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0'
import { respostaCors, respostaOptions } from '../_shared/cors.ts'
import { decidirEstadoAssinatura, podeVoltarAoGratis, registroVoltaAoGratis } from '../_shared/cobranca.ts'
import { cancelarPreapproval } from '../_shared/mercadoPago.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return respostaOptions(req)
  if (req.method !== 'POST') return respostaCors(req, { erro: 'Método não permitido.' }, 405)

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || ''
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    const mpToken = Deno.env.get('MP_ACCESS_TOKEN') || ''

    if (!supabaseUrl || !anonKey || !serviceKey || !mpToken) {
      return respostaCors(req, { erro: 'Faltam MP_ACCESS_TOKEN ou as chaves do Supabase nas Edge Functions.' }, 500)
    }

    const authHeader = req.headers.get('Authorization') || ''
    if (!authHeader.startsWith('Bearer ')) {
      return respostaCors(req, { erro: 'Faça login para cancelar a renovação.' }, 401)
    }

    const clienteUsuario = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: authData, error: authError } = await clienteUsuario.auth.getUser()
    if (authError || !authData.user) {
      return respostaCors(req, { erro: 'Sessão inválida. Entre de novo para cancelar.' }, 401)
    }

    const admin = createClient(supabaseUrl, serviceKey)
    const corpo = await req.json().catch(() => ({}))
    const voltarGratis = String(corpo.acao || '') === 'voltar_gratis'

    const { data: atual, error: erroLeitura } = await admin
      .from('assinaturas')
      .select('id, plan, plano, ciclo, status, trial_started_at, trial_ends_at, trial_used_at, next_billing_date, renovacao_em, mp_preapproval_id, auto_renew, updated_at')
      .eq('user_id', authData.user.id)
      .maybeSingle()

    if (erroLeitura) {
      console.error('[mp-cancel-subscription] falha ao ler assinatura', erroLeitura.code || 'sem-codigo')
      return respostaCors(req, { erro: 'Não foi possível ler a assinatura agora.' }, 500)
    }

    if (voltarGratis) {
      if (!atual) {
        return respostaCors(req, {
          ok: true,
          status: 'ativa',
          plan: 'gratis',
          mensagem: 'Você já está no plano Grátis.',
        })
      }
      if (!podeVoltarAoGratis(atual)) {
        return respostaCors(req, {
          erro: 'Uma assinatura ativa ou em teste não volta ao Grátis por este caminho. Cancele a renovação se quiser encerrar o plano pago.',
        }, 409)
      }

      if (atual?.mp_preapproval_id) {
        await cancelarPreapproval(atual.mp_preapproval_id, mpToken)
      }

      const registro = registroVoltaAoGratis(atual)
      const { error: erroVolta } = await admin
        .from('assinaturas')
        .update(registro)
        .eq('user_id', authData.user.id)

      if (erroVolta) {
        console.error('[mp-cancel-subscription] falha ao voltar ao grátis', erroVolta.code || 'sem-codigo')
        return respostaCors(req, { erro: 'Não foi possível voltar ao plano Grátis agora. Tente de novo.' }, 500)
      }

      return respostaCors(req, {
        ok: true,
        status: 'ativa',
        plan: 'gratis',
        trial_used_at: registro.trial_used_at,
        mensagem: 'Você voltou ao plano Grátis. O teste de 30 dias continua disponível se ainda não tiver sido usado.',
      })
    }

    if (!atual?.mp_preapproval_id) {
      return respostaCors(req, { erro: 'Não há assinatura do Mercado Pago para cancelar nesta conta.' }, 400)
    }

    if (String(atual.status || '') === 'pendente') {
      return respostaCors(req, {
        erro: 'Este checkout ainda não foi concluído. Use voltar ao Grátis para cancelar a tentativa.',
      }, 409)
    }

    await cancelarPreapproval(atual.mp_preapproval_id, mpToken)

    const estado = decidirEstadoAssinatura({
      atual,
      statusMp: 'cancelled',
      pagamentoAprovado: false,
      pagamentoRecusado: false,
      temTrialNoMp: false,
    })

    const { error: erroGravacao } = await admin
      .from('assinaturas')
      .update({
        status: estado.status,
        auto_renew: false,
        mp_status: 'cancelled',
        trial_started_at: estado.trialStartedAt,
        trial_ends_at: estado.trialEndsAt,
        trial_used_at: estado.trialUsedAt,
        next_billing_date: estado.nextBillingDate,
        renovacao_em: estado.nextBillingDate,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', authData.user.id)

    if (erroGravacao) {
      console.error('[mp-cancel-subscription] falha ao gravar cancelamento', erroGravacao.code || 'sem-codigo')
      return respostaCors(req, {
        erro: 'A renovação foi cancelada no Mercado Pago, mas o sistema não atualizou o plano. Tente de novo.',
      }, 500)
    }

    return respostaCors(req, {
      ok: true,
      status: estado.status,
      auto_renew: false,
      mensagem:
        estado.status === 'trial'
          ? 'Renovação cancelada. O teste segue até o fim do período, sem nova cobrança.'
          : estado.status === 'ativa'
            ? 'Renovação cancelada. O plano pago segue até o fim do ciclo já contratado.'
            : 'Renovação cancelada.',
    })
  } catch (error) {
    console.error('[mp-cancel-subscription] falha inesperada', error instanceof Error ? error.name : 'erro')
    return respostaCors(req, { erro: 'Não foi possível cancelar a renovação agora.' }, 500)
  }
})
