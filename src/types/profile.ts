import type { BadgeTier } from './badges';
import type { GameLog, CareerStats } from './game';
import type { AwardEntry } from './awards';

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
  currentSeason: string;   // last-used season label, pre-fills Log Game form
  currentTeam: string;     // NBA team the player is currently on, user-editable (trades, free agency)
}

export interface AppState {
  profile: PlayerProfile;
  games: GameLog[];
  career: CareerStats;
  awards: AwardEntry[];
}
