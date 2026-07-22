import type { ProfilesStore } from '../types/store';
import type { AppState } from '../types/profile';
import { NBA_TEAMS } from '../data/teams';
import { ATTRIBUTE_DEFS } from '../data/attributes';
import { ATTR_MIN, ATTR_MAX } from '../types/player';

const STORAGE_KEY = 'nba2k26-tracker:v3';

export class ImportValidationError extends Error {}

// Minimal structural validation of an imported AppState JSON.
// Returns the parsed object typed as AppState on success, throws ImportValidationError otherwise.
export function validateImportedState(raw: unknown): AppState {
  if (typeof raw !== 'object' || raw === null) {
    throw new ImportValidationError('Root must be a JSON object.');
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.profile !== 'object' || obj.profile === null) {
    throw new ImportValidationError('Missing "profile" object.');
  }
  const profile = obj.profile as Record<string, unknown>;
  if (typeof profile.id !== 'string' || !profile.id) {
    throw new ImportValidationError('profile.id is required.');
  }
  if (typeof profile.name !== 'string' || !profile.name) {
    throw new ImportValidationError('profile.name is required.');
  }
  if (typeof profile.attributes !== 'object' || profile.attributes === null) {
    throw new ImportValidationError('profile.attributes is required.');
  }
  const attrs = profile.attributes as Record<string, unknown>;
  for (const def of ATTRIBUTE_DEFS) {
    const v = attrs[def.id];
    if (typeof v !== 'number' || v < ATTR_MIN || v > ATTR_MAX) {
      throw new ImportValidationError(
        `profile.attributes.${def.id} must be a number between ${ATTR_MIN} and ${ATTR_MAX}.`
      );
    }
  }
  if (!Array.isArray(obj.games)) {
    throw new ImportValidationError('"games" must be an array.');
  }
  return raw as unknown as AppState;
}

export function serializePlayer(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function sanitizeFilename(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^\w.-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned.length ? cleaned : 'player';
}

export function downloadPlayer(state: AppState): void {
  const json = serializePlayer(state);
  const filename = `${sanitizeFilename(state.profile.name)}-${state.profile.id}.json`;
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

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

function emptyStore(): ProfilesStore {
  return { schemaVersion: 1, activeProfileId: null, profiles: {}, updatedAt: new Date(0).toISOString() };
}

export function loadStore(): ProfilesStore {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return emptyStore();
  try {
    const parsed = JSON.parse(raw) as ProfilesStore;
    if (parsed.schemaVersion !== 1 || typeof parsed.profiles !== 'object') {
      return emptyStore();
    }
    const profiles = Object.fromEntries(
      Object.entries(parsed.profiles).map(([id, state]) => [id, migrateAppState(state)])
    );
    // Legacy blobs predate updatedAt; default to epoch so any remote write wins.
    return { ...parsed, profiles, updatedAt: parsed.updatedAt ?? new Date(0).toISOString() };
  } catch {
    return emptyStore();
  }
}

export function saveStore(store: ProfilesStore): void {
  const stamped: ProfilesStore = { ...store, updatedAt: new Date().toISOString() };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
  // Reflect the stamped timestamp on the in-memory object too, so callers handing
  // the same object to remote push use a consistent updatedAt.
  store.updatedAt = stamped.updatedAt;
}
