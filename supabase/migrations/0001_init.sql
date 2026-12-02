-- folio. — esquema inicial
-- Modelo de sobres virtuales. Todo el dinero se registra manualmente.
-- Importes en céntimos (bigint) para evitar errores de coma flotante.
--
-- Flujo del dinero:
--   income      → entra en "Sin asignar"
--   allocation  → Sin asignar → sobre (envelope_id)
--   expense     → sale de un sobre (envelope_id) o de Sin asignar (envelope_id null)
--   transfer    → sobre (envelope_id) → sobre (to_envelope_id)

-- ─────────────────────────────────────────────────────────────
-- Tipos
-- ─────────────────────────────────────────────────────────────
create type public.envelope_kind as enum (
  'ahorro', 'fijos', 'alimentacion', 'ocio', 'compras', 'otros'
);

create type public.transaction_type as enum (
  'income', 'allocation', 'expense', 'transfer'
);

-- ─────────────────────────────────────────────────────────────
-- Sobres
-- ─────────────────────────────────────────────────────────────
create table public.envelopes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 60),
  kind          public.envelope_kind not null default 'otros',
  monthly_target bigint not null default 0 check (monthly_target >= 0),
  sort_order    integer not null default 0,
  archived      boolean not null default false,
  created_at    timestamptz not null default now()
);

create index envelopes_user_idx on public.envelopes (user_id, archived, sort_order);

-- ─────────────────────────────────────────────────────────────
-- Movimientos
-- ─────────────────────────────────────────────────────────────
create table public.transactions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type            public.transaction_type not null,
  amount          bigint not null check (amount > 0),
  envelope_id     uuid references public.envelopes (id) on delete restrict,
  to_envelope_id  uuid references public.envelopes (id) on delete restrict,
  description     text check (char_length(description) <= 140),
  occurred_on     date not null default current_date,
  created_at      timestamptz not null default now(),

  constraint transactions_shape check (
    case type
      when 'income'     then envelope_id is null and to_envelope_id is null
      when 'allocation' then envelope_id is not null and to_envelope_id is null
      when 'expense'    then to_envelope_id is null
      when 'transfer'   then envelope_id is not null and to_envelope_id is not null
                             and envelope_id <> to_envelope_id
    end
  )
);

create index transactions_user_date_idx on public.transactions (user_id, occurred_on desc, created_at desc);
create index transactions_envelope_idx on public.transactions (envelope_id);
create index transactions_to_envelope_idx on public.transactions (to_envelope_id);

-- Un movimiento solo puede referenciar sobres del mismo usuario.
create or replace function public.check_transaction_envelopes()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.envelope_id is not null and not exists (
    select 1 from public.envelopes e where e.id = new.envelope_id and e.user_id = new.user_id
  ) then
    raise exception 'Sobre no válido';
  end if;
  if new.to_envelope_id is not null and not exists (
    select 1 from public.envelopes e where e.id = new.to_envelope_id and e.user_id = new.user_id
  ) then
    raise exception 'Sobre de destino no válido';
  end if;
  return new;
end;
$$;

create trigger transactions_check_envelopes
  before insert or update on public.transactions
  for each row execute function public.check_transaction_envelopes();

-- ─────────────────────────────────────────────────────────────
-- Saldos por sobre (respeta RLS del usuario que consulta)
-- ─────────────────────────────────────────────────────────────
create view public.envelope_balances
with (security_invoker = true) as
select
  e.id as envelope_id,
  coalesce(sum(
    case
      when t.type = 'allocation' and t.envelope_id = e.id    then t.amount
      when t.type = 'transfer'   and t.to_envelope_id = e.id then t.amount
      when t.type = 'transfer'   and t.envelope_id = e.id    then -t.amount
      when t.type = 'expense'    and t.envelope_id = e.id    then -t.amount
      else 0
    end
  ), 0)::bigint as balance
from public.envelopes e
left join public.transactions t
  on t.envelope_id = e.id or t.to_envelope_id = e.id
group by e.id;

-- Dinero sin asignar: ingresos − repartos − gastos sin sobre.
create view public.unassigned_balance
with (security_invoker = true) as
select
  coalesce(sum(
    case
      when type = 'income' then amount
      when type = 'allocation' then -amount
      when type = 'expense' and envelope_id is null then -amount
      else 0
    end
  ), 0)::bigint as balance
from public.transactions;

-- ─────────────────────────────────────────────────────────────
-- Seguridad a nivel de fila
-- ─────────────────────────────────────────────────────────────
alter table public.envelopes enable row level security;
alter table public.transactions enable row level security;

create policy "envelopes: propios" on public.envelopes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "transactions: propios" on public.transactions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select on public.envelope_balances to authenticated;
grant select on public.unassigned_balance to authenticated;
