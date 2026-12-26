# Fiado Inteligente

Aplicativo simples para controlar o fiado da loja: login, cadastro de dívidas e baixa quando o cliente paga.

## O que você precisa

- [Node.js](https://nodejs.org/) 20 ou mais novo
- Uma conta no [Supabase](https://supabase.com/)
- Opcional: [Docker](https://www.docker.com/) para testar em container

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

No SQL Editor do Supabase, rode o arquivo `supabase/migrations/0001_init.sql`.

Ele cria a tabela `dividas` e as regras de segurança (RLS) para cada usuário ver só as próprias dívidas.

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
2. Cadastre o nome do cliente, o produto e o valor.
3. Quando a pessoa pagar, clique em **Já Pagou**.
