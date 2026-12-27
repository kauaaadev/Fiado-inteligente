import { supabase } from './supabase.js'
import { VERSAO_CONSENTIMENTO } from '../utils/lgpd.js'

function chavePedido(userId) {
  return `fiado-lgpd-pedido-${userId || 'anon'}`
}

async function tabelaDisponivel(nome) {
  if (!supabase) return false
  const { error } = await supabase.from(nome).select('id').limit(1)
  return !error
}

export async function detectarLgpd() {
  return {
    consentimentos: await tabelaDisponivel('consentimentos_lgpd'),
    solicitacoes: await tabelaDisponivel('lgpd_solicitacoes'),
  }
}

export async function registrarConsentimento(userId, email) {
  const registro = {
    user_id: userId,
    email: email || null,
    versao: VERSAO_CONSENTIMENTO,
    aceito_em: new Date().toISOString(),
  }

  if (supabase && userId && (await tabelaDisponivel('consentimentos_lgpd'))) {
    const { error } = await supabase.from('consentimentos_lgpd').insert(registro)
    if (error) throw error
  }

  localStorage.setItem(`fiado-lgpd-consentimento-${userId || 'anon'}`, JSON.stringify(registro))
  return registro
}

async function lerTabela(nome, userId) {
  if (!supabase || !userId) return []
  const { data, error } = await supabase.from(nome).select('*').eq('user_id', userId)
  if (error) return []
  return data || []
}

export async function exportarDadosUsuario({ user, previewDados, assinatura, faturas }) {
  const payload = {
    exportado_em: new Date().toISOString(),
    versao_lgpd: VERSAO_CONSENTIMENTO,
    usuario: {
      id: user?.id || null,
      email: user?.email || null,
    },
    clientes: previewDados?.clientes || (await lerTabela('clientes', user?.id)),
    dividas: previewDados?.dividas || (await lerTabela('dividas', user?.id)),
    assinaturas: assinatura ? [assinatura] : await lerTabela('assinaturas', user?.id),
    faturas: faturas || (await lerTabela('faturas', user?.id)),
  }

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'fiado-inteligente-meus-dados.json'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  return payload
}

export async function registrarPedidoExclusao({ user, motivo }) {
  const pedido = {
    user_id: user?.id || null,
    email: user?.email || null,
    tipo: 'exclusao_conta',
    motivo: motivo || 'Pedido feito pelo portal LGPD',
    status: 'recebido',
    criado_em: new Date().toISOString(),
  }

  if (supabase && user?.id && (await tabelaDisponivel('lgpd_solicitacoes'))) {
    const { error } = await supabase.from('lgpd_solicitacoes').insert({
      user_id: user.id,
      email: user.email,
      tipo: pedido.tipo,
      motivo: pedido.motivo,
      status: pedido.status,
    })
    if (error) throw error
  }

  localStorage.setItem(chavePedido(user?.id), JSON.stringify(pedido))
  return pedido
}

export async function apagarRegistrosDaAplicacao(userId) {
  if (!supabase || !userId) return { apagouNoBanco: false }

  const tabelas = ['faturas', 'dividas', 'clientes', 'assinaturas', 'consentimentos_lgpd']
  for (const tabela of tabelas) {
    const { error } = await supabase.from(tabela).delete().eq('user_id', userId)
    if (error && !String(error.message || '').toLowerCase().includes('does not exist')) {
      // Tabela ausente ou sem permissão: segue o fallback local
      if (tabela === 'dividas') throw error
    }
  }

  return { apagouNoBanco: true }
}

export function limparCacheLocal(userId) {
  const chaves = []
  for (let i = 0; i < localStorage.length; i += 1) {
    const chave = localStorage.key(i)
    if (!chave) continue
    if (
      chave.startsWith('fiado-assinatura-') ||
      chave.startsWith('fiado-lgpd-') ||
      chave.startsWith('sb-')
    ) {
      chaves.push(chave)
    }
  }
  chaves.forEach((chave) => localStorage.removeItem(chave))
  if (userId) localStorage.removeItem(`fiado-assinatura-${userId}`)
  sessionStorage.removeItem('fiado-preview-assinatura')
}
