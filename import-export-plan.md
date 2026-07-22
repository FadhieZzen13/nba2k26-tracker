# NBA 2K26 Tracker — Player Import/Export (per-player)

## Scope
Per-player only. Export the FULL `AppState` of a player (everything: attributes, XP,
badges, achievements, games, career, awards, identity). Import restores it. NO full-store
backup (user explicit: per-player only).

## Data model (already in src/types)
`AppState = { profile: PlayerProfile, games: GameLog[], career: CareerStats, awards: AwardEntry[] }`
`PlayerProfile` includes: id, name, age, position, heightFeet, heightInchesPart,
heightInches, attributes (Record<attrId,25..99>, all 27), xpTotal, xpSpent, xpAvailable,
level, multiplier, badges (Record<badgeId, BadgeTier>), achievementsUnlocked[], createdAt,
currentSeason, currentTeam.
Persisted in localStorage under `ProfilesStore` (key `nba2k26-tracker:v3`):
`{ schemaVersion, activeProfileId, profiles: Record<id, AppState> }`.

## Export
- Action `exportPlayer(id: string)` in `useAppState`: pulls `profiles[id]` from current store.
- Serialize the whole `AppState` to pretty JSON.
- Trigger download via `Blob` + temporary `<a download>` — filename
  `<name>-<id>.json` (sanitize name for filesystem). No new dependency.
- All fields included (profile + games + career + awards). Nothing partial.

## Import
- Hidden `<input type="file" accept="application/json">`; on change, `FileReader.readAsText`.
- Parse JSON; **validate minimally**: must be an object with `profile` (has `id`, `name`,
  `attributes` covering the 27 ATTRIBUTE_DEFS ids each 25..99) and `games` array.
  Reject + show error toast if shape is wrong.
- Action `importPlayer(state: AppState)`:
  - If `state.profile.id` already exists in `profiles` → generate a NEW uuid, set
    `profile.id` to it, append " (imported)" to `profile.name`, so both players coexist
    (NO silent overwrite, NO data loss).
  - Else use as-is.
  - Add to `profiles`, save. Do NOT auto-switch active profile (user switches manually).
- Show success message with the (possibly renamed) imported player name.

## UI placement
- Add **Export** + **Import** buttons in the `ProfileSwitcher` component (nav area) — or a
  small "Manage Saves" row. Export acts on the ACTIVE player. Import is global (adds a player).
- Keep it free, no extra deps (native Blob / FileReader / <input type=file>).

## React 18 pitfall (CRITICAL — same bug as logGame before)
ALL state-mutating actions MUST compute the new `ProfilesStore` as a plain synchronous value
FIRST, then `setState(computedStore)`, and return results directly — NEVER rely on a value
assigned inside a `setState` updater being readable outside it. So `importPlayer` computes
`const next = { ...store, profiles: { ...store.profiles, [key]: imported } }` then
`setState(next)`. Do NOT do `setState(s => { ...; return ...; })` and try to return something
from inside it.

## Files to touch
- `src/lib/storage.ts` — add `exportPlayer(state)` (serialize) helper + `importPlayer` validation
  helper (or put IO in a new `src/lib/iorouter.ts`; agent's call).
- `src/state/useAppState.tsx` — add `exportPlayer(id)` + `importPlayer(state)` actions
  (compute-outside-setState).
- `src/components/layout/ProfileSwitcher.tsx` — Export/Import buttons + hidden file input.
- Reuse existing `saveStore`/`loadStore` (persistence automatic via existing useEffect).

## Build & verify
- `npm run build` must pass clean (no type errors).
- Dev server (`npm run dev`) optional; agent should at least typecheck.
- Do NOT change existing tracker behavior (onboarding, log game, badges, achievements).

## Out of scope
- Full-store backup/restore (per-user request: per-player only).
- Cloud sync, photo-OCR.
