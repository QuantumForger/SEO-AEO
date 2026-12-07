-- Keyword Research workspace
-- Stores the keywords you are researching for each planned service page, plus
-- every search-volume reading pulled from DataForSEO (Google Ads data), with
-- where and when it came from. Nothing in here is estimated by the app.
--
-- Access: only signed-in users (Supabase Auth). Turn OFF public sign-ups in
-- Authentication > Providers > Email so nobody else can create an account.

create extension if not exists pgcrypto;

-- ───────────────────────── Target pages ─────────────────────────
create table if not exists public.target_pages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique check (length(trim(name)) > 0),
  service     text,
  city        text,
  status      text not null default 'planned' check (status in ('planned', 'live')),
  sort_order  int  not null default 0,
  created_at  timestamptz not null default now()
);

insert into public.target_pages (name, service, city, sort_order) values
  ('Roof Inspection',                  'Roof inspection', null,          1),
  ('Chimney Repair',                   'Chimney repair',  null,          2),
  ('Siding',                           'Siding',          null,          3),
  ('Gulfport Metal Roofing Services',     'Metal roofing',   'Gulfport',    4),
  ('Hattiesburg Metal Roofing Services',  'Metal roofing',   'Hattiesburg', 5),
  ('Picayune Metal Roofing Services',     'Metal roofing',   'Picayune',    6)
on conflict (name) do nothing;

-- ───────────────────────── Keywords ─────────────────────────
create table if not exists public.research_keywords (
  id              uuid primary key default gen_random_uuid(),
  keyword         text not null check (length(trim(keyword)) between 1 and 80),
  target_page_id  uuid references public.target_pages(id) on delete set null,
  status          text not null default 'idea'
                  check (status in ('idea', 'shortlist', 'target', 'rejected')),
  is_primary      boolean not null default false,
  source          text not null default 'manual'
                  check (source in ('starter_list', 'manual', 'dataforseo_suggestion', 'search_console')),
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- one row per keyword (case-insensitive)
create unique index if not exists research_keywords_keyword_key
  on public.research_keywords (lower(keyword));
create index if not exists research_keywords_page_idx
  on public.research_keywords (target_page_id);

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists research_keywords_touch on public.research_keywords;
create trigger research_keywords_touch before update on public.research_keywords
  for each row execute function public.touch_updated_at();

-- ───────────────────────── Volume readings ─────────────────────────
-- Every lookup is kept (history), so you can see when a number was measured
-- and for which location. The UI shows the newest reading per location.
create table if not exists public.keyword_metrics (
  id                    uuid primary key default gen_random_uuid(),
  keyword_id            uuid not null references public.research_keywords(id) on delete cascade,
  provider              text not null default 'dataforseo_google_ads',
  location_code         int  not null,
  location_name         text not null,
  language_code         text not null default 'en',
  search_volume         int,           -- null = Google Ads returned no data
  competition           text check (competition in ('LOW', 'MEDIUM', 'HIGH')),
  competition_index     int  check (competition_index between 0 and 100),
  cpc                   numeric(10, 2),
  low_top_of_page_bid   numeric(10, 2),
  high_top_of_page_bid  numeric(10, 2),
  monthly_searches      jsonb,         -- [{year, month, search_volume}]
  fetched_at            timestamptz not null default now()
);

create index if not exists keyword_metrics_latest_idx
  on public.keyword_metrics (keyword_id, location_code, fetched_at desc);

create or replace view public.keyword_metrics_latest
with (security_invoker = true) as
select distinct on (keyword_id, location_code) *
from public.keyword_metrics
order by keyword_id, location_code, fetched_at desc;

-- ───────────────────────── Row-level security ─────────────────────────
alter table public.target_pages      enable row level security;
alter table public.research_keywords enable row level security;
alter table public.keyword_metrics   enable row level security;

drop policy if exists "signed-in users manage target pages" on public.target_pages;
create policy "signed-in users manage target pages" on public.target_pages
  for all to authenticated using (true) with check (true);

drop policy if exists "signed-in users manage keywords" on public.research_keywords;
create policy "signed-in users manage keywords" on public.research_keywords
  for all to authenticated using (true) with check (true);

drop policy if exists "signed-in users manage metrics" on public.keyword_metrics;
create policy "signed-in users manage metrics" on public.keyword_metrics
  for all to authenticated using (true) with check (true);

-- Supabase grants table access to anon/authenticated by default; RLS above
-- gives anon no policy, so anonymous requests see and change nothing.
grant select, insert, update, delete on public.target_pages, public.research_keywords, public.keyword_metrics to authenticated;
grant select on public.keyword_metrics_latest to authenticated;
