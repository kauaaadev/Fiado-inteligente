import { abrirPreferenciasCookies } from '../utils/cookieConsent.js'
import { CONTATO_PRIVACIDADE, DATA_DOCUMENTOS } from '../utils/lgpd.js'

function PrivacyPolicyPage() {
  return (
    <article className="documento-legal">
      <p className="plano-kicker">Atualizado em {DATA_DOCUMENTOS}</p>
      <h1>Política de Privacidade</h1>
      <p>
        Esta política explica como o Fiado Inteligente trata dados pessoais da loja e dos clientes
        anotados no fiado, em conformidade com a Lei nº 13.709/2018 (LGPD).
      </p>

      <h2>Quem é o controlador</h2>
      <p>
        A loja usuária é controladora dos dados dos próprios clientes. O Fiado Inteligente trata esses
        dados para prestar o serviço de cadastro, cobrança e histórico. Para dúvidas, use {CONTATO_PRIVACIDADE}.
      </p>

      <h2>Dados que coletamos</h2>
      <ul>
        <li>E-mail e dados da conta do lojista, usados no login.</li>
        <li>Nome, WhatsApp e observações dos clientes da loja.</li>
        <li>Registros de dívidas, pagamentos parciais, quitação e datas.</li>
        <li>Metadados da assinatura: plano, teste VIP, método mascarado e faturas.</li>
        <li>Registro de consentimento LGPD, com versão e data.</li>
        <li>Preferência de cookies, com versão, escolha e data, salva no navegador.</li>
      </ul>

      <h2>Bases legais</h2>
      <ul>
        <li>Execução de contrato, para manter a conta e o controle do fiado.</li>
        <li>Consentimento, no cadastro, nos cookies de anúncio e em comunicações opcionais.</li>
        <li>Legítimo interesse, para segurança da conta e prevenção a abuso.</li>
        <li>Cumprimento de obrigação legal, quando a lei exigir guarda ou resposta.</li>
      </ul>

      <h2>Cookies e armazenamento local</h2>
      <p>
        Usamos cookies e armazenamento local essenciais para manter a sessão de login, a segurança da
        navegação e a preferência de tema. No plano Grátis, o Google AdSense pode usar cookies de
        anúncio depois da sua escolha. Se você aceitar só os cookies essenciais, os anúncios, quando
        exibidos, ficam no modo não personalizado. A escolha fica no navegador com versão e data, e
        pode ser alterada a qualquer momento em Gerenciar cookies.
      </p>
      <p>
        <button type="button" className="botao botao-secundario" onClick={abrirPreferenciasCookies}>
          Gerenciar cookies
        </button>
      </p>

      <h2>Onde os dados ficam</h2>
      <p>
        Os dados da aplicação ficam no Supabase, com regras de segurança (RLS) para cada usuário ver
        só os próprios registros. A sessão de login, o tema e a preferência de cookies ficam no
        armazenamento local do navegador.
      </p>

      <h2>Compartilhamento</h2>
      <p>
        Não vendemos dados da loja. O WhatsApp só é aberto quando a loja clica em cobrar, e a mensagem
        sai no aplicativo da própria loja. Provedores de pagamento, quando ligados, recebem só o
        necessário para a assinatura. O cartão é capturado pelos campos seguros do Mercado Pago.
        Não gravamos número completo de cartão nem CVV. No plano Grátis,
        o Google AdSense pode receber dados técnicos do navegador para exibir anúncios, conforme a
        escolha de cookies. Planos VIP e Loja Pro não carregam anúncios.
      </p>

      <h2>Retenção</h2>
      <p>
        Mantemos os dados enquanto a conta existir. Depois de um pedido de exclusão, apagamos os
        registros da aplicação e tratamos o encerramento da conta. Cópias de segurança podem levar um
        prazo curto para serem sobrescritas.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Você pode confirmar, acessar, corrigir, exportar e pedir a exclusão dos dados no Portal LGPD.
        Também pode revogar o consentimento dado no cadastro e mudar a escolha de cookies.
      </p>
    </article>
  )
}

export default PrivacyPolicyPage
