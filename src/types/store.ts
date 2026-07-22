import type { AppState } from './profile';

// Top-level localStorage shape (multi-profile)
export interface ProfilesStore {
  schemaVersion: 1;
  activeProfileId: string | null;
  profiles: Record<string, AppState>;   // keyed by PlayerProfile.id
  updatedAt?: string;                    // ISO timestamp — last write; drives last-write-wins sync
}

// Input shape collected by the onboarding wizard before a PlayerProfile is created
export interface OnboardingInput {
  name: string;
  age: number;
  position: string;
  heightFeet: number;
  heightInchesPart: number;
  currentTeam: string;
  startingAttributes: Record<string, number>; // must cover all 27 ATTRIBUTE_DEFS ids, each 25-99
}
