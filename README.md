# PPI Care

One website for drivers in Cambodia, from People & Partners Insurance. It has three tools, and the third is still to come:

- **Charge & fuel map:** EV charging stations and gas stations on one map, filterable by plug type, fuel brand and opening hours, with live "near me" tracking. Zoomed out, nearby stations group into numbered bubbles.
- **AutoDoctor:** a fair repair price check (pick a car and a problem, or send a photo or text to the AI) with the nearest partner garages, and a used-car value lookup.
- **MediGuide:** planned.

There is also an admin area where an authorized person imports and exports the station and AutoDoctor data.

## Features

- **Map:** an EV / Gas switch. Pins are colored by plug type (GB/T, CCS2, both, unknown) or by fuel brand. Filters, search by name, "Near me" (the 10 closest), and a popup with a "Get directions" link. The map is limited to Cambodia and works well on phones.
- **Your position:** a pulsing blue dot appears as soon as the page opens (after you allow location access), follows you, and the panel names your province.
- **Repair check:** the price always comes from a reference table. The AI only reads the photo or text and picks the repair, and a write-off points to a motor insurance claim. Photo and text checks are rate-limited (see below).
- **Used-car value:** a price range by brand, model, year and condition.
- **Admin:** sign in, see a dashboard, and import (with a preview first) or export EV stations, gas stations, car values, repair prices and partner garages as CSV or JSON.

## Tech stack

| Part | Stack |
| --- | --- |
| `client/` | React 19, Vite, Tailwind CSS v3, react-router, react-leaflet, OpenStreetMap tiles |
| `server/` | Node.js (CommonJS), Express 5, Prisma 6, PostgreSQL (Neon) |
| AI | Gemini 2.5 Flash on Google Vertex AI, called from the server only |

## Getting started

You need Node.js 18 or newer and a PostgreSQL database (the project uses a free [Neon](https://neon.tech) database).

### 1. Server

```bash
cd server
cp .env.example .env        # fill it in, see "Settings" below
npm install
npx prisma generate
npx prisma migrate dev      # creates the tables
npm run import:stations     # the 104 starter EV stations
npm run import:autodoctor   # sample car values, repair prices and garages
npm run create:admin        # asks for an admin email and password
npm run dev                 # API on the PORT in .env (3000 if unset)
```

Check that it works: `curl http://localhost:3000/api/ev-stations` returns the stations. Both import scripts are safe to repeat, because they update rows instead of duplicating them.

### 2. Client

```bash
cd client
cp .env.example .env        # VITE_API_BASE must match the server's address and port
npm install
npm run dev                 # open the address Vite prints
```

Keep the server running while you use the client. Without it the pages load but show no data.

### Settings (`server/.env`)

| Name | What it is |
| --- | --- |
| `DATABASE_URL` | Postgres connection string |
| `PORT` | Port the API listens on |
| `JWT_SECRET` | Long random text that signs the admin sign-in cookie |
| `FRONTEND_URL` | Address of the website, allowed to use the admin API (comma-separate several) |
| `GOOGLE_APPLICATION_CREDENTIALS` | Full path to the Vertex AI service-account key file, kept outside the repo |
| `GOOGLE_CLOUD_PROJECT`, `GOOGLE_CLOUD_LOCATION` | Vertex AI project and region |
| `AI_LIMIT_PER_MINUTE`, `AI_LIMIT_PER_DAY` | Photo and text checks allowed per visitor (defaults 5 and 30) |
| `AI_LIMIT_DAILY_TOTAL` | Checks allowed per day for everyone together (default 300) |
| `TRUST_PROXY` | Number of proxies in front of the server. Defaults to 1 in production, 0 otherwise. |
| `NODE_ENV` | Set to `production` when deployed (makes the admin cookie secure-only) |

The AI limits are counted by IP address and kept in memory, so a restart resets them.

### Scripts

| Folder | Command | What it does |
| --- | --- | --- |
| `server` | `npm run dev` / `npm start` | Start the API (with or without automatic restarts) |
| `server` | `npm run import:stations` | Load or update EV stations from the GeoJSON file |
| `server` | `npm run import:autodoctor` | Load or update the AutoDoctor tables from `data/*.json` |
| `server` | `npm run create:admin` | Create an admin login, or reset its password |
| `client` | `npm run dev` | Start the Vite dev server |
| `client` | `npm run build` | Build for production into `client/dist` |
| `client` | `npm run lint` | Run ESLint |

There is no automated test suite yet.

## Pages

| Address | Page |
| --- | --- |
| `/` | Home: links to each tool, with a small map preview and an EV / Gas switch |
| `/map` and `/map?kind=gas` | The map |
| `/autodoctor` and `/autodoctor?tab=value` | Repair check and used-car value |
| `/admin` | Admin: dashboard, EV stations, gas stations, car values, repair prices, garages |

## API

| Endpoint | Returns |
| --- | --- |
| `GET /api/ev-stations?plug=` | All EV stations, optionally filtered by `GBT_DC` or `CCS2` |
| `GET /api/ev-stations/nearby?lat=&lng=&plug=` | The 10 closest EV stations with `distanceKm` |
| `GET /api/gas-stations` | All gas stations that are not waiting for review |
| `GET /api/autodoctor/car-models`, `/car-value`, `/repairs`, `/quick-check` | AutoDoctor lookups from the reference tables |
| `POST /api/autodoctor/diagnose` | Photo or text repair check (calls the AI, rate-limited) |
| `/api/admin/...` | Admin only: needs the sign-in cookie |

## Importing data

Sign in at `/admin`, open a section, and choose **Import file**. You see what will be added, updated or skipped before anything is saved. Station files can be CSV, JSON or GeoJSON, including exports from the PPI Official Website. AutoDoctor files are CSV or JSON with the same column names as the files in `server/data/`; use **Download a CSV template** for the exact columns. Rows imported through the admin count as real data, and the "Sample data" labels disappear for them.

## Deploying

Put the Vertex AI key in your host's secret-file feature (on Render: **Environment → Secret Files**) and point `GOOGLE_APPLICATION_CREDENTIALS` at it, for example `/etc/secrets/vertex-key.json`. Never commit the key. The admin sign-in cookie is not sent between two different sites, so serve the website and the API from the same site (for example subdomains of your own domain), not from two separate `onrender.com` addresses.

The website on Vercel passes `/api/*` to the API with `client/vercel.json` (a rewrite, so the browser sees one site and keeps the sign-in cookie). Leave `VITE_API_BASE` unset on Vercel, and set `FRONTEND_URL` on the API to the Vercel address. If the API's address changes, update `client/vercel.json`. On a Render static site, the same rewrite goes under **Redirects/Rewrites**, above the `/*` to `/index.html` rule.

## Project layout

```text
client/    React app (pages, components, hooks, utils)
server/    Express API, Prisma schema and migrations, import scripts, source data
docs/      Design notes and plans
```

More detail for contributors is in `client/AGENTS.md`, `server/AGENTS.md`, and `CLAUDE.md`.

## Notes

- **Location needs a secure page.** Browsers only share your location on `localhost` or HTTPS.
- **Place names use a third-party service.** The province name comes from OpenStreetMap's free [Nominatim](https://nominatim.org) service. Only your position rounded to about 1 km is sent to it, and nothing is stored by this project.
- **Prices and station data can be out of date.** Repair and value figures are sample data until PPI's real tables are imported. Check opening hours before you drive out.
- Map data from [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
