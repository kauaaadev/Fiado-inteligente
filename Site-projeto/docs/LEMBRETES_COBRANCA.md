# Plano de lembretes de cobrança por e-mail

Este texto descreve como o Fiado Inteligente poderia avisar a loja por e-mail, no estilo de um lembrete de fatura. Nada disso está ligado ainda: não há envio, dependência nova nem secret novo no projeto.

## Objetivo

Avisar o dono da conta, e não o cliente do fiado, em três momentos da assinatura do próprio aplicativo:

1. Três dias antes da renovação.
2. No dia em que a cobrança falhar e a assinatura ficar `atrasada`.
3. Antes do cancelamento, quando a renovação já foi desligada e o acesso pago está perto do fim.

O e-mail do destinatário é o da conta no Supabase Auth. Não usar nome, telefone nem observação dos clientes do fiado.

## Envio

Usar um provedor transacional, como [Resend](https://resend.com/) ou similar. A Edge Function monta o texto em português e chama a API do provedor. O frontend não envia e-mail e não guarda a chave.

Secrets que seriam necessários, só quando o envio for implementado:

- `RESEND_API_KEY`: chave do provedor.
- `EMAIL_REMETENTE`: remetente verificado, por exemplo o domínio do produto.
- `APP_URL`: já existe, para o link de Pagamentos.

Não colocar essas chaves no Vite, no bundle nem no `localStorage`.

## Quando disparar

Uma função agendada no Supabase, com `pg_cron` ou Scheduled Functions, rodaria uma vez por dia:

- Assinaturas `trial` ou `ativa` com `auto_renew = true` e `next_billing_date` daqui a 3 dias: lembrete de renovação.
- Assinaturas `atrasada` atualizadas no dia: aviso de falha. O webhook `mp-webhook` já grava `atrasada` quando o pagamento é recusado; o job só lê esse status e envia o e-mail uma vez.
- Assinaturas com `auto_renew = false` e data de fim do teste ou do ciclo pago daqui a 3 dias: aviso de que o acesso pago vai terminar.

Guardar o último envio numa tabela nova, por exemplo `lembretes_cobranca`, com `user_id`, tipo e data, para não repetir o mesmo aviso. RLS: o usuário lê só os próprios registros; a escrita fica com `service_role`.

## O que o e-mail não deve fazer

- Não incluir dados dos clientes da loja.
- Não incluir token, `checkout_url` completa com identificador sensível além do necessário, nem resposta crua do Mercado Pago.
- Não cobrar o cliente do fiado. A cobrança no WhatsApp continua sendo uma ação da própria loja.

## Ordem sugerida, quando for implementar

1. Criar a migration da tabela de lembretes.
2. Criar a Edge Function de envio, com JWT desligado só se o cron chamar com um segredo próprio.
3. Agendar o job diário.
4. Testar com uma conta de teste antes de ligar em produção.
