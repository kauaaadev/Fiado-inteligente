import { Component } from 'react'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { erro: null }
  }

  static getDerivedStateFromError(erro) {
    return { erro }
  }

  render() {
    if (this.state.erro) {
      return (
        <div className="login-pagina">
          <section className="login-cartao login-cartao-solo">
            <h1>Algo saiu do esperado</h1>
            <p>Recarregue a página. Se o problema continuar, confira o arquivo .env e as migrations do Supabase.</p>
            <button type="button" className="botao botao-primario" onClick={() => window.location.reload()}>
              Recarregar
            </button>
          </section>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
