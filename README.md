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

To try a production build on one port instead, run `npm start` and open http://localhost:8787.

### Demo accounts

An account is optional. Asking, the map and routing all work without one.

| Role | Email | Password |
|---|---|---|
| Admin (edits office data) | `admin@govpath.local` | `govpath-admin-2027` |

Residents create their own account from **Sign in** or **Save to checklist**. To change the seeded admin, set `GOVPATH_ADMIN_EMAIL` and `GOVPATH_ADMIN_PASSWORD` before the first start.

## What's in it

The resident journey follows the GovPath user flow:

1. **Landing** (`/`) — the problem, the flow, and all 19 services grouped by agency.
2. **Optional account** (`/auth`) — sign up or log in, or continue without an account.
3. **Dashboard** (`/ask`) — chat beside the office map, with every office pinned by default.
   - Ask in English, Filipino or Hiligaynon. GovPath detects the language and the intent (fees, requirements, time, location, steps), and follow-ups like "pila?" stay on the current topic.
   - The answer card lists what to bring (Mandatory or Conditional), the fee and processing time, a step-by-step guide, the source document and its last-verified date, and what is still being verified.
   - For barangay documents, residents pick their barangay from all 180 halls, or name it in the question ("…sa Tabuc Suba, Jaro").
   - **Route** draws a real road route (OSRM) from the resident's GPS position, a point tapped on the map, or a sample start. It shows distance, travel time by car or on foot, and **Start navigation** gives turn-by-turn steps.
   - LTO answers can show accredited driving schools and medical clinics on the map.
4. **Checklist** (`/checklist`, signed in) — saved services with document checkboxes, kept across visits.
5. **Office data** (`/admin`, admin only) — edit addresses, phone numbers, map pins and last-verified dates, mark a service re-verified, and review recent activity.

On phones and portrait tablets, the dashboard switches to **Chat | Map** tabs.

## Honesty rules built in

- **Never guessed.** Answers come verbatim from the service records. Off-topic questions get "I couldn't find that… and I won't guess", plus suggestions.
- **Every value carries its status from the reference** (Fixed, Supplied, Waived, Variable, Estimate, Unverified). Cards show **Cited** only when a source is listed as verified, and **Source to check** otherwise.
- **Map pins say how they were made:** supplied Plus Code, geocoded from the address, approximate, or near the district centre. 140 of the 180 barangay halls were geocoded with OpenStreetMap Nominatim (`npm run geocode --workspace backend`). The other 40 sit near their district centre and are flagged for admins to confirm.

## Project structure

```
.
├── backend/                 Express + TypeScript API
│   ├── src/data/            services (19), offices + providers, 180 barangay halls, geocoded pins
│   ├── src/lib/retrieval.ts BM25 search over service chunks, multilingual normalisation
│   ├── src/lib/answer.ts    cited answers, language/intent detection, follow-ups, barangay matching
│   ├── src/lib/routing.ts   OSRM proxy with a labelled straight-line fallback
│   ├── src/lib/auth.ts      bcrypt passwords, httpOnly JWT cookie, rate limiting, admin seed
│   ├── src/server.ts        REST API (+ serves the built frontend in production)
│   └── test/                retrieval tests (English, Filipino, Hiligaynon)
├── frontend/                React 19 + Vite + TypeScript, Leaflet map
│   ├── src/pages/           Landing, Auth, Dashboard, Checklist, Admin, NotFound
│   ├── src/components/      AnswerCard, OfficeMap, AppHeader, icons
│   └── src/styles/          design tokens and layouts from the GovPath mockup
└── package.json             npm workspaces: `npm run dev | build | start | test | typecheck`
```

Accounts, checklists and admin edits are stored in `backend/data/db.json` (git-ignored). Delete it to reset.

## API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/services`, `/api/services/:id` | Service records with citation status |
| GET | `/api/offices` | Government offices, providers, barangay halls |
| POST | `/api/ask` | `{ question, lastServiceId?, barangayId? }` returns a cited answer, or `nomatch` / `smalltalk` |
| GET | `/api/route?from=lat,lng&to=lat,lng&mode=car\|foot` | OSRM route with turn-by-turn steps |
| POST | `/api/auth/signup` · `/login` · `/logout`, GET `/api/auth/me` | Cookie session |
| GET/POST/PATCH/DELETE | `/api/checklist[/:serviceId]` | Signed-in only |
| GET | `/api/admin/overview` | Admin only |
| PATCH | `/api/admin/offices/:id` | Admin only |
| POST | `/api/admin/services/:id/verify` | Admin only |

## Notes and next steps

- **Retrieval is local.** `search()` in `retrieval.ts` is the only entry point the answer layer uses, so the Convex vector search from the user flow can replace it without touching the API or UI.
- **External services:** OpenStreetMap tiles for the map, `routing.openstreetmap.de` (OSRM) for routes, and Google Fonts. Routing falls back to a labelled estimate if OSRM is unreachable.
- **Data still to verify:** the "Still to verify" items from the reference are shown on each answer card and listed on the admin page.
