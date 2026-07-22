import type { Position } from '../types/player';
import type { AttributeDef } from '../types/player';
import { ATTRIBUTE_DEFS } from './attributes';

// Baseline importance applied to any attribute not explicitly listed for a position,
// so every attribute always contributes something to the Overall.
export const BASE_WEIGHT = 1;

// Per-attribute weights for each position. Scale is relative (1 = baseline importance);
// values do NOT need to sum to anything — computeOverall normalizes by sum of weights.
// Higher = matters more at that position, lower = mostly irrelevant.
//
// The 27 attribute ids (see src/data/attributes.ts):
//  Finishing: closeShot, drivingLayup, drivingDunk, standingDunk, postHook, postFade, postControl
//  Shooting:  midRange, threePoint, freeThrow
//  Playmaking: passAccuracy, ballHandle, speedWithBall
//  Defense:   interiorDefense, perimeterDefense, steal, block, offensiveRebound, defensiveRebound
//  Athleticism: speed, agility, strength, vertical, stamina, hustle, drawFoul, intangibles
type WeightMap = Partial<Record<string, number>>;

// PG: floor general — playmaking + perimeter shooting + speed
const PG_WEIGHTS: WeightMap = {
  passAccuracy: 3,
  ballHandle: 3,
  speedWithBall: 2.6,
  threePoint: 2.4,
  midRange: 2,
  perimeterDefense: 2,
  steal: 1.8,
  speed: 2.4,
  agility: 2.4,
  freeThrow: 1.4,
  drivingLayup: 1.8,
  drivingDunk: 1.2,
  closeShot: 1.2,
  hustle: 1.4,
  drawFoul: 1.4,
  // big-man skills are mostly irrelevant for a PG
  standingDunk: 0.4,
  postHook: 0.3,
  postFade: 0.5,
  postControl: 0.5,
  block: 0.3,
  interiorDefense: 0.4,
  offensiveRebound: 0.4,
  defensiveRebound: 0.5,
  strength: 0.8,
  vertical: 1,
  stamina: 1.4,
  intangibles: 1,
};

// SG: shooting guard — perimeter scoring + some playmaking
const SG_WEIGHTS: WeightMap = {
  threePoint: 3,
  midRange: 2.6,
  ballHandle: 2,
  speedWithBall: 1.8,
  passAccuracy: 1.6,
  perimeterDefense: 2,
  steal: 1.6,
  speed: 2.2,
  agility: 2.2,
  freeThrow: 1.6,
  drivingLayup: 2,
  drivingDunk: 1.6,
  closeShot: 1.4,
  drawFoul: 1.4,
  hustle: 1.4,
  vertical: 1.2,
  stamina: 1.4,
  standingDunk: 0.5,
  postHook: 0.4,
  postFade: 0.6,
  postControl: 0.6,
  block: 0.4,
  interiorDefense: 0.5,
  offensiveRebound: 0.5,
  defensiveRebound: 0.6,
  strength: 0.8,
  intangibles: 1,
};

// SF: small forward — balanced wing, scoring + defense
const SF_WEIGHTS: WeightMap = {
  threePoint: 2.4,
  midRange: 2.2,
  closeShot: 2,
  drivingLayup: 2,
  drivingDunk: 2,
  perimeterDefense: 2.2,
  interiorDefense: 1.6,
  steal: 1.6,
  ballHandle: 1.8,
  passAccuracy: 1.6,
  speedWithBall: 1.6,
  speed: 2,
  agility: 2,
  strength: 1.6,
  vertical: 1.6,
  freeThrow: 1.4,
  hustle: 1.4,
  drawFoul: 1.4,
  defensiveRebound: 1.4,
  offensiveRebound: 1,
  standingDunk: 1.2,
  postFade: 1.2,
  postControl: 1,
  postHook: 0.8,
  block: 1,
  stamina: 1.4,
  intangibles: 1,
};

// PF: power forward — interior + athleticism with some shooting
const PF_WEIGHTS: WeightMap = {
  standingDunk: 2.6,
  postControl: 2.2,
  postFade: 2,
  postHook: 2,
  closeShot: 2.4,
  drivingDunk: 2,
  interiorDefense: 2.4,
  defensiveRebound: 2.6,
  offensiveRebound: 2.4,
  block: 2,
  strength: 2.4,
  vertical: 2,
  midRange: 1.8,
  threePoint: 1.6,
  perimeterDefense: 1.4,
  steal: 1.2,
  speed: 1.6,
  agility: 1.4,
  ballHandle: 1.2,
  passAccuracy: 1.2,
  speedWithBall: 1.2,
  drivingLayup: 1.6,
  freeThrow: 1.2,
  hustle: 1.6,
  drawFoul: 1.2,
  stamina: 1.4,
  intangibles: 1,
};

// C: center — interior dominance + rebounding + defense
const C_WEIGHTS: WeightMap = {
  standingDunk: 3,
  postControl: 2.6,
  postHook: 2.6,
  postFade: 2,
  closeShot: 2.6,
  interiorDefense: 3,
  block: 2.6,
  offensiveRebound: 3,
  defensiveRebound: 3,
  strength: 2.6,
  vertical: 2.2,
  drivingDunk: 1.8,
  drivingLayup: 1.6,
  midRange: 1.2,
  freeThrow: 1.2,
  perimeterDefense: 1,
  steal: 1,
  speed: 1,
  agility: 1,
  ballHandle: 0.5,
  passAccuracy: 1,
  speedWithBall: 0.5,
  threePoint: 0.6,
  hustle: 1.6,
  drawFoul: 1.2,
  stamina: 1.4,
  intangibles: 1,
};

const WEIGHTS_BY_POSITION: Record<Position, WeightMap> = {
  PG: PG_WEIGHTS,
  SG: SG_WEIGHTS,
  SF: SF_WEIGHTS,
  PF: PF_WEIGHTS,
  C: C_WEIGHTS,
};

export const POSITION_ATTRIBUTE_WEIGHTS: Record<Position, Record<string, number>> =
  Object.fromEntries(
    (Object.keys(WEIGHTS_BY_POSITION) as Position[]).map((pos) => {
      const partial = WEIGHTS_BY_POSITION[pos];
      // Fill in BASE_WEIGHT for every defined attribute id so the map is complete.
      const full: Record<string, number> = {};
      for (const def of ATTRIBUTE_DEFS) {
        full[def.id] = partial[def.id] ?? BASE_WEIGHT;
      }
      return [pos, full];
    })
  ) as Record<Position, Record<string, number>>;

// Resolve a single attribute's weight for a position, falling back to BASE_WEIGHT.
export function weightFor(position: Position, attrId: string): number {
  return POSITION_ATTRIBUTE_WEIGHTS[position]?.[attrId] ?? BASE_WEIGHT;
}

// Convenience for type-only consumers that already hold an AttributeDef list.
export function isKnownAttribute(def: AttributeDef): boolean {
  return ATTRIBUTE_DEFS.some((d) => d.id === def.id);
}
