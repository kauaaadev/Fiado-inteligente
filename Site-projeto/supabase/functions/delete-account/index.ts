import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0'
import { respostaCors, respostaOptions } from '../_shared/cors.ts'

const TABELAS = [
  'faturas',
  'dividas',
  'clientes',
  'assinaturas',
  'consentimentos_lgpd',
  'lgpd_solicitacoes',
]

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return respostaOptions()
  if (req.method !== 'POST') return respostaCors({ erro: 'Método não permitido.' }, 405)

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || ''
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    if (!supabaseUrl || !anonKey || !serviceKey) {
      return respostaCors({ erro: 'A função de exclusão ainda não está configurada no Supabase.' }, 500)
    }

    const authHeader = req.headers.get('Authorization') || ''
    if (!authHeader.startsWith('Bearer ')) {
      return respostaCors({ erro: 'Faça login para excluir a conta.' }, 401)
    }

    const clienteUsuario = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const { data: authData, error: authError } = await clienteUsuario.auth.getUser()
    if (authError || !authData.user) {
      return respostaCors({ erro: 'Sessão inválida. Entre de novo para excluir a conta.' }, 401)
    }

    const userId = authData.user.id
    const admin = createClient(supabaseUrl, serviceKey)

    await admin.from('lgpd_solicitacoes').insert({
      user_id: userId,
      email: authData.user.email,
      tipo: 'exclusao_conta',
      motivo: 'Titular pediu exclusão pelo portal LGPD',
      status: 'concluido',
    })

    for (const tabela of TABELAS) {
      const { error } = await admin.from(tabela).delete().eq('user_id', userId)
      if (error && !String(error.message || '').toLowerCase().includes('does not exist')) {
        if (tabela === 'dividas' || tabela === 'assinaturas') {
          return respostaCors({ erro: error.message }, 500)
        }
      }
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(userId)
    if (deleteError) return respostaCors({ erro: deleteError.message }, 500)

    return respostaCors({ ok: true })
  } catch (error) {
    return respostaCors({ erro: error instanceof Error ? error.message : 'Não foi possível excluir a conta.' }, 500)
  }
})
