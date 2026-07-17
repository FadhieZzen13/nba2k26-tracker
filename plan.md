# NBA 2K26 MyNBA Player-Lock Progression Tracker — Build Plan (v3, concrete)

## Context (unchanged from v1/v2)
- Free alternative to paid **Synergy2K** (synergy2k.net, $29/yr) and to **nba2kpt.com**.
- Use case: **MyNBA save, player-locked to ONE player**. No VC, no MyCareer.
- The player's in-game ratings are frozen by disabling MyNBA's "Player Progression" league setting. This tracker is the ONLY thing that grows the player. User logs box scores from games they play; tracker computes XP; user spends XP on attributes; user spends XP to purchase badge tiers once stat gates are met.
- Reference data sourced live from **nba2klab.com/badge-requirements** (2K26 badge tiers, gates, height restrictions) — verified 2026-07-13.

## What changed in v3 (design deltas from v2)
1. **Onboarding replaces the minimal create-profile form.** User enters name, age, height (ft/in), position, AND current starting values for all 27 attributes. Those values seed `attributes`, so XP costs and badge eligibility are correct from minute one instead of starting everyone at 25.
2. **Multiple independent saves.** `localStorage` holds a map of profiles keyed by id, plus `activeProfileId`. A profile switcher lets the user create a new save or switch saves. All state (attributes, badges, games, XP, achievements) is scoped per-profile.
3. **Badges are purchased with XP, not auto-tiered.** Each tier still requires the nba2klab stat gate, but reaching the gate only makes the tier *purchasable* — the user must also spend XP and click buy, sequentially (can't buy Gold before Silver).
4. **Achievement XP increased ~5-10x** so achievement rewards are meaningful relative to badge purchase costs.
5. **React 18 `createRoot` state-updater pitfall fixed at the design level** — see §10.

## Core Loop (Synergy2K-style)
1. Onboard once per save: enter identity + current starting attributes (§8).
2. Play (MyNBA, player-locked, Player Progression OFF in-game).
3. Log box score → manual entry (MVP); photo-OCR is v2, out of scope here.
4. Earn XP from stats × user multiplier + achievement bonuses.
5. Spend XP on attributes (cost scales with current value) and on badge tiers (stat-gated + XP-gated).

## Tech Stack
- Vite + React + TypeScript + Tailwind.
- Persistence: `localStorage` only, **multiple profiles**, no backend, no auth.

---

## 1. Data Structures (TypeScript types)

```ts
// src/types/player.ts

export type AttributeCategory =
  | 'Finishing' | 'Shooting' | 'Playmaking' | 'Defense' | 'Athleticism';

export interface AttributeDef {
  id: string;            // e.g. 'closeShot'
  label: string;         // 'Close Shot'
  category: AttributeCategory;
}

export const ATTR_MIN = 25;
export const ATTR_MAX = 99;

// src/types/badges.ts

export type BadgeCategory =
  | 'Shooting' | 'Playmaking' | 'Finishing' | 'Defense' | 'Rebounding' | 'General';

export type BadgeTier = 'None' | 'Bronze' | 'Silver' | 'Gold' | 'HallOfFame' | 'Legend';
export const BADGE_TIER_ORDER: BadgeTier[] = ['None','Bronze','Silver','Gold','HallOfFame','Legend'];

// One gated attribute and its 5 tier thresholds (Bronze..Legend)
export interface BadgeGate {
  attrId: string;
  thresholds: [number, number, number, number, number];
}

export interface BadgeDef {
  id: string;
  name: string;
  category: BadgeCategory;
  // 'single' = one gate; 'any' = OR across gates (best-qualifying gate wins);
  // 'all' = AND across gates (weakest-qualifying gate wins, e.g. Boxout Beast)
  gateLogic: 'single' | 'any' | 'all';
  gates: BadgeGate[];
  minHeightInches: number;
  maxHeightInches: number;
}

// Global, same for every badge — see §4 for rationale
export const BADGE_TIER_XP_COST: Record<Exclude<BadgeTier, 'None'>, number> = {
  Bronze: 500,
  Silver: 1000,
  Gold: 2000,
  HallOfFame: 4000,
  Legend: 8000,
};
// Full-ride cost to max a single badge from None -> Legend: 15,500 XP.

// src/types/achievements.ts

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  xpReward: number;
  // evaluated against a single GameLog + running CareerStats snapshot after that game
  check: (game: GameLog, career: CareerStats) => boolean;
  repeatable: boolean; // can it fire again on a later game (e.g. "Win Streak x3")
}

// src/types/game.ts

export interface GameStats {
  pts: number; reb: number; ast: number; stl: number; blk: number; tov: number;
  fgm: number; fga: number; tpm: number; tpa: number; ftm: number; fta: number;
  won: boolean;
}

export interface GameLog {
  id: string;           // uuid
  date: string;          // ISO date
  stats: GameStats;
  xpEarned: number;
  multiplierApplied: number;
  achievementsUnlocked: string[]; // AchievementDef.id[]
}

export interface CareerStats {
  gamesPlayed: number;
  wins: number;
  currentWinStreak: number;
  totals: GameStats;               // running sum, tov/won meaningless as sum but kept for shape reuse (won ignored, tov summed)
  badgesAtGoldPlus: number;
}

// src/types/profile.ts

export interface PlayerProfile {
  id: string;              // uuid, generated at onboarding, stable for the save's lifetime
  name: string;
  age: number;
  position: string;
  heightFeet: number;      // e.g. 6 — display/input convenience
  heightInchesPart: number; // 0-11 — display/input convenience
  heightInches: number;    // total inches, derived at onboarding, drives badge height eligibility; fixed after creation
  attributes: Record<string, number>;   // attrId -> 25..99, SEEDED from onboarding input, not defaulted to 25
  xpTotal: number;         // lifetime earned
  xpSpent: number;         // lifetime spent (attributes + badges combined)
  xpAvailable: number;     // xpTotal - xpSpent (derived, but stored for convenience)
  level: number;           // derived from xpTotal, see below
  multiplier: number;      // default 1.0, user-adjustable
  badges: Record<string, BadgeTier>;    // badgeId -> current OWNED tier, set only by purchaseBadgeTier(), never auto-recomputed
  achievementsUnlocked: string[];       // AchievementDef.id[]
  createdAt: string;
}

export interface AppState {
  profile: PlayerProfile;
  games: GameLog[];
  career: CareerStats;
}

// src/types/store.ts — top-level localStorage shape (multi-profile)

export interface ProfilesStore {
  schemaVersion: 1;
  activeProfileId: string | null;
  profiles: Record<string, AppState>;   // keyed by PlayerProfile.id
}

// Input shape collected by the onboarding wizard before a PlayerProfile is created
export interface OnboardingInput {
  name: string;
  age: number;
  position: string;
  heightFeet: number;
  heightInchesPart: number;
  startingAttributes: Record<string, number>; // must cover all 27 ATTRIBUTE_DEFS ids, each 25-99
}
```

---

## 2. XP Formula

Design goals: points are common and should be low-weight; harder/rarer stats (steals, blocks, assists) weight higher; team success and efficiency matter; achievement bonuses are flat and NOT scaled by multiplier (so they stay a meaningful, predictable reward regardless of how the user tunes pacing).

```ts
// src/lib/xp.ts

function computeBaseXP(s: GameStats): number {
  let xp = 0;
  xp += s.pts * 1.0;
  xp += s.reb * 1.5;
  xp += s.ast * 2.0;
  xp += s.stl * 3.0;
  xp += s.blk * 3.0;
  xp += s.tov * -1.0;          // sloppy play penalty, floor at 0 for the game total
  xp += s.won ? 20 : 0;

  // efficiency bonus: only applies with a meaningful sample size
  if (s.fga >= 8) {
    const fgPct = s.fgm / s.fga;
    if (fgPct >= 0.60) xp += 20;
    else if (fgPct >= 0.50) xp += 10;
  }
  if (s.tpa >= 3) {
    const tpPct = s.tpm / s.tpa;
    if (tpPct >= 0.45) xp += 10;
  }
  if (s.fta >= 4) {
    const ftPct = s.ftm / s.fta;
    if (ftPct >= 0.85) xp += 5;
  }

  // stat-line milestone bonuses (separate from the achievement system,
  // these are per-game flavor bonuses, always-on, not "unlocked once")
  const doubleDigitCats = [s.pts >= 10, s.reb >= 10, s.ast >= 10, s.stl >= 10, s.blk >= 10]
    .filter(Boolean).length;
  if (doubleDigitCats >= 3) xp += 40;       // triple-double
  else if (doubleDigitCats === 2) xp += 15; // double-double

  return Math.max(0, xp);
}

export function computeGameXP(s: GameStats, multiplier: number, achievementBonus: number): number {
  return Math.round(computeBaseXP(s) * multiplier) + achievementBonus;
}
```

- `userMultiplier`: stored on `PlayerProfile.multiplier`, default `1.0`, editable in Dashboard settings, applied per-game unless overridden in the Log Game form for that single entry.
- Achievement bonuses are summed separately (see §7) and added post-multiplier so they're a fixed, predictable reward.
- Base per-game XP is unchanged from v2 — only achievement bonuses and badge costs were rebalanced (v3 changes 3-5), because per-game XP already felt reasonable relative to attribute costs; achievements and badges were the pieces that needed rebalancing against each other.

**Level derivation** (for the Dashboard "Level" readout — cosmetic, not spendable):
```ts
export function levelForXP(xpTotal: number): number {
  return 1 + Math.floor(Math.sqrt(xpTotal / 100)); // level N needs (N-1)^2 * 100 xp
}
```

---

## 3. Attribute Upgrade Cost

Cost scales per +1 point and increases sharply near the 90+ range, mirroring how hard it is to push ratings that high in-game — VC-like curve, driven by the attribute's CURRENT value (which starts at whatever the user entered in onboarding, not a flat 25).

```ts
// src/lib/attributes.ts
const COST_BASE = 8;
const COST_EXPONENT = 2.4;

export function costToIncrement(currentValue: number): number {
  return Math.ceil(COST_BASE * Math.pow(currentValue / 50, COST_EXPONENT));
}

export function costForRange(from: number, to: number): number {
  let total = 0;
  for (let v = from; v < to; v++) total += costToIncrement(v);
  return total;
}
```

Sample costs per +1 (illustrative, not hardcoded — derived at runtime):
| value → value+1 | cost |
|---|---|
| 25→26 | ~2 |
| 50→51 | ~9 |
| 70→71 | ~17 |
| 85→86 | ~28 |
| 95→96 | ~40 |
| 98→99 | ~44 |

`AttributesScreen` calls `costToIncrement(current)` for the "+1" button and disables it if `xpAvailable < cost` or `current >= ATTR_MAX`.

Because onboarding seeds each attribute with the player's real current 2K rating, a player who starts at e.g. 80 Ball Handle immediately sees ~80-value costs — no artificial "grinding from 25" phase for stats that are already high in-game.

**Overall rating**: simple weighted average by category matching the 2K in-game overall weighting is out of scope for exact parity — MVP uses `overall = round(mean(all 27 attributes))`. Documented as an approximation, not a claim of matching 2K's real formula.

---

## 4. Badge Purchase Logic (stat-gated AND XP-gated)

Badges no longer auto-tier off attributes alone. Each tier is a deliberate purchase, requiring **both**:
(a) the previous tier already owned (sequential — can't skip Bronze→Gold),
(b) the attribute(s) currently meet that tier's nba2klab stat gate,
(c) `xpAvailable >= BADGE_TIER_XP_COST[nextTier]`.

Purchasing deducts XP from `profile.xpAvailable`/`xpSpent` and sets `profile.badges[badge.id] = nextTier`.

Tier costs are global (not per-badge) — flat 500/1000/2000/4000/8000 keeps the purchase UI simple and keeps the total badge economy (40 badges × up to 15,500 XP = 620,000 XP to max every badge) coherent as a long-term sink, while achievement + game XP (§7) supplies enough XP to make individual badges reachable in normal play without trivializing them.

```ts
// src/lib/badges.ts

// Highest tier the player's CURRENT attributes qualify for (stat-eligibility only,
// ignores what's actually been purchased). Same shape as v2's auto-tier function,
// repurposed as an eligibility ceiling rather than the owned tier.
export function eligibleTierForGate(attrValue: number, thresholds: [number,number,number,number,number]): number {
  let tier = 0;
  for (let i = 0; i < 5; i++) {
    if (attrValue >= thresholds[i]) tier = i + 1;
  }
  return tier;
}

export function computeEligibleTier(
  badge: BadgeDef,
  attributes: Record<string, number>,
  heightInches: number
): BadgeTier {
  if (heightInches < badge.minHeightInches || heightInches > badge.maxHeightInches) {
    return 'None';
  }
  const gateTiers = badge.gates.map(g => eligibleTierForGate(attributes[g.attrId] ?? ATTR_MIN, g.thresholds));
  const resultTier = (badge.gateLogic === 'any' || badge.gateLogic === 'single')
    ? Math.max(...gateTiers)   // best-qualifying gate wins (OR)
    : Math.min(...gateTiers);  // all gates required (AND), weakest wins
  return BADGE_TIER_ORDER[resultTier];
}

export interface PurchaseCheck {
  canPurchase: boolean;
  reason?: 'maxed' | 'stat-gate-not-met' | 'insufficient-xp';
  nextTier?: BadgeTier;
  cost?: number;
}

export function checkNextTierPurchase(
  badge: BadgeDef,
  ownedTier: BadgeTier,
  attributes: Record<string, number>,
  heightInches: number,
  xpAvailable: number
): PurchaseCheck {
  const ownedIdx = BADGE_TIER_ORDER.indexOf(ownedTier);
  if (ownedIdx >= 5) return { canPurchase: false, reason: 'maxed' };

  const nextTier = BADGE_TIER_ORDER[ownedIdx + 1];
  const eligibleTier = computeEligibleTier(badge, attributes, heightInches);
  const eligibleIdx = BADGE_TIER_ORDER.indexOf(eligibleTier);
  if (eligibleIdx < ownedIdx + 1) {
    return { canPurchase: false, reason: 'stat-gate-not-met', nextTier };
  }

  const cost = BADGE_TIER_XP_COST[nextTier as Exclude<BadgeTier,'None'>];
  if (xpAvailable < cost) {
    return { canPurchase: false, reason: 'insufficient-xp', nextTier, cost };
  }
  return { canPurchase: true, nextTier, cost };
}

// Called by the "Buy" button; the calling action (state/useAppState.ts) applies the
// XP deduction and badge-tier write, this function only validates + reports cost.
```

- Height is fixed at profile creation and stored on `PlayerProfile.heightInches`; it's read-only after creation (matches a real player's fixed height).
- `gateLogic: 'any'` (OR) covers badges like Deadeye (Mid-Range OR 3PT) and Aerial Wizard (Driving Dunk OR Standing Dunk) — real thresholds differ per attribute per the source table, so each gate carries its own `thresholds` tuple.
- `gateLogic: 'all'` (AND) covers Boxout Beast and Rebound Chaser (Off Reb AND Def Reb both required).
- Badges screen renders a "Buy Silver — 1000 XP" button per badge (or "Need 82 Ball Handle" / "Need 500 more XP" when blocked), driven directly by `checkNextTierPurchase`.

---

## 5. Reference Data — Attributes (27)

`src/data/attributes.ts` — id, label, category. Values only editable 25–99 (seeded at onboarding, then only changed via `spendXpOnAttribute`).

| Category | Attributes |
|---|---|
| Finishing (7) | Close Shot, Driving Layup, Driving Dunk, Standing Dunk, Post Hook, Post Fade, Post Control |
| Shooting (3) | Mid-Range Shot, Three-Point Shot, Free Throw |
| Playmaking (3) | Pass Accuracy, Ball Handle, Speed With Ball |
|| Defense (6) | Interior Defense, Perimeter Defense, Steal, Block, Offensive Rebound, Defensive Rebound |
|| Athleticism (6) | Speed, Agility, Strength, Vertical, Stamina, Hustle |
|| Other (2) | Draw Foul, Intangibles |

Full 27: Close Shot, Driving Layup, Driving Dunk, Standing Dunk, Post Hook, Post Fade, Post Control, Mid-Range Shot, Three-Point Shot, Free Throw, Pass Accuracy, Ball Handle, Speed With Ball, Interior Defense, Perimeter Defense, Steal, Block, Offensive Rebound, Defensive Rebound, Speed, Agility, Strength, Vertical, Stamina, Hustle, Draw Foul, Intangibles.

## 6. Reference Data — Badges (40, verified from nba2klab.com/badge-requirements, 2026-07-13)

All thresholds below are `[Bronze, Silver, Gold, HallOfFame, Legend]`. Purchase XP cost per tier is the global `BADGE_TIER_XP_COST` from §1/§4 (500/1000/2000/4000/8000), identical across all 40 badges.

### Shooting (5)
| Badge | Gate(s) | Thresholds |
|---|---|---|
| Deadeye | Mid-Range OR 3PT (any) | 73 / 85 / 92 / 95 / 99 |
| Limitless Range | 3PT | 83 / 89 / 93 / 96 / 99 |
| Mini Marksman | Mid-Range OR 3PT (any) | 71 / 82 / 94 / 97 / 99 |
| Set Shot Specialist | Mid-Range OR 3PT (any) | 65 / 78 / 89 / 93 / 98 |
| Shifty Shooter | Mid-Range OR 3PT (any) | 76 / 87 / 91 / 96 / 99 |

### Playmaking (9)
| Badge | Gate(s) | Thresholds |
|---|---|---|
| Ankle Assassin | Ball Handle | 75 / 86 / 93 / 95 / 98 |
| Bail Out | Pass Accuracy | 85 / 91 / 94 / 96 / 99 |
| Break Starter | Pass Accuracy | 65 / 75 / 87 / 93 / 98 |
| Dimer | Pass Accuracy | 55 / 71 / 82 / 92 / 98 |
| Handles for Days | Ball Handle | 71 / 81 / 90 / 94 / 97 |
| Lightning Launch | Speed With Ball | 68 / 75 / 86 / 91 / 94 |
| Strong Handle | Ball Handle OR Strength (any) | BH 60/67/73/77/80, STR 60/65/73/84/93 |
| Unpluckable | Ball Handle OR Post Control (any) | BH 70/80/92/96/99, PC 75/86/96/96/99 |
| Versatile Visionary | Pass Accuracy | 70 / 76 / 84 / 95 / 99 |

### Finishing (11)
| Badge | Gate(s) | Thresholds |
|---|---|---|
| Aerial Wizard | Driving Dunk OR Standing Dunk (any) | DD 60/70/80/89/97, SD 64/75/84/92/98 |
| Float Game | Close Shot OR Driving Layup (any) | CS 65/78/86/92/98, DL 68/78/88/95/98 |
| Hook Specialist | Close Shot OR Post Control (any) | CS 60/75/87/94/99, PC 61/65/80/90/97 |
| Layup Mixmaster | Driving Layup | 75 / 85 / 93 / 97 / 99 |
| Paint Prodigy | Close Shot | 73 / 84 / 92 / 96 / 99 |
| Physical Finisher | Strength OR Driving Layup (any) | STR 60/67/75/83/97, DL 70/80/90/96/97 |
| Post Fade Phenom | Post Control OR Mid-Range Shot (any) | PC 60/70/79/84/90, MR 61/71/80/90/94 |
| Post Powerhouse | Post Control OR Strength (any) | PC 64/75/85/93/98, STR 70/79/86/95/96 |
| Post-Up Poet | Post Control | 67 / 77 / 87 / 95 / 99 |
| Posterizer | Driving Dunk OR Vertical (any) | DD 73/87/93/96/99, VERT 65/75/80/85/90 |
| Rise Up | Standing Dunk OR Vertical (any) | SD 72/81/90/95/99, VERT 60/62/66/69/71 |

Note: nba2klab uses "Post Hook" as an attribute name; the badge page's "Post Control" references in Hook Specialist / Post Fade Phenom / Post Powerhouse / Post-Up Poet should be cross-checked against whether they mean the `Post Control` attribute specifically vs. `Post Hook`/`Post Fade` — re-verify each badge's exact attribute id against nba2klab.com/badge-requirements at data-entry time so `gates[].attrId` maps to the correct entry in `attributes.ts`.

### Defense (10)
| Badge | Gate(s) | Thresholds |
|---|---|---|
| Challenger | Perimeter Defense | 71 / 82 / 92 / 95 / 99 |
| Glove | Steal | 67 / 79 / 91 / 96 / 99 |
| High-Flying Denier | Block OR Vertical (any) | BLK 68/78/88/92/99, VERT 60/74/80/83/85 |
| Immovable Enforcer | Perimeter Defense OR Strength (any) | PD 62/72/84/89/94, STR 71/82/85/91/92 |
| Interceptor | Steal | 60 / 73 / 85 / 94 / 98 |
| Off-Ball Pest | Interior Defense OR Perimeter Defense (any) | ID 69/76/85/94/97, PD 58/68/80/87/98 |
| On-Ball Menace | Perimeter Defense OR Agility (any) | PD 74/85/91/96/99, AGI 70/76/80/84/86 |
| Paint Patroller | Interior Defense OR Block (any) | ID 60/70/77/84/89, BLK 74/84/93/97/99 |
| Pick Dodger | Perimeter Defense OR Agility (any) | PD 73/83/90/97/99, AGI 71/75/79/85/92 |
| Post Lockdown | Interior Defense OR Strength (any) | ID 74/82/88/93/99, STR 70/78/84/92/97 |

### Rebounding (2) — both gates required (AND)
| Badge | Gates | Thresholds |
|---|---|---|
| Boxout Beast | Off Reb AND Def Reb | 55 / 70 / 85 / 94 / 98 (same on both) |
| Rebound Chaser | Off Reb AND Def Reb | 60 / 80 / 92 / 96 / 99 (same on both) |

### General (3)
| Badge | Gate(s) | Thresholds |
|---|---|---|
| Brick Wall | Strength | 72 / 83 / 91 / 95 / 99 |
| Pogo Stick | Vertical | 63 / 70 / 77 / 83 / 88 |
| Slippery Off-Ball | Speed OR Agility (any) | SPD 57/73/85/92/99, AGI 57/65/77/88/96 |

Height min/max per badge (5'9"–7'4" for most; some restricted like Paint Prodigy 6'3"–7'4", Rise Up 6'6"–7'4", Boxout Beast 6'3"–7'4", Post Powerhouse 6'4"–7'4", Post-Up Poet 6'0"–7'4", Post Lockdown 6'5"–7'4", Brick Wall 6'5"–7'4", Pogo Stick 6'4"–7'4", On-Ball Menace 5'9"–6'9", Pick Dodger 5'9"–6'10", Slippery Off-Ball 5'9"–6'9", Mini Marksman 5'9"–6'3", Layup Mixmaster 5'9"–6'11", Ankle Assassin 5'9"–6'10", Glove 5'9"–7'0", Shifty Shooter 5'9"–6'11") — full min/max stored per-badge in `badges.ts`, transcribed directly from nba2klab.com/badge-requirements.

---

## 7. Achievements (with rebalanced XP rewards, ~5-10x v2)

`src/data/achievements.ts`. Bonuses are flat, added after multiplier, and each achievement fires once unless marked repeatable. Values increased so that achievements meaningfully offset badge purchase costs (§4: 500-8000 XP per tier) instead of being rounding error against them.

| Achievement | Condition | XP Reward (v2 → v3) | Repeatable |
|---|---|---|---|
| First Bucket | pts ≥ 1 in first logged game | 10 → 75 | No |
| 20-Point Game | pts ≥ 20 | 15 → 100 | Yes |
| 30-Point Game | pts ≥ 30 | 30 → 200 | Yes |
| 50-Burger | pts ≥ 50 | 100 → 750 | Yes |
| Dimer's Day | ast ≥ 10 | 20 → 150 | Yes |
| Elite Playmaker | ast ≥ 15 | 40 → 300 | Yes |
| Swipe Master | stl ≥ 5 | 25 → 200 | Yes |
| Rim Protector | blk ≥ 5 | 25 → 200 | Yes |
| Glass Cleaner | reb ≥ 15 | 20 → 150 | Yes |
| Double-Double | 2 of 5 stat cats ≥ 10 | 20 → 150 | Yes |
| Triple-Double | 3 of 5 stat cats ≥ 10 | 60 → 400 | Yes |
| Perfect Night | fga ≥ 8 and fgPct === 1.0 | 30 → 200 | Yes |
| Sharpshooter | tpm ≥ 6 | 30 → 200 | Yes |
| Win Streak x3 | currentWinStreak === 3 (fires once per streak) | 40 → 300 | Yes (per new streak) |
| Win Streak x5 | currentWinStreak === 5 | 75 → 500 | Yes (per new streak) |
| 10 Games Logged | career.gamesPlayed === 10 | 50 → 400 | No |
| 25 Games Logged | career.gamesPlayed === 25 | 100 → 800 | No |
| 50 Games Logged | career.gamesPlayed === 50 | 200 → 1500 | No |
| First Badge Earned | any badge transitions None → Bronze (via purchase) | 20 → 150 | No |
| First Gold Badge | any badge reaches Gold (via purchase) | 40 → 300 | Yes (per badge) |
| First Hall of Fame Badge | any badge reaches HallOfFame (via purchase) | 75 → 600 | Yes (per badge) |
| First Legend Badge | any badge reaches Legend (via purchase) | 150 → 1200 | Yes (per badge) |
| Badge Collector | career.badgesAtGoldPlus === 10 | 100 → 800 | No |
| Badge Legend | career.badgesAtGoldPlus === 40 (all badges Gold+) | 500 → 4000 | No |
| 90 Overall | profile.overall crosses 90 | 150 → 1200 | No |
| 99 Overall | profile.overall crosses 99 | 500 → 4000 | No |

`AchievementDef.check(game, career)` runs against every newly-logged game; unlocked ids are pushed to `profile.achievementsUnlocked` and their `xpReward` summed into that game's `xpEarned` via the `achievementBonus` param of `computeGameXP`. Badge-triggered achievements (First Badge Earned / First Gold / First HoF / First Legend) are instead evaluated inside `purchaseBadgeTier()` since they fire on a purchase action, not a game log — their XP is added directly to `xpAvailable`/`xpTotal`, not tied to a `GameLog`.

---

## 8. Onboarding Flow (new save creation)

Replaces the old single-field "create profile" form. A multi-step wizard, shown whenever the user starts a new save (first launch, or "New Save" from the profile switcher).

**Step 1 — Identity**: name (text), age (number), position (select: PG/SG/SF/PF/C), height (two number inputs: feet 5-7, inches 0-11 → combined into `heightInches`).

**Step 2 — Starting Attributes**: one screen (or a few sub-tabbed sections matching the 5 attribute categories from §5) with 27 number inputs/sliders, each constrained 25-99, pre-filled at 25 (not left blank) so an inattentive user still submits a valid profile. Label text should make clear these are the player's **current in-game ratings** at the moment Player Progression is switched off, not aspirational targets — this is what makes downstream upgrade costs (§3) and badge eligibility (§4) correct.

**Step 3 — Review & Create**: summary of entered identity + attribute grid, "Create Save" button.

On submit, `createProfile(input: OnboardingInput)`:
1. Generates a new `id` (uuid).
2. Builds `PlayerProfile` with `attributes` set directly from `input.startingAttributes` (no default-to-25 pass — the seed values are final).
3. Builds empty `games: []`, zeroed `career`.
4. Writes the new `AppState` into `ProfilesStore.profiles[id]`, sets `activeProfileId = id`, persists.
5. Navigates to Dashboard for the new save.

```ts
// src/lib/newProfile.ts
export function createProfile(input: OnboardingInput): AppState {
  const id = uuid();
  const heightInches = input.heightFeet * 12 + input.heightInchesPart;
  const profile: PlayerProfile = {
    id, name: input.name, age: input.age, position: input.position,
    heightFeet: input.heightFeet, heightInchesPart: input.heightInchesPart, heightInches,
    attributes: { ...input.startingAttributes },   // seeded, not ATTR_MIN
    xpTotal: 0, xpSpent: 0, xpAvailable: 0,
    level: 1, multiplier: 1.0,
    badges: Object.fromEntries(BADGE_DEFS.map(b => [b.id, 'None'])),
    achievementsUnlocked: [],
    createdAt: new Date().toISOString(),
  };
  return { profile, games: [], career: emptyCareerStats() };
}
```

---

## 9. Multiple Profiles / Saves

`localStorage` key `nba2k26-tracker:v3` holds one JSON blob shaped as `ProfilesStore` (§1). All reads/writes go through `lib/storage.ts`.

```ts
// src/lib/storage.ts
const STORAGE_KEY = 'nba2k26-tracker:v3';

export function loadStore(): ProfilesStore {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { schemaVersion: 1, activeProfileId: null, profiles: {} };
  return JSON.parse(raw) as ProfilesStore;
}

export function saveStore(store: ProfilesStore): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}
```

- `state/useAppState.ts` (§10) holds the full `ProfilesStore` in memory, derives `activeState = store.profiles[store.activeProfileId]` for the currently-rendered screens, and persists the whole store to `storage.ts` after every mutation.
- **Profile switcher**: a dropdown in the top nav bar (`ProfileSwitcher.tsx`, in `layout/`) listing all saves by `name` (+ position/overall as a subtitle), with "Switch" on click and a "+ New Save" entry that launches the onboarding wizard (§8). Switching just updates `activeProfileId` and re-renders — no data is copied or merged between saves.
- Deleting a save (optional, low-priority) would remove its key from `profiles` and, if it was active, fall back to `activeProfileId = null` → show onboarding. Not required for MVP but the data shape supports it trivially (`delete store.profiles[id]`).
- If `activeProfileId` is `null` or points at a missing profile (e.g. first-ever launch), `App.tsx` renders the Onboarding flow instead of the 5-tab nav.

---

## 10. State Management & the React 18 `createRoot` Pitfall

**Pitfall (from v1 build)**: `logGame` previously did `setState(prev => { const result = computeStuff(prev); return { ...prev, ...result }; })` and then tried to use `result` outside the updater for things like returning newly-unlocked achievements to the UI. Under React 18 `createRoot`, state updaters can be deferred/batched, so any value the caller expected the updater to "return" via a closure variable read immediately after `setState()` is `null`/stale — the updater hasn't necessarily run yet by the time the next line executes.

**Fix applied throughout `state/useAppState.ts`**: never rely on a value computed *inside* a `setState` updater being readable *outside* it. All actions that need to report a result (new XP total, unlocked achievements, badge purchase success) **compute the new state first, as a plain synchronous function call, then call `setState` with the already-computed value**, and return the result directly from the action function — not from inside the updater.

```ts
// src/state/useAppState.ts (pattern, not full implementation)

function logGame(stats: GameStats): { xpEarned: number; unlocked: AchievementDef[] } {
  const current = store.profiles[store.activeProfileId!];

  // 1. Compute everything OUTSIDE setState — plain function calls on `current`.
  const { unlocked, bonusXp } = evaluateAchievements(stats, current.career, current.profile.achievementsUnlocked);
  const xpEarned = computeGameXP(stats, current.profile.multiplier, bonusXp);
  const nextProfile = applyXpGain(current.profile, xpEarned, unlocked.map(a => a.id));
  const nextCareer = applyGameToCareer(current.career, stats);
  const nextGames = [...current.games, buildGameLog(stats, xpEarned, current.profile.multiplier, unlocked)];
  const nextState: AppState = { profile: nextProfile, games: nextGames, career: nextCareer };

  // 2. setState just writes the already-computed value — no logic inside the updater.
  setStore(prev => ({ ...prev, profiles: { ...prev.profiles, [current.profile.id]: nextState } }));
  saveStore({ ...store, profiles: { ...store.profiles, [current.profile.id]: nextState } });

  // 3. Return directly from the action — never from inside the updater.
  return { xpEarned, unlocked };
}
```

The same pattern applies to `spendXpOnAttribute`, `purchaseBadgeTier`, and `createProfile`: compute the full next value first (pure function, no React involved), call `setState`/`saveStore` with that finished value, then return whatever the caller needs directly. This makes every action's return value synchronous and correct regardless of React's batching behavior.

`useAppState.ts` exposes: `activeState: AppState | null`, `activeProfileList: {id, name, position, overall}[]`, and actions `createProfile(input)`, `switchProfile(id)`, `logGame(stats)`, `spendXpOnAttribute(attrId)`, `purchaseBadgeTier(badgeId)`, `setMultiplier(n)`.

---

## 11. File Tree (concrete, with responsibilities)

```
src/
  main.tsx                       — Vite entry, mounts <App/>
  App.tsx                        — top-level layout; renders Onboarding if no active profile, else NavTabs + ProfileSwitcher + active screen

  types/
    profile.ts                   — PlayerProfile, AppState
    store.ts                     — ProfilesStore, OnboardingInput
    game.ts                      — GameStats, GameLog, CareerStats
    badges.ts                    — BadgeDef, BadgeGate, BadgeTier, BADGE_TIER_ORDER, BADGE_TIER_XP_COST
    achievements.ts              — AchievementDef

  data/
    attributes.ts                — ATTRIBUTE_DEFS: AttributeDef[] (27 entries)
    badges.ts                    — BADGE_DEFS: BadgeDef[] (40 entries, real nba2klab thresholds)
    achievements.ts              — ACHIEVEMENT_DEFS: AchievementDef[] (25 entries, table in §7)

  lib/
    xp.ts                        — computeBaseXP, computeGameXP, levelForXP
    attributes.ts                — costToIncrement, costForRange, computeOverall
    badges.ts                    — eligibleTierForGate, computeEligibleTier, checkNextTierPurchase
    achievements.ts              — evaluateAchievements(game, career, alreadyUnlocked) -> {unlocked: AchievementDef[], bonusXp: number}
    storage.ts                   — loadStore()/saveStore() thin localStorage JSON wrapper over ProfilesStore, schemaVersion key for future migration
    newProfile.ts                — createProfile(input: OnboardingInput) -> AppState (attributes seeded from input, not ATTR_MIN)

  state/
    useAppState.ts                — holds ProfilesStore in memory; exposes activeState + actions: createProfile, switchProfile, logGame, spendXpOnAttribute, purchaseBadgeTier, setMultiplier; all actions compute-then-setState per §10, never compute inside the updater; persists full store to storage.ts on every mutation

  components/
    layout/
      NavTabs.tsx                 — 5-tab nav (Dashboard/Log Game/Attributes/Badges/Achievements)
      ProfileSwitcher.tsx         — dropdown: list of saves + "New Save", switches activeProfileId or opens onboarding
      ScreenContainer.tsx         — shared page padding/heading wrapper

    onboarding/
      OnboardingWizard.tsx        — step state machine (Identity -> Attributes -> Review), calls useAppState().createProfile on finish
      IdentityStep.tsx            — name/age/position/height inputs
      StartingAttributesStep.tsx  — 27 inputs grouped by AttributeCategory, reuses AttributeCategorySection layout
      ReviewStep.tsx              — read-only summary + Create Save button

    dashboard/
      DashboardScreen.tsx         — composes the widgets below
      OverallCard.tsx             — overall, level, xpAvailable
      MultiplierControl.tsx       — numeric input bound to profile.multiplier
      BadgeTierSummary.tsx        — count of owned badges per tier (bar/pill row)
      SeasonAverages.tsx          — computed from games[] (pts/reb/ast/etc per game)
      RecentGamesList.tsx         — last 5 GameLog entries, xpEarned shown

    log-game/
      LogGameScreen.tsx           — form state + submit handler calling useAppState().logGame
      BoxScoreForm.tsx            — controlled inputs for GameStats fields
      XPPreview.tsx               — live computeGameXP() preview as form fields change, before submit
      AchievementPreview.tsx      — live list of which achievements this game-so-far would unlock

    attributes/
      AttributesScreen.tsx        — groups AttributeRow by AttributeCategory
      AttributeCategorySection.tsx
      AttributeRow.tsx            — label, current value, +1 button showing costToIncrement, disabled state

    badges/
      BadgesScreen.tsx            — groups BadgeCard by BadgeCategory
      BadgeCategorySection.tsx
      BadgeCard.tsx                — badge name, owned tier via TierBadgeIcon, "Buy Silver — 1000 XP" button wired to checkNextTierPurchase + purchaseBadgeTier, or blocked-reason text (stat gate / insufficient XP)

    achievements/
      AchievementsScreen.tsx      — splits ACHIEVEMENT_DEFS into unlocked vs locked, shows xpReward on each

    shared/
      TierBadgeIcon.tsx            — color-coded pill for BadgeTier (used in BadgeCard + BadgeTierSummary)
      StatInput.tsx                — labeled number input used across BoxScoreForm/AttributeRow/StartingAttributesStep

index.html
tailwind.config.ts
vite.config.ts
tsconfig.json
```

Notes on structure:
- `data/*.ts` are pure static tables — no logic. `lib/*.ts` are pure functions (all unit-testable without React, and all follow the compute-first pattern from §10). `state/useAppState.ts` is the only place mutating and persisting `ProfilesStore`. Screens/components are presentation-only, reading from `useAppState()` and calling its actions.
- No router library needed — Onboarding is a conditional full-screen replacement for the 5 tabs; once a profile is active, `App.tsx` holds `activeTab` state and conditionally renders one Screen, same as v2.

---

## 12. Screens — Component Breakdown

0. **Onboarding** (`OnboardingWizard`) — shown when no active profile exists, or via "New Save"
   - `IdentityStep` — name, age, position, height (ft/in)
   - `StartingAttributesStep` — all 27 current attribute values, grouped by category
   - `ReviewStep` — summary + Create Save

1. **Dashboard** (`DashboardScreen`)
   - `OverallCard` — overall rating, level, xpAvailable, xpTotal
   - `MultiplierControl` — edit `profile.multiplier`
   - `BadgeTierSummary` — owned badge counts by tier across all 40
   - `SeasonAverages` — ppg/rpg/apg/spg/bpg computed from `games[]`
   - `RecentGamesList` — last 5 games with date, key stats, xpEarned
   - `ProfileSwitcher` lives in the nav bar above this screen, not inside it, but is visible on every screen

2. **Log Game** (`LogGameScreen`)
   - `BoxScoreForm` — pts/reb/ast/stl/blk/tov/fgm/fga/tpm/tpa/ftm/fta/won inputs
   - `XPPreview` — recomputes `computeGameXP` live as the user types
   - `AchievementPreview` — recomputes `evaluateAchievements` live, shows XP-to-unlock preview
   - On submit: `useAppState().logGame(stats)` → appends `GameLog`, updates `career`, persists (badges are NOT auto-updated here — see §4, they require a separate purchase action)

3. **Attributes** (`AttributesScreen`)
   - `AttributeCategorySection` × 5 (Finishing/Shooting/Playmaking/Defense/Athleticism)
   - `AttributeRow` × 27 — current value (seeded at onboarding, then grown via purchase), +1 button with live cost, disabled when unaffordable or at cap

4. **Badges** (`BadgesScreen`)
   - `BadgeCategorySection` × 6 (Shooting/Playmaking/Finishing/Defense/Rebounding/General)
   - `BadgeCard` × 40 — owned tier via `TierBadgeIcon`, next-tier stat gate + XP cost, "Buy" button (enabled only when both conditions in §4 are met), blocked-reason text otherwise

5. **Achievements** (`AchievementsScreen`)
   - Two sections: Unlocked (with date/game reference if tracked) and Locked (with rebalanced xpReward shown, description as hint)

---

## 13. Build Steps (for the coding agent, concrete)

1. Scaffold Vite React TS + Tailwind.
2. Write `types/*.ts`, including `store.ts` (ProfilesStore, OnboardingInput) and the `id`/`age`/`heightFeet`/`heightInchesPart` additions to `PlayerProfile`.
3. Write `data/attributes.ts`, `data/badges.ts`, `data/achievements.ts` — transcribe exact thresholds from §5/§6 and rebalanced XP from §7 (re-verify Post Control vs Post Hook attribute mapping per the note in §6 during transcription).
4. Write `lib/xp.ts`, `lib/attributes.ts`, `lib/badges.ts` (eligibility + purchase-check functions per §4), `lib/achievements.ts`, `lib/storage.ts` (ProfilesStore-shaped), `lib/newProfile.ts` (`createProfile(input)` seeding attributes from onboarding input) — all pure, no React.
5. Write `state/useAppState.ts` wiring lib functions to the persisted `ProfilesStore`, strictly following the compute-outside-setState pattern in §10 for every action that returns a value.
6. Build `OnboardingWizard` and its 3 steps (§12.0), gated on `activeState === null`.
7. Build `ProfileSwitcher` in the nav layout.
8. Build the 5 main screens per §12.1-12.5, using `components/shared/*` for reused bits. `BadgeCard` in particular must call `checkNextTierPurchase` (not the old auto-tier function) to decide button state.
9. `npm run build` + `npm run dev` manual verification:
   - Fresh load with empty `localStorage` → Onboarding renders (not Dashboard).
   - Complete onboarding with a mix of low/high starting attributes → confirm Dashboard shows correct overall/attributes immediately (no 25-default flash).
   - Log a game with a triple-double-worthy line → confirm XP total and achievement unlock use the rebalanced §7 values, and that the UI updates immediately (validates the §10 fix — no null/stale result from `logGame`).
   - Spend XP on an attribute close to a badge's stat gate until the gate clears → confirm the badge's "Buy" button enables only once both the stat gate AND the XP cost are satisfied, and stays sequential (can't buy Gold while still None/Bronze).
   - Create a second save via "New Save" → confirm it starts independent (different attributes/XP/games) and switching back to save 1 restores its exact prior state.
   - Reload the page → confirm both saves persist and the previously-active one reloads as active.

## Notes (carried over)
- Photo-OCR box-score capture = v2/v3 stretch goal (manual entry MVP, unchanged).
- Multiplier must be easily adjustable so the user can speed up slow progression.
- No in-game auto-progression: handled by disabling MyNBA Player Progression setting (game-side). App is manual-only.
- Height is fixed at onboarding; there's no in-app editor for it post-creation (matches a real player's fixed physical height).
- Badge tiers, once purchased, are never auto-downgraded even if an attribute is hypothetically lowered (there's no UI path to lower an attribute anyway — attributes only ever increase via `spendXpOnAttribute`).
