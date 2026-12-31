# Checklist de lançamento — Fiado Inteligente

Use este roteiro no dia do teste com as credenciais reais. O site de produção é [https://fiado-inteligente.vercel.app](https://fiado-inteligente.vercel.app). O projeto Supabase é `oiajrxaececmgwvzteoc`.

Não cole tokens, senhas nem o `MP_WEBHOOK_SECRET` em chat, print ou commit.

## 1. Dados da empresa

Abra `Site-projeto/src/config/dadosEmpresa.js` e preencha razão social, CPF ou CNPJ, endereço, e-mail do encarregado/DPO e e-mail de atendimento e reembolso. Não invente esses dados. Enquanto os marcadores `[PREENCHER: ...]` existirem, as páginas legais ainda não estão prontas para o público.

## 2. Banco no Supabase

No SQL Editor, rode nesta ordem, se ainda não rodou:

1. `supabase/migrations/0001_init.sql`
2. `supabase/migrations/0002_complete_mvp.sql`
3. `supabase/migrations/0003_lgpd_and_security.sql`
4. `supabase/migrations/0004_lock_subscriptions.sql`
5. `supabase/migrations/0005_launch_hardening.sql`
6. `supabase/migrations/0006_cliente_dividas_cascade.sql`
7. `supabase/migrations/0007_upgrade_loja_pro.sql`
8. `supabase/migrations/0008_checkout_lock.sql`
9. `supabase/migrations/0009_pagamentos.sql`

O `0005` é idempotente. Ele grava `trial_used_at`, impede fatura duplicada, reaplica a trava de escrita em `assinaturas` e `faturas` e passa os limites do Grátis (15 clientes e 30 dívidas em aberto) para o banco. Quem já passou do limite continua editando e quitando o que existe.

O `0009` também é idempotente. Ele cria a tabela `pagamentos` com RLS por `user_id = auth.uid()`, adiciona o vencimento opcional da dívida e copia o valor já recebido das dívidas antigas para um pagamento só. Sem esse arquivo, o histórico continua agrupado e o vencimento não é gravado.

O `0006` também é idempotente. Ele troca a chave de `dividas.cliente_id` para `ON DELETE CASCADE`. Excluir o cliente apaga as dívidas ligadas a ele. O aplicativo também apaga essas dívidas antes, sempre filtrando pelo `user_id` do dono. O trigger de limite do `0005` conta os clientes que restam, então a exclusão libera vaga no Grátis.

## 3. Segredos das Edge Functions

No PowerShell, na pasta `Site-projeto`, com a CLI do Supabase já logada:

```powershell
supabase secrets set MP_ACCESS_TOKEN="APP_USR-..." APP_URL="https://fiado-inteligente.vercel.app" MP_WEBHOOK_SECRET="cole-o-segredo-do-painel" --project-ref oiajrxaececmgwvzteoc
```

- `MP_ACCESS_TOKEN`: credencial de produção que começa com `APP_USR-`.
- `APP_URL`: `https://fiado-inteligente.vercel.app`, sem barra no final.
- `MP_WEBHOOK_SECRET`: **obrigatório**. Sem ele o webhook recusa os avisos e responde erro. Copie o segredo em **Suas integrações > a aplicação > Webhooks > Configurar notificações**.

`SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` já entram no ambiente das funções.

## 4. Publicar as funções

Ainda no PowerShell, na pasta `Site-projeto`:

```powershell
supabase functions deploy mp-create-subscription --project-ref oiajrxaececmgwvzteoc
supabase functions deploy mp-cancel-subscription --project-ref oiajrxaececmgwvzteoc
supabase functions deploy mp-webhook --no-verify-jwt --project-ref oiajrxaececmgwvzteoc
supabase functions deploy delete-account --project-ref oiajrxaececmgwvzteoc
supabase functions deploy mp-upgrade-subscription --project-ref oiajrxaececmgwvzteoc
supabase functions deploy mp-authorize-subscription --project-ref oiajrxaececmgwvzteoc
```

O webhook precisa de `--no-verify-jwt`, porque o Mercado Pago não envia o JWT do usuário. A autenticidade do aviso é conferida pelo `x-signature`.

## 5. Webhook em modo produção

No painel do Mercado Pago, na aplicação de produção:

1. Abra **Webhooks > Configurar notificações**.
2. URL de produção: `https://oiajrxaececmgwvzteoc.supabase.co/functions/v1/mp-webhook`
3. Marque **Planos e assinaturas** e **Pagamentos**.
4. Salve e copie o segredo gerado para `MP_WEBHOOK_SECRET`.
5. Assinaturas criadas com `POST /preapproval` não têm `notification_url` próprio. Os avisos chegam só nesse webhook do painel.

Os tópicos esperados são:

- `subscription_preapproval` → `GET /preapproval/{id}`
- `subscription_authorized_payment` → `GET /authorized_payments/{id}`
- `subscription_preapproval_plan` → ignorado, porque o sistema não cria plano no Mercado Pago
- `payment` → `GET /v1/payments/{id}`

## 6. Vercel

No projeto da Vercel, confira:

- `VITE_SUPABASE_URL=https://oiajrxaececmgwvzteoc.supabase.co`
- `VITE_SUPABASE_ANON_KEY` com a chave anon ou publishable
- Se o AdSense já estiver aprovado: `VITE_ADSENSE_CLIENT_ID` e `VITE_ADSENSE_SLOT_MAIN`

Depois de mudar variável do Vite, gere um novo deploy. O `vercel.json` já devolve o `index.html` nas rotas da SPA e aplica os cabeçalhos de segurança.

## 7. Auth do Supabase

Em **Authentication > URL Configuration**:

- Site URL: `https://fiado-inteligente.vercel.app`
- Redirect URLs:
  - `https://fiado-inteligente.vercel.app`
  - `https://fiado-inteligente.vercel.app/redefinir-senha`
  - `http://localhost:5173`
  - `http://localhost:5173/redefinir-senha`
  - `http://localhost:8080/redefinir-senha`

Deixe login por e-mail e senha habilitado.

A recuperação de senha usa o e-mail nativo do Supabase Auth. Em produção, configure um SMTP próprio em **Authentication > SMTP Settings**. O envio padrão do Supabase é limitado e não serve para a loja em uso real. O link do e-mail precisa cair em `/redefinir-senha`. Sem essas Redirect URLs, o Supabase recusa o retorno.

## 8. Roteiro de teste

1. Abra o site, crie uma conta e confirme o e-mail se o Supabase pedir.
2. No Grátis, cadastre cliente e dívida. Confira o limite de 15 clientes e 30 dívidas em aberto.
3. A Public Key fica em **Suas integrações > a aplicação > Credenciais de produção > Public Key**. Coloque em `VITE_MP_PUBLIC_KEY` na Vercel e gere um novo deploy. Sem essa chave, o checkout continua no site do Mercado Pago.
4. Com a chave, em **Pagamentos**, escolha VIP mensal. O cartão deve ser digitado nos campos seguros do Mercado Pago dentro do site. O número e o CVV não podem aparecer em log nem no banco.
5. Conclua o checkout com a conta de teste ou com um pagamento real de valor baixo, conforme o combinado.
6. Volte para `/pagamentos`. O plano deve atualizar, sem reiniciar os 30 dias a cada aviso.
7. Abra de novo o checkout do mesmo plano. O sistema deve recusar se a assinatura já estiver ativa.
8. Cancele a renovação na própria página, com a confirmação. No teste, o VIP segue até o fim dos 30 dias.
9. Tente assinar de novo depois de já ter usado o teste. O novo checkout não deve oferecer outros 30 dias grátis.
10. No checkout do Mercado Pago, abandone a tentativa. O banner deve pedir para terminar o cartão ou voltar ao Grátis. **Voltar ao Grátis** cancela a tentativa e não consome o teste.
11. Em **Clientes**, exclua um cliente de teste. A confirmação avisa que as dívidas também saem. No Grátis, a vaga do limite de 15 volta a aparecer.
12. No portal LGPD, exporte o JSON e só exclua uma conta de teste. A exclusão deve cancelar a assinatura no Mercado Pago antes de apagar a conta.
13. No painel do Mercado Pago, confira se os webhooks de produção chegaram com HTTP 200. A cobrança `Recurring payment validation` não deve criar fatura nem mudar o plano.

## 9. O que ainda depende de você

- Preencher `src/config/dadosEmpresa.js`
- Rodar o `0005` e o `0006`
- Gravar os três segredos
- Republicar as quatro funções, principalmente `mp-cancel-subscription`
- Configurar o webhook de produção, o Site URL, as Redirect URLs de `/redefinir-senha` e o SMTP próprio
- Conferir as variáveis da Vercel e fazer o deploy do frontend
- Testar o fluxo com as credenciais `APP_USR-`
