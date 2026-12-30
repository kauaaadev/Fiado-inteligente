import { Link } from 'react-router-dom'
import { CONTATO_REEMBOLSO, DATA_DOCUMENTOS } from '../utils/lgpd.js'
import { comPreview } from '../utils/rotas.js'

function TermsPage({ preview = false }) {
  return (
    <article className="documento-legal">
      <p className="plano-kicker">Atualizado em {DATA_DOCUMENTOS}</p>
      <h1>Termos de Uso</h1>
      <p>
        Estes termos regulam o uso do Fiado Inteligente, um sistema SaaS para a loja controlar o fiado.
      </p>

      <h2>Conta e uso</h2>
      <p>
        Você precisa de uma conta com e-mail e senha. É responsável por manter a senha em sigilo e por
        usar o sistema só para a própria loja.
      </p>

      <h2>Plano Grátis e planos pagos</h2>
      <p>
        O plano Grátis pode ser usado sem mensalidade, com limite de 15 clientes e 30 dívidas em aberto,
        e pode exibir anúncios do Google AdSense conforme a escolha de cookies.
        O Plano VIP e o Loja Pro liberam recursos extras, como cadastros ilimitados, uso sem anúncios,
        WhatsApp com nome da loja, abatimento, alertas, CSV e resumo financeiro.
      </p>

      <h2>Teste VIP de 30 dias</h2>
      <p>
        O teste do Plano VIP dura 30 dias e só começa depois de configurar um método de pagamento:
        cartão via checkout, Pix Automático ou boleto recorrente. A cobrança automática fica marcada
        para a data de vencimento. Você pode cancelar a renovação a qualquer momento antes dessa data
        e continuar no teste até o fim do período, sem cobrança da assinatura.
      </p>

      <h2>Cancelamento e reembolso</h2>
      <p>
        O cancelamento da renovação, o direito de arrependimento de 7 dias e os pedidos de reembolso
        estão na <Link to={comPreview('/reembolso', preview)}>Política de Reembolso e Cancelamento</Link>. Contato:{' '}
        {CONTATO_REEMBOLSO}.
      </p>

      <h2>Dados dos clientes da loja</h2>
      <p>
        A loja é responsável pelos dados dos clientes que cadastra: nome, telefone, valores e
        observações. Só cadastre dados necessários e use a cobrança no WhatsApp de forma respeitosa.
      </p>

      <h2>Pagamentos</h2>
      <p>
        Valores aparecem em reais. O cartão pode ser informado nos campos seguros do Mercado Pago
        dentro do site, ou no checkout do Mercado Pago quando a chave pública ainda não estiver configurada.
        O número completo e o CVV não passam pelo servidor do Fiado Inteligente.
      </p>

      <h2>Encerramento</h2>
      <p>
        Você pode pedir a exclusão da conta no Portal LGPD. Podemos suspender contas que violem estes
        termos ou a lei.
      </p>
    </article>
  )
}

export default TermsPage
