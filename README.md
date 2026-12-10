# GovPath

**Know exactly what to bring, what it costs, and how to get there.**

GovPath answers residents' questions about Iloilo City government services — in plain English, Filipino or Hiligaynon — with a cited answer drawn from the GovPath service reference, then pins the right office on a map and routes them there.

Black Bulls · Code 99: CSS Hackathon 2027 · Track: Smart Cities & Civic Tech

## Quick start

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open **http://localhost:5173**. The API runs on http://localhost:8787 and Vite proxies `/api` to it.

To try a production build on one port instead, run `GOVPATH_ADMIN_PASSWORD=<choose one> npm start` and open http://localhost:8787. Production mode never falls back to the demo admin password.

**Live:** https://govpath-chi.vercel.app

### Demo accounts

An account is optional. Asking, the map and routing all work without one.

| Role | Email | Password |
|---|---|---|
| Admin (edits office data) | `admin@govpath.local` | `govpath-admin-2027` |

Residents create their own account from **Sign in** or **Save to checklist**. To change the seeded admin, set `GOVPATH_ADMIN_EMAIL` and `GOVPATH_ADMIN_PASSWORD` before the first start.

## What's in it

The resident journey follows the GovPath user flow:

1. **Landing** (`/`) — the problem, the flow, and all 15 core services grouped by agency.
2. **Optional account** (`/auth`) — sign up or log in, or continue without an account.
3. **Dashboard** (`/ask`) — chat beside the office map, with every office pinned by default.
   - Ask in English, Filipino or Hiligaynon. GovPath detects the language and the intent (fees, requirements, time, location, steps), and follow-ups like "pila?" stay on the current topic.
   - The answer card lists what to bring (Mandatory or Conditional), the fee and processing time, a step-by-step guide, the source document and its last-verified date, and what is still being verified.
   - For barangay documents, residents pick their barangay from all 180 halls, or name it in the question ("…sa Tabuc Suba, Jaro").
   - **Route** draws a real road route (OSRM) from the resident's GPS position, a point tapped on the map, or a sample start. It shows distance, travel time by car, on foot or by **jeepney**, and **Start navigation** gives turn-by-turn steps. Jeepney trips use 30 mapped OpenStreetMap routes (direction, walking to and from the stop) and are labelled as estimates; when no mapped route links two places, GovPath says so rather than inventing one.
   - LTO answers can show accredited driving schools and medical clinics on the map.
4. **Checklist** (`/checklist`, signed in) — saved services with document checkboxes, kept across visits.
5. **Office data** (`/admin`, admin only) — edit addresses, phone numbers, map pins and last-verified dates, mark a service re-verified, and review recent activity.

On phones and portrait tablets, the dashboard switches to **Chat | Map** tabs.

## Honesty rules built in

- **Never guessed.** Answers come verbatim from the service records. Off-topic questions get "I couldn't find that… and I won't guess", plus suggestions.
- **Every value carries its status from the reference** (Fixed, Supplied, Waived, Variable, Estimate, Unverified). Cards show **Cited** only when a source is listed as verified, and **Source to check** otherwise.
- **Map pins say how they were made:** supplied Plus Code; cross-checked (a map listing that sits on the street named in its address, or two independent sources that agree); OpenStreetMap; a single Overture Maps listing; on the street named in the address; geocoded from the address; approximate; or the centre of the barangay. The 17 key pins (offices, driving schools, clinics) were re-checked on 2 Dec 2026 against Overture Maps, OpenStreetMap, the NAMRIA barangay boundaries, and the street and barangay in each address; the evidence is in a comment above each pin in `backend/src/data/offices.ts`. Fastlane Medical and the PSA pin are still unconfirmed and need a site visit or a Plus Code. The NBI pin follows NBI's own page (Fort San Pedro), because the Plus Code first supplied for it landed 2.5 km away; the BPLD pin is the City Hall building, where the city's page says it sits. Both are approximate until checked on site. Of the 180 barangay-hall pins, 28 mark a hall listed in OpenStreetMap (24) or Overture Maps (4) (named like a barangay hall, inside its own barangay's boundary and carrying its name); the other 152 do not mark the hall itself yet. Every pin lies inside its own barangay's official boundary (NAMRIA, via PSA codes): a hall listing where there is one, else a name match from OpenStreetMap Nominatim (`npm run geocode --workspace backend`) where that falls inside the boundary, otherwise a point inside the boundary. None has been checked on site. Each pin's note says so, and the admin screen counts OpenStreetMap pins as approximate and tags them with a warning, not as verified. Boundaries come from NAMRIA and PSA via [barangay-boundaries-repository](https://github.com/bendlikeabamboo/barangay-boundaries-repository) (MIT); `npm run boundary-pins --workspace backend -- <barangays.geojson> [osm.json] [overture-iloilo.csv]` regenerates the pins (the header of the script says how to get the two listing files).

## Project structure

```
.
├── backend/                 Express + TypeScript API
│   ├── src/data/            services (15, plus the records held back in services-held.ts), offices + providers, 180 barangay halls, geocoded pins
│   ├── src/lib/retrieval.ts BM25 search over service chunks, multilingual normalisation
│   ├── src/lib/answer.ts    cited answers, language/intent detection, follow-ups, barangay matching
│   ├── src/lib/routing.ts   OSRM proxy with a labelled straight-line fallback
│   ├── src/lib/auth.ts      bcrypt passwords, httpOnly JWT cookie, rate limiting, admin seed
│   ├── src/server.ts        REST API (+ serves the built frontend in production)
│   ├── scripts/             data and audit tools (see "Checks and tools")
│   └── test/                retrieval, API, routing and audit tests; the answer-accuracy question set
├── frontend/                React 19 + Vite + TypeScript, Leaflet map
│   ├── src/pages/           Landing, Auth, Dashboard, Checklist, Admin, NotFound
│   ├── src/components/      AnswerCard, OfficeMap, AppHeader, icons
│   └── src/styles/          design tokens and layouts from the GovPath mockup
└── package.json             npm workspaces: `npm run dev | build | start | test | typecheck`
```

Accounts, checklists and admin edits are stored in `backend/data/db.json` (git-ignored). Delete it to reset. A file that can't be read is moved to `db.json.unreadable-<time>` rather than overwritten, and GovPath starts with empty data.

## API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/services`, `/api/services/:id` | Service records with citation status |
| GET | `/api/offices` | Government offices, providers, barangay halls |
| POST | `/api/ask` | `{ question, lastServiceId?, barangayId? }` returns a cited answer, or `nomatch` / `smalltalk` |
| GET | `/api/route?from=lat,lng&to=lat,lng&mode=car\|foot\|commute` | OSRM route with turn-by-turn steps; `commute` is a jeepney trip (404 when no mapped route links the two places) |
| POST | `/api/auth/signup` · `/login` · `/logout`, GET `/api/auth/me` | Cookie session |
| GET/POST/PATCH/DELETE | `/api/checklist[/:serviceId]` | Signed-in only |
| GET | `/api/admin/overview` | Admin only |
| PATCH | `/api/admin/offices/:id` | Admin only |
| POST | `/api/admin/services/:id/verify` | Admin only |

Limits and failure behaviour:

- Per address and minute: 240 questions, 90 route requests, 12 sign-in attempts. Over the limit gets a 429 with a `Retry-After` header. The limits are generous because a venue's Wi-Fi puts many people behind one address.
- If the routing server fails three times in a row, routes come back as labelled straight-line estimates for a minute instead of making residents wait.
- If storage (Vercel Blob) is down, asking and browsing keep working from the last known data, and saving returns an error instead of writing stale data.
- Admin pin edits must fall inside the Iloilo area (latitude 10.4–11.0, longitude 122.3–122.9), which catches swapped or mistyped coordinates.

## Checks and tools

Run from the repo root with `npm run <script> --workspace backend`:

| Script | What it does |
|---|---|
| `ask-eval` | Runs the answer-accuracy question set (English, Filipino, Hiligaynon, typos, and services GovPath does not cover) and lists every miss. `npm test` fails on any miss. |
| `pin-audit` | Checks the 17 key pins (offices, driving schools, clinics) against OpenStreetMap and the road network and writes a sheet to verify in Google Maps. |
| `pin-crosscheck` | Checks the same 17 pins against Overture Maps, OpenStreetMap, the NAMRIA barangay boundaries, and the street and barangay in each address, then prints a table with the leads to follow up. It writes nothing to `offices.ts`. Needs the boundary file and, for Overture, an export made with `duckdb -f backend/scripts/pin-overture.sql`; see the header of the script. |
| `pin-import` | Reads that sheet and writes verified Plus Codes (pasted from Google Maps) back into `offices.ts`. |
| `route-audit` | Runs the same trips through OSRM and Valhalla, checks for one-way violations, and leaves a column for Google Maps times. |
| `boundary-pins`, `geocode`, `jeepney-routes` | Regenerate the barangay pins, the Nominatim geocodes, and the jeepney route data. |

The accuracy set was written alongside the code. Four more sets (460 questions) were written by independent writers who never saw the code, many of them mentioning one document while asking about another. They scored 85 of 110, 96 of 100, 93 of 120 and 124 of 130 before any fix was tuned to them, and every miss that could be fixed was fixed and kept as a test; the few that remain are listed in `backend/test/ask-eval-blind-cases.ts`. A clause that says what the resident already has or is doing ("I have my NBI clearance", "may SSS na ako", "pending") counts for much less than the clause that asks, so only the document being asked about decides the answer. Treat the percentage as a regression check, not a guarantee: residents will phrase things in ways nobody has tried yet.

## Deployment and CI/CD

**Hosting.** The Vercel project `govpath` is connected to this repository.

- The frontend (`frontend/dist`) is served from Vercel's CDN.
- The whole Express API runs as one Vercel Function, [api/index.ts](api/index.ts), in `sin1` (Singapore), the closest region to Iloilo.
- [vercel.json](vercel.json) sends `/api/*` to the function, falls back to the single-page app for other routes, and sets security headers.

**Continuous deployment.** Vercel's GitHub integration deploys automatically:

- Every push to `main` goes to production.
- Every other branch or pull request gets a preview URL.

**Continuous integration.** Two GitHub Actions workflows:

- [ci.yml](.github/workflows/ci.yml) runs on every push to `main` and every pull request. On Node 22 and 24 it runs `npm ci`, typechecks backend and frontend, runs the retrieval and API tests, and builds the frontend.
- [smoke.yml](.github/workflows/smoke.yml) runs when Vercel reports a successful production deployment. It checks the home page, the SPA fallback, `/api/health`, and that a Hiligaynon question gets a cited answer. You can also run it by hand from the Actions tab with any URL.

**Production environment variables** (Vercel → Project → Settings → Environment Variables):

| Variable | Purpose |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | Added automatically when a **private** Vercel Blob store is connected to the project. It persists accounts, checklists and admin edits. Without it, data lives in the function's `/tmp` and resets on cold starts, and `/api/health` reports `"storage":"file"` instead of `"blob"`. |
| `GOVPATH_SESSION_SECRET` | A long random string for signing session cookies, so sign-ins stay valid across function instances. |
| `GOVPATH_ADMIN_PASSWORD` | Creates `admin@govpath.local` (or `GOVPATH_ADMIN_EMAIL`) on first boot. Without it, production has no admin account. |

To set them up from the CLI (run in the repo after `vercel link`):

```bash
vercel blob create-store govpath-data --access private --region sin1 -e production -e preview
openssl rand -hex 32 | vercel env add GOVPATH_SESSION_SECRET production --sensitive
vercel env add GOVPATH_ADMIN_PASSWORD production --sensitive   # type a strong password
vercel deploy --prod                                           # or push to main
```

## Notes and next steps

- **Retrieval is local.** `search()` in `retrieval.ts` is the only entry point the answer layer uses, so the Convex vector search from the user flow can replace it without touching the API or UI.
- **External services:** OpenStreetMap tiles for the map, `routing.openstreetmap.de` (OSRM) for routes, and Google Fonts. Routing falls back to a labelled estimate if OSRM is unreachable.
- **Data still to verify:** the "Still to verify" items from the reference are shown on each answer card and listed on the admin page.
