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
      auth/          Login e criação de conta
      billing/       Planos, faturas, checkout e FAQ da assinatura
      clientes/      Cartões e formulários de clientes
      dividas/       KPIs, filtros, cartões e pagamentos do fiado
      layout/        Cabeçalho, navegação SPA e casca das páginas
      ui/            Modal, toast, banner, skeleton e estados vazios
    hooks/           Autenticação, tema, toasts, fiado e cobrança
    pages/           Dívidas, Clientes e Pagamentos
    preview/         Dados de exemplo só no modo de desenvolvimento
    services/        Supabase, dívidas, clientes, cobrança e detecção do banco
    styles/          Estilos globais e da aplicação
    utils/           Moeda, datas, validação, WhatsApp, planos e rotas
  supabase/migrations/
    0001_init.sql
    0002_complete_mvp.sql
    0003_lgpd_and_security.sql
```

## Rotas SPA

O aplicativo é uma SPA com React Router. A troca de tela não recarrega a página.

- `/` — Dívidas
- `/clientes` — Clientes
- `/pagamentos` — Planos e pagamentos da assinatura
- `/privacidade` — Política de Privacidade
- `/lgpd` — Portal LGPD
- `/termos` — Termos de Uso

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
- **Plano VIP** e **Loja Pro** com clientes e dívidas ilimitados, WhatsApp com nome da loja, abater valor, histórico, alertas de atraso, CSV e resumo financeiro
- Teste de 30 dias do VIP só depois de configurar cartão via gateway, Pix Automático ou boleto recorrente
- Página de pagamentos com plano atual, ciclo mensal/anual, comparativo, faturas e FAQ
- Checkout preparado para Mercado Pago, Stripe ou Asaas, sem coletar número de cartão nem CVV no frontend
- Política de Privacidade, Portal LGPD e Termos de Uso, com exportação JSON e exclusão confirmada
- Consentimento LGPD no cadastro e aviso de armazenamento local na primeira visita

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

**Importante:** o arquivo `.env` não deve ser enviado para o GitHub. Ele já está no `.gitignore`.

## 2. Preparar o banco no Supabase

No SQL Editor do Supabase:

1. Se a tabela `dividas` ainda não existir, rode `supabase/migrations/0001_init.sql`.
2. Em seguida, rode `supabase/migrations/0002_complete_mvp.sql`.
3. Depois, rode `supabase/migrations/0003_lgpd_and_security.sql`.

O arquivo `0002_complete_mvp.sql` é idempotente: pode ser executado de novo com segurança. Ele cria as tabelas `clientes`, `assinaturas` e `faturas`, adiciona as colunas novas em `dividas` (`status`, `valor_pago`, `pago_em`, `observacao`, `telefone`, `cliente_id`) e os campos da assinatura (`plan`, `status`, `trial_started_at`, `trial_ends_at`, `next_billing_date`, `payment_method_type`, `payment_method_label`, `payment_method_configured`, `auto_renew`, `store_name`). Também aplica as regras de segurança (RLS).

Se o `0002` ainda não tiver sido executado, o aplicativo não quebra: aparece um aviso pedindo para rodar o SQL, o cadastro básico continua funcionando e a página de pagamentos mostra o plano Grátis. O método de pagamento, quando configurado nesse intervalo, fica só com tipo e rótulo mascarado.

O `0003_lgpd_and_security.sql` também é idempotente. Ele reforça o RLS com `auth.uid() = user_id` e cria as tabelas `consentimentos_lgpd` e `lgpd_solicitacoes`. Se ainda não tiver sido executado, o portal LGPD continua exportando e registrando o pedido no navegador.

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

## 4. Rodar com Docker

Com o `.env` já preenchido:

```bash
docker compose up --build
```

Depois abra [http://localhost:8080](http://localhost:8080). As rotas `/clientes`, `/pagamentos`, `/privacidade`, `/lgpd` e `/termos` também funcionam nesse endereço.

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
