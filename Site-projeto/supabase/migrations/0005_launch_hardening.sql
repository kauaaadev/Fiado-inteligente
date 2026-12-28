-- Fiado Inteligente
-- Reforço de lançamento: teste único, limites do Grátis no banco e trava de cobrança.
-- Pode ser executado várias vezes no SQL Editor do Supabase.
-- Não altera os arquivos 0001 a 0004.

-- 1) Marca se a conta já usou o teste de 30 dias
alter table public.assinaturas add column if not exists trial_used_at timestamptz;

update public.assinaturas
set trial_used_at = coalesce(trial_used_at, trial_started_at)
where trial_used_at is null
  and trial_started_at is not null;

comment on column public.assinaturas.trial_used_at is 'Quando o teste grátis foi usado. Impede reaproveitar os 30 dias.';

-- 2) Evita fatura duplicada do mesmo pagamento
create unique index if not exists faturas_mp_payment_id_uidx
  on public.faturas (mp_payment_id)
  where mp_payment_id is not null;

-- 3) Reaplica a trava de escrita do cliente, caso o 0003 tenha sido rodado de novo
drop policy if exists "Usuarios criam a propria assinatura" on public.assinaturas;
drop policy if exists "Usuarios atualizam a propria assinatura" on public.assinaturas;
drop policy if exists "Usuarios apagam a propria assinatura" on public.assinaturas;
drop policy if exists "Usuarios criam as proprias faturas" on public.faturas;
drop policy if exists "Usuarios atualizam as proprias faturas" on public.faturas;
drop policy if exists "Usuarios apagam as proprias faturas" on public.faturas;

drop policy if exists "Usuarios veem a propria assinatura" on public.assinaturas;
create policy "Usuarios veem a propria assinatura"
  on public.assinaturas for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Usuarios veem as proprias faturas" on public.faturas;
create policy "Usuarios veem as proprias faturas"
  on public.faturas for select to authenticated
  using (auth.uid() = user_id);

revoke insert, update, delete on table public.assinaturas from authenticated, anon;
revoke insert, update, delete on table public.faturas from authenticated, anon;
grant select on table public.assinaturas to authenticated;
grant select on table public.faturas to authenticated;
grant all on table public.assinaturas to service_role;
grant all on table public.faturas to service_role;

revoke all on table public.assinaturas from anon;
revoke all on table public.faturas from anon;
revoke all on table public.clientes from anon;
revoke all on table public.dividas from anon;
revoke all on table public.consentimentos_lgpd from anon;
revoke all on table public.lgpd_solicitacoes from anon;

-- 4) Plano pago ativo: VIP ou Loja Pro em teste válido ou assinatura ativa
create or replace function public.fiado_plano_pago_ativo(p_user_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  registro public.assinaturas%rowtype;
begin
  if p_user_id is null then
    return false;
  end if;

  if to_regclass('public.assinaturas') is null then
    return false;
  end if;

  select * into registro
  from public.assinaturas
  where user_id = p_user_id
  limit 1;

  if not found then
    return false;
  end if;

  if coalesce(registro.plan, registro.plano, '') not in ('vip', 'loja_pro', 'profissional', 'empresarial') then
    return false;
  end if;

  if registro.status = 'trial' then
    return registro.trial_ends_at is null or registro.trial_ends_at >= now();
  end if;

  if registro.status = 'ativa' then
    if coalesce(registro.auto_renew, true) = false
      and registro.next_billing_date is not null
      and registro.next_billing_date < now() then
      return false;
    end if;
    return true;
  end if;

  return false;
end;
$$;

revoke all on function public.fiado_plano_pago_ativo(uuid) from public, anon;
grant execute on function public.fiado_plano_pago_ativo(uuid) to authenticated, service_role;

-- 5) Limite de 15 clientes no Grátis. Quem já passou do limite continua editando o que existe.
create or replace function public.fiado_limite_clientes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  total integer;
begin
  if public.fiado_plano_pago_ativo(new.user_id) then
    return new;
  end if;

  select count(*) into total
  from public.clientes
  where user_id = new.user_id;

  if total >= 15 then
    raise exception 'O plano Grátis permite até 15 clientes. Ative o VIP para cadastrar mais.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists fiado_limite_clientes_trg on public.clientes;
create trigger fiado_limite_clientes_trg
  before insert on public.clientes
  for each row
  execute procedure public.fiado_limite_clientes();

-- 6) Limite de 30 dívidas em aberto no Grátis. Quitar, abater e editar continuam liberados.
create or replace function public.fiado_limite_dividas_abertas()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  total integer;
  novo_aberto boolean;
  antigo_aberto boolean;
begin
  if public.fiado_plano_pago_ativo(new.user_id) then
    return new;
  end if;

  novo_aberto := coalesce(new.status, 'aberto') in ('aberto', 'parcial')
    or (new.status is null and coalesce(new.valor_pago, 0) < coalesce(new.valor, 0));

  if tg_op = 'UPDATE' then
    antigo_aberto := coalesce(old.status, 'aberto') in ('aberto', 'parcial')
      or (old.status is null and coalesce(old.valor_pago, 0) < coalesce(old.valor, 0));
    if antigo_aberto or not novo_aberto then
      return new;
    end if;
  elsif not novo_aberto then
    return new;
  end if;

  select count(*) into total
  from public.dividas
  where user_id = new.user_id
    and (
      coalesce(status, 'aberto') in ('aberto', 'parcial')
      or (status is null and coalesce(valor_pago, 0) < coalesce(valor, 0))
    );

  if total >= 30 then
    raise exception 'O plano Grátis permite até 30 dívidas em aberto. Ative o VIP para continuar.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists fiado_limite_dividas_trg on public.dividas;
create trigger fiado_limite_dividas_trg
  before insert or update on public.dividas
  for each row
  execute procedure public.fiado_limite_dividas_abertas();
