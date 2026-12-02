-- Exact schema alignment for Admin Dashboard ↔ Main Website sync.
-- Run once in the Supabase SQL Editor.

create table if not exists public.stocks (
  id bigserial primary key,
  symbol text not null unique,
  name text not null default '',
  sector text not null default 'General',
  is_active boolean not null default false,
  sort_order integer not null default 0
);

create table if not exists public.stock_notes (
  id bigserial primary key,
  symbol text not null,
  title text not null default '',
  content text not null default '',
  sentiment text not null default 'neutral',
  target_price numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists stock_notes_symbol_idx on public.stock_notes (symbol);

create table if not exists public.news_items_state (
  id bigserial primary key,
  news_id text not null unique,
  headline text not null default '',
  is_hidden boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.platform_settings (
  id integer primary key,
  platform_name text not null default 'منصة البورصة',
  usd_to_lyd numeric not null default 7.50,
  news_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id, platform_name, usd_to_lyd, news_enabled, updated_at)
values (1, 'منصة البورصة', 7.50, false, now())
on conflict (id) do nothing;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.stocks to anon, authenticated;
grant select, insert, update, delete on public.stock_notes to anon, authenticated;
grant select, insert, update, delete on public.news_items_state to anon, authenticated;
grant select, insert, update, delete on public.platform_settings to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

alter table public.stocks enable row level security;
alter table public.stock_notes enable row level security;
alter table public.news_items_state enable row level security;
alter table public.platform_settings enable row level security;

drop policy if exists "stocks_all" on public.stocks;
create policy "stocks_all" on public.stocks for all using (true) with check (true);

drop policy if exists "stock_notes_all" on public.stock_notes;
create policy "stock_notes_all" on public.stock_notes for all using (true) with check (true);

drop policy if exists "news_items_state_all" on public.news_items_state;
create policy "news_items_state_all" on public.news_items_state for all using (true) with check (true);

drop policy if exists "platform_settings_all" on public.platform_settings;
create policy "platform_settings_all" on public.platform_settings for all using (true) with check (true);

alter table public.stocks replica identity full;
alter table public.stock_notes replica identity full;
alter table public.news_items_state replica identity full;
alter table public.platform_settings replica identity full;

do $$
begin
  begin alter publication supabase_realtime add table public.stocks; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.stock_notes; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.news_items_state; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.platform_settings; exception when duplicate_object then null; end;
end $$;
