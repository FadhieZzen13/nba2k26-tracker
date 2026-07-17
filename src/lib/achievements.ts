import type { GameLog, CareerStats } from '../types/game';
import { ACHIEVEMENT_DEFS, type AchievementDefExt } from '../data/achievements';

// Evaluate game-triggered achievements against a freshly-built GameLog and the
// post-game CareerStats snapshot. Returns the newly-unlocked defs and summed bonus XP.
// Badge/overall achievements are evaluated elsewhere (purchaseBadgeTier / spendXpOnAttribute).
export function evaluateAchievements(
  game: GameLog,
  career: CareerStats,
  alreadyUnlocked: string[]
): { unlocked: AchievementDefExt[]; bonusXp: number } {
  const unlocked: AchievementDefExt[] = [];
  let bonusXp = 0;

  for (const def of ACHIEVEMENT_DEFS) {
    if (def.trigger !== 'game') continue;
    if (!def.repeatable && alreadyUnlocked.includes(def.id)) continue;
    // For repeatable achievements that were already unlocked, they can still fire again
    // (per-game), so we don't gate them on alreadyUnlocked.
    if (def.check(game, career)) {
      unlocked.push(def);
      bonusXp += def.xpReward;
    }
  }

  return { unlocked, bonusXp };
}
