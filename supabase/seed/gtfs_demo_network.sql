-- BusMind curated demo network seeded from the BMTC GTFS feed (feed_version 20261109).
-- Apply after supabase/migrations/202612230001_gtfs_demo_backend.sql and after the
-- gtfs_* reference tables are imported with scripts/import-gtfs-demo.mjs.
begin;

insert into public.gtfs_feed (id, agency_name, feed_publisher_name, feed_version, feed_start_date, feed_end_date, feed_lang, source) values (
  1, 'BMTC', 'Vonter', '20261109', date '2026-11-09', date '2027-11-09', 'en', 'https://github.com/Vonter/bmtc-gtfs'
) on conflict (id) do update set agency_name = excluded.agency_name, feed_publisher_name = excluded.feed_publisher_name, feed_version = excluded.feed_version, feed_start_date = excluded.feed_start_date, feed_end_date = excluded.feed_end_date, feed_lang = excluded.feed_lang, source = excluded.source;

insert into public.demo_corridors (id, code, name, short_name, description, base_wait_min, routes, schedule, path, gtfs_route_ids) values (
  'c-01', 'C-01', 'REVA University → Yelahanka → Jalahalli Cross', 'North Trunk', '16.7 km trunk corridor following BMTC route 401-BJ from Reva College Gate via Kogilu and Yelahanka to Jalahalli Cross (Jalahalli Metro). Stops and coordinates come from the BMTC GTFS demo dataset.', 8.2, array['401-BJ', '401-AK', '289-A']::text[], array[8.1, 7.6, 7.4, 7.9, 8.6, 8.9, 8.4, 8.2, 8.5, 9.1, 9.8, 10.2, 9.6, 8.8, 8.2, 7.9, 8.3]::numeric[], '[[13.12208, 77.62969], [13.12175, 77.62525], [13.10398, 77.60084], [13.09852, 77.59698], [13.0958, 77.57921], [13.09774, 77.56766], [13.06759, 77.54464], [13.05663, 77.54672], [13.0399, 77.51879]]'::jsonb, array['BMTC:da229b0b21e9', 'BMTC:5b7a7841e3b9', 'BMTC:d17e055ecae5']::text[]
) on conflict (id) do update set code = excluded.code, name = excluded.name, short_name = excluded.short_name, description = excluded.description, base_wait_min = excluded.base_wait_min, routes = excluded.routes, schedule = excluded.schedule, path = excluded.path, gtfs_route_ids = excluded.gtfs_route_ids, updated_at = now();
insert into public.demo_corridors (id, code, name, short_name, description, base_wait_min, routes, schedule, path, gtfs_route_ids) values (
  'c-02', 'C-02', 'Yelahanka → Kogilu → Jakkur', 'Feeder East', '4.2 km feeder corridor linking Yelahanka with Kogilu and Jakkur on BMTC routes 280, 281 and 280-K. Stops and coordinates come from the BMTC GTFS demo dataset.', 9.6, array['280', '281', '280-K']::text[], array[9.5, 8.9, 8.6, 9.2, 10.1, 10.5, 9.8, 9.6, 10.0, 10.7, 11.5, 11.9, 11.2, 10.3, 9.6, 9.2, 9.7]::numeric[], '[[13.0992, 77.59712], [13.10356, 77.60108], [13.08444, 77.59437], [13.07701, 77.59301], [13.07276, 77.59292]]'::jsonb, array['BMTC:ba613d1fc0d9', 'BMTC:d8502b7d7748', 'BMTC:331da635c078']::text[]
) on conflict (id) do update set code = excluded.code, name = excluded.name, short_name = excluded.short_name, description = excluded.description, base_wait_min = excluded.base_wait_min, routes = excluded.routes, schedule = excluded.schedule, path = excluded.path, gtfs_route_ids = excluded.gtfs_route_ids, updated_at = now();
insert into public.demo_corridors (id, code, name, short_name, description, base_wait_min, routes, schedule, path, gtfs_route_ids) values (
  'c-03', 'C-03', 'Jalahalli Cross → Peenya → Yeshwanthpur', 'Industrial Link', '4.8 km industrial link along BMTC route 250-AC from Jalahalli Cross via Peenya to Yeshwanthapura Bus Station. Stops and coordinates come from the BMTC GTFS demo dataset.', 10.4, array['250', '250-AC', '250-A']::text[], array[10.3, 9.7, 9.4, 10.0, 10.9, 11.3, 10.6, 10.4, 10.8, 11.5, 12.5, 12.9, 12.2, 11.1, 10.4, 10.0, 10.5]::numeric[], '[[13.03976, 77.51853], [13.03556, 77.52613], [13.03428, 77.53032], [13.02895, 77.5395], [13.01801, 77.55662]]'::jsonb, array['BMTC:ba30fd97b412', 'BMTC:95c57d791cc6', 'BMTC:76e318ec2791']::text[]
) on conflict (id) do update set code = excluded.code, name = excluded.name, short_name = excluded.short_name, description = excluded.description, base_wait_min = excluded.base_wait_min, routes = excluded.routes, schedule = excluded.schedule, path = excluded.path, gtfs_route_ids = excluded.gtfs_route_ids, updated_at = now();

insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'reva', 'c-01', 1, 'Reva College Gate', 13.12208, 77.62969, 46, 6400, 'University gate', 'gFVvTT55', '30618'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'kattigenahalli', 'c-01', 2, 'Kattigenahalli Cross', 13.12175, 77.62525, 62, 3100, null, 'Gs30CHup', '36065'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'kogilu-cross', 'c-01', 3, 'Kogilu Cross', 13.10398, 77.60084, 66, 4600, null, 'wa8xosW8', '34117'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'yelahanka', 'c-01', 4, 'Yelahanka Santhe Circle', 13.09852, 77.59698, 88, 9800, 'Yelahanka Old Town · bus stand', 'EPhhVFRK', '27927'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'yelahanka-sat', 'c-01', 5, 'Yelahanka Satellite Town', 13.0958, 77.57921, 71, 4200, null, 'nJpENPmH', '37490'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'attur', 'c-01', 6, 'Atturu Layout', 13.09774, 77.56766, 54, 2700, null, 'pBJ9JjHW', '38488'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'jalahalli-east', 'c-01', 7, 'Jalahalli East', 13.06759, 77.54464, 45, 2600, null, 'ZF2An7L1', '37495'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'gangamma-circle', 'c-01', 8, 'Gangamma Circle', 13.05663, 77.54672, 58, 3900, null, 'KV6kM6n3', '38396'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'jalahalli-cross', 'c-01', 9, 'Jalahalli Cross (Jalahalli Metro Station)', 13.0399, 77.51879, 79, 7600, 'Interchange · C-03 · Metro', 'RLdK3IkY', '34532'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'c02-yelahanka', 'c-02', 1, 'Yelahanka Santhe Circle', 13.0992, 77.59712, 74, 9800, 'Transfer to C-01', '9YsjCWAf', '30105'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'c02-kogilu', 'c-02', 2, 'Kogilu Cross', 13.10356, 77.60108, 82, 5100, null, 'Jc4GAWNc', '28949'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'c02-allalasandra', 'c-02', 3, 'Allalasandra Gate', 13.08444, 77.59437, 58, 2900, null, 'uTwVB6LB', '38289'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'c02-jakkur', 'c-02', 4, 'Jakkur Aerodrum', 13.07701, 77.59301, 64, 3700, 'Jakkur Aerodrome', 'LOSdKZOF', '37360'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'c02-gkvk', 'c-02', 5, 'GKVK GATE', 13.07276, 77.59292, 41, 1600, 'GKVK campus', 'mrcijgXo', '37137'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'c03-jalahalli-cross', 'c-03', 1, 'Jalahalli Cross (Jalahalli Metro Station)', 13.03976, 77.51853, 69, 7600, 'Transfer to C-01 · Metro', 'alA77yJt', '28623'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'c03-peenya-industry', 'c-03', 2, 'Peenya Industry Metro Station', 13.03556, 77.52613, 74, 5200, 'Peenya Industry Metro', 'GhEbwrtJ', '39054'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'c03-peenya', 'c-03', 3, 'SRS Peenya', 13.03428, 77.53032, 86, 8700, 'Peenya industrial belt', 'MYlZH3dS', '29973'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'c03-goraguntepalya', 'c-03', 4, 'Goraguntepalya', 13.02895, 77.5395, 48, 2300, null, 'LVxjjAkV', '34081'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;
insert into public.demo_stops (id, corridor_id, stop_order, name, lat, lng, crowd, daily_boardings, landmark, gtfs_stop_id, gtfs_stop_code) values (
  'c03-yeshwanthpur', 'c-03', 5, 'Yeshwanthapura Bus Station', 13.01801, 77.55662, 77, 9200, 'Yeshwanthapura bus station', 'NM2mMltk', '27825'
) on conflict (id) do update set corridor_id = excluded.corridor_id, stop_order = excluded.stop_order, name = excluded.name, lat = excluded.lat, lng = excluded.lng, crowd = excluded.crowd, daily_boardings = excluded.daily_boardings, landmark = excluded.landmark, gtfs_stop_id = excluded.gtfs_stop_id, gtfs_stop_code = excluded.gtfs_stop_code;

insert into public.demo_routes (corridor_id, route_code, gtfs_route_id, route_order) values (
  'c-01', '401-BJ', 'BMTC:da229b0b21e9', 1
) on conflict (corridor_id, route_code) do update set gtfs_route_id = excluded.gtfs_route_id, route_order = excluded.route_order;
insert into public.demo_routes (corridor_id, route_code, gtfs_route_id, route_order) values (
  'c-01', '401-AK', 'BMTC:5b7a7841e3b9', 2
) on conflict (corridor_id, route_code) do update set gtfs_route_id = excluded.gtfs_route_id, route_order = excluded.route_order;
insert into public.demo_routes (corridor_id, route_code, gtfs_route_id, route_order) values (
  'c-01', '289-A', 'BMTC:d17e055ecae5', 3
) on conflict (corridor_id, route_code) do update set gtfs_route_id = excluded.gtfs_route_id, route_order = excluded.route_order;
insert into public.demo_routes (corridor_id, route_code, gtfs_route_id, route_order) values (
  'c-02', '280', 'BMTC:ba613d1fc0d9', 1
) on conflict (corridor_id, route_code) do update set gtfs_route_id = excluded.gtfs_route_id, route_order = excluded.route_order;
insert into public.demo_routes (corridor_id, route_code, gtfs_route_id, route_order) values (
  'c-02', '281', 'BMTC:d8502b7d7748', 2
) on conflict (corridor_id, route_code) do update set gtfs_route_id = excluded.gtfs_route_id, route_order = excluded.route_order;
insert into public.demo_routes (corridor_id, route_code, gtfs_route_id, route_order) values (
  'c-02', '280-K', 'BMTC:331da635c078', 3
) on conflict (corridor_id, route_code) do update set gtfs_route_id = excluded.gtfs_route_id, route_order = excluded.route_order;
insert into public.demo_routes (corridor_id, route_code, gtfs_route_id, route_order) values (
  'c-03', '250', 'BMTC:ba30fd97b412', 1
) on conflict (corridor_id, route_code) do update set gtfs_route_id = excluded.gtfs_route_id, route_order = excluded.route_order;
insert into public.demo_routes (corridor_id, route_code, gtfs_route_id, route_order) values (
  'c-03', '250-AC', 'BMTC:95c57d791cc6', 2
) on conflict (corridor_id, route_code) do update set gtfs_route_id = excluded.gtfs_route_id, route_order = excluded.route_order;
insert into public.demo_routes (corridor_id, route_code, gtfs_route_id, route_order) values (
  'c-03', '250-A', 'BMTC:76e318ec2791', 3
) on conflict (corridor_id, route_code) do update set gtfs_route_id = excluded.gtfs_route_id, route_order = excluded.route_order;

commit;
