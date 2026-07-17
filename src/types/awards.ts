export type AwardTypeId = 'mvp' | 'dpoy' | 'roy' | 'sixthMan' | 'mostClutch' | 'championship';

export type AwardScope = 'individual' | 'team';

export interface AwardTypeDef {
  id: AwardTypeId;
  label: string;
  scope: AwardScope;
}

export interface AwardEntry {
  id: string;          // uuid
  typeId: AwardTypeId;
  season: string;       // required — every award is tied to a season
  awardedAt: string;    // ISO date recorded
}
