# Fiado Inteligente

Sistema SaaS para a loja controlar o fiado: clientes, dívidas, pagamentos parciais, histórico, cobrança pelo WhatsApp e assinatura do próprio aplicativo.

## O que você precisa

- [Node.js](https://nodejs.org/) 20 ou mais novo
- Uma conta no [Supabase](https://supabase.com/)
- Opcional: [Docker](https://www.docker.com/) para testar em container

## Organização do projeto

```text
Site-projeto/
  src/
    components/
      ads/           Espaço de anúncio do Google AdSense no plano Grátis
      auth/          Login e criação de conta
      billing/       Planos, faturas, checkout, FAQ e aviso do VIP
      clientes/      Cartões e formulários de clientes
      dividas/       KPIs, filtros, cartões e pagamentos do fiado
      layout/        Cabeçalho, navegação SPA e casca das páginas
      legal/         Banner de cookies e consentimento
      ui/            Modal, toast, banner, skeleton e estados vazios
    hooks/           Autenticação, tema, toasts, fiado e cobrança
    pages/           Dívidas, Clientes, Pagamentos e páginas legais
    preview/         Dados de exemplo só no modo de desenvolvimento
    services/        Supabase, dívidas, clientes, cobrança, LGPD e AdSense
    styles/          Estilos globais e da aplicação
    utils/           Moeda, datas, validação, WhatsApp, planos, rotas e cookies
  supabase/migrations/
    0001_init.sql
    0002_complete_mvp.sql
    0003_lgpd_and_security.sql
    0004_lock_subscriptions.sql
    0005_launch_hardening.sql
    0006_cliente_dividas_cascade.sql
  supabase/functions/
    mp-create-subscription/
    mp-cancel-subscription/
    mp-webhook/
    delete-account/
  src/config/dadosEmpresa.js
```

## Rotas SPA

O aplicativo é uma SPA com React Router. A troca de tela não recarrega a página.

- `/` — Dívidas
- `/clientes` — Clientes
- `/pagamentos` — Planos e pagamentos da assinatura
- `/privacidade` — Política de Privacidade
- `/lgpd` — Portal LGPD
- `/termos` — Termos de Uso
- `/reembolso` — Política de Reembolso e Cancelamento

No Docker, o `nginx.conf` usa `try_files $uri $uri/ /index.html;` para essas rotas funcionarem também ao atualizar a página.

## Funcionalidades

- Login e criação de conta
- Tema claro e tema escuro, com escolha salva no navegador
- Resumo com total em aberto, total recebido e clientes devendo
- Busca por cliente ou produto, filtros de status e ordenação
- Cadastro e edição de dívidas, com observação e WhatsApp
- Pagamento parcial (**Abater valor**) com barra de progresso
- Quitar sem apagar o histórico; reabrir se marcou por engano
- Exclusão só depois de confirmação na própria tela
- Página de clientes com saldo em aberto e quantidade de dívidas
- Botão **Cobrar no WhatsApp** com mensagem pronta em português
- Plano **Grátis** com uso real: até 15 clientes e 30 dívidas em aberto, com barras de uso e aviso perto do limite
- **Plano VIP** e **Loja Pro** com clientes e dívidas ilimitados, sem anúncios, WhatsApp com nome da loja, abater valor, histórico, alertas de atraso, CSV e resumo financeiro
- Teste de 30 dias do VIP só depois de configurar cartão via gateway, Pix Automático ou boleto recorrente
- Página de pagamentos com plano atual, ciclo mensal/anual, comparativo, faturas e FAQ
- Checkout preparado para Mercado Pago, Stripe ou Asaas, sem coletar número de cartão nem CVV no frontend
- Política de Privacidade, Portal LGPD, Termos de Uso e Política de Reembolso, com exportação JSON e exclusão confirmada
- Consentimento LGPD no cadastro
- Banner de cookies com Aceitar todos, Apenas essenciais e Preferências
- Aviso do Plano VIP ao entrar, só para quem está no Grátis
- Google AdSense no plano Grátis, nas telas de dívidas e clientes; VIP e Loja Pro não carregam anúncio

## 1. Configurar o `.env`

Na pasta `Site-projeto`, copie o exemplo e preencha com os dados do seu projeto:

```bash
cp .env.example .env
```

Abra o arquivo `.env` e coloque:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-ou-publishable
```

Esses valores ficam no painel do Supabase em **Project Settings > API**.

Quando o Google AdSense estiver aprovado, acrescente também:

```env
VITE_ADSENSE_CLIENT_ID=ca-pub-XXXXXXXXXXXXXXXX
VITE_ADSENSE_SLOT_MAIN=1234567890
```

Sem essas duas variáveis, o plano Grátis mostra um espaço de anúncio de teste com o link **Remover anúncios com o Plano VIP**. O VIP e o Loja Pro não mostram esse espaço e não carregam o script do AdSense.

**Importante:** o arquivo `.env` não deve ser enviado para o GitHub. Ele já está no `.gitignore`.

## 2. Preparar o banco no Supabase

No SQL Editor do Supabase:

1. Se a tabela `dividas` ainda não existir, rode `supabase/migrations/0001_init.sql`.
2. Em seguida, rode `supabase/migrations/0002_complete_mvp.sql`.
3. Depois, rode `supabase/migrations/0003_lgpd_and_security.sql`.
4. Depois, rode `supabase/migrations/0004_lock_subscriptions.sql`.
5. Depois, rode `supabase/migrations/0005_launch_hardening.sql`.
6. Depois, rode `supabase/migrations/0006_cliente_dividas_cascade.sql`.
7. Depois, rode `supabase/migrations/0007_upgrade_loja_pro.sql`.
8. Por último, rode `supabase/migrations/0008_checkout_lock.sql`.

O arquivo `0002_complete_mvp.sql` é idempotente: pode ser executado de novo com segurança. Ele cria as tabelas `clientes`, `assinaturas` e `faturas`, adiciona as colunas novas em `dividas` (`status`, `valor_pago`, `pago_em`, `observacao`, `telefone`, `cliente_id`) e os campos da assinatura (`plan`, `status`, `trial_started_at`, `trial_ends_at`, `next_billing_date`, `payment_method_type`, `payment_method_label`, `payment_method_configured`, `auto_renew`, `store_name`). Também aplica as regras de segurança (RLS).

Se o `0002` ainda não tiver sido executado, o aplicativo não quebra: aparece um aviso pedindo para rodar o SQL, o cadastro básico continua funcionando e a página de pagamentos mostra o plano Grátis. O método de pagamento, quando configurado nesse intervalo, fica só com tipo e rótulo mascarado.

O `0003_lgpd_and_security.sql` também é idempotente. Ele reforça o RLS com `auth.uid() = user_id` e cria as tabelas `consentimentos_lgpd` e `lgpd_solicitacoes`. Se ainda não tiver sido executado, o portal LGPD continua exportando e registrando o pedido no navegador.

O `0004_lock_subscriptions.sql` impede o navegador de criar, alterar ou apagar `assinaturas` e `faturas`. A leitura continua só da própria conta. As Edge Functions usam a chave de serviço para gravar o retorno do Mercado Pago.

O `0005_launch_hardening.sql` marca o teste já usado, reforça os limites do Grátis no banco e reaplica a trava de cobrança.

O `0006_cliente_dividas_cascade.sql` faz a exclusão do cliente apagar também as dívidas ligadas a ele.

Publique as funções com a CLI do Supabase, na pasta `Site-projeto`:

```bash
supabase functions deploy mp-create-subscription
supabase functions deploy mp-cancel-subscription
supabase functions deploy mp-webhook --no-verify-jwt
supabase functions deploy delete-account
```

Nas secrets das funções, configure `MP_ACCESS_TOKEN`, `APP_URL` e `MP_WEBHOOK_SECRET`. O webhook recusa avisos se o segredo estiver vazio. `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` já entram no ambiente das funções.

O passo a passo do lançamento, com PowerShell e o projeto `oiajrxaececmgwvzteoc`, está em `docs/CHECKLIST_LANCAMENTO.md`. Os dados da empresa ficam só em `src/config/dadosEmpresa.js`.

No painel de autenticação, deixe o login por e-mail e senha habilitado.

## 3. Rodar no computador

```bash
npm install
npm run dev
```

Abra o endereço que o Vite mostrar (em geral `http://localhost:5173`).

Para gerar a versão de produção:

```bash
npm run build
npm run preview
```

Para rodar os testes da cobrança e da validação do webhook:

```bash
npm test
```

## 4. Rodar com Docker

Com o `.env` já preenchido:

```bash
docker compose up --build
```

Depois abra [http://localhost:8080](http://localhost:8080). As rotas `/clientes`, `/pagamentos`, `/privacidade`, `/lgpd`, `/termos` e `/reembolso` também funcionam nesse endereço.

Para parar:

```bash
docker compose down
```

As variáveis do Vite entram no aplicativo **na hora do build**. Se você mudar o `.env`, rode `docker compose up --build` de novo.

## Como usar

1. Crie uma conta ou entre com e-mail e senha.
2. Cadastre o cliente, o produto e o valor da compra fiado.
3. Se a pessoa pagar só uma parte, use **Abater valor**.
4. Quando quitar, use **Quitar / Já pagou**. O registro fica no histórico.
5. Em **Clientes**, acompanhe o saldo de cada pessoa e use **Cobrar no WhatsApp**.
6. Em **Pagamentos**, acompanhe o uso do Grátis, ative o teste VIP de 30 dias com um método de pagamento e consulte as faturas.
7. Na primeira visita, escolha os cookies. No Grátis, o espaço de anúncio aparece em Dívidas e Clientes depois dessa escolha. Ao ativar o VIP, o anúncio some e o aviso do VIP não volta a abrir na mesma sessão.
