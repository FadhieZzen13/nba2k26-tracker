import type { BadgeDef, BadgeTier } from '../types/badges';
import { BADGE_TIER_ORDER, BADGE_TIER_XP_COST } from '../types/badges';
import { ATTR_MIN } from '../types/player';

// Highest tier the player's CURRENT attributes qualify for (stat-eligibility only).
export function eligibleTierForGate(attrValue: number, thresholds: [number, number, number, number, number]): number {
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
  const gateTiers = badge.gates.map((g) => eligibleTierForGate(attributes[g.attrId] ?? ATTR_MIN, g.thresholds));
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

  const cost = BADGE_TIER_XP_COST[nextTier as Exclude<BadgeTier, 'None'>];
  if (xpAvailable < cost) {
    return { canPurchase: false, reason: 'insufficient-xp', nextTier, cost };
  }
  return { canPurchase: true, nextTier, cost };
}
