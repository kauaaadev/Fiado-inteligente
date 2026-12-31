import { DADOS_EMPRESA } from '../config/dadosEmpresa.js'
import { formatarData, formatarMoeda } from './format.js'
import { normalizarDivida, saldoAberto, valorRecebido } from './dividas.js'
import { planoEfetivo } from './planos.js'
import { telefoneWhatsApp } from './whatsapp.js'

export function lojaProAtivo(assinatura) {
  return planoEfetivo(assinatura).id === 'loja_pro'
}

export function numeroSuporteLojaPro() {
  const bruto = String(DADOS_EMPRESA.whatsappSuporte || '').trim()
  if (!bruto || bruto.includes('PREENCHER')) return ''
  return telefoneWhatsApp(bruto)
}

export function linkSuporteLojaPro() {
  const numero = numeroSuporteLojaPro()
  if (!numero) return ''
  const texto =
    'Olá! Sou assinante do Loja Pro no Fiado Inteligente e preciso de suporte prioritário.'
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}

export function montarExtratoCliente({ nome, dividas, nomeLoja }) {
  const itens = (dividas || []).map(normalizarDivida)
  const linhas = itens.map((item) => {
    const saldo = saldoAberto(item)
    return (
      `• ${item.produto} (${formatarData(item.data)}): ` +
      `dívida ${formatarMoeda(item.valor)}, abatido ${formatarMoeda(valorRecebido(item))}, ` +
      `saldo ${formatarMoeda(saldo)}`
    )
  })
  const totalDivida = itens.reduce((soma, item) => soma + item.valor, 0)
  const totalAbatido = itens.reduce((soma, item) => soma + valorRecebido(item), 0)
  const totalSaldo = itens.reduce((soma, item) => soma + saldoAberto(item), 0)
  const loja = String(nomeLoja || '').trim()
  const origem = loja ? ` da ${loja}` : ''
  const lista = linhas.length > 0 ? linhas.join('\n') : '• Nenhuma dívida registrada.'

  return (
    `Olá, ${String(nome || 'tudo bem').trim().split(/\s+/)[0]}! Tudo bem?\n\n` +
    `Segue o extrato do seu fiado${origem}:\n\n${lista}\n\n` +
    `Total das dívidas: ${formatarMoeda(totalDivida)}\n` +
    `Total abatido: ${formatarMoeda(totalAbatido)}\n` +
    `Saldo em aberto: ${formatarMoeda(totalSaldo)}`
  )
}

export function montarLinkExtrato({ telefone, nome, dividas, nomeLoja }) {
  const numero = telefoneWhatsApp(telefone)
  if (!numero) return ''
  const texto = montarExtratoCliente({ nome, dividas, nomeLoja })
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}
