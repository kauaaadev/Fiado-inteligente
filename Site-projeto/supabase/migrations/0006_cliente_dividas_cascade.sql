-- Fiado Inteligente
-- Ao excluir um cliente, as dívidas ligadas a ele também saem.
-- Pode ser executado várias vezes no SQL Editor do Supabase.
-- Não altera os arquivos 0001 a 0005.
-- O RLS continua valendo: cada usuário só apaga clientes e dívidas com o próprio user_id.

alter table public.dividas drop constraint if exists dividas_cliente_id_fkey;

alter table public.dividas
  add constraint dividas_cliente_id_fkey
  foreign key (cliente_id) references public.clientes (id) on delete cascade;

comment on constraint dividas_cliente_id_fkey on public.dividas is
  'Excluir o cliente apaga as dívidas ligadas a ele. Dívidas antigas sem cliente_id continuam sendo apagadas pelo aplicativo, sempre com user_id do dono.';
