# Plan: Per-account save & sync (Supabase)

## Context


Today the tracker persists everything in the browser's `localStorage` under one key
(`nba2k26-tracker:v3`). All state — every profile, game log, badge, award — lives in a
single `ProfilesStore` JSON blob (`src/types/store.ts`). There is no account system, so a
user's data is trapped in one browser and lost if they switch devices or clear storage.

The goal is to let a user sign in and have their data saved to the cloud and synced across
devices — as simply as possible, but seamless. We keep `localStorage` as the local cache
(fast startup + offline), and add Supabase as the remote source of truth.

Decisions (confirmed):
- **Backend:** Supabase — one JSONB row per user, no relational schema.
- **Auth:** Magic link / email OTP — no passwords to store or reset.
- **Conflict model:** Last-write-wins on the whole store, keyed by an `updatedAt` timestamp.

The persistence layer is already fully centralized, which makes this clean: everything reads
through `loadStore()` and writes through `saveStore()` / the single `commit()` function in
`src/state/useAppState.tsx:194`. Sync hooks into exactly those two points.

## Backend setup (Supabase dashboard — one-time, done by user)

1. Create a Supabase project. Note the Project URL and anon public key.
2. Create a table `player_saves`:
   - `user_id uuid primary key references auth.users(id) on delete cascade`
   - `data jsonb not null`
   - `updated_at timestamptz not null default now()`
3. Enable Row Level Security and add policies so a user can only `select`/`insert`/`update`
   their own row (`auth.uid() = user_id`).
4. Auth settings: enable Email provider; magic-link/OTP is on by default. Add the app's
   URL to allowed redirect URLs.

## Code changes

### 1. Dependency + env
- Add `@supabase/supabase-js` to `package.json`.
- Add `.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (already `VITE_`-prefixed
  so Vite exposes them). Add `.env` to `.gitignore` (only `.env.example` committed).

### 2. `src/lib/supabase.ts` (new)
- Create and export a single Supabase client from the env vars.

### 3. `src/state/useAuth.tsx` (new)
- `AuthProvider` + `useAuth()` context exposing: `session`, `user`, `loading`,
  `signInWithEmail(email)` (calls `supabase.auth.signInWithOtp`), `verifyOtp(email, code)`,
  and `signOut()`.
- Subscribe to `supabase.auth.onAuthStateChange` to keep `session` current and persist
  across reloads (Supabase stores its own session token in `localStorage`).

### 4. `src/lib/remoteStore.ts` (new)
- `fetchRemoteStore(userId): Promise<{ store: ProfilesStore; updatedAt: string } | null>` —
  selects the user's row, returns `null` if none.
- `pushRemoteStore(userId, store, updatedAt): Promise<void>` — `upsert` into `player_saves`.
- Reuse the existing `migrateAppState`/validation shape from `src/lib/storage.ts` so remote
  data is backfilled the same way local data is.

### 5. `src/types/store.ts` + `src/lib/storage.ts`
- Add `updatedAt: string` (ISO) to `ProfilesStore`. `saveStore()` stamps `updatedAt = now`
  on every write; `loadStore()` defaults it for legacy blobs (part of the existing
  `migrateAppState` backfill path — bump nothing else, `schemaVersion` stays 1).

### 6. `src/state/useAppState.tsx` (modify — the core of the feature)
- Consume `useAuth()`. Behavior branches on session:
  - **Signed out:** unchanged — pure `localStorage` (feature is additive, app still works
    offline / anonymously).
  - **On sign-in:** run a one-time reconcile:
    - Fetch remote. If remote is `null`/empty and local has profiles → **push local up**
      (first-login migration of existing data).
    - If remote exists → compare `updatedAt`. Newer wins (last-write-wins); adopt it into
      `state` + `localStorage`.
- Change `commit()` (`src/state/useAppState.tsx:194`) to, in addition to its current
  `setStore` + `saveStore`, **debounced-push** to `pushRemoteStore` (~1s debounce) whenever
  a session exists. `localStorage` write stays synchronous/optimistic so the UI never waits.
- Optional (nice-to-have, low cost): subscribe to Supabase Realtime on the user's row to
  pull in changes made from another device while the app is open.
- Expose lightweight sync status (`'synced' | 'syncing' | 'offline' | 'error'`) on the
  context for the header indicator.

### 7. `src/App.tsx` (modify)
- Wrap `<AppStateProvider>` with the new `<AuthProvider>` (outermost).
- Add an **auth gate**: when `!session`, render a small sign-in screen (email input → OTP
  code input) instead of the app. When `loading`, render a spinner.
- Add a sync-status chip + "Sign out" control in the header next to `ProfileSwitcher`
  (`src/App.tsx:35`).

### 8. `src/components/auth/SignInScreen.tsx` (new)
- Two-step form: enter email → enter the 6-digit code. Styled to match the existing
  slate/Tailwind look (see `OnboardingWizard`). No passwords.

## Notes / edge cases
- The existing JSON **import/export** (`downloadPlayer`, `importPlayer`) stays as-is — a
  useful manual backup alongside cloud sync.
- Anonymous local data created before first sign-in is preserved via the first-login
  migration (step 6). If both local and remote have data at first sign-in, remote wins by
  timestamp; local can still be recovered via export beforehand — I'll surface a one-time
  "keep this device's data?" confirm if remote is non-empty on first sign-in, to avoid
  silently discarding local edits.
- Env vars must be present at build time; the app should show a clear error if missing.

## Verification

1. `npm install` then `npm run dev`; open the preview.
2. **Sign-in flow:** enter email, receive OTP, enter code → app loads. Check
   `read_network_requests` for the Supabase auth calls and `read_console_messages` for errors.
3. **First-login migration:** with existing local profiles, sign in on a fresh account →
   confirm a row appears in `player_saves` (Supabase dashboard) matching local data.
4. **Sync across devices:** log a game, confirm a debounced `upsert` fires
   (`read_network_requests`) and `updated_at` advances. Open the app in a second browser /
   incognito, sign in as the same user → confirm the game is present.
5. **Last-write-wins:** edit on device A, then device B; confirm the later write is what
   both show after reload.
6. **Offline / signed-out:** with no session, confirm the app still reads/writes
   `localStorage` normally.
7. `npm run build` (runs `tsc --noEmit`) passes.

---

# Plan 2: Position-based Overall rating

## Context

`computeOverall()` in `src/lib/attributes.ts:19` currently returns the plain **mean of all 27
attributes**, ignoring position entirely — so a Center with elite interior defense and a Point
Guard with elite playmaking can show the identical Overall despite very different value at their
positions. We want the Overall to reflect what actually matters for the player's `position`
(`'PG' | 'SG' | 'SF' | 'PF' | 'C'`, stored on `profile.position`).

Chosen approach: **full per-attribute weights per position** — a weight for each of the 27
attributes for each of the 5 positions (135 values). Most realistic; weights are relative and
normalized at compute time so Overall stays in the 25–99 range.

## Where it's used (all callers already have the profile/position in scope)
- `src/state/useAppState.tsx:208` — `profileList` overall (uses `st.profile`).
- `src/state/useAppState.tsx:260-261` — spend-attribute achievement check (`st.profile`).
- `src/components/dashboard/OverallCard.tsx:6` — dashboard (receives `profile`).

## Code changes

### 1. `src/types/player.ts`
- Add and export `type Position = 'PG' | 'SG' | 'SF' | 'PF' | 'C'` and a `POSITIONS` const
  array, so the list lives in one place. Update `OnboardingWizard.tsx:24` (currently defines
  its own local `POSITIONS`) to import from here — removes the duplicate.

### 2. `src/data/positionWeights.ts` (new)
- Export `POSITION_ATTRIBUTE_WEIGHTS: Record<Position, Record<AttrId, number>>` — one weight
  per attribute per position.
- **Scale:** relative weights on a small integer/decimal scale (e.g. `0.25`–`3`). They do NOT
  need to sum to anything; the compute step normalizes. `1` = baseline importance, higher =
  matters more at that position, low = mostly irrelevant.
- Representative slices (illustrative starting values — tunable in implementation):
  - **C:** high — `standingDunk`, `postControl`, `interiorDefense`, `block`,
    `offensiveRebound`, `defensiveRebound`, `strength`; low — `threePoint`, `ballHandle`,
    `speedWithBall`, `speed`.
  - **PG:** high — `passAccuracy`, `ballHandle`, `speedWithBall`, `threePoint`,
    `perimeterDefense`, `speed`, `agility`; low — `standingDunk`, `postHook`, `block`,
    `interiorDefense`, `strength`.
  - SG / SF / PF interpolate between these poles (SG ~ shooting+perimeter, PF ~ interior+
    athleticism with some shooting).
- Provide a `BASE_WEIGHT = 1` fallback so any attribute missing from a position map is still
  counted (keeps the table forgiving and every attribute always contributes something).

### 3. `src/lib/attributes.ts` — update `computeOverall`
- New signature: `computeOverall(attributes, position?)`.
- If `position` is provided and has a weight map: **weighted mean** =
  `sum(weight_i * value_i) / sum(weight_i)`, rounded. Missing per-attribute weights use
  `BASE_WEIGHT`.
- If `position` is omitted/unknown: fall back to the current plain mean (preserves existing
  behavior and keeps the function safe to call without a position).
- Keep it pure and dependency-light (import the weights + `BASE_WEIGHT` from
  `src/data/positionWeights.ts`).

### 4. Update the 3 call sites to pass position
- `useAppState.tsx:208` → `computeOverall(st.profile.attributes, st.profile.position)`.
- `useAppState.tsx:260-261` → pass `st.profile.position` for both prev/new overall (so the
  `overall90` / `overall99` achievement thresholds use the position-aware value consistently).
- `OverallCard.tsx:6` → `computeOverall(profile.attributes, profile.position)`.

## Notes / edge cases
- **Consistency:** overall-based achievements (`checkOverallAchievements`) now key off the
  position-aware value. That's intended and internally consistent, but means switching a
  weight table later shifts thresholds — acceptable, and no migration needed since overalls
  are always derived, never stored.
- **No stored data change:** Overall is computed on the fly everywhere, so there's no
  persistence/migration impact — this is purely a formula change.
- **Position is user-set at onboarding** and currently fixed; if you later allow editing
  position, Overall recomputes automatically. Worth a small "Overall reflects your position"
  tooltip on `OverallCard` (optional).

## Verification
1. `npm run dev`; create/open two profiles with the **same attributes** but different
   positions (e.g. PG vs C) → confirm their Overalls now differ on the dashboard and in the
   profile switcher.
2. Confirm a build tuned toward a position (e.g. a shooting PG) shows a higher Overall as PG
   than the same sheet would as C, and vice-versa for a defensive big.
3. Sanity-check bounds: a maxed sheet (all 99) → Overall 99; a min sheet (all 25) → 25,
   for every position (normalization holds the range).
4. `npm run build` (`tsc --noEmit`) passes — verifies the new `computeOverall` signature is
   satisfied at all call sites.

go ahead and implement the plans https://cqdkuejwypzhxeisarjy.supabase.co(project url) anon: 
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNxZGt1ZWp3eXB6aHhlaXNhcmp5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ3NDE2NTIsImV4cCI6MjEwMDMxNzY1Mn0.NCaIj2VaZT_ue9EAbXmpFMUQwJwGmY2M3vTS4ML31K4