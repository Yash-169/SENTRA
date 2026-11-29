# SENTRA

**Safer journeys, stronger communities — Pune Pilot.**
A women's safety platform for public space, piloted along the Kothrud – Karve Nagar – Deccan corridor in Pune.

Women and gender-diverse commuters report unlit lanes, broken footpaths and isolated stretches. SENTRA turns those reports into informed route choices for the evening walk home, and into a public, time-stamped to-do list that campuses and ward offices are accountable for.

Built for the Nerds Room Impact-Driven Hackathon, problem statement PS 01 (Women · Safety & Public Spaces).

> SENTRA never labels a route as safe. It reports "fewer reported issues", and every screen displays that disclaimer.

---

## Table of contents

1. [The problem](#the-problem)
2. [What SENTRA does](#what-sentra-does)
3. [Why it is different](#why-it-is-different)
4. [Features](#features)
5. [Tech stack](#tech-stack)
6. [Architecture](#architecture)
7. [Condition Score](#condition-score)
8. [Privacy and responsible design](#privacy-and-responsible-design)
9. [Run locally](#run-locally)
10. [Deploy on Render](#deploy-on-render)
11. [Demo guide](#demo-guide)
12. [Impact metrics](#impact-metrics)
13. [What is real and what is simulated](#what-is-real-and-what-is-simulated)
14. [Project structure](#project-structure)
15. [Roadmap](#roadmap)

---

## The problem

Women make a calculation every evening: which lane, which hour, which exit. They make it with no reliable information about lighting, footpaths or where help is. Existing safety apps wait for an emergency and offer a panic button. They do nothing for the ordinary 9 pm walk, and nothing fixes the street.

Pune context (press-reported, verify before citing):

- After the October 2025 Bopdev Ghat assault, Pune Police listed 274 isolated spots and asked PMC for lighting and CCTV. Months later, two dozen sensitive locations were still reported dark.
- Residents allege PMC Care complaints get closed without action or feedback.
- Emergency response exists: 112, 1091, Pune Police Buddy Cop groups. Everyday information and visible accountability do not.

Report-only apps fade when nothing visibly happens after reporting. SENTRA closes that accountability loop.

## What SENTRA does

| For women and gender-diverse commuters | For campuses and ward offices |
|---|---|
| Report a route condition in 10 seconds, with no account and no GPS stored | See repeat hazard cells ranked by confirmations and days open |
| Compare routes by a 0–100 Condition Score that changes between day and night | Acknowledge, mark fixed, and get held to a public clock |
| Listen to the route, switch to Hindi or Marathi, use high contrast or step-free filters | Approve or dismiss new reports in a moderation queue |
| Start a journey companion with check-ins and a consent-gated share link | Escalate a repeat cell to PMC Care as a structured complaint in one tap |
| Find verified help points: helplines, One Stop Centre, hospital, police posts | Simulate repairs in a 3D twin and see the route concern score fall |

## Why it is different

Most safety-map tools stop at pin drops. SENTRA targets the specific gap observed in Pune: reports get filed without visible follow-through.

1. **Closed-without-action guard.** An institution cannot self-certify a fix. "Mark fixed" moves a report to *Awaiting citizen confirmation*. It stays grey on the map until women who walk there confirm. Two "still broken" taps reopen it and add to a public reopened counter.
2. **Night-aware scoring.** Lighting and isolated-stretch reports only count between 18:30 and 06:30. A daytime route is not penalised for a night problem, and a 9 pm route is not flattered by daytime data.
3. **Public scoreboard per ward.** Resolution rate, median time to action, oldest unresolved, times reopened. Institutions pay to see it first and look good on it. That is the business model.
4. **Escalate with evidence.** One tap turns a repeat hazard cell into a pre-filled PMC Care complaint with confirmation counts and days open. SENTRA feeds the civic channel that already exists instead of replacing it.
5. **Simulation Twin.** A 3D model of the corridor where a ward officer can switch day, night and low-activity scenarios, click any streetlight, simulate a repair, and watch the route concern score and impact strip update. Clearly labelled simulated data.

## Features

### Interactive Map (`/map`)
- Preset Pune origins and destinations (MIT-WPU, Cummins, SNDT, Fergusson, Vanaz, Nal Stop, Garware, Deccan). Up to three walking alternatives from OSRM.
- **Condition Score** ring on each route card with five factor pills: lighting, active areas, accessible transport, step-free footpath, help points. "Prioritise" chips reweight the score.
- "Leaving at" time picker. Night and day badges.
- Clustered report markers that zoom on click. Pending reports show as dashed rings and do not count until approved.
- Report sheet: five categories, 140-character note, 7 / 30 / 90-day expiry, grid-cell snapping shown to the user.
- "I saw this too" confirmations, "Still broken" votes, "Flag as wrong or abusive".
- Layers: reports, help points, police-listed spots (sample positions for the category Pune Police asked PMC to light).
- **Listen to route** via Web Speech in the selected language.
- **Journey companion**: four checkpoints with Play / Next / Reset, check-in timer (15 s demo mode, 10 min real) with an escalation preview that sends nothing, consent-gated trusted-contact share link with expiry and revoke, text pocket card with 112 / 1091 / 181, and "Navigate in Google Maps" through the route's checkpoints.
- Demo links: `/map?demo=1`, `/map?demo=1&journey=1`.

### 3D Simulation Twin (`/twin`)
- Interactive 3D corridor (React Three Fiber): campus, metro, roads, lanes, footpaths, 55 streetlights, bus stops, crossings, park, moving bus, pedestrians. Orbit, pan, zoom.
- Scenarios: Day 14:00, Night 21:00, Low activity 23:15. Each changes lighting, pedestrian count and scoring.
- 13 clickable hazard assets plus every pole. Status lifecycle: working → reported → acknowledged → awaiting citizen confirmation → repaired, with reopen.
- Five simulate actions. Before and after route concern score, impact strip, corridor reduction percentage.
- Three scripted **demo stories** with captions and Auto mode: *A 9 pm walk home*, *Fix the lane*, *Same street, different hour*. Deep links: `/twin?story=walk`, `/twin?story=fix&step=3`, `/twin?story=hour`.

### Verified Help Points (`/help`)
- Women's helplines, One Stop Centre line, 24×7 hospital, police stations and chowki, NGO helpline. Every entry shows its verification source and last-checked date. Entries without a confirmed address get no map pin. No medical advice anywhere.

### Public Scoreboard (`/scoreboard`)
- One card per ward office: resolution rate gauge, open count, median time to action, oldest unresolved, reopened by citizens. Ranked.

### Institution Dashboard (`/dashboard`)
- Stats: open, resolved, median time to action, awaiting citizen OK, reopened by citizens.
- Moderation queue: new reports and re-flagged reports with Approve / Dismiss.
- Repeat locations ranked for fixing first, with ward name and "Escalate to PMC".
- Full table with Acknowledge, Mark fixed, Reopen.

### Accessibility & Inclusion
- Drawer: text size A− / A / A+, high contrast, reduced motion, step-free route filter, language.
- English, Hindi, Marathi on every citizen-facing screen.
- Skip link, `aria-live` announcements for score changes, keyboard-reachable controls.
- **Quick Hide**: sidebar button or Esc twice swaps to a plain weather and bus-times screen for shared or watched devices. Esc or double-tap the temperature to return.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | React 19, Vite 8, JavaScript | Fast scaffold, HMR, small team familiarity |
| Styling | Tailwind CSS v4 | Design tokens in one CSS file, no runtime cost |
| 2D map | Leaflet, react-leaflet, OpenStreetMap tiles | Free, no API key, no billing surprises |
| Routing | OSRM public demo server (foot profile) | Free, returns alternatives as GeoJSON. Cached per pair, straight-line fallback offline |
| 3D | three.js, @react-three/fiber, @react-three/drei | Lightweight procedural scene that runs on a student laptop |
| Speech | Web Speech API | Built into the browser, no service |
| Backend | Node 20+, Express 5, JSON file store | Zero-config, one service, same-origin static serving |
| Alt. backend | Supabase (optional, `supabase.sql`) | Postgres with row-level security if a team prefers it |
| Fonts | Quicksand via Google Fonts, system fallback | Rounded, legible at small sizes |
| Deploy | Render Blueprint (`render.yaml`) | One web service, health check, free tier |
| Lint | oxlint | Fast, zero config |

Zero paid APIs. No user accounts required. No external AI APIs.

## Architecture

```
Browser (React SPA)
├── pages/        Home · Map · Twin · Help · Scoreboard · Dashboard · About · Share
├── components/   RoutePanel · HazardLayer · ReportSheet · JourneyPanel · AccessibilityDrawer · DecoyScreen
├── lib/
│   ├── repo.js      data layer: SENTRA API → Supabase → localStorage, with fallback on every call
│   ├── api.js       REST client, per-browser random client id for flag rate limiting
│   ├── routing.js   OSRM fetch + cache + haversine
│   ├── score.js     Condition Score (weights, decay, confirmation weighting)
│   ├── journey.js   share links (API or local)
│   ├── a11y.js      settings store, live-region announcer, Web Speech
│   └── i18n.js      EN / HI / MR dictionary
└── twin/         data.js (corridor model) · sim.js (pure rules) · Scene.jsx (R3F) · stories.js

server/index.js (Express)
├── GET/POST /api/reports · PATCH /api/reports/:id · POST /api/reports/:id/flag · POST /api/reset
├── POST/GET/PUT/DELETE /api/share/:token · GET /api/health
└── serves dist/ with SPA fallback when present
```

Data flow for a report: tap map → `addReport` snaps to a 0.001° grid (~100 m) → stored as `pending` → moderator approves → appears in routing, dashboard metrics and scoreboard → institution marks fixed → `awaiting` → citizens confirm (`resolved`) or object twice (`open`, `reopened_count + 1`).

Storage modes, chosen automatically:

| Mode | When | Reports | Share links |
|---|---|---|---|
| SENTRA API | production build served by the API, or `VITE_API_URL` set | shared across devices | any device |
| Supabase | `VITE_SUPABASE_URL` and anon key set | shared | this browser |
| Local | nothing configured or backend unreachable | this browser | this browser |

## Condition Score

A 0–100 summary of reported conditions along a route. Higher is better. It is information for choosing between routes, never a safety guarantee.

```
score = Σ weight[f] × sub[f]   for f in {lighting, active, transport, stepfree, help}

hazard factors:   penalty = Σ severity × timeOfDay × confWeight × decay
                  sub     = 100 × e^(−0.35 × penalty)
confWeight        1 confirmation = 1.0 … 5+ = 2.0
decay             half-life 14 days for hazards, 90 days for help points
transport         30 + 35 per transit stop within 200 m (step-free stops only when the filter is on)
help points       30 + 70 × (1 − e^(−0.7 × bonus))
```

Base weights shift between day and night. "Prioritise" chips multiply a factor by 2.5. The step-free filter multiplies footpath by 3. See [src/lib/score.js](src/lib/score.js).

## Privacy & Responsible Design

- No accounts, no device identity, no raw GPS. Reports are snapped to a ~100 m grid before they are stored. Notes are capped at 140 characters and the UI asks for no names.
- Every report expires. Dismissed reports are hidden everywhere.
- Flag rate limiting uses a random per-browser token, not an identity.
- Share links carry checkpoint index only, never location. They expire, can be revoked, and are deleted when the journey ends.
- The escalation preview sends nothing. Nothing in SENTRA contacts anyone automatically.
- Help points list locations and phone lines only. No medical advice.
- Categories prioritise fixable infrastructure over labelling neighbourhoods.
- The app never uses the words "safe route", "safest" or "guaranteed".

## Run locally

Requires Node.js 20+ and npm.

```bash
git clone https://github.com/yashloop01/SENTRA.git
cd SENTRA
npm install
npm run dev          # frontend on http://localhost:5173, local storage mode
```

With the backend:

```bash
npm run server       # API on http://localhost:8787
npm run dev          # Vite on http://localhost:5173, proxies /api to the server
```

Production build served by the API (what Render runs):

```bash
npm run build
npm start            # http://localhost:8787
```

Run `npm run lint` to run `oxlint` across `src/`.

All environment variables are optional; see `.env.example` for defaults.

## Deploying on Render

1. In Render choose **New +** → **Blueprint** and select this repository.
2. `render.yaml` creates one web service: `npm ci && npm run build`, start `npm start`, health check `/api/health`.
3. Open the URL Render gives you.

Free-tier notes: the instance sleeps after inactivity, so the first load takes about 30 seconds. The JSON store lives on ephemeral disk and reseeds with sample data on each deploy. For durable data add a Render disk mounted at `/var/data` and set `DATA_DIR=/var/data`.

### Vercel

Vercel hosts the frontend only; the Express API needs a long-running server, so keep it on Render.

1. Import the GitHub repo in Vercel. `vercel.json` sets the Vite build and the SPA rewrite.
2. Optional, for shared data: add the environment variable `VITE_API_URL=https://<your-render-service>.onrender.com` and set `CORS_ORIGIN=https://<your-vercel-app>.vercel.app` on the Render service. Redeploy both.
3. Without `VITE_API_URL` the app runs in local-storage mode on each device.

### GitHub Pages

`.github/workflows/deploy.yml` builds the frontend on every push to `main` with `VITE_BASE=/SENTRA/` and `VITE_LOCAL_ONLY=true` (local-storage mode, plus `404.html` SPA fallback) and deploys `dist/` to GitHub Pages.

1. In the repository's **Settings → Pages**, ensure **Source** is set to **GitHub Actions**.
2. Push to `main` or run the **Deploy SENTRA to GitHub Pages** workflow manually.

Frontend-only alternative: deploy `dist/` as a static site anywhere with a rewrite of `/*` to `/index.html` (`public/_redirects` is included). The app then runs in local mode.

## Two-Minute Demo Guide

Two minutes, in this order:

1. **Home.** "Most safety apps wait for the emergency. SENTRA works on the ordinary 9 pm walk and makes someone responsible for fixing the street."
2. **Map** `/map?demo=1`. Route A versus Route B at 21:00 with Condition Scores. Change "Leaving at" to 14:00 and watch lighting drop out. "We never say safe. We say fewer reported issues."
3. **Report.** Tap the map, submit. Point at the grid-cell note and "Pending review".
4. **Institution.** Approve it. Mark a repeat-cell report fixed. Back on the map it is grey with a "Still broken" button. Tap twice, it reopens, the counter goes up.
5. **Twin** `/twin?story=fix`. Press Auto and narrate over the captions for 40 seconds.
6. **Scoreboard.** "Impact is resolved reports and days to action, not downloads. Free for women. Campuses, PMC wards, PMPML and Maha-Metro pay for the dashboard and the twin."

Likely questions and honest answers:

- *Spam?* Pending by default, moderation queue, flag threshold, grid snapping, confirmations, expiry.
- *Stigmatising neighbourhoods?* Fixable infrastructure categories, 100 m cells, no addresses.
- *Why would PMC pay?* They already pay for safety audits. This gives them a live, prioritised, measurable queue and a public record of action.
- *Is the route safe?* No, and the app never says it is.

## Measured Impact Metrics

Measured in the product, all from one table, none of them downloads or screen time:

- Verified reports resolved (resolved and confirmed by 2+ people)
- Median time to action (report to resolved)
- Repeat hazard cells addressed (cells with 2+ reports that reached resolved)
- Reopened by citizens (closed-without-action count, lower is better)
- User-reported confidence (roadmap: one optional tap after choosing a route)

## What is real and what is simulated

**Working:** reporting with moderation, confirmations and flags, grid-level storage, live OSRM routing, Condition Score, institution dashboard, status loop with citizen confirmation, public scoreboard, accessibility drawer, spoken routes, three languages, Quick Hide, help-points directory, journey companion with share links, Express API, Render deploy, 3D twin with scenarios, actions and stories.

**Simulated:** the sample reports, the twin's corridor geometry and assets, police-listed spot positions, ward boundaries, a single institution with no login. Every such screen says so.

## Project structure

```
.
├── server/index.js        Express API + static serving
├── src/
│   ├── pages/             route-level screens
│   ├── components/        shared UI and map widgets
│   ├── lib/               data layer, scoring, routing, a11y, i18n
│   ├── twin/              3D simulation model, rules, scene, stories
│   └── data/              seed reports, verified help points
├── public/_redirects      SPA rewrite for static hosts
├── supabase.sql           optional Postgres schema
├── render.yaml            Render Blueprint
└── .env.example
```

## Roadmap

- Month 1: pilot with one campus, field-verify every help point with the ward office, Marathi voice, PWA offline tiles.
- Month 3: institution logins and multi-tenant dashboards, user-reported confidence metric, Supabase or Postgres in production.
- Month 6: PMPML and Maha-Metro help-point feeds, real ward polygons, open anonymised data export for civic bodies, independent accessibility audit.

---

Built in Pune for safer everyday journeys. Sample data only. Not a safety guarantee.
