export interface GameStats {
  pts: number; reb: number; ast: number; stl: number; blk: number; tov: number;
  fgm: number; fga: number; tpm: number; tpa: number; ftm: number; fta: number;
  won: boolean;
}

export interface GameLog {
  id: string;           // uuid
  date: string;          // ISO date
  season: string;        // user-entered label, e.g. "2025-26" — groups games for season averages
  opponent: string;      // NBA team played against, e.g. "Boston Celtics"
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
