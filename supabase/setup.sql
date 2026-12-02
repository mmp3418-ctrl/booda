-- Run this in the Supabase SQL Editor to ensure schema + anon privileges
-- for the Admin Dashboard (Realtime-enabled).

-- Stocks
create table if not exists public.stocks (
  id uuid primary key default gen_random_uuid(),
  symbol text not null unique,
  name text not null default '',
  sector text not null default 'General',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Per-stock notes / analyses / predictions
create table if not exists public.stock_notes (
  id uuid primary key default gen_random_uuid(),
  symbol text not null,
  title text not null default '',
  content text not null default '',
  sentiment text not null default 'neutral',
  target_price numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists stock_notes_symbol_idx on public.stock_notes (symbol);

-- News visibility / moderation state
create table if not exists public.news_items_state (
  id uuid primary key default gen_random_uuid(),
  news_id text not null unique,
  headline text not null default '',
  is_hidden boolean not null default false,
  is_pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Global platform settings (single-row style)
create table if not exists public.platform_settings (
  id uuid primary key default gen_random_uuid(),
  platform_name text not null default 'منصة البورصة',
  site_name text,
  usd_to_lyd numeric not null default 7.50,
  news_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (platform_name, usd_to_lyd, news_enabled)
select 'منصة البورصة', 7.50, true
where not exists (select 1 from public.platform_settings);

-- Privileges for anon (publishable) key used by the dashboard
grant select, insert, update, delete on public.stocks to anon, authenticated;
grant select, insert, update, delete on public.stock_notes to anon, authenticated;
grant select, insert, update, delete on public.news_items_state to anon, authenticated;
grant select, insert, update, delete on public.platform_settings to anon, authenticated;

alter table public.stocks replica identity full;
alter table public.stock_notes replica identity full;
alter table public.news_items_state replica identity full;
alter table public.platform_settings replica identity full;

-- Enable Realtime (safe if already added)
do $$
begin
  begin
    alter publication supabase_realtime add table public.stocks;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.stock_notes;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.news_items_state;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.platform_settings;
  exception when duplicate_object then null;
  end;
end $$;
