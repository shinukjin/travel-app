-- Honeymoon Guide — 지출 기록
-- 실행 위치: Supabase 대시보드 → SQL Editor (한 번 실행, 다시 실행해도 안전)
--
-- 앱은 지출을 폰에 먼저 저장하고 client_id 기준으로 올린다. 같은 지출을 다시 보내도 중복되지 않는다.

create table if not exists public.expenses (
  id         bigint generated always as identity primary key,
  owner_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trip_id    bigint not null references public.trips (id) on delete cascade,
  client_id  text not null unique,
  amount     numeric(12, 2) not null check (amount > 0),
  currency   text not null check (currency ~ '^[A-Z]{3}$'),
  category   text not null default 'OTHER' check (category in ('FOOD', 'TRANSPORT', 'TICKET', 'SHOPPING', 'OTHER')),
  memo       text,
  spent_date date not null,
  spent_time time,
  created_at timestamptz not null default now()
);

create index if not exists expenses_trip_idx on public.expenses (trip_id, spent_date);

-- 본인 것만 읽고 쓴다
alter table public.expenses enable row level security;

drop policy if exists "own rows" on public.expenses;
create policy "own rows" on public.expenses
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

revoke all on public.expenses from anon;
grant select, insert, update, delete on public.expenses to authenticated;
grant usage, select on sequence public.expenses_id_seq to authenticated;
