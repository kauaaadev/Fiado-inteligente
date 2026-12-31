export function clienteSalvoNoBanco(cliente) {
  if (!cliente || cliente.origem === 'divida') return false
  const id = String(cliente.id || '')
  return Boolean(id) && !id.startsWith('tmp-')
}

export function idsDasDividasDoCliente(cliente) {
  return (cliente?.dividas || [])
    .map((divida) => divida?.id)
    .filter((id) => id !== null && id !== undefined && id !== '')
}

export function mensagemExclusaoCliente(cliente) {
  const quantidade = idsDasDividasDoCliente(cliente).length
  const nome = cliente?.nome || 'este cliente'
  if (quantidade === 0) {
    return `O cliente ${nome} será apagado. Essa ação não pode ser desfeita.`
  }
  if (quantidade === 1) {
    return `O cliente ${nome} e a dívida ligada a ele serão apagados. Essa ação não pode ser desfeita.`
  }
  return `O cliente ${nome} e as ${quantidade} dívidas ligadas a ele serão apagados. Essa ação não pode ser desfeita.`
}
