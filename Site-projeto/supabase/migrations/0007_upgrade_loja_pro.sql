-- Fiado Inteligente
-- Guarda o checkout de troca do VIP para o Loja Pro sem apagar a assinatura atual.
-- Pode ser executado várias vezes no SQL Editor do Supabase.
-- Não altera os arquivos 0001 a 0006.

alter table public.assinaturas add column if not exists upgrade_preapproval_id text;
alter table public.assinaturas add column if not exists upgrade_checkout_url text;
alter table public.assinaturas add column if not exists upgrade_ciclo text;
alter table public.assinaturas add column if not exists upgrade_started_at timestamptz;
alter table public.assinaturas add column if not exists mp_preapproval_anterior_id text;

comment on column public.assinaturas.upgrade_preapproval_id is
  'Preapproval do Loja Pro enquanto a troca ainda não foi autorizada. O VIP continua em mp_preapproval_id.';
comment on column public.assinaturas.mp_preapproval_anterior_id is
  'Preapproval VIP cancelado depois que o Loja Pro foi autorizado. Avisos atrasados desse id são ignorados.';
