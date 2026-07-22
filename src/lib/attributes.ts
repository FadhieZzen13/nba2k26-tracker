import type { PlayerProfile } from '../types/profile';
import type { Position } from '../types/player';
import { ATTR_MIN, ATTR_MAX } from '../types/player';
import { POSITION_ATTRIBUTE_WEIGHTS, BASE_WEIGHT } from '../data/positionWeights';
import { levelForXP } from './xp';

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

// Overall = position-weighted mean of attributes when a position is supplied, otherwise
// the plain mean. Weights are relative and normalized at compute time so Overall stays in
// the 25–99 range (a maxed sheet is always 99, a min sheet is always 25). Documented
// approximation, not 2K's real formula.
export function computeOverall(attributes: Record<string, number>, position?: string): number {
  const entries = Object.entries(attributes);
  if (entries.length === 0) return ATTR_MIN;

  const weightMap = position ? POSITION_ATTRIBUTE_WEIGHTS[position as Position] : undefined;
  if (!weightMap) {
    const mean = entries.reduce((a, [, v]) => a + v, 0) / entries.length;
    return Math.round(mean);
  }

  let weightedSum = 0;
  let weightSum = 0;
  for (const [id, value] of entries) {
    const w = weightMap[id] ?? BASE_WEIGHT;
    weightedSum += w * value;
    weightSum += w;
  }
  if (weightSum === 0) return ATTR_MIN;
  return Math.round(weightedSum / weightSum);
}

export function canIncrement(currentValue: number, xpAvailable: number): boolean {
  return currentValue < ATTR_MAX && xpAvailable >= costToIncrement(currentValue);
}

// Returns the next profile after spending XP to +1 an attribute. Caller persists + setStates.
export function applyAttributeIncrement(profile: PlayerProfile, attrId: string): {
  profile: PlayerProfile;
  cost: number;
  newValue: number;
  changed: boolean;
} {
  const current = profile.attributes[attrId] ?? ATTR_MIN;
  if (current >= ATTR_MAX) {
    return { profile, cost: 0, newValue: current, changed: false };
  }
  const cost = costToIncrement(current);
  const newValue = current + 1;
  const nextAttributes = { ...profile.attributes, [attrId]: newValue };
  const nextProfile: PlayerProfile = {
    ...profile,
    attributes: nextAttributes,
    xpSpent: profile.xpSpent + cost,
    xpAvailable: profile.xpAvailable - cost,
    level: levelForXP(profile.xpTotal),
  };
  return { profile: nextProfile, cost, newValue, changed: true };
}
