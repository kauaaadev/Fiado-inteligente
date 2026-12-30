const PERGUNTAS = [
  {
    pergunta: 'O Fiado Inteligente guarda o cartão da loja?',
    resposta:
      'Não. Com a chave pública, o cartão é digitado nos campos seguros do Mercado Pago dentro do site. Sem essa chave, o cartão é informado no checkout do Mercado Pago. O número completo e o CVV não passam pelo nosso servidor.',
  },
  {
    pergunta: 'Como funciona o teste de 30 dias do Plano VIP?',
    resposta:
      'Você escolhe cartão via gateway, Pix Automático ou boleto recorrente. O teste só ativa depois disso. A cobrança automática fica marcada para hoje + 30 dias. Se cancelar a renovação antes do vencimento, a assinatura não é cobrada.',
  },
  {
    pergunta: 'O plano Grátis tem limite?',
    resposta:
      'Sim. Dá para cadastrar até 15 clientes e 30 dívidas em aberto. Perto do limite, o sistema avisa. No limite, pede o upgrade.',
  },
  {
    pergunta: 'O que o VIP libera na hora?',
    resposta:
      'Clientes e dívidas ilimitados, sem anúncios, WhatsApp com nome da loja, abater valor, histórico, alertas de atraso, CSV e resumo financeiro avançado.',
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
