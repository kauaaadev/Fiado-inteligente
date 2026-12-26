# Fiado Inteligente

Sistema para a loja controlar o fiado: clientes, dívidas, pagamentos parciais, histórico e cobrança pelo WhatsApp.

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
      clientes/      Cartões e formulários de clientes
      dividas/       KPIs, filtros, cartões e pagamentos
      layout/        Cabeçalho e abas
      ui/            Modal, toast, banner, skeleton e estados vazios
    hooks/           Autenticação, toasts e dados do fiado
    pages/           Telas principais
    preview/         Dados de exemplo só no modo de desenvolvimento
    services/        Supabase, dívidas, clientes e detecção do banco
    styles/          Estilos globais e da aplicação
    utils/           Moeda, datas, validação e WhatsApp
  supabase/migrations/
    0001_init.sql
    0002_complete_mvp.sql
```

## Funcionalidades

- Login e criação de conta
- Resumo com total em aberto, total recebido e clientes devendo
- Busca por cliente ou produto, filtros de status e ordenação
- Cadastro e edição de dívidas, com observação e WhatsApp
- Pagamento parcial (**Abater valor**) com barra de progresso
- Quitar sem apagar o histórico; reabrir se marcou por engano
- Exclusão só depois de confirmação na própria tela
- Aba de clientes com saldo em aberto e quantidade de dívidas
- Botão **Cobrar no WhatsApp** com mensagem pronta em português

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

O arquivo `0002_complete_mvp.sql` é idempotente: pode ser executado de novo com segurança. Ele cria a tabela `clientes`, adiciona as colunas novas em `dividas` (`status`, `valor_pago`, `pago_em`, `observacao`, `telefone`, `cliente_id`) e aplica as regras de segurança (RLS).

Se o `0002` ainda não tiver sido executado, o aplicativo não quebra: aparece um aviso pedindo para rodar o SQL e o cadastro básico continua funcionando.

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

Depois abra [http://localhost:8080](http://localhost:8080).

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
5. Na aba **Clientes**, acompanhe o saldo de cada pessoa e use **Cobrar no WhatsApp**.
