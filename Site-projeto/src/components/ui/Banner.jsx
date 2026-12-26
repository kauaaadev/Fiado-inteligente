function Banner({ titulo, children }) {
  return (
    <div className="banner" role="status">
      <strong>{titulo}</strong>
      <div>{children}</div>
    </div>
  )
}

export default Banner
