-- items·orders 테이블 생성과 접근 제한 설정 (Supabase SQL Editor에서 한 번 실행)

create table public.items (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  name text not null check (btrim(name) <> ''),
  min_qty integer not null check (min_qty >= 0),
  current_qty integer not null default 0 check (current_qty >= 0),
  order_qty integer check (order_qty is null or order_qty between 1 and 9999),
  storage text not null default 'room' check (storage in ('fridge', 'freezer', 'room')),
  supplier text,
  link text check (link is null or link ~* '^https://'),
  updated_at timestamptz not null default now()
);

create index items_store_id_idx on public.items (store_id);

alter table public.items enable row level security;

revoke all on public.items from anon, authenticated;
grant select, insert, update, delete on public.items to service_role;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null,
  item_id uuid references public.items (id) on delete set null,
  name text not null check (btrim(name) <> ''),
  supplier text,
  qty integer not null check (qty between 1 and 9999),
  ordered_at timestamptz not null default now()
);

create index orders_store_id_ordered_at_idx on public.orders (store_id, ordered_at desc);

alter table public.orders enable row level security;

revoke all on public.orders from anon, authenticated;
grant select, insert, update, delete on public.orders to service_role;
