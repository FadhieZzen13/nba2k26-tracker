import type { GameStats } from '../types/game';

export function computeBaseXP(s: GameStats): number {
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

// Level derivation (cosmetic, not spendable)
export function levelForXP(xpTotal: number): number {
  return 1 + Math.floor(Math.sqrt(xpTotal / 100)); // level N needs (N-1)^2 * 100 xp
}
