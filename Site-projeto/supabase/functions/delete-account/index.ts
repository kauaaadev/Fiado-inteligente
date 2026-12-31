import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0'
import { respostaCors, respostaOptions } from '../_shared/cors.ts'
import { cancelarPreapproval } from '../_shared/mercadoPago.ts'

const TABELAS = [
  'faturas',
  'pagamentos',
  'dividas',
  'clientes',
  'assinaturas',
  'consentimentos_lgpd',
  'lgpd_solicitacoes',
]

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return respostaOptions(req)
  if (req.method !== 'POST') return respostaCors(req, { erro: 'Método não permitido.' }, 405)

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || ''
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    const mpToken = Deno.env.get('MP_ACCESS_TOKEN') || ''
    if (!supabaseUrl || !anonKey || !serviceKey) {
      return respostaCors(req, { erro: 'A função de exclusão ainda não está configurada no Supabase.' }, 500)
    }

    const authHeader = req.headers.get('Authorization') || ''
    if (!authHeader.startsWith('Bearer ')) {
      return respostaCors(req, { erro: 'Faça login para excluir a conta.' }, 401)
    }

    const clienteUsuario = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: authData, error: authError } = await clienteUsuario.auth.getUser()
    if (authError || !authData.user) {
      return respostaCors(req, { erro: 'Sessão inválida. Entre de novo para excluir a conta.' }, 401)
    }

    const userId = authData.user.id
    const admin = createClient(supabaseUrl, serviceKey)

    let leituraAssinatura = await admin
      .from('assinaturas')
      .select('mp_preapproval_id, upgrade_preapproval_id')
      .eq('user_id', userId)
      .maybeSingle()
    if (leituraAssinatura.error) {
      leituraAssinatura = await admin
        .from('assinaturas')
        .select('mp_preapproval_id')
        .eq('user_id', userId)
        .maybeSingle()
    }
    const assinatura = leituraAssinatura.data
    const erroAssinatura = leituraAssinatura.error

    if (erroAssinatura) {
      console.error('[delete-account] falha ao ler assinatura', erroAssinatura.code || 'sem-codigo')
      return respostaCors(req, { erro: 'Não foi possível conferir a assinatura antes de excluir a conta.' }, 500)
    }

    const idsParaCancelar = [assinatura?.mp_preapproval_id, assinatura?.upgrade_preapproval_id].filter(Boolean)
    if (idsParaCancelar.length > 0) {
      if (!mpToken) {
        return respostaCors(req, { erro: 'Não foi possível cancelar a assinatura no Mercado Pago antes de excluir a conta.' }, 500)
      }
      try {
        for (const preapprovalId of idsParaCancelar) {
          await cancelarPreapproval(String(preapprovalId), mpToken)
        }
      } catch {
        console.error('[delete-account] falha ao cancelar assinatura no Mercado Pago')
        return respostaCors(req, { erro: 'Cancele a assinatura no Mercado Pago e tente excluir a conta de novo.' }, 502)
      }
    }

    const { error: erroPedido } = await admin.from('lgpd_solicitacoes').insert({
      user_id: userId,
      email: authData.user.email,
      tipo: 'exclusao_conta',
      motivo: 'Titular pediu exclusão pelo portal LGPD',
      status: 'concluido',
    })
    if (erroPedido && !String(erroPedido.message || '').toLowerCase().includes('does not exist')) {
      console.error('[delete-account] falha ao registrar pedido LGPD', erroPedido.code || 'sem-codigo')
    }

    for (const tabela of TABELAS) {
      const { error } = await admin.from(tabela).delete().eq('user_id', userId)
      if (error && !String(error.message || '').toLowerCase().includes('does not exist')) {
        if (tabela === 'dividas' || tabela === 'assinaturas') {
          console.error('[delete-account] falha ao apagar tabela', tabela, error.code || 'sem-codigo')
          return respostaCors(req, { erro: 'Não foi possível apagar os dados da conta agora.' }, 500)
        }
      }
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(userId)
    if (deleteError) {
      console.error('[delete-account] falha ao apagar usuário', deleteError.name || 'erro')
      return respostaCors(req, { erro: 'Os dados foram tratados, mas a conta de login não pôde ser apagada agora.' }, 500)
    }

    return respostaCors(req, { ok: true })
  } catch (error) {
    console.error('[delete-account] falha inesperada', error instanceof Error ? error.name : 'erro')
    return respostaCors(req, { erro: 'Não foi possível excluir a conta.' }, 500)
  }
})
