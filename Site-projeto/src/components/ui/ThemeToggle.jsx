import { useTheme } from '../../hooks/useTheme.js'

function ThemeToggle({ compacto = false }) {
  const { tema, alternarTema, rotulo } = useTheme()
  const icone = tema === 'dark' ? '☀' : '☾'

  return (
    <button
      type="button"
      className={`botao botao-secundario tema-toggle ${compacto ? 'tema-toggle-compacto' : ''}`}
      onClick={alternarTema}
      aria-label={rotulo}
      title={rotulo}
    >
      <span aria-hidden="true">{icone}</span>
      <span>{rotulo}</span>
    </button>
  )
}

export default ThemeToggle
