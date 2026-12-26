function EmptyState({ titulo, texto, acaoTexto, onAcao }) {
  return (
    <div className="estado-vazio">
      <div className="estado-vazio-icone" aria-hidden="true">◎</div>
      <h3>{titulo}</h3>
      <p>{texto}</p>
      {acaoTexto ? (
        <button type="button" className="botao botao-primario" onClick={onAcao}>
          {acaoTexto}
        </button>
      ) : null}
    </div>
  )
}

export default EmptyState
