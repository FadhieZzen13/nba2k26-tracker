export type BadgeCategory =
  | 'Shooting' | 'Playmaking' | 'Finishing' | 'Defense' | 'Rebounding' | 'General';

export type BadgeTier = 'None' | 'Bronze' | 'Silver' | 'Gold' | 'HallOfFame' | 'Legend';
export const BADGE_TIER_ORDER: BadgeTier[] = ['None', 'Bronze', 'Silver', 'Gold', 'HallOfFame', 'Legend'];

// One gated attribute and its 5 tier thresholds (Bronze..Legend)
export interface BadgeGate {
  attrId: string;
  thresholds: [number, number, number, number, number];
}

export interface BadgeDef {
  id: string;
  name: string;
  description: string;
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
