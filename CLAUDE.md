# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

PPI Care: one site for drivers in Cambodia with three tools: a charge-and-fuel map (EV and gas stations, filterable, with live "near me" tracking), AutoDoctor (repair price check and used-car value) and, later, MediGuide. The 104 EV stations in the seed file have grown with admin imports. It is two independent npm projects with no root `package.json` (the git repository sits at the project root):

- `server/` — Express 5 + Prisma 6 JSON API on Neon Postgres (CommonJS). Public endpoints are read-only; only `/api/admin` writes, behind a sign-in.
- `client/` — React 19 + Vite + Tailwind v3 + react-leaflet front end (ES modules).

Each folder has its own `AGENTS.md` with detailed conventions, gotchas and design rules. Read the one for the folder you are working in before changing it.

## Commands

Run each from its own folder. Both processes must be running for the map to show pins.

```bash
# server/
npm install && npx prisma generate
npm run dev                    # nodemon src/server.js
npx prisma migrate dev         # needs DATABASE_URL in server/.env
npm run import:stations        # upsert the 104 stations from data/stations.geojson
npm run import:autodoctor      # upsert the AutoDoctor sample tables from data/*.json
npm run create:admin           # create or reset an admin login (asks for email and password)

# client/
npm install
npm run dev                    # Vite dev server
npm run lint
npm run build
```

There is no test runner in either project (`server`'s `npm test` is a placeholder that fails). Validate the server with `curl` against `/api/ev-stations` (expect 104 stations) and the client with `npm run lint` plus `npm run build` and a look in the browser.

## Architecture

Data flows one way:

1. `server/data/stations.geojson` is the source of truth. `server/scripts/import-stations.js` upserts it into the single `ev_stations` table (`connectors` is a `String[]`, there is no connector table). Duplicate stations at the same coordinates are intentional. The importer maps `GB-T` to `GBT_DC` and drops `Unknown` and `CCS/SAE`, leaving an empty array.
2. The API (`server/src`) mounts everything through `routes.js` at `/api`. Features live in `src/modules/<feature>/` as route, controller and service, and the shared Prisma client is `src/libs/prisma.js`. Endpoints: `GET /api/ev-stations?plug=` and `GET /api/ev-stations/nearby?lat&lng&plug`.
3. The client fetches the full list once (`client/src/hooks/useStations.js`, a shared request). `pages/MapPage.jsx` (a navbar plus a full-screen map) passes it to `components/EvMap.jsx`, which owns all map state and does the filtering and the 10-closest sort in the browser. The server's `/nearby` endpoint is not called by the client. The user's position is tracked from page load (`hooks/useLiveLocation.js`, no click needed) and named via OpenStreetMap Nominatim (`hooks/usePlaceName.js`, province and country, using coordinates rounded to about 1 km). "Find chargers near me" only switches the list to the 10 closest; it does not start tracking.

Two things span both projects: `client/.env`'s `VITE_API_BASE` must match the port in `server/.env` (currently 6969; the server falls back to 3000 if `PORT` is unset), and the connector values used for filtering (`GBT_DC`, `CCS2`) must stay identical in the importer, the API and `client/src/utils/stations.js`.

## AutoDoctor (second tool, in progress)

Design: `docs/superpowers/specs/2026-12-15-autodoctor-design.md`; plan: `docs/superpowers/plans/2026-12-15-autodoctor-used-car-value.md`. Source guides were two PPI `.docx` files that assume FastAPI and Nuxt; the user told us to ignore that and stay on this stack. Gemini (for the later repair check) must be called from Express only, never from the client.

- Step 1 (used-car value) is done: `GET /api/autodoctor/car-models` and `GET /api/autodoctor/car-value?model=&year=&condition=clean|normal`, reading the `used_car_values` table. `model` accepts `RX330` or `Lexus RX330`.
- Step 2 (repair check) is done with dummy data: `POST /api/autodoctor/diagnose` (multipart: `text`, `photo` jpg/png/webp up to 5 MB, `lat`, `lng`). `repair.service.js` calls Gemini 2.5 Flash on **Vertex AI** (service-account key via `GOOGLE_APPLICATION_CREDENTIALS`, plus `GOOGLE_CLOUD_PROJECT` and `GOOGLE_CLOUD_LOCATION` in `server/.env`; key file stays outside the repo). Gemini only reads the input and picks a repair id; the price comes from the `repair_benchmarks` table (one row per repair and `Severity`: MINOR, MODERATE, MAJOR, unique on slug plus severity; the AI also judges the level, the page shows all three as buttons so the user can correct it with no extra AI call, and an unsure AI gets the full min-to-max span; a write-off returns `writeOff: true` with no price and points to a motor insurance claim), or is labeled "AI estimate, low confidence" when no row matches. The AI's prose is stripped of any dollar sentence so it never contradicts the table price. The route is rate-limited by `AI_LIMIT_PER_MINUTE` (5) and `AI_LIMIT_PER_DAY` (30) per visitor and `AI_LIMIT_DAILY_TOTAL` (300) for everyone, in memory; `TRUST_PROXY` (1 in production) keeps the limits per visitor behind a proxy. Nearest garages come from the `partner_garages` table (haversine in `garage.service.js`; each garage has `evCertified` and `servesNormal` flags, and an EV only gets EV-certified garages while a regular car only gets garages that serve regular cars, nearest first). The photo box accepts drag and drop.
- **Data lives in Neon** (models `UsedCarValue`, `RepairBenchmark`, `PartnerGarage`, migration `add_autodoctor_tables`). The three JSON files in `server/data/` are only the seed source: edit them and run `npm run import:autodoctor` (an upsert, safe to repeat; repair rows carry a `severity` field), like `import:stations`. **All rows are placeholder** (`placeholder` true, shown as "Sample data" pills) until PPI supplies the real tables and the 26 partner garages; replace the JSON contents, re-import, and set `placeholder` to false on real rows.
- The repair tab has two always-visible ways in (do not hide either one behind the other): a tap path (`GuidedPicker.jsx`: pick a car, then a problem; `GET /api/autodoctor/repairs?model=` and `GET /api/autodoctor/quick-check?model=&repair=`, table price only, no AI, level starts as the full span until the user picks minor, moderate or major) and the photo/text path (`DescribeForm.jsx`, for anything not in the list, uses `POST /diagnose`). `repair_benchmarks.models` is a `String[]` of the car models a repair fits; empty means any car. `RepairResult.jsx` renders both results.
- **The AutoDoctor page must fit one screen with no page scrolling** (user request). Phones: the repair tab folds its form into a one-line recap bar with a Change button once a result shows; md and up shows form and result side by side. Tip and footnote hide on phones shorter than 700 px. Checked at 390x780, 360x640 and 1280x800; re-check those after any layout change.
- The client uses react-router: `/` home page (`pages/Home.jsx`, links to each tool; its map card is a still Leaflet preview with an EV / Gas switch, `components/StationPreview.jsx`, and opens `/map` or `/map?kind=gas`), `/map` map (`pages/MapPage.jsx`), `/autodoctor` page (`pages/AutoDoctor.jsx` with `RepairCheckTab.jsx` and `CarValueTab.jsx`), `/test` Places experiment.
- Still to do: Khmer voice input, the EN/KH toggle, the 10% pass (needs a table and a verify page), lead capture. MediGuide comes after, with a medical-safety review. The Vertex key belongs to a service account named for n8n and sits in a project that holds PPI's real BigQuery data; prefer a dedicated Vertex-only account before any public launch.
- Port 7070 on this machine is AnyDesk; do not use it for test servers.
- **Deploying (Render):** the Vertex key goes in Render's Secret Files (`/etc/secrets/vertex-key.json`) with `GOOGLE_APPLICATION_CREDENTIALS` pointing at it; local `server/.env` needs the full path, because a relative one is resolved from `server/`. Also set `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, `NODE_ENV=production`, and the `AI_LIMIT_*` values. The admin cookie is SameSite=Lax, so the site and API must share one site (own domain), not two `onrender.com` hosts.

## Admin (import/export)

- **Phones come first** (user: the site is mostly used on mobile). 44px tap targets, 16px inputs, dialogs as bottom sheets.
- `/admin` dashboard, `/admin/ev`, `/admin/gas` (`pages/admin/AdminPage.jsx`, `components/admin/`). API under `/api/admin` (`server/src/modules/admin/`): httpOnly cookie JWT (`JWT_SECRET`), CORS and Origin limited to `FRONTEND_URL`, login rate-limited. Create a login with `npm run create:admin` in `server/`.
- Import/export rules are ported from the PPI Official Website (`../PPI-Official-Website/server/utils/*Import.ts`, `stationImport.ts`), so its exports import cleanly: preview (dry run) first, match by Google/OSM id then position, never blank stored values. Two changes here: an exact name wins over a similar one, and a claimed station is not offered to a second row.
- Gas stations live in `gas_stations` (public `GET /api/gas-stations` hides `needsReview`); the map has an EV / Gas switch. Zoomed out below level 15, pins group into numbered bubbles (`StationClusters.jsx`, which only draws stations on screen). The station list shows at most 100 rows.
- AutoDoctor data import/export (`/admin/car-values`, `/admin/repairs`, `/admin/garages`; `server/src/modules/admin/autodoctor-data.js`, API `/api/admin/autodoctor/:set/...`): CSV or JSON in, CSV or JSON out, preview first, upsert by key (brand+model+years, repair id+severity, garage id), never deletes. Field names match the seed JSON in `server/data`; imported rows are real (`placeholder` false) unless the file says otherwise. The admin page has a sidebar on desktop and a scrolling tab row on phones.
- No Google Places fetching or sync: stations come in by file only (user request).

## Non-obvious rules

- **One look across all pages** (user request): `components/layout/AppHeader.jsx`, `.font-display` headings (Bricolage Grotesque, defined in `index.css`), borderless rounded cards and pill buttons, and each tool's color (teal map, amber `#FCEBD0` repair, violet `#E8E5FB` car value, passed to AutoDoctor as the `--tint` CSS variable; shared classes in `components/autodoctor/styles.js`).
- **No white text anywhere in the UI.** The user asked for this explicitly. Use dark text on light tints.
- **Use OpenStreetMap tiles, not CARTO.** CARTO now returns "API KEY REQUIRED". The map is also locked to Cambodia on purpose.
- **Never reset or drop the Neon database without the user's explicit, fresh consent.** `prisma migrate reset` wipes the `public` schema, and Prisma's guard refuses it otherwise.
- **Prisma generate fails with `EPERM` while any Node process has the client loaded.** Stop the server first.
- **Git Bash mangles `taskkill /PID`.** Use `taskkill //PID <pid> //F`, and only stop processes you started. A leftover test server on the API port will keep answering the client and hide a real outage.
