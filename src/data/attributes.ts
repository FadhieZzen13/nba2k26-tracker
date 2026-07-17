import type { AttributeDef } from '../types/player';

// 27 attributes — id, label, category. Values only editable 25–99.
export const ATTRIBUTE_DEFS: AttributeDef[] = [
  // Finishing (7)
  { id: 'closeShot', label: 'Close Shot', category: 'Finishing' },
  { id: 'drivingLayup', label: 'Driving Layup', category: 'Finishing' },
  { id: 'drivingDunk', label: 'Driving Dunk', category: 'Finishing' },
  { id: 'standingDunk', label: 'Standing Dunk', category: 'Finishing' },
  { id: 'postHook', label: 'Post Hook', category: 'Finishing' },
  { id: 'postFade', label: 'Post Fade', category: 'Finishing' },
  { id: 'postControl', label: 'Post Control', category: 'Finishing' },
  // Shooting (3)
  { id: 'midRange', label: 'Mid-Range Shot', category: 'Shooting' },
  { id: 'threePoint', label: 'Three-Point Shot', category: 'Shooting' },
  { id: 'freeThrow', label: 'Free Throw', category: 'Shooting' },
  // Playmaking (3)
  { id: 'passAccuracy', label: 'Pass Accuracy', category: 'Playmaking' },
  { id: 'ballHandle', label: 'Ball Handle', category: 'Playmaking' },
  { id: 'speedWithBall', label: 'Speed With Ball', category: 'Playmaking' },
  // Defense (6)
  { id: 'interiorDefense', label: 'Interior Defense', category: 'Defense' },
  { id: 'perimeterDefense', label: 'Perimeter Defense', category: 'Defense' },
  { id: 'steal', label: 'Steal', category: 'Defense' },
  { id: 'block', label: 'Block', category: 'Defense' },
  { id: 'offensiveRebound', label: 'Offensive Rebound', category: 'Defense' },
  { id: 'defensiveRebound', label: 'Defensive Rebound', category: 'Defense' },
  // Athleticism (6)
  { id: 'speed', label: 'Speed', category: 'Athleticism' },
  { id: 'agility', label: 'Agility', category: 'Athleticism' },
  { id: 'strength', label: 'Strength', category: 'Athleticism' },
  { id: 'vertical', label: 'Vertical', category: 'Athleticism' },
  { id: 'stamina', label: 'Stamina', category: 'Athleticism' },
  { id: 'hustle', label: 'Hustle', category: 'Athleticism' },
  // Other (2)
  { id: 'drawFoul', label: 'Draw Foul', category: 'Athleticism' },
  { id: 'intangibles', label: 'Intangibles', category: 'Athleticism' },
];

export const ATTRIBUTE_CATEGORIES = [
  'Finishing',
  'Shooting',
  'Playmaking',
  'Defense',
  'Athleticism',
] as const;

export const ATTRIBUTE_DEFS_BY_CATEGORY = ATTRIBUTE_CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat] = ATTRIBUTE_DEFS.filter((a) => a.category === cat);
    return acc;
  },
  {} as Record<(typeof ATTRIBUTE_CATEGORIES)[number], AttributeDef[]>
);

export function getAttributeLabel(id: string): string {
  return ATTRIBUTE_DEFS.find((a) => a.id === id)?.label ?? id;
}
