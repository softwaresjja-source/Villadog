create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity,
  customer_name text not null,
  phone text not null,
  address text not null,
  total numeric not null default 0,
  delivery_fee numeric not null default 0,
  status text not null default 'Pendiente',
  payment_method text,
  source text default 'checkout',
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
