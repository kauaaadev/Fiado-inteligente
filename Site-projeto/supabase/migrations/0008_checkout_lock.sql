-- Fiado Inteligente
-- Trava curta para duas confirmações de cartão ao mesmo tempo não criarem duas assinaturas.
-- Pode ser executado várias vezes. Não altera os arquivos 0001 a 0007.

alter table public.assinaturas add column if not exists checkout_lock_until timestamptz;
alter table public.assinaturas add column if not exists checkout_idempotency_key text;

comment on column public.assinaturas.checkout_lock_until is
  'Enquanto esta data estiver no futuro, outra confirmação de cartão da mesma conta espera.';
