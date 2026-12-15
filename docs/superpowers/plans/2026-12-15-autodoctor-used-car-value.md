# AutoDoctor Step 1 (Used-Car Value) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a `/autodoctor` page with a working Used-Car Value tab backed by a table-lookup API, with no AI call.

**Architecture:** A new Express module `autodoctor` reads a JSON benchmark file and answers two read-only endpoints. The React app gains react-router (`/` map, `/autodoctor` new page). The page lets the user tap a model, a year range and a condition, then shows the range and an indicative insurance price.

**Tech Stack:** Express 5 (CommonJS), React 19, Vite, Tailwind v3, react-router-dom, react-icons/lu.

**Spec:** `docs/superpowers/specs/2026-12-15-autodoctor-design.md`

## Global Constraints

- Server is CommonJS, 2-space indent, semicolons, camelCase. Route files do HTTP wiring only; logic lives in the service. Mount new routes only in `server/src/routes.js`.
- Read-only API: GET endpoints only.
- No white text anywhere in the UI. Use `text-ink` on light tints. White is fine for backgrounds and borders.
- Use tokens from `client/tailwind.config.js` (`paper`, `ink`, `muted`, `line`, `primary` `#3DA398`, `primaryDark`, `primaryTint`). Not the guide's `#0B4F4A` palette.
- Icons come from `react-icons/lu`. Client style: double quotes, semicolons, function components.
- Insurance estimate: `max(350, round(avg * 0.0135))`, where `avg = (min + max) / 2` of the range shown. Label it "indicative".
- Data file is **placeholder** until PPI supplies real figures. The UI must say "Sample data" while the file's rows carry `"placeholder": true`.
- There is no test runner. Verify the server with `curl` and the client with `npm run lint`, `npm run build` and a browser check at 390 px and desktop width.
- Never commit unless the user asks. Never print or commit `.env` values.

## Review Focus

- Unknown model: `404 { error }`, never a 500.
- Year outside every range for that model: `404 { error }` with a clear message.
- Missing or non-numeric `year`, or missing `model`: `400 { error }`.
- `condition` other than `clean` or `normal`: `400 { error }`. Default is `normal`.
- "Other car" pill: the client shows "No benchmark for this car yet" and does not call the API.
- API down or slow: the page shows an error line with a retry, and the button never stays stuck on "Checking".
- Model names with spaces and mixed case (`Hilux Revo`): matching is case-insensitive and URL-encoded.

---

### Task 1: Used-car value API

**Files:**
- Create: `server/data/cambodia_used_car_values.json`
- Create: `server/src/modules/autodoctor/autodoctor.service.js`
- Create: `server/src/modules/autodoctor/autodoctor.controller.js`
- Create: `server/src/modules/autodoctor/autodoctor.route.js`
- Modify: `server/src/routes.js`

**Interfaces:**
- Produces (service): `listModels(): Array<{ brand: string, model: string, years: string[] }>` and `carValue(model: string, year: number, condition: "clean" | "normal"): { carTitle, yearRange, marketMinUsd, marketMaxUsd, indicativeInsuranceUsd, placeholder } | null`. `carValue` returns `null` for an unknown model or a year outside the ranges.
- Produces (HTTP): `GET /api/autodoctor/car-models` returns `listModels()`. `GET /api/autodoctor/car-value?model=&year=&condition=` returns the `carValue` object, with the error cases from Review Focus.

- [ ] **Step 1: Create the data file.** Copy the 7 rows from the guide (Prius 2010-2012 and 2013-2015, RX330 2004-2006, RX350 2010-2013, Hilux Revo 2019-2022, Ranger Wildtrak 2019-2022, Atto 3 2023-2025). Use the keys `brand`, `model`, `year`, `market_min_usd`, `market_max_usd`, and add `"placeholder": true` to every row.
- [ ] **Step 2: Implement the service.** Load the JSON once with `require`. `year` is a `"YYYY-YYYY"` string, so parse it into numbers for the match. Compare `model` case-insensitively, trimmed. `normal` returns the full range. `clean` returns `[mid, max]` where `mid = round((min + max) / 2)`. Compute the insurance from the range actually returned.
- [ ] **Step 3: Implement the controller and route.** Handlers `carModelsHandler` and `carValueHandler`. Validate as in Review Focus and return `{ error }` with the status given there. Route file only wires `GET /car-models` and `GET /car-value`.
- [ ] **Step 4: Mount it.** In `server/src/routes.js` add `router.use("/autodoctor", require("./modules/autodoctor/autodoctor.route"));`.
- [ ] **Step 5: Verify with curl** (server running on port 6969; stop it again afterward if you started it):
  - `/api/autodoctor/car-models` returns 6 models, each with a `years` list.
  - `/api/autodoctor/car-value?model=Lexus%20RX330&year=2006&condition=normal` returns min 18500, max 23500, insurance 284 raised to the floor, so `350`.
  - Same with `condition=clean` returns min 21000, max 23500.
  - `model=nope` is 404, `year=1990` is 404, a missing `year` is 400, `condition=bad` is 400.
  - `/api/ev-stations` still returns 104 stations.

### Task 2: Router and AutoDoctor page

**Files:**
- Modify: `client/package.json` (add `react-router-dom`)
- Modify: `client/src/App.jsx`, `client/src/components/layout/Navbar.jsx`
- Create: `client/src/api/autodoctor.js`
- Create: `client/src/pages/AutoDoctor.jsx`
- Create: `client/src/components/autodoctor/CarValueTab.jsx`

**Interfaces:**
- Consumes: the two Task 1 endpoints. Base URL is `import.meta.env.VITE_API_BASE`.
- Produces: `fetchCarModels(): Promise<Array<{brand, model, years}>>` and `fetchCarValue(model: string, year: string, condition: string): Promise<object>` in `client/src/api/autodoctor.js`. Both throw an `Error` with the server's `error` text on a non-OK response. `year` is the start year of the chosen range, so the server accepts it.

- [ ] **Step 1: Install `react-router-dom`** in `client/` with npm.
- [ ] **Step 2: Routing.** In `App.jsx` use `BrowserRouter` with routes `/` (Home), `/autodoctor` (AutoDoctor) and keep the existing `/test` (PlacesTest) route. Remove the `window.location` check.
- [ ] **Step 3: Navbar link.** Add an "AutoDoctor" `Link` (icon `LuWrench`, label hidden below `md`, like the Plug guide button) next to the info button. The AutoDoctor page has its own light header: logo, a "← EV map" link back to `/`, no location chip.
- [ ] **Step 4: Page and tab.** `AutoDoctor.jsx` shows two tabs: "Fair Repair Check" (disabled, labeled "Coming soon") and "Used-Car Value" (active). `CarValueTab.jsx` shows model pills from `fetchCarModels` plus an "Other car" pill, then year-range pills for the chosen model, then two condition pills (Clean / Original Paint, Normal Used), then one primary button "Check fair market value". Active pills use `bg-primaryTint` with dark text and a primary outline. The button is `bg-primary text-ink`.
- [ ] **Step 5: Result card.** Show the car title, the range as `$min – $max`, the indicative insurance line, and the footnote "Estimated Cambodia market benchmark; confirm with a physical inspection." Show a "Sample data" pill while `placeholder` is true. Handle loading, error with retry, and the "Other car" message as in Review Focus.
- [ ] **Step 6: Verify.** Run `npm run lint` and `npm run build` (both clean). With both servers running, check in the browser: RX330 + 2004-2006 + Normal Used shows `$18,500 – $23,500`; Clean shows `$21,000 – $23,500`; "Other car" shows the no-benchmark message without a network call; the map at `/` still works and the new navbar link opens `/autodoctor`. Check at 390 px width. Confirm no white text.
- [ ] **Step 7: Docs.** Add a short AutoDoctor section to `CLAUDE.md` (new module, the data file, placeholder status, the route). Commit only if the user asks.

## Self-review notes

- Spec coverage: used-car tab (Tasks 1-2), insurance formula and placeholder flag (Task 1, Global Constraints), stack and routing (Tasks 1-2), token and no-white-text rules (Global Constraints), "Other car" handling (Review Focus). The EN/KH toggle is out of scope for step 1.
- Not covered on purpose: repair check, garages, QR pass, MediGuide (later steps).
