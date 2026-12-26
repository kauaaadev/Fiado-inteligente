const PERGUNTAS = [
  {
    pergunta: 'O Fiado Inteligente guarda o cartão da loja?',
    resposta:
      'Não. A troca de plano abre um checkout externo, preparado para Mercado Pago, Stripe ou Asaas. Esta página não coleta número de cartão.',
  },
  {
    pergunta: 'Posso mudar de mensal para anual?',
    resposta:
      'Sim. Use o seletor Mensal/Anual, escolha o plano e confirme. O valor anual já mostra a economia em relação a 12 meses.',
  },
  {
    pergunta: 'O que acontece se eu passar do limite do plano?',
    resposta:
      'O sistema continua mostrando o uso atual. Para cadastrar mais clientes ou dívidas em aberto, faça o upgrade na página de pagamentos.',
  },
  {
    pergunta: 'Como pego o recibo?',
    resposta:
      'No histórico de faturas, use Ver recibo. Quando o provedor de pagamento estiver ligado, o recibo oficial virá dele.',
  },
]

function FaqCobranca() {
  return (
    <section className="faq-cobranca">
      <h2>Dúvidas sobre cobrança</h2>
      <div className="faq-lista">
        {PERGUNTAS.map((item) => (
          <details key={item.pergunta}>
            <summary>{item.pergunta}</summary>
            <p>{item.resposta}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

export default FaqCobranca
