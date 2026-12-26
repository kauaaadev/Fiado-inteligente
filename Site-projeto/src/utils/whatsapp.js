import { apenasDigitos, formatarMoeda } from './format.js'
import { normalizarDivida, saldoAberto } from './dividas.js'

export function telefoneWhatsApp(telefone) {
  let digitos = apenasDigitos(telefone)
  if (!digitos) return ''

  if (digitos.startsWith('55') && digitos.length >= 12) {
    return digitos
  }

  if (digitos.startsWith('0')) {
    digitos = digitos.replace(/^0+/, '')
  }

  if (digitos.length < 10) return ''
  return `55${digitos}`
}

export function montarMensagemCobranca({ nome, itens, saldoTotal }) {
  const primeiroNome = String(nome || 'tudo bem').trim().split(/\s+/)[0]
  const linhasItens = (itens || [])
    .filter((item) => saldoAberto(item) > 0)
    .map((item) => {
      const divida = normalizarDivida(item)
      return `• ${divida.produto}: ${formatarMoeda(saldoAberto(divida))}`
    })

  const lista = linhasItens.length > 0 ? `\n\n${linhasItens.join('\n')}` : ''

  return (
    `Olá, ${primeiroNome}! Tudo bem?\n\n` +
    `Passando para lembrar do fiado em aberto na loja.${lista}\n\n` +
    `Saldo restante: ${formatarMoeda(saldoTotal)}.\n` +
    `Quando puder, me avisa. Obrigado!`
  )
}

export function montarLinkWhatsApp({ telefone, nome, itens, saldoTotal }) {
  const numero = telefoneWhatsApp(telefone)
  if (!numero) return ''
  const texto = montarMensagemCobranca({ nome, itens, saldoTotal })
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
}
