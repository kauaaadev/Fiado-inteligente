import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0'
import { respostaCors, respostaOptions } from '../_shared/cors.ts'
import { escolherCheckoutUrl, mensagemMercadoPago } from '../_shared/cobranca.ts'
import { buscarMercadoPago, cancelarPreapproval } from '../_shared/mercadoPago.ts'
import {
  diasTesteUpgrade,
  montarPayloadUpgrade,
  podeIniciarUpgrade,
} from '../_shared/upgrade.ts'

const CAMPOS =
  'id, plan, plano, ciclo, status, trial_ends_at, next_billing_date, renovacao_em, mp_preapproval_id, upgrade_preapproval_id, upgrade_checkout_url, upgrade_ciclo, upgrade_started_at'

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
      return respostaCors(req, { erro: 'Faça login para trocar de plano.' }, 401)
    }

    const clienteUsuario = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: authData, error: authError } = await clienteUsuario.auth.getUser()
    if (authError || !authData.user?.email) {
      return respostaCors(req, { erro: 'Sessão inválida. Entre de novo para continuar.' }, 401)
    }

    const corpo = await req.json().catch(() => ({}))
    const acao = String(corpo.acao || 'iniciar')
    const ciclo = corpo.ciclo === 'anual' ? 'anual' : 'mensal'
    const admin = createClient(supabaseUrl, serviceKey)

    const { data: atual, error: erroLeitura } = await admin
      .from('assinaturas')
      .select(CAMPOS)
      .eq('user_id', authData.user.id)
      .maybeSingle()

    if (erroLeitura) {
      console.error('[mp-upgrade-subscription] falha ao ler assinatura', erroLeitura.code || 'sem-codigo')
      return respostaCors(req, {
        erro: 'Rode a migration 0007_upgrade_loja_pro.sql antes de trocar o VIP pelo Loja Pro.',
      }, 500)
    }

    if (acao === 'cancelar') {
      if (atual?.upgrade_preapproval_id) {
        await cancelarPreapproval(atual.upgrade_preapproval_id, mpToken)
      }
      const { error: erroLimpeza } = await admin
        .from('assinaturas')
        .update({
          upgrade_preapproval_id: null,
          upgrade_checkout_url: null,
          upgrade_ciclo: null,
          upgrade_started_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', authData.user.id)
      if (erroLimpeza) {
        return respostaCors(req, { erro: 'Não foi possível cancelar a troca agora.' }, 500)
      }
      return respostaCors(req, {
        ok: true,
        mensagem: 'A troca para o Loja Pro foi cancelada. O Plano VIP continua como estava.',
      })
    }

    if (!podeIniciarUpgrade(atual)) {
      return respostaCors(req, {
        erro: 'A troca para o Loja Pro vale só para quem está no Plano VIP ativo ou em teste.',
      }, 409)
    }

    if (atual?.upgrade_preapproval_id && atual?.upgrade_checkout_url) {
      try {
        const pendente = await buscarMercadoPago(`/preapproval/${atual.upgrade_preapproval_id}`, mpToken)
        if (String(pendente.status || '') === 'pending') {
          return respostaCors(req, {
            checkoutUrl: atual.upgrade_checkout_url,
            reutilizado: true,
          })
        }
      } catch {
        // se a consulta falhar, abre um checkout novo e cancela o anterior abaixo
      }
      try {
        await cancelarPreapproval(atual.upgrade_preapproval_id, mpToken)
      } catch {
        console.error('[mp-upgrade-subscription] não cancelou checkout de troca anterior')
      }
    }

    const payload = montarPayloadUpgrade({
      ciclo,
      userId: authData.user.id,
      email: authData.user.email,
      appUrl,
      diasGratis: diasTesteUpgrade(atual),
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
      console.error('[mp-upgrade-subscription] Mercado Pago recusou a troca', mpResposta.status)
      return respostaCors(req, { erro: mensagemMercadoPago(mpDados) }, 502)
    }

    const checkoutUrl = escolherCheckoutUrl(mpToken, mpDados)
    if (!checkoutUrl || !mpDados.id) {
      return respostaCors(req, { erro: 'O Mercado Pago não devolveu o endereço do checkout.' }, 502)
    }

    const { error: erroGravacao } = await admin
      .from('assinaturas')
      .update({
        upgrade_preapproval_id: mpDados.id,
        upgrade_checkout_url: checkoutUrl,
        upgrade_ciclo: ciclo,
        upgrade_started_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', authData.user.id)

    if (erroGravacao) {
      try {
        await cancelarPreapproval(String(mpDados.id), mpToken)
      } catch {
        console.error('[mp-upgrade-subscription] checkout de troca criado sem gravar')
      }
      return respostaCors(req, { erro: 'O checkout abriu, mas a troca não foi gravada. Tente de novo.' }, 500)
    }

    return respostaCors(req, {
      checkoutUrl,
      preapprovalId: mpDados.id,
      diasGratis: diasTesteUpgrade(atual),
    })
  } catch (error) {
    console.error('[mp-upgrade-subscription] falha inesperada', error instanceof Error ? error.name : 'erro')
    return respostaCors(req, { erro: 'Não foi possível iniciar a troca para o Loja Pro.' }, 500)
  }
})
