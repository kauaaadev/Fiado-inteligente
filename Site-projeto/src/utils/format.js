const moeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

export function formatarMoeda(valor) {
  const numero = Number(valor)
  return moeda.format(Number.isFinite(numero) ? numero : 0)
}

// Converte horários com fuso (como os gravados pelo banco) para a data local.
// Datas sem horário continuam sendo apenas datas de calendário.
export function dataLocalDeHorario(valor) {
  if (valor instanceof Date) {
    return Number.isNaN(valor.getTime()) ? null : new Date(valor.getFullYear(), valor.getMonth(), valor.getDate())
  }
  if (typeof valor !== 'string') return null
  if (!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}(?::?\d{2})?)$/i.test(valor)) {
    return null
  }
  const normalizado = valor
    .replace(' ', 'T')
    .replace(/z$/, 'Z')
    .replace(/([+-]\d{2})$/, '$1:00')
    .replace(/([+-]\d{2})(\d{2})$/, '$1:$2')
  const data = new Date(normalizado)
  if (Number.isNaN(data.getTime())) return null
  return new Date(data.getFullYear(), data.getMonth(), data.getDate())
}

export function formatarDataPagamento(valor) {
  return formatarData(dataLocalDeHorario(valor) || valor)
}

export function formatarData(valor) {
  if (!valor) return '—'

  if (typeof valor === 'string') {
    const iso = valor.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`

    const br = valor.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
    if (br) return `${br[1]}/${br[2]}/${br[3]}`
  }

  const data = valor instanceof Date ? valor : new Date(valor)
  if (Number.isNaN(data.getTime())) return String(valor)

  const dia = String(data.getDate()).padStart(2, '0')
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const ano = data.getFullYear()
  return `${dia}/${mes}/${ano}`
}

export function dataHojeIso() {
  const agora = new Date()
  const dia = String(agora.getDate()).padStart(2, '0')
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  return `${agora.getFullYear()}-${mes}-${dia}`
}

export function dataParaInput(valor) {
  if (!valor) return dataHojeIso()

  if (typeof valor === 'string') {
    const iso = valor.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`

    const br = valor.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
    if (br) return `${br[3]}-${br[2]}-${br[1]}`
  }

  const data = new Date(valor)
  if (Number.isNaN(data.getTime())) return dataHojeIso()

  const dia = String(data.getDate()).padStart(2, '0')
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  return `${data.getFullYear()}-${mes}-${dia}`
}

export function dataInputParaArmazenar(valorIso) {
  if (!valorIso) return formatarData(new Date())
  return formatarData(valorIso)
}

export function normalizarTexto(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

export function apenasDigitos(valor) {
  return String(valor || '').replace(/\D/g, '')
}

export function formatarTelefone(valor) {
  const digitos = apenasDigitos(valor).slice(0, 11)
  if (digitos.length <= 2) return digitos
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`
  if (digitos.length <= 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`
}

export function parseValorMonetario(valor) {
  if (typeof valor === 'number') return valor

  let texto = String(valor || '')
    .replace(/\s/g, '')
    .replace('R$', '')

  if (!texto) return NaN

  if (texto.includes(',')) {
    texto = texto.replace(/\./g, '').replace(',', '.')
  } else if (/^\d+\.\d{1,2}$/.test(texto)) {
    // Aceita ponto como decimal quando há só uma casa ou duas, como 10.5 ou 10.50
  } else {
    texto = texto.replace(/\./g, '')
  }

  const numero = Number(texto)
  return Number.isFinite(numero) ? numero : NaN
}
