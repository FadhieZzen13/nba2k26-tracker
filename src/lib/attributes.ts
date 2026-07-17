import type { PlayerProfile } from '../types/profile';
import { ATTR_MIN, ATTR_MAX } from '../types/player';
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

// Overall = round(mean of all attributes). Documented approximation, not 2K's real formula.
export function computeOverall(attributes: Record<string, number>): number {
  const values = Object.values(attributes);
  if (values.length === 0) return ATTR_MIN;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.round(mean);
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
