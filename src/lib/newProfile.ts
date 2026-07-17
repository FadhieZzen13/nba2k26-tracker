import type { OnboardingInput } from '../types/store';
import type { AppState, PlayerProfile } from '../types/profile';
import type { CareerStats, GameStats } from '../types/game';
import { BADGE_DEFS } from '../data/badges';

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function defaultSeasonLabel(): string {
  const now = new Date();
  const startYear = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1; // NBA season starts ~Oct
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

export function emptyCareerStats(): CareerStats {
  const zeroStats: GameStats = {
    pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0,
    fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0,
    won: false,
  };
  return {
    gamesPlayed: 0,
    wins: 0,
    currentWinStreak: 0,
    totals: zeroStats,
    badgesAtGoldPlus: 0,
  };
}

export function createProfile(input: OnboardingInput): AppState {
  const id = uuid();
  const heightInches = input.heightFeet * 12 + input.heightInchesPart;
  const profile: PlayerProfile = {
    id,
    name: input.name,
    age: input.age,
    position: input.position,
    heightFeet: input.heightFeet,
    heightInchesPart: input.heightInchesPart,
    heightInches,
    attributes: { ...input.startingAttributes },   // seeded, not ATTR_MIN
    xpTotal: 0,
    xpSpent: 0,
    xpAvailable: 0,
    level: 1,
    multiplier: 1.0,
    badges: Object.fromEntries(BADGE_DEFS.map((b) => [b.id, 'None'])),
    achievementsUnlocked: [],
    createdAt: new Date().toISOString(),
    currentSeason: defaultSeasonLabel(),
    currentTeam: input.currentTeam,
  };
  return { profile, games: [], career: emptyCareerStats(), awards: [] };
}

export { uuid };
