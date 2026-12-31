-- Fiado Inteligente
-- Trava a escrita de assinaturas e faturas no cliente.
-- Pode ser executado várias vezes no SQL Editor do Supabase.

-- 1) Colunas de acompanhamento do Mercado Pago
alter table public.assinaturas add column if not exists gateway text;
alter table public.assinaturas add column if not exists mp_preapproval_id text;
alter table public.assinaturas add column if not exists mp_payment_id text;
alter table public.assinaturas add column if not exists mp_status text;
alter table public.assinaturas add column if not exists checkout_url text;

alter table public.faturas add column if not exists gateway text;
alter table public.faturas add column if not exists mp_payment_id text;
alter table public.faturas add column if not exists mp_preapproval_id text;

create index if not exists assinaturas_mp_preapproval_id_idx on public.assinaturas (mp_preapproval_id);
create index if not exists faturas_mp_payment_id_idx on public.faturas (mp_payment_id);

comment on column public.assinaturas.gateway is 'Provedor da assinatura, por exemplo mercado_pago.';
comment on column public.assinaturas.mp_preapproval_id is 'Identificador da assinatura no Mercado Pago.';
comment on column public.faturas.mp_payment_id is 'Identificador do pagamento no Mercado Pago.';

-- 2) Remove políticas de escrita do cliente
drop policy if exists "Usuarios criam a propria assinatura" on public.assinaturas;
drop policy if exists "Usuarios atualizam a propria assinatura" on public.assinaturas;
drop policy if exists "Usuarios apagam a propria assinatura" on public.assinaturas;
drop policy if exists "Usuarios criam as proprias faturas" on public.faturas;
drop policy if exists "Usuarios atualizam as proprias faturas" on public.faturas;
drop policy if exists "Usuarios apagam as proprias faturas" on public.faturas;

-- 3) Mantém leitura só da própria linha
drop policy if exists "Usuarios veem a propria assinatura" on public.assinaturas;
create policy "Usuarios veem a propria assinatura"
  on public.assinaturas for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Usuarios veem as proprias faturas" on public.faturas;
create policy "Usuarios veem as proprias faturas"
  on public.faturas for select to authenticated
  using (auth.uid() = user_id);

-- 4) Cliente autenticado e anônimo só leem. A escrita fica com o service_role.
revoke insert, update, delete on table public.assinaturas from authenticated, anon;
revoke insert, update, delete on table public.faturas from authenticated, anon;
grant select on table public.assinaturas to authenticated;
grant select on table public.faturas to authenticated;
grant all on table public.assinaturas to service_role;
grant all on table public.faturas to service_role;
