import type { GameLog, CareerStats } from './game';

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  xpReward: number;
  // evaluated against a single GameLog + running CareerStats snapshot after that game
  check: (game: GameLog, career: CareerStats) => boolean;
  repeatable: boolean; // can it fire again on a later game (e.g. "Win Streak x3")
}
