import { normalizarTexto } from '../utils/format.js'
import { chaveCliente, saldoAberto } from '../utils/dividas.js'
import { supabase } from './supabase.js'

function exigirCliente() {
  if (!supabase) {
    throw new Error('Não foi possível conectar agora. Tente de novo mais tarde.')
  }
}

export async function listarClientes(userId) {
  exigirCliente()
  const { data, error } = await supabase
    .from('clientes')
    .select('*')
    .eq('user_id', userId)
    .order('nome', { ascending: true })

  if (error) throw error
  return data || []
}

export async function criarCliente({ nome, telefone, observacao }, userId) {
  exigirCliente()
  const { data, error } = await supabase
    .from('clientes')
    .insert({
      user_id: userId,
      nome: nome.trim(),
      telefone: telefone || null,
      observacao: observacao || null,
    })
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function excluirCliente(cliente, userId) {
  exigirCliente()
  if (!userId) {
    throw new Error('Faça login para excluir o cliente.')
  }

  const ids = (cliente?.dividas || [])
    .map((divida) => divida?.id)
    .filter((id) => id !== null && id !== undefined && id !== '')

  if (ids.length > 0) {
    const { error: erroDividas } = await supabase
      .from('dividas')
      .delete()
      .eq('user_id', userId)
      .in('id', ids)
    if (erroDividas) throw erroDividas
  }

  const idCliente = Number(cliente?.id)
  const salvo = cliente?.origem !== 'divida' && Number.isFinite(idCliente) && !String(cliente?.id || '').startsWith('tmp-')
  if (!salvo) return { apagouCliente: false, dividas: ids.length }

  const { error } = await supabase
    .from('clientes')
    .delete()
    .eq('id', idCliente)
    .eq('user_id', userId)

  if (error) throw error
  return { apagouCliente: true, dividas: ids.length }
}

export async function atualizarCliente(id, { nome, telefone, observacao }, userId) {
  exigirCliente()
  const { data, error } = await supabase
    .from('clientes')
    .update({
      nome: nome.trim(),
      telefone: telefone || null,
      observacao: observacao || null,
    })
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function garantirCliente({ nome, telefone, observacao, clienteId }, userId, clientesAtuais) {
  const nomeLimpo = String(nome || '').trim()
  const existentePorId = clienteId
    ? (clientesAtuais || []).find((cliente) => Number(cliente.id) === Number(clienteId))
    : null
  const existentePorNome = (clientesAtuais || []).find(
    (cliente) => normalizarTexto(cliente.nome) === normalizarTexto(nomeLimpo),
  )
  const existente = existentePorId || existentePorNome

  if (existente) {
    const precisaAtualizar =
      (telefone && telefone !== existente.telefone) ||
      (observacao && observacao !== existente.observacao) ||
      nomeLimpo !== existente.nome

    if (precisaAtualizar) {
      return atualizarCliente(
        existente.id,
        {
          nome: nomeLimpo,
          telefone: telefone || existente.telefone,
          observacao: observacao || existente.observacao,
        },
        userId,
      )
    }
    return existente
  }

  return criarCliente({ nome: nomeLimpo, telefone, observacao }, userId)
}

export function montarClientesDerivados(dividas, clientesSalvos = []) {
  const mapa = new Map()

  for (const cliente of clientesSalvos) {
    mapa.set(`id:${cliente.id}`, {
      ...cliente,
      origem: 'cadastro',
      saldoAberto: 0,
      quantidadeDividas: 0,
      quantidadeAbertas: 0,
      dividas: [],
    })
    mapa.set(`nome:${normalizarTexto(cliente.nome)}`, mapa.get(`id:${cliente.id}`))
  }

  for (const divida of dividas || []) {
    const chave = chaveCliente(divida)
    const chaveNome = `nome:${normalizarTexto(divida.nome)}`
    let atual = mapa.get(chave) || mapa.get(chaveNome)

    if (!atual) {
      atual = {
        id: divida.cliente_id || `tmp-${chaveNome}`,
        nome: divida.nome,
        telefone: divida.telefone || '',
        observacao: '',
        origem: 'divida',
        saldoAberto: 0,
        quantidadeDividas: 0,
        quantidadeAbertas: 0,
        dividas: [],
      }
      mapa.set(chaveNome, atual)
    }

    if (!atual.telefone && divida.telefone) atual.telefone = divida.telefone
    atual.dividas.push(divida)
    atual.quantidadeDividas += 1
    const saldo = saldoAberto(divida)
    atual.saldoAberto += saldo
    if (saldo > 0) atual.quantidadeAbertas += 1
  }

  const unicos = []
  const vistos = new Set()
  for (const cliente of mapa.values()) {
    const chave = `${cliente.id}-${normalizarTexto(cliente.nome)}`
    if (vistos.has(chave)) continue
    vistos.add(chave)
    unicos.push(cliente)
  }

  return unicos.sort((a, b) => normalizarTexto(a.nome).localeCompare(normalizarTexto(b.nome), 'pt-BR'))
}
