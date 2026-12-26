import ThemeToggle from '../components/ui/ThemeToggle.jsx'

function ConfiguracaoPendente() {
  return (
    <div className="login-pagina">
      <section className="login-cartao login-cartao-solo">
        <div className="login-tema">
          <ThemeToggle />
        </div>
        <h1>Configure o Supabase</h1>
        <p>
          Copie o arquivo <code>.env.example</code> para <code>.env</code> e preencha
          <code> VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code>.
        </p>
        <p>Depois reinicie o servidor ou gere o Docker novamente.</p>
      </section>
    </div>
  )
}

export default ConfiguracaoPendente
