function Skeleton({ linhas = 3 }) {
  return (
    <div className="skeleton-lista" aria-hidden="true">
      {Array.from({ length: linhas }).map((_, indice) => (
        <div key={indice} className="skeleton-card">
          <div className="skeleton-linha larga" />
          <div className="skeleton-linha media" />
          <div className="skeleton-linha curta" />
        </div>
      ))}
    </div>
  )
}

export default Skeleton
