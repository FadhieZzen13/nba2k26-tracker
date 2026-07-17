import type { AwardTypeDef } from '../types/awards';

export const AWARD_TYPE_DEFS: AwardTypeDef[] = [
  { id: 'mvp', label: 'MVP', scope: 'individual' },
  { id: 'dpoy', label: 'Defensive Player of the Year', scope: 'individual' },
  { id: 'roy', label: 'Rookie of the Year', scope: 'individual' },
  { id: 'sixthMan', label: 'Sixth Man of the Year', scope: 'individual' },
  { id: 'mostClutch', label: 'Most Clutch Player', scope: 'individual' },
  { id: 'championship', label: 'Championship', scope: 'team' },
];

export function getAwardTypeById(id: string): AwardTypeDef | undefined {
  return AWARD_TYPE_DEFS.find((a) => a.id === id);
}
