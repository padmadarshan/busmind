-- BusMind GTFS demo dataset — Supabase backend schema
-- Source: BMTC GTFS feed (https://github.com/Vonter/bmtc-gtfs, feed_version 20261109)
--
-- Reference tables hold the imported BMTC GTFS data:
--   gtfs_feed, gtfs_routes, gtfs_stops, gtfs_trips, gtfs_stop_times, gtfs_shapes
-- Curated demo network used by the portals:
--   demo_corridors, demo_stops, demo_routes
-- All tables are read-only for anon/authenticated (RLS select policy) and are
-- written only by the server-side service role. Data is loaded by
-- scripts/import-gtfs-demo.mjs (full directory + selected corridor trips) and
-- supabase/seed/gtfs_demo_network.sql (curated corridors, stops and routes).

begin;

create table if not exists public.gtfs_feed (
  id integer primary key check (id = 1),
  agency_name text not null,
  feed_publisher_name text,
  feed_version text,
  feed_start_date date,
  feed_end_date date,
  feed_lang text,
  source text,
  imported_at timestamptz not null default now()
);

create table if not exists public.gtfs_routes (
  route_id text primary key,
  agency_id text,
  route_short_name text not null,
  route_long_name text not null,
  route_desc text,
  route_type integer
);
create index if not exists gtfs_routes_short_name_idx on public.gtfs_routes ((lower(route_short_name)));
create index if not exists gtfs_routes_long_name_idx on public.gtfs_routes ((lower(route_long_name)));

create table if not exists public.gtfs_stops (
  stop_id text primary key,
  stop_code text,
  stop_name text not null,
  stop_lat double precision not null,
  stop_lon double precision not null
);
create index if not exists gtfs_stops_name_idx on public.gtfs_stops ((lower(stop_name)));

create table if not exists public.gtfs_trips (
  trip_id text primary key,
  route_id text not null references public.gtfs_routes(route_id) on delete cascade,
  service_id text,
  trip_headsign text,
  direction_id integer,
  shape_id text
);
create index if not exists gtfs_trips_route_idx on public.gtfs_trips (route_id);

create table if not exists public.gtfs_stop_times (
  trip_id text not null references public.gtfs_trips(trip_id) on delete cascade,
  stop_id text not null references public.gtfs_stops(stop_id),
  stop_sequence integer not null,
  arrival_time text,
  departure_time text,
  primary key (trip_id, stop_sequence)
);
create index if not exists gtfs_stop_times_stop_idx on public.gtfs_stop_times (stop_id);

create table if not exists public.gtfs_shapes (
  shape_id text not null,
  shape_pt_sequence integer not null,
  shape_pt_lat double precision not null,
  shape_pt_lon double precision not null,
  shape_dist_traveled double precision,
  primary key (shape_id, shape_pt_sequence)
);

create table if not exists public.demo_corridors (
  id text primary key,
  code text not null,
  name text not null,
  short_name text not null,
  description text not null,
  base_wait_min numeric not null,
  routes text[] not null,
  schedule numeric[] not null,
  path jsonb not null,
  gtfs_route_ids text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists public.demo_stops (
  id text primary key,
  corridor_id text not null references public.demo_corridors(id) on delete cascade,
  stop_order integer not null,
  name text not null,
  lat double precision not null,
  lng double precision not null,
  crowd integer not null,
  daily_boardings integer not null,
  landmark text,
  gtfs_stop_id text references public.gtfs_stops(stop_id),
  gtfs_stop_code text
);
create index if not exists demo_stops_corridor_idx on public.demo_stops (corridor_id, stop_order);

create table if not exists public.demo_routes (
  corridor_id text not null references public.demo_corridors(id) on delete cascade,
  route_code text not null,
  gtfs_route_id text not null references public.gtfs_routes(route_id),
  route_order integer not null,
  primary key (corridor_id, route_code)
);

alter table public.gtfs_feed enable row level security;
alter table public.gtfs_routes enable row level security;
alter table public.gtfs_stops enable row level security;
alter table public.gtfs_trips enable row level security;
alter table public.gtfs_stop_times enable row level security;
alter table public.gtfs_shapes enable row level security;
alter table public.demo_corridors enable row level security;
alter table public.demo_stops enable row level security;
alter table public.demo_routes enable row level security;

revoke all on public.gtfs_feed, public.gtfs_routes, public.gtfs_stops, public.gtfs_trips, public.gtfs_stop_times, public.gtfs_shapes, public.demo_corridors, public.demo_stops, public.demo_routes from anon, authenticated;
grant select on public.gtfs_feed, public.gtfs_routes, public.gtfs_stops, public.gtfs_trips, public.gtfs_stop_times, public.gtfs_shapes, public.demo_corridors, public.demo_stops, public.demo_routes to anon, authenticated;
grant all on public.gtfs_feed, public.gtfs_routes, public.gtfs_stops, public.gtfs_trips, public.gtfs_stop_times, public.gtfs_shapes, public.demo_corridors, public.demo_stops, public.demo_routes to service_role;

drop policy if exists "gtfs_feed_read" on public.gtfs_feed;
drop policy if exists "gtfs_routes_read" on public.gtfs_routes;
drop policy if exists "gtfs_stops_read" on public.gtfs_stops;
drop policy if exists "gtfs_trips_read" on public.gtfs_trips;
drop policy if exists "gtfs_stop_times_read" on public.gtfs_stop_times;
drop policy if exists "gtfs_shapes_read" on public.gtfs_shapes;
drop policy if exists "demo_corridors_read" on public.demo_corridors;
drop policy if exists "demo_stops_read" on public.demo_stops;
drop policy if exists "demo_routes_read" on public.demo_routes;

create policy "gtfs_feed_read" on public.gtfs_feed for select to anon, authenticated using (true);
create policy "gtfs_routes_read" on public.gtfs_routes for select to anon, authenticated using (true);
create policy "gtfs_stops_read" on public.gtfs_stops for select to anon, authenticated using (true);
create policy "gtfs_trips_read" on public.gtfs_trips for select to anon, authenticated using (true);
create policy "gtfs_stop_times_read" on public.gtfs_stop_times for select to anon, authenticated using (true);
create policy "gtfs_shapes_read" on public.gtfs_shapes for select to anon, authenticated using (true);
create policy "demo_corridors_read" on public.demo_corridors for select to anon, authenticated using (true);
create policy "demo_stops_read" on public.demo_stops for select to anon, authenticated using (true);
create policy "demo_routes_read" on public.demo_routes for select to anon, authenticated using (true);

create or replace view public.gtfs_dataset_summary
with (security_invoker = true) as
select
  f.agency_name,
  f.feed_publisher_name,
  f.feed_version,
  f.feed_start_date,
  f.feed_end_date,
  f.feed_lang,
  f.source,
  f.imported_at,
  (select count(*) from public.gtfs_stops) as stops,
  (select count(*) from public.gtfs_routes) as routes,
  (select count(*) from public.gtfs_trips) as trips,
  (select count(*) from public.gtfs_stop_times) as stop_times,
  (select count(*) from public.gtfs_shapes) as shape_points,
  (select count(*) from public.demo_corridors) as demo_corridors,
  (select count(*) from public.demo_stops) as demo_stops
from public.gtfs_feed f
where f.id = 1;

grant select on public.gtfs_dataset_summary to anon, authenticated;

create or replace function public.search_gtfs_directory(p_query text)
returns table (
  kind text,
  id text,
  code text,
  title text,
  subtitle text,
  lat double precision,
  lng double precision
)
language sql
stable
security invoker
set search_path = ''
as $$
  with params as (
    select
      btrim(coalesce(p_query, '')) as raw,
      '%' || left(replace(replace(btrim(coalesce(p_query, '')), '%', ''), '_', ''), 60) || '%' as pattern
  ),
  route_hits as (
    select
      'route'::text as kind,
      r.route_id as id,
      r.route_short_name as code,
      r.route_long_name as title,
      coalesce(nullif(r.route_desc, ''), 'BMTC route') as subtitle,
      null::double precision as lat,
      null::double precision as lng,
      0 as sort_group,
      case when r.route_short_name ilike p.pattern then 0 else 1 end as sort_rank,
      length(r.route_short_name) as sort_len
    from public.gtfs_routes r, params p
    where length(p.raw) >= 2
      and (r.route_short_name ilike p.pattern or r.route_long_name ilike p.pattern)
    order by sort_rank, sort_len
    limit 6
  ),
  stop_hits as (
    select
      'stop'::text as kind,
      s.stop_id as id,
      coalesce(s.stop_code, '') as code,
      s.stop_name as title,
      'BMTC stop'::text as subtitle,
      s.stop_lat as lat,
      s.stop_lon as lng,
      1 as sort_group,
      0 as sort_rank,
      length(s.stop_name) as sort_len
    from public.gtfs_stops s, params p
    where length(p.raw) >= 2
      and s.stop_name ilike p.pattern
    order by sort_len
    limit 8
  )
  select kind, id, code, title, subtitle, lat, lng
  from (
    select * from route_hits
    union all
    select * from stop_hits
  ) hits
  order by sort_group, sort_rank, sort_len;
$$;

revoke all on function public.search_gtfs_directory(text) from public;
grant execute on function public.search_gtfs_directory(text) to anon, authenticated;

commit;
