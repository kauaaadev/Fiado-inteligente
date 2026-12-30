const LINHAS = [
  ['Clientes', 'Até 15', 'Ilimitados', 'Ilimitados'],
  ['Dívidas em aberto', 'Até 30', 'Ilimitadas', 'Ilimitadas'],
  ['WhatsApp com nome da loja', 'Não', 'Sim', 'Sim'],
  ['Abater valor e histórico', 'Não', 'Sim', 'Sim'],
  ['Alertas de atraso', 'Não', 'Sim', 'Sim'],
  ['Exportação CSV', 'Não', 'Sim', 'Sim'],
  ['Resumo financeiro avançado', 'Não', 'Sim', 'Sim'],
  ['Sem anúncios', 'Não', 'Sim', 'Sim'],
  ['Suporte dedicado', 'Não', 'Não', 'Sim'],
  ['Relatórios da loja', 'Não', 'Não', 'Sim'],
  ['Extrato do cliente no WhatsApp', 'Não', 'Não', 'Sim'],
  ['Suporte prioritário no WhatsApp', 'Não', 'Não', 'Sim'],
]

function ComparativoPlanos() {
  return (
    <section className="faturas-secao">
      <h2>Comparativo dos planos</h2>
      <div className="tabela-wrap tabela-comparativo">
        <table className="tabela-faturas">
          <thead>
            <tr>
              <th>Recurso</th>
              <th>Grátis</th>
              <th>Plano VIP</th>
              <th>Loja Pro</th>
            </tr>
          </thead>
          <tbody>
            {LINHAS.map((linha) => (
              <tr key={linha[0]}>
                {linha.map((celula, indice) => (
                  <td key={`${linha[0]}-${indice}`}>{celula}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="comparativo-cards">
        {LINHAS.map((linha) => (
          <article key={linha[0]} className="comparativo-card">
            <strong>{linha[0]}</strong>
            <p>Grátis: {linha[1]}</p>
            <p>Plano VIP: {linha[2]}</p>
            <p>Loja Pro: {linha[3]}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

export default ComparativoPlanos
