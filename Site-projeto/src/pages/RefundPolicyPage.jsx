import { Link } from 'react-router-dom'
import {
  CONTATO_REEMBOLSO,
  DATA_DOCUMENTOS,
  DOCUMENTO_EMPRESA,
  ENDERECO_EMPRESA,
  RAZAO_SOCIAL,
} from '../utils/lgpd.js'
import { comPreview } from '../utils/rotas.js'

function RefundPolicyPage({ preview = false }) {
  return (
    <article className="documento-legal">
      <p className="plano-kicker">Atualizado em {DATA_DOCUMENTOS}</p>
      <h1>Política de Reembolso e Cancelamento</h1>
      <p>
        Esta política explica como cancelar a assinatura do Fiado Inteligente e quando cabe
        reembolso, de acordo com o Código de Defesa do Consumidor, em especial o artigo 49.
      </p>

      <h2>Quem oferece o serviço</h2>
      <ul>
        <li>Razão social: {RAZAO_SOCIAL}</li>
        <li>CPF/CNPJ: {DOCUMENTO_EMPRESA}</li>
        <li>Endereço: {ENDERECO_EMPRESA}</li>
        <li>Atendimento e reembolso: {CONTATO_REEMBOLSO}</li>
      </ul>
      <p>
        Esses dados precisam ser preenchidos pelo responsável antes do lançamento público.
      </p>

      <h2>Direito de arrependimento</h2>
      <p>
        Na contratação feita fora do estabelecimento comercial, inclusive pela internet, o
        consumidor pode desistir em até 7 dias a contar da contratação ou do início do serviço,
        conforme o artigo 49 do CDC. Nesse prazo, os valores pagos pela assinatura são devolvidos.
      </p>
      <p>
        Para exercer o arrependimento, envie o pedido para {CONTATO_REEMBOLSO} com o e-mail da
        conta e a data da contratação.
      </p>

      <h2>Teste grátis de 30 dias</h2>
      <p>
        O Plano VIP e o Loja Pro podem começar com 30 dias de teste, depois da configuração de um
        método de pagamento. Se você cancelar a renovação antes da data de vencimento do teste,
        nenhuma cobrança da assinatura é feita. O acesso pago segue até o fim do período de teste.
      </p>

      <h2>Cancelamento da cobrança recorrente</h2>
      <p>
        A assinatura mensal ou anual renova automaticamente enquanto a renovação estiver ligada.
        Você pode cancelar a renovação a qualquer momento na página de{' '}
        <Link to={comPreview('/pagamentos', preview)}>Pagamentos</Link>, em Cancelar renovação automática, ou pelo
        contato {CONTATO_REEMBOLSO}. O cancelamento impede a próxima cobrança. O plano pago
        continua até o fim do ciclo já contratado, salvo o direito de arrependimento acima.
      </p>

      <h2>Reembolso fora do prazo de 7 dias</h2>
      <p>
        Depois dos 7 dias, o cancelamento vale para as cobranças futuras. Pedidos de devolução
        fora desse prazo são analisados caso a caso, quando houver falha do serviço ou cobrança
        indevida. Cobranças feitas por engano são estornadas.
      </p>

      <h2>Como pedir</h2>
      <p>
        Escreva para {CONTATO_REEMBOLSO} informando o e-mail da conta, o plano e o motivo do
        pedido. O prazo de resposta e o meio de devolução seguem o provedor de pagamento usado
        na contratação.
      </p>
    </article>
  )
}

export default RefundPolicyPage
