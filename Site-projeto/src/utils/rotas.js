export function comPreview(caminho, preview) {
  if (!preview) return caminho
  const separador = caminho.includes('?') ? '&' : '?'
  return `${caminho}${separador}preview=1`
}
