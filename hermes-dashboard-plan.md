# Hermes Dashboard — v1 Build Plan (revised)

## Goal
A web dashboard (your "command center") that fronts your personal Hermes agent. It gives you:
1. **Chat UI** — talk to Hermes directly from a browser (another channel alongside Discord).
2. **Project tracker** — Hermes-tracked projects/tasks with status.
3. **Usage frequency** — "active days" + per-day session counts (Claude Code-style heatmap), derived from Hermes' session log.
4. **Deployment** — 100% free: static frontend hosting is optional; backend (Hermes) runs on your laptop, exposed only via Tailscale.

## Architecture (non-negotiable constraints)
- **The laptop is the backend.** Hermes agent process + SQLite DB (sessions, projects, messages). No serverless platform can run it (no persistent process/terminal/filesystem/browser).
- **The browser talks to the bridge directly.** There is no server-side proxy layer: serverless API routes cannot hold WebSocket connections open, and cannot reach a Tailscale-only host anyway. Any frontend host (Vercel or the bridge itself) serves static files only.
- **Tailscale is the exposure mechanism** (see "Why Tailscale" below). The bridge binds `127.0.0.1` only; `tailscale serve` fronts it with HTTPS. It is never reachable from the public internet or the local LAN.
- **Auth is layered, not single**: tailnet membership (network layer) + a bearer token the bridge checks on every request and on the WS handshake (application layer). The agent has terminal + file + browser control — treat any path to it as a path to a shell on your laptop.
- **Model provider key** (AfiqStore, OpenAI-compatible endpoint): as of the Phase 2 CLI-shell integration (see below), the bridge never holds this key at all — `hermes -z` is invoked as a subprocess and Hermes' own existing config/`.env` supplies the credential internally. The key never appears in bridge code, bridge env, or the client bundle. **If it has ever been pasted into a shared doc or chat, rotate it regardless** — that's independent of how the dashboard is built.

```
Browser (device on your tailnet)
   ↕ HTTPS + WSS (tailscale serve → https://laptop.<tailnet>.ts.net)
Laptop: Hermes bridge (127.0.0.1) + Hermes agent + SQLite
   ↕ model calls (server-side only)
AfiqStore endpoint — key from env
```

## Why Tailscale (and not the alternatives)
- **Tailscale (chosen)** — free for 1 user / 100 devices, zero config, WireGuard-encrypted, `tailscale serve` gives a stable `https://laptop.<tailnet>.ts.net` URL with valid certs and MagicDNS. No domain purchase needed. Only devices you've joined to the tailnet can connect. This is the only option that is genuinely free AND authenticated AND has a stable URL.
- **Cloudflare Tunnel + Access** — good, but NOT free in practice: quick tunnels (`xxx.trycloudflare.com`) rotate their URL on every restart and do **not** support Cloudflare Access; a named tunnel with Access requires a domain you own (~$10/yr). If you ever buy a domain, this becomes the upgrade path for public access — and put the frontend on Cloudflare Pages under the same domain so Access cookies are first-party for the WS handshake.
- **ngrok / localhost.run** — ephemeral URLs, no auth. Local testing only, never for real use.
- **Raw router port-forward** — **removed as an option.** A password gate over plain HTTP sends credentials in cleartext, bots scan every port, and one bridge bug is remote code execution on your laptop. Not worth it for a single-user tool that Tailscale solves for free.

## Tech Stack
- Frontend: Vite + React + TypeScript + Tailwind. Hosting, pick one:
  - **Simplest: the bridge serves the built frontend** (`express.static` on the same origin). One URL, no CORS, works from any tailnet device. Recommended for v1.
  - Optional: Vercel free tier for the static bundle, with `VITE_BRIDGE_URL` pointing at the ts.net URL. Note `VITE_*` vars are baked into the public JS bundle — only the URL goes there, never any secret. The page will only function on devices joined to your tailnet.
- Backend bridge: thin Node/TS **Express + ws** server on the laptop wrapping Hermes' agent loop.
- DB: **SQLite** via `better-sqlite3` — zero external service, survives restarts.
- Tunnel/auth: **Tailscale** (`tailscale serve`) + bridge-level bearer token.

## Session Data — READ Hermes' existing store (no hook needed)
**Discovered:** Hermes already persists every session to `~/.hermes/state.db`
(real file, 13MB, live). Schema includes:
- `sessions(id, source, started_at, ended_at, message_count, model, cwd, ...)`
  — `source` is `'discord' | 'dashboard' | 'cron'`; `started_at` is epoch **ms**.
- `messages(id, session_id, role, content, timestamp, ...)` — 1137 rows.

**Decision (supersedes the earlier "Hermes appends to dashboard SQLite" idea):**
the usage heatmap reads `~/.hermes/state.db` **read-only**. No new hook, no
dual-logging, no writes to Hermes' core DB (avoids corruption risk). The
`hooks/` dir is empty and the Hermes AGENTS.md rejects speculative hooks, so
this read-only approach is the correct one.

## Data Model (SQLite)
Two databases:
1. **`~/.hermes/state.db`** — Hermes' own store. Bridge opens it **read-only**
   via better-sqlite3: `new Database(path, { readonly: true, fileMustExist: true })`,
   for the usage endpoint only. Never written by the bridge. Set a
   `busy_timeout` pragma since Hermes writes to this DB while the bridge reads it.
2. **`~/hermes-dashboard/app.db`** — the dashboard's own SQLite for
   `projects` + dashboard `messages`. Owned by the bridge, separate file.
```sql
-- Dashboard-owned tables (app.db). Hermes' own sessions table is read
-- read-only from ~/.hermes/state.db and is NOT redefined here.
CREATE TABLE dashboard_sessions (
  id TEXT PRIMARY KEY,
  started_at INTEGER NOT NULL,          -- epoch ms
  source TEXT NOT NULL,                 -- 'discord' | 'dashboard' | 'cron'
  message_count INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_sessions_started_at ON dashboard_sessions(started_at);

CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- 'active' | 'paused' | 'done' | 'blocked'
  notes TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES dashboard_sessions(id),
  role TEXT NOT NULL,                   -- 'user' | 'assistant'
  content TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_messages_session ON messages(session_id, created_at);
```

## Usage Frequency
- Hermes `sessions.started_at` is epoch **SECONDS** (fractional, e.g. `1784090277.09`),
  NOT milliseconds. Correct grouping:
  `date(started_at, 'unixepoch', 'localtime')` → active-day count + per-day session volume.
  (The earlier `/1000` in the draft was a bug — fixed.)
- Bridge opens `~/.hermes/state.db` with `?mode=ro` (read-only) for this query. No writes.
  It is a **SQLite** file (not Postgres). Live on this laptop at
  `C:\Users\USER\AppData\Local\hermes\state.db`.
- `/api/usage` reads **state.db only**. The app.db `dashboard_sessions` table exists
  for dashboard chat history, not usage — never merge both into the heatmap, or
  dashboard sessions get double-counted (Hermes logs them in state.db too).
- Frontend renders a heatmap / bar chart (`recharts` is enough; skip D3 for v1).

## Components / Files
```
frontend/                       (static build; served by the bridge, optionally also Vercel)
  index.html, vite.config.ts, tailwind.config.ts, tsconfig.json
  src/
    main.tsx, App.tsx
    components/
      ChatPanel.tsx             — message list + input, WS-connected
      ProjectTracker.tsx        — CRUD list of projects
      UsageHeatmap.tsx          — active-days viz from /api/usage
      Layout.tsx                — nav between the 3 views
    lib/
      api.ts                    — fetch wrappers (attach bearer token)
      ws.ts                     — WS client (token in first message or query param on wss://)
    state/
      useHermes.ts              — chat + project + usage state hooks

laptop-bridge/                  (runs on the laptop, binds 127.0.0.1 ONLY)
  server.ts                     — Express + ws: static frontend, /api/*, /ws;
                                  bearer-token auth middleware; strict CORS
                                  (same-origin by default; allowlist the Vercel
                                  origin only if that hosting option is used)
  hermes-adapter.ts             — wraps Hermes: send user msg → assistant reply stream,
                                  log session + message rows; dashboard-sourced
                                  sessions run with a REDUCED tool set (see security)
  db.ts                         — better-sqlite3 init + queries
  config.ts                     — reads provider key + auth token from env; fail fast if missing
  .env.example                  — variable names only, no values
  package.json
```

## API Surface (bridge → frontend)
All routes require `Authorization: Bearer <token>`; mutations are JSON-body only
(no form encodings → no CSRF surface, but keep the CORS allowlist strict anyway).
- `GET  /api/usage`         → `{ activeDays, perDay: [{date, sessions, messages}] }`
- `GET  /api/projects`      → `Project[]`
- `POST /api/projects`      → create
- `PUT  /api/projects/:id`  → update
- `DELETE /api/projects/:id`→ delete (soft-delete or hard, pick one and note it)
- `WS   /ws`                → bidirectional chat (user msg in, assistant token stream out);
                              token verified during handshake before upgrade completes

## Security Checklist (must pass before any expose)
- [ ] Bridge listens on `127.0.0.1` only; the ONLY route in is `tailscale serve`.
- [ ] Bearer token required on every `/api/*` request and the `/ws` handshake, even inside the tailnet (defense in depth).
- [ ] Provider key: env var only, `.env` gitignored, `.env.example` has no values, key never appears in client bundle, docs, or logs. Rotate it if it was ever pasted anywhere shared.
- [ ] CORS: same-origin by default; if Vercel hosting is used, allowlist exactly that origin. Reject WS upgrades whose `Origin` isn't allowlisted.
- [ ] Rate limits + message-size caps on `/ws` and `/api`.
- [x] **Agent blast radius — explicit decision, not restricted.** Dashboard-sourced `hermes -z` calls run with the CLI's default toolset (terminal, file, browser, code_execution, computer_use, web) — no `-t` restriction. Confirmed via `--help`: `-z` mode auto-bypasses tool-call approvals, so every dashboard message that reaches the bridge has unrestricted local machine access with zero confirmation step. This was explained in full and explicitly confirmed by the user before implementing; it is not an oversight. Practical consequence: the bearer token IS the only thing standing between "anyone with the token" and full control of this laptop — treat token secrecy and Tailscale-only reachability as load-bearing, not defense-in-depth.
- [ ] No public tunnel (no quick tunnels, no port-forward) in v1.

## Build Steps — phased
**Phase 1 (FIRST, runnable today — no real Hermes agent needed):**
1. Scaffold `frontend/` (Vite + React + TS + Tailwind + Mantine UI) and `laptop-bridge/`
   (Express + ws + better-sqlite3 + dotenv + cors).
2. Bridge: `app.db` with `dashboard_sessions` + `projects` + `messages` tables;
   auth = bearer token on every `/api/*` + WS handshake (from env).
3. WS handshake: bind `127.0.0.1`, static-serve frontend, strict CORS, rate-limit + 101
   upgrade guard. `.env.example` with var names only.
4. `GET /api/usage` reads `~/.hermes/state.db` **read-only** with the corrected
   `date(started_at,'unixepoch','localtime')` SQL. `GET/POST/PUT/DELETE /api/projects` CRUD.
5. Frontend: `ProjectTracker` (Mantine CRUD), `ChatPanel` (WS **echo** stub for now),
   `UsageHeatmap` (recharts, reads /api/usage). `lib/useHermes.ts` hooks.
6. Local verify: CRUD works; chat echoes + persists; heatmap local-time days correct;
   401 without token; restart → data persists.

**Phase 2 (how Hermes plugs in — RE-VERIFIED directly against `hermes --help` /
`hermes tools list`, not taken on faith):** replace the stub in `hermes-adapter.ts`
`getAssistantReply()` with a one-shot CLI call — no gateway HTTP endpoint needed.
The real, working command is:
`hermes -z "<userMessage>" -t <reducedToolset> [--resume <sessionId>]`

Corrections from an earlier draft of this section that turned out to be wrong
when checked against the actual installed CLI:
- **`-Q`/`--quiet` does not exist.** Not needed anyway — `-z/--oneshot`'s own
  documented behavior already suppresses the banner/spinner/tool-preview/
  session-id line and prints only the final response text. Passing `-Q` would
  make argparse fail with "unrecognized arguments".
- **`--source` does not exist for `-z`.** It's only a filter flag on
  `hermes insights --source SOURCE`, not a tag you can set on a one-shot run.
  So one-shot sessions land in `state.db` under whatever the CLI's default
  source label is (not `'dashboard'`), and the usage heatmap counts them fine —
  it groups by day regardless of source — it just can't distinguish
  dashboard-originated sessions from any other local `hermes -z` call after the
  fact by querying `state.db`. That's fine: the toolset restriction below is
  enforced by the bridge at call time, not by looking up source after the fact.

**Important safety finding, not previously known:** one-shot mode's own `--help`
text states *"approvals are auto-bypassed"* — there is no human-in-the-loop
confirmation for tool calls in `-z` mode. `hermes tools list` shows the default
`cli` platform toolset has `terminal`, `file`, `code_execution`, `browser`, and
`computer_use` all enabled. Without `-t` restricting the toolset on every
dashboard-originated call, a single dashboard chat message could trigger
unrestricted shell/file/browser access with zero confirmation — this makes the
`-t` flag mandatory, not a nice-to-have, and is a bigger deal than the original
security checklist implied. **Which toolsets to allow for dashboard chat is a
product decision for the user, not something to default silently** — see open
question below.

- `--resume <id>` (`-r`) / `--continue` (`-c`): keep a persistent dashboard
  conversation across turns. Confirmed real.
- Bridge calls this via `child_process.execFile('hermes', [...])`, with a
  timeout and stdout size cap. The `hermes send` command is still NOT for this
  — confirmed via `--help`, it only delivers to an already-configured platform
  (Discord/Telegram/etc.), no LLM call involved.

**Open question before implementing:** which toolset(s) should dashboard-sourced
`-z` calls run with? (`hermes tools list` full set: web, browser, terminal,
file, code_execution, vision, image_gen, tts, skills, todo, memory,
session_search, clarify, delegation, cronjob, computer_use.) Needs an explicit
answer, not a guessed default, given the auto-bypassed-approvals finding above.

**Adjacent discovery, does not replace this build:** Hermes ships its own
`hermes dashboard` subcommand (default `127.0.0.1:9119`) — but per its own
`--help`, that's a config/API-key/session-management admin UI (with real
password/OAuth auth as of a "June 2026 hardening"), not a chat UI or project
tracker. `hermes insights --days N --source SOURCE` is a CLI usage-analytics
report, not a web heatmap. Neither one overlaps with what this project builds;
noted here only so the user knows they were checked and ruled out, not missed.

**Phase 3 (BLOCKED until Tailscale installed):** `tailscale serve` + optional Vercel.
`command -v tailscale` currently returns nothing on this laptop — install it first
(`brew install tailscale` on Mac; Windows: Tailscale client). Until then the bridge is
localhost-only (still fully usable on-device for Phase 1/2).

## Out of Scope (v1)
- Multi-user (single user: you).
- Public URL / Cloudflare Tunnel + Access (v2, requires owning a domain).
- Supabase/sync, photo-OCR, notifications, cron integrations, mobile-native.

## Notes
- Session logging: **Hermes already writes every session** to `~/.hermes/state.db`
  (`sessions` + `messages` tables). The bridge reads it read-only for usage.
  No hook, no append, no dual-write. (Verified by inspecting the live DB.)
- **Completely free — verified:** Tailscale free tier, SQLite (local), Vite/React
  (free), Express+ws (free), better-sqlite3 (free), recharts (free/MIT), Cloudflare
  optional. Zero paid services, zero VC, no domain purchase required for v1.
  (Cloudflare Tunnel named + Access is the only paid-path item, and it's v2.)
- **AfiqStore key:** user will rotate in a few days (current key was pasted in
  chat — treat as compromised until rotated). The bridge itself never reads or
  holds this key — only Hermes' own existing config does, via the `hermes -z`
  subprocess call.
- Model for opencode calls inside Hermes: the AfiqStore model id, configured via env alongside the key — keep model ids and endpoints in config, not hardcoded across the codebase.
- Zero-laptop deployment (Railway/Fly VM) remains a v2 option; nothing in v1 should assume it.
