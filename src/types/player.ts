export type Position = 'PG' | 'SG' | 'SF' | 'PF' | 'C';

export const POSITIONS: Position[] = ['PG', 'SG', 'SF', 'PF', 'C'];

export type AttributeCategory =
  | 'Finishing' | 'Shooting' | 'Playmaking' | 'Defense' | 'Athleticism';

export interface AttributeDef {
  id: string;            // e.g. 'closeShot'
  label: string;         // 'Close Shot'
  category: AttributeCategory;
}

export const ATTR_MIN = 25;
export const ATTR_MAX = 99;
