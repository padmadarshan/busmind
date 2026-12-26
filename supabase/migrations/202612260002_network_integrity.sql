-- Enforce consistency between the curated network and simulated operations.
alter table public.demo_stops add constraint demo_stops_corridor_id_unique unique (corridor_id, id);
alter table public.demo_buses add constraint demo_buses_route_fk foreign key (corridor_id, route) references public.demo_routes(corridor_id, route_code);
alter table public.demo_buses add constraint demo_buses_stop_fk foreign key (corridor_id, next_stop_id) references public.demo_stops(corridor_id, id);
alter table public.demo_disruptions add constraint demo_disruptions_route_fk foreign key (corridor_id, route) references public.demo_routes(corridor_id, route_code);
alter table public.demo_disruptions add constraint demo_disruptions_stop_fk foreign key (corridor_id, stop_id) references public.demo_stops(corridor_id, id);
alter table public.demo_disruptions add constraint demo_disruptions_corridor_id_unique unique (corridor_id,id);
alter table public.demo_recommendations add constraint demo_recommendations_incident_fk foreign key (corridor_id,disruption_id) references public.demo_disruptions(corridor_id,id);
create index if not exists demo_buses_corridor_route_idx on public.demo_buses(corridor_id, route);
create index if not exists demo_disruptions_corridor_status_idx on public.demo_disruptions(corridor_id,status);
create index if not exists demo_recommendations_incident_idx on public.demo_recommendations(disruption_id);
create index if not exists passenger_reports_user_created_idx on public.passenger_reports(user_id, created_at desc);
create index if not exists passenger_reports_status_created_idx on public.passenger_reports(status, created_at desc);
