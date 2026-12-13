-- PorteBoi Telegram Inline Order Management System
-- Safe, additive, idempotent migration (preserves all existing tables, rows, and columns).

create extension if not exists pgcrypto;

-- 1. Ensure base orders table exists (matches existing schema if already created)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_id text not null unique,
  first_name text not null,
  city text not null default 'বাংলাদেশ',
  package text not null,
  created_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  show_public boolean not null default false
);

-- 2. Safely add order management, Telegram message tracking, and secure tracking token columns
alter table public.orders
  add column if not exists order_status text not null default 'PENDING',
  add column if not exists payment_status text not null default 'PENDING',
  add column if not exists delivery_status text not null default 'PENDING',
  add column if not exists product text,
  add column if not exists edition text,
  add column if not exists format text,
  add column if not exists included text,
  add column if not exists package_id text,
  add column if not exists total integer,
  add column if not exists payment_method text,
  add column if not exists tracking_token text,
  add column if not exists telegram_chat_id text,
  add column if not exists telegram_message_id bigint,
  add column if not exists status_updated_at timestamptz,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists last_admin_telegram_id bigint;

-- Add value constraints safely if not already present
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'orders_order_status_check'
  ) then
    alter table public.orders
      add constraint orders_order_status_check
      check (order_status in ('PENDING', 'PROCESSING', 'DELIVERED', 'REJECTED'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'orders_payment_status_check'
  ) then
    alter table public.orders
      add constraint orders_payment_status_check
      check (payment_status in ('PENDING', 'VERIFIED', 'REJECTED'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'orders_delivery_status_check'
  ) then
    alter table public.orders
      add constraint orders_delivery_status_check
      check (delivery_status in ('PENDING', 'PROCESSING', 'DELIVERED', 'CANCELLED'));
  end if;
end $$;

create unique index if not exists orders_tracking_token_uidx
  on public.orders (tracking_token)
  where tracking_token is not null;

create index if not exists orders_public_recent_idx
  on public.orders (status, show_public, created_at desc);

create index if not exists orders_order_status_idx
  on public.orders (order_status, created_at desc);

-- 3. Order status history table (audits every status change with admin Telegram numeric ID)
create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id text not null references public.orders(order_id) on delete cascade,
  previous_status text not null,
  new_status text not null,
  action text not null,
  admin_telegram_id bigint,
  callback_query_id text,
  created_at timestamptz not null default now()
);

create index if not exists order_status_history_order_idx
  on public.order_status_history (order_id, created_at desc);

-- 4. Duplicate Telegram callback prevention table (persists across serverless cold starts)
create table if not exists public.telegram_callback_dedup (
  callback_query_id text primary key,
  order_id text not null,
  action text not null,
  admin_telegram_id bigint not null,
  created_at timestamptz not null default now()
);

-- 5. Enable Row Level Security with zero anon/public policies
-- (Only server-side API routes using SUPABASE_SERVICE_KEY can read or write.)
alter table public.orders enable row level security;
alter table public.order_status_history enable row level security;
alter table public.telegram_callback_dedup enable row level security;
