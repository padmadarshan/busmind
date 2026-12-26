# BusMind prototype

BusMind uses Supabase as the shared network source for the passenger and operator portals. The directory is imported BMTC GTFS data. Fleet positions, occupancy, wait-time estimates, crowd readings, disruptions, and recovery suggestions are explicitly simulated. The Simulation Lab changes the operator's current browser session and never dispatches a real vehicle.

## Local setup

Use Node.js 24 and the pnpm version in package.json. From the repository directory:

```powershell
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000. The local ignored .env.local contains the project URL and publishable key. For another environment, configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY. Keep SUPABASE_SERVICE_ROLE_KEY server-side only; the existing registration/email flow requires it. Existing user accounts and guest browsing do not require the service key.

## Database organization

| Group | Tables | Purpose |
| --- | --- | --- |
| GTFS reference | gtfs_feed, gtfs_routes, gtfs_stops, gtfs_trips, gtfs_stop_times, gtfs_shapes | Imported network directory and selected trips |
| Curated network | demo_corridors, demo_stops, demo_routes | Corridor geometry, ordered stops, route mapping and simulated headways |
| Simulated operations | demo_buses, demo_disruptions, demo_recommendations | Baseline fleet, issues and recovery plans |
| Simulated history | demo_signals, demo_alerts, demo_recovery_history | Clearly marked demonstration data |
| Actual submissions | passenger_reports | Passenger reports and operator status/notes |
| Access | user_roles, email_outbox | Authenticated role and private email delivery |

The new migrations add typed, read-only demo tables, foreign keys and report lookup indexes without deleting existing records. Existing GTFS and curated-network seed data are prerequisites for shared_demo_operations. For a fresh project, import the BMTC data and curated network before applying the operations migration. Provision the existing authentication/report tables and policies separately if they do not already exist.

Both portals load the same baseline from Supabase on page load. Passenger reports refresh every 20 seconds when signed in, and the operator inbox also polls every 20 seconds. If network data is unavailable, the portals display an error instead of fabricated results.

## Prototype checks

- Search a bus number, route or stop. Wider BMTC directory matches have no live arrival information.
- Submit a report, log into a government account, acknowledge it, and check the passenger status.
- In Simulation, run a breakdown or demand spike, accept a recovery suggestion, and verify that the metrics change. Reset returns to the database baseline; these scenarios are not persisted or shared with passenger accounts.
- Run the dependency-free domain checks (Node 24) against the database snapshot exported during development:

```powershell
node scripts/test-prototype.mjs .env.test-snapshot.json
```

The snapshot is local and ignored by Git. It contains public demo data only, not account or report records. A full Next.js build is still required in an environment with package-registry access.
