-- =============================================================================
-- MoneyEstate — Gurgaon Society Intelligence Schema (Supabase PostgreSQL)
-- Target migration path: supabase/migrations/0002_gurgaon_explorer.sql
-- Prerequisite: supabase/migrations/0001_init.sql
--   Reuses existing public.admin_users, public.is_admin(), and
--   public.set_updated_at() without redefining or overwriting them.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Core Societies Table
-- -----------------------------------------------------------------------------
-- `id` is the canonical URL-safe slug (e.g. 'dlf-camellias-sector-42'), used in
-- Shareable Family Board URLs (?sl=..., ?cmp=..., ?focus=...) and CSV upserts.

create table if not exists public.societies (
  id text primary key check (id ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  builder text not null,
  sector text not null,
  corridor text not null check (
    corridor in (
      'Golf Course Road',
      'Golf Course Extension Road',
      'Dwarka Expressway',
      'Sohna Road',
      'SPR',
      'New Gurgaon'
    )
  ),
  lat double precision not null check (lat between 28.30 and 28.56),
  lng double precision not null check (lng between 76.88 and 77.18),
  possession_status text not null check (
    possession_status in ('ready_to_move', 'under_construction', 'new_launch')
  ),
  -- Completion year for ready societies, or expected possession year for UC/new_launch
  year_built integer check (year_built is null or (year_built between 1995 and 2035)),
  total_acres numeric(6, 2) check (total_acres is null or total_acres > 0),
  total_units integer check (total_units is null or total_units > 0),

  -- Regulatory & Ground Truth
  hrera_id text,
  hrera_status text not null default 'registered' check (
    hrera_status in ('registered', 'completed', 'expired_renewed', 'exempt_pre_rera', 'pending')
  ),
  oc_status text not null default 'pending' check (
    oc_status in ('received', 'partial', 'applied', 'pending', 'not_applicable')
  ),
  waterlogging_risk text not null check (
    waterlogging_risk in ('low', 'moderate', 'high')
  ),
  waterlogging_note text not null default '',
  aqi_zone_note text not null default '',

  -- Area & Running Cost Benchmarks
  carpet_efficiency_pct numeric(4, 1) check (
    carpet_efficiency_pct is null or (carpet_efficiency_pct between 40.0 and 90.0)
  ),
  maintenance_psf numeric(6, 2) check (maintenance_psf is null or maintenance_psf >= 0),

  -- Structured peak/typical driving commute times in minutes (all 5 keys must be numeric)
  commute_mins jsonb not null check (
    jsonb_typeof(commute_mins) = 'object'
    and commute_mins ?& array['cyber_city', 'golf_course_rd', 'rapid_metro', 'igi_airport', 'nh48']
    and jsonb_typeof(commute_mins -> 'cyber_city') = 'number'
    and jsonb_typeof(commute_mins -> 'golf_course_rd') = 'number'
    and jsonb_typeof(commute_mins -> 'rapid_metro') = 'number'
    and jsonb_typeof(commute_mins -> 'igi_airport') = 'number'
    and jsonb_typeof(commute_mins -> 'nh48') = 'number'
  ),

  highlights text[] not null default '{}',
  amenities text[] not null default '{}',

  -- MoneyEstate Brokerage Trust & Live Inventory Flags
  moneyestate_verified boolean not null default false,
  has_active_inventory boolean not null default false,
  active_units_count integer not null default 0 check (active_units_count >= 0),
  broker_note text not null default '',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_societies_updated_at on public.societies;
create trigger trg_societies_updated_at
  before update on public.societies
  for each row
  execute function public.set_updated_at();

create index if not exists idx_societies_corridor
  on public.societies (corridor);

create index if not exists idx_societies_possession_wl
  on public.societies (possession_status, waterlogging_risk);

create index if not exists idx_societies_active_inventory
  on public.societies (active_units_count desc)
  where has_active_inventory = true;

create index if not exists idx_societies_coords
  on public.societies (lat, lng);

create index if not exists idx_societies_cyber_city_commute
  on public.societies (((commute_mins ->> 'cyber_city')::integer));

alter table public.societies enable row level security;

revoke insert, update, delete on public.societies from anon;
grant select on public.societies to anon, authenticated;

drop policy if exists "societies_public_read" on public.societies;
create policy "societies_public_read"
  on public.societies
  for select
  to anon, authenticated
  using (true);

drop policy if exists "societies_admin_insert" on public.societies;
create policy "societies_admin_insert"
  on public.societies
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "societies_admin_update" on public.societies;
create policy "societies_admin_update"
  on public.societies
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "societies_admin_delete" on public.societies;
create policy "societies_admin_delete"
  on public.societies
  for delete
  to authenticated
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- 2. Society Configurations (Per-BHK Floor Plan & Pricing Matrix)
-- -----------------------------------------------------------------------------

create table if not exists public.society_configs (
  id uuid primary key default gen_random_uuid(),
  society_id text not null references public.societies(id) on delete cascade,
  bhk numeric(2, 1) not null check (bhk in (2.0, 2.5, 3.0, 3.5, 4.0, 5.0)),
  super_area_sqft integer not null check (super_area_sqft > 0),
  carpet_area_sqft integer not null check (
    carpet_area_sqft > 0 and carpet_area_sqft <= super_area_sqft
  ),
  smallest_bedroom_sqft integer not null check (smallest_bedroom_sqft > 0),
  smallest_bedroom_dims text not null,
  buy_min_cr numeric(6, 2) not null check (buy_min_cr > 0),
  buy_max_cr numeric(6, 2) not null check (buy_max_cr >= buy_min_cr),
  price_psf_median integer not null check (price_psf_median > 0),
  rent_min_k integer not null check (rent_min_k > 0),
  rent_max_k integer not null check (rent_max_k >= rent_min_k),
  rent_yield_pct numeric(4, 2) not null check (rent_yield_pct >= 0 and rent_yield_pct <= 15.0),
  unique (society_id, bhk)
);

create index if not exists idx_society_configs_society_id
  on public.society_configs (society_id);

create index if not exists idx_society_configs_bhk_bedroom
  on public.society_configs (bhk, smallest_bedroom_sqft desc);

create index if not exists idx_society_configs_buy_band
  on public.society_configs (buy_min_cr, buy_max_cr);

create index if not exists idx_society_configs_rent_yield
  on public.society_configs (rent_yield_pct desc);

alter table public.society_configs enable row level security;

revoke insert, update, delete on public.society_configs from anon;
grant select on public.society_configs to anon, authenticated;

drop policy if exists "society_configs_public_read" on public.society_configs;
create policy "society_configs_public_read"
  on public.society_configs
  for select
  to anon, authenticated
  using (true);

drop policy if exists "society_configs_admin_insert" on public.society_configs;
create policy "society_configs_admin_insert"
  on public.society_configs
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "society_configs_admin_update" on public.society_configs;
create policy "society_configs_admin_update"
  on public.society_configs
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "society_configs_admin_delete" on public.society_configs;
create policy "society_configs_admin_delete"
  on public.society_configs
  for delete
  to authenticated
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- 3. Authenticated Buyer Shortlists (Private Per-User Sync)
-- -----------------------------------------------------------------------------
-- Guests store shortlists in localStorage + URL; signed-in buyers sync here.

create table if not exists public.shortlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  society_id text not null references public.societies(id) on delete cascade,
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, society_id)
);

create index if not exists idx_shortlists_user_created
  on public.shortlists (user_id, created_at desc);

alter table public.shortlists enable row level security;

revoke all on public.shortlists from anon;

drop policy if exists "shortlists_owner_select" on public.shortlists;
create policy "shortlists_owner_select"
  on public.shortlists
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "shortlists_owner_insert" on public.shortlists;
create policy "shortlists_owner_insert"
  on public.shortlists
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "shortlists_owner_update" on public.shortlists;
create policy "shortlists_owner_update"
  on public.shortlists
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "shortlists_owner_delete" on public.shortlists;
create policy "shortlists_owner_delete"
  on public.shortlists
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 4. Brokerage Leads (Public Safe Insert-Only, Admin-Only Read/Manage)
-- -----------------------------------------------------------------------------

create table if not exists public.society_leads (
  id uuid primary key default gen_random_uuid(),
  society_ids text[] not null default '{}' check (cardinality(society_ids) <= 25),
  intent text not null check (
    intent in ('buy', 'rent', 'site_visit', 'off_market', 'price_sheet')
  ),
  budget_label text not null default '' check (char_length(budget_label) <= 80),
  bhk_pref text not null default '' check (char_length(bhk_pref) <= 40),
  name text not null check (char_length(trim(name)) between 1 and 120),
  phone text not null check (
    char_length(regexp_replace(phone, '[^0-9]', '', 'g')) between 10 and 15
  ),
  filter_context jsonb not null default '{}'::jsonb check (
    pg_column_size(filter_context) <= 4096
  ),
  source_url text not null default '' check (char_length(source_url) <= 2000),
  status text not null default 'new' check (
    status in ('new', 'contacted', 'site_visit_scheduled', 'closed', 'archived')
  ),
  notes text not null default '',
  honeypot text not null default '' check (honeypot = ''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_society_leads_created
  on public.society_leads (created_at desc);

create index if not exists idx_society_leads_status_created
  on public.society_leads (status, created_at desc);

drop trigger if exists trg_society_leads_updated_at on public.society_leads;
create trigger trg_society_leads_updated_at
  before update on public.society_leads
  for each row
  execute function public.set_updated_at();

-- Rate-limit trigger on public.society_leads BEFORE INSERT
-- SECURITY DEFINER so it can count recent leads even when anon has no SELECT privilege
create or replace function public.enforce_society_lead_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_phone text;
  recent_count int;
begin
  normalized_phone := regexp_replace(new.phone, '[^0-9]', '', 'g');

  select count(*)
  into recent_count
  from public.society_leads
  where regexp_replace(phone, '[^0-9]', '', 'g') = normalized_phone
    and created_at >= now() - interval '1 hour';

  if recent_count >= 5 then
    raise exception 'Rate limit exceeded' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_society_leads_rate_limit on public.society_leads;
create trigger trg_society_leads_rate_limit
  before insert on public.society_leads
  for each row
  execute function public.enforce_society_lead_rate_limit();

alter table public.society_leads enable row level security;

-- Explicitly revoke SELECT/UPDATE/DELETE from anon; insert-only via .insert(...) without .select()
revoke select, update, delete on public.society_leads from anon;
grant insert on public.society_leads to anon, authenticated;

drop policy if exists "society_leads_public_insert" on public.society_leads;
create policy "society_leads_public_insert"
  on public.society_leads
  for insert
  to anon, authenticated
  with check (
    honeypot = ''
    and status = 'new'
    and notes = ''
    and char_length(trim(name)) between 1 and 120
    and char_length(regexp_replace(phone, '[^0-9]', '', 'g')) between 10 and 15
    and cardinality(society_ids) <= 25
    and char_length(budget_label) <= 80
    and char_length(bhk_pref) <= 40
    and char_length(source_url) <= 2000
    and pg_column_size(filter_context) <= 4096
  );

drop policy if exists "society_leads_admin_select" on public.society_leads;
create policy "society_leads_admin_select"
  on public.society_leads
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "society_leads_admin_update" on public.society_leads;
create policy "society_leads_admin_update"
  on public.society_leads
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "society_leads_admin_delete" on public.society_leads;
create policy "society_leads_admin_delete"
  on public.society_leads
  for delete
  to authenticated
  using (public.is_admin());
