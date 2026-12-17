-- Moto-Fuel: initial schema.
--
-- Additive and idempotent: safe to run more than once, never drops or alters
-- anything that already exists. Tables are prefixed `fuel_` so they cannot
-- collide with other tables in the same Supabase project.
--
-- Access model: the app talks to these tables ONLY from the server, using the
-- service-role key, after checking that the visitor is a signed-in admin.
-- RLS is enabled with no policies, and the anon/authenticated roles have no
-- privileges, so the public REST API can neither read nor write them.

-- ---------------------------------------------------------------------------
-- Settings (exactly one row)
-- ---------------------------------------------------------------------------
create table if not exists public.fuel_settings (
  id            smallint primary key default 1 check (id = 1),
  start_name    text             not null default 'Lopburi, Thailand'
                                 check (char_length(start_name) between 1 and 80),
  start_lat     double precision not null default 14.7995
                                 check (start_lat between -90 and 90),
  start_lng     double precision not null default 100.6534
                                 check (start_lng between -180 and 180),
  distance_unit text             not null default 'km'
                                 check (distance_unit in ('km', 'mi')),
  currency      text             not null default 'THB'
                                 check (currency ~ '^[A-Z]{3}$'),
  updated_at    timestamptz      not null default now()
);

insert into public.fuel_settings (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Fuel bills
--
-- Bill 0 is the first row: it only has a cost.
-- Bill x (x >= 1) has its own cost AND the distance driven on bill x-1's fuel,
-- so `distance_km` on a row belongs to the *previous* bill's tank.
-- Distance is stored in kilometres; the display unit is a setting.
-- ---------------------------------------------------------------------------
create table if not exists public.fuel_fills (
  id          bigint generated always as identity primary key,
  filled_on   date          not null default current_date,
  cost        numeric(12,2) not null check (cost >= 0 and cost < 10000000),
  distance_km numeric(12,3)          check (distance_km is null
                                            or (distance_km >= 0 and distance_km < 1000000)),
  created_at  timestamptz   not null default now(),
  updated_at  timestamptz   not null default now()
);

create index if not exists fuel_fills_order_idx
  on public.fuel_fills (filled_on, id);

-- ---------------------------------------------------------------------------
-- Lock down. Only the service-role key (which bypasses RLS) can reach these.
-- ---------------------------------------------------------------------------
alter table public.fuel_settings enable row level security;
alter table public.fuel_fills    enable row level security;

revoke all on table public.fuel_settings from anon, authenticated;
revoke all on table public.fuel_fills    from anon, authenticated;
