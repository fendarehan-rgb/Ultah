-- Sampaikan: order persistence
-- Applied to Supabase project Sampaikan (hdmsyozcprwxninxbyyb).

create table if not exists public.orders (
  id text primary key check (id ~ '^[a-f0-9]{32}$'),
  invoice_code text not null unique,
  template text not null,
  fields jsonb not null default '{}'::jsonb,
  status text not null default 'pending'
    check (status in ('pending','paid','processing','completed','cancelled')),
  slug text,
  manage_token text,
  payment jsonb,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists orders_status_created_idx
  on public.orders (status, created_at desc);

create index if not exists orders_slug_idx
  on public.orders (slug)
  where slug is not null;

alter table public.orders enable row level security;

-- Hanya Worker (service_role, secret SUPABASE_SERVICE_KEY) yang boleh mengakses tabel ini.
revoke all on table public.orders from anon, authenticated;
grant select, insert, update on table public.orders to service_role;
drop policy if exists "anon can create orders" on public.orders;
