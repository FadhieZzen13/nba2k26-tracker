import type { ProfilesStore } from '../types/store';
import type { AppState } from '../types/profile';
import { NBA_TEAMS } from '../data/teams';

const STORAGE_KEY = 'nba2k26-tracker:v3';

// Backfills fields added after a save was first created, so older localStorage
// entries don't crash newer UI that assumes they exist (e.g. `awards`, `currentTeam`).
function migrateAppState(state: AppState): AppState {
  return {
    ...state,
    awards: state.awards ?? [],
    profile: {
      ...state.profile,
      currentTeam: state.profile.currentTeam ?? NBA_TEAMS[0],
    },
  };
}

export function loadStore(): ProfilesStore {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { schemaVersion: 1, activeProfileId: null, profiles: {} };
  try {
    const parsed = JSON.parse(raw) as ProfilesStore;
    if (parsed.schemaVersion !== 1 || typeof parsed.profiles !== 'object') {
      return { schemaVersion: 1, activeProfileId: null, profiles: {} };
    }
    const profiles = Object.fromEntries(
      Object.entries(parsed.profiles).map(([id, state]) => [id, migrateAppState(state)])
    );
    return { ...parsed, profiles };
  } catch {
    return { schemaVersion: 1, activeProfileId: null, profiles: {} };
  }
}

export function saveStore(store: ProfilesStore): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}
