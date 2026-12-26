import { useCallback, useEffect, useState } from 'react'

const CHAVE = 'fiado-tema'

export function lerTemaSalvo() {
  try {
    const salvo = localStorage.getItem(CHAVE)
    if (salvo === 'light' || salvo === 'dark') return salvo
  } catch {
    // localStorage pode estar indisponível
  }
  return null
}

export function temaPreferido() {
  const salvo = lerTemaSalvo()
  if (salvo) return salvo
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark'
  }
  return 'light'
}

export function aplicarTema(tema) {
  const escolhido = tema === 'dark' ? 'dark' : 'light'
  document.documentElement.setAttribute('data-theme', escolhido)
  document.documentElement.style.colorScheme = escolhido
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', escolhido === 'dark' ? '#101714' : '#0f6b4c')
  return escolhido
}

export function useTheme() {
  const [tema, setTema] = useState(() => {
    if (typeof document === 'undefined') return 'light'
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : temaPreferido()
  })

  useEffect(() => {
    aplicarTema(tema)
  }, [tema])

  const alternarTema = useCallback(() => {
    setTema((atual) => {
      const proximo = atual === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem(CHAVE, proximo)
      } catch {
        // segue só com o tema da sessão
      }
      aplicarTema(proximo)
      return proximo
    })
  }, [])

  return {
    tema,
    escuro: tema === 'dark',
    alternarTema,
    rotulo: tema === 'dark' ? 'Tema claro' : 'Tema escuro',
  }
}
