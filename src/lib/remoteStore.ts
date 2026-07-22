import type { ProfilesStore } from '../types/store';
import type { AppState } from '../types/profile';
import { supabase } from './supabase';
import { NBA_TEAMS } from '../data/teams';

const TABLE = 'player_saves';

// Same backfill the localStorage loader applies, so remote blobs created by older
// builds get the same defensive defaults when loaded on a newer client.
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

function migrateStore(store: ProfilesStore): ProfilesStore {
  const profiles = Object.fromEntries(
    Object.entries(store.profiles).map(([id, state]) => [id, migrateAppState(state)])
  );
  return { ...store, profiles };
}

export interface RemoteSave {
  store: ProfilesStore;
  updatedAt: string;
}

export async function fetchRemoteStore(userId: string): Promise<RemoteSave | null> {
  const { data, error } = await supabase
    .from(TABLE)
    .select('data, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const parsed = (typeof data.data === 'string' ? JSON.parse(data.data) : data.data) as ProfilesStore;
  if (parsed.schemaVersion !== 1 || typeof parsed.profiles !== 'object') return null;
  return { store: migrateStore(parsed), updatedAt: data.updated_at as string };
}

export async function pushRemoteStore(
  userId: string,
  store: ProfilesStore,
  updatedAt: string
): Promise<void> {
  const { error } = await supabase
    .from(TABLE)
    .upsert(
      { user_id: userId, data: store, updated_at: updatedAt },
      { onConflict: 'user_id' }
    );
  if (error) throw error;
}
