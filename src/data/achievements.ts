import type { AchievementDef } from '../types/achievements';
import type { GameLog } from '../types/game';

export type AchievementTrigger = 'game' | 'badge' | 'overall';

export interface AchievementDefExt extends AchievementDef {
  trigger: AchievementTrigger;
}

function statDoubleCount(s: GameLog['stats']): number {
  return [s.pts >= 10, s.reb >= 10, s.ast >= 10, s.stl >= 10, s.blk >= 10].filter(Boolean).length;
}

// All 26 achievements from §7. Game-triggered ones use `check(game, career)`.
// badge/overall achievements are evaluated inside purchaseBadgeTier / spendXpOnAttribute
// (their `check` is a non-firing placeholder for the data table).
export const ACHIEVEMENT_DEFS: AchievementDefExt[] = [
  // ---- Game achievements ----
  {
    id: 'firstBucket', name: 'First Bucket', trigger: 'game', repeatable: false,
    description: 'Score at least 1 point in your first logged game', xpReward: 75,
    check: (g, c) => g.stats.pts >= 1 && c.gamesPlayed === 1,
  },
  {
    id: 'points20', name: '20-Point Game', trigger: 'game', repeatable: true,
    description: 'Score 20+ points in a game', xpReward: 100,
    check: (g) => g.stats.pts >= 20,
  },
  {
    id: 'points30', name: '30-Point Game', trigger: 'game', repeatable: true,
    description: 'Score 30+ points in a game', xpReward: 200,
    check: (g) => g.stats.pts >= 30,
  },
  {
    id: 'points50', name: '50-Burger', trigger: 'game', repeatable: true,
    description: 'Score 50+ points in a game', xpReward: 750,
    check: (g) => g.stats.pts >= 50,
  },
  {
    id: 'dimerDay', name: "Dimer's Day", trigger: 'game', repeatable: true,
    description: 'Record 10+ assists in a game', xpReward: 150,
    check: (g) => g.stats.ast >= 10,
  },
  {
    id: 'elitePlaymaker', name: 'Elite Playmaker', trigger: 'game', repeatable: true,
    description: 'Record 15+ assists in a game', xpReward: 300,
    check: (g) => g.stats.ast >= 15,
  },
  {
    id: 'swipeMaster', name: 'Swipe Master', trigger: 'game', repeatable: true,
    description: 'Record 5+ steals in a game', xpReward: 200,
    check: (g) => g.stats.stl >= 5,
  },
  {
    id: 'rimProtector', name: 'Rim Protector', trigger: 'game', repeatable: true,
    description: 'Record 5+ blocks in a game', xpReward: 200,
    check: (g) => g.stats.blk >= 5,
  },
  {
    id: 'glassCleaner', name: 'Glass Cleaner', trigger: 'game', repeatable: true,
    description: 'Record 15+ rebounds in a game', xpReward: 150,
    check: (g) => g.stats.reb >= 15,
  },
  {
    id: 'doubleDouble', name: 'Double-Double', trigger: 'game', repeatable: true,
    description: 'Reach 10+ in two of five stat categories', xpReward: 150,
    check: (g) => statDoubleCount(g.stats) >= 2,
  },
  {
    id: 'tripleDouble', name: 'Triple-Double', trigger: 'game', repeatable: true,
    description: 'Reach 10+ in three of five stat categories', xpReward: 400,
    check: (g) => statDoubleCount(g.stats) >= 3,
  },
  {
    id: 'perfectNight', name: 'Perfect Night', trigger: 'game', repeatable: true,
    description: 'Shoot 100% from the field on 8+ attempts', xpReward: 200,
    check: (g) => g.stats.fga >= 8 && g.stats.fgm === g.stats.fga,
  },
  {
    id: 'sharpshooter', name: 'Sharpshooter', trigger: 'game', repeatable: true,
    description: 'Hit 6+ three-pointers in a game', xpReward: 200,
    check: (g) => g.stats.tpm >= 6,
  },
  {
    id: 'winStreak3', name: 'Win Streak x3', trigger: 'game', repeatable: true,
    description: 'Reach a 3-game win streak', xpReward: 300,
    check: (_g, c) => c.currentWinStreak === 3,
  },
  {
    id: 'winStreak5', name: 'Win Streak x5', trigger: 'game', repeatable: true,
    description: 'Reach a 5-game win streak', xpReward: 500,
    check: (_g, c) => c.currentWinStreak === 5,
  },
  {
    id: 'games10', name: '10 Games Logged', trigger: 'game', repeatable: false,
    description: 'Log your 10th career game', xpReward: 400,
    check: (_g, c) => c.gamesPlayed === 10,
  },
  {
    id: 'games25', name: '25 Games Logged', trigger: 'game', repeatable: false,
    description: 'Log your 25th career game', xpReward: 800,
    check: (_g, c) => c.gamesPlayed === 25,
  },
  {
    id: 'games50', name: '50 Games Logged', trigger: 'game', repeatable: false,
    description: 'Log your 50th career game', xpReward: 1500,
    check: (_g, c) => c.gamesPlayed === 50,
  },

  // ---- Badge-purchase achievements ----
  {
    id: 'firstBadge', name: 'First Badge Earned', trigger: 'badge', repeatable: false,
    description: 'Purchase your first badge tier (any badge to Bronze+)', xpReward: 150,
    check: () => false,
  },
  {
    id: 'firstGold', name: 'First Gold Badge', trigger: 'badge', repeatable: true,
    description: 'Reach Gold on any badge', xpReward: 300,
    check: () => false,
  },
  {
    id: 'firstHof', name: 'First Hall of Fame Badge', trigger: 'badge', repeatable: true,
    description: 'Reach Hall of Fame on any badge', xpReward: 600,
    check: () => false,
  },
  {
    id: 'firstLegend', name: 'First Legend Badge', trigger: 'badge', repeatable: true,
    description: 'Reach Legend on any badge', xpReward: 1200,
    check: () => false,
  },
  {
    id: 'badgeCollector', name: 'Badge Collector', trigger: 'badge', repeatable: false,
    description: 'Have 10 badges at Gold or higher', xpReward: 800,
    check: () => false,
  },
  {
    id: 'badgeLegend', name: 'Badge Legend', trigger: 'badge', repeatable: false,
    description: 'Have all 40 badges at Gold or higher', xpReward: 4000,
    check: () => false,
  },

  // ---- Overall-crossing achievements ----
  {
    id: 'overall90', name: '90 Overall', trigger: 'overall', repeatable: false,
    description: 'Reach an overall rating of 90', xpReward: 1200,
    check: () => false,
  },
  {
    id: 'overall99', name: '99 Overall', trigger: 'overall', repeatable: false,
    description: 'Reach an overall rating of 99', xpReward: 4000,
    check: () => false,
  },
];

export function getAchievementById(id: string): AchievementDefExt | undefined {
  return ACHIEVEMENT_DEFS.find((a) => a.id === id);
}
