import type { PlayerProfile } from '../../types/profile';
import { useAppState } from '../../state/useAppState';
import { NBA_TEAMS } from '../../data/teams';

export function TeamTracker({ profile }: { profile: PlayerProfile }) {
  const { setCurrentTeam } = useAppState();
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
      <label className="flex flex-col gap-1 text-sm sm:max-w-xs">
        <span className="text-slate-300">Current Team</span>
        <select
          value={profile.currentTeam}
          onChange={(e) => setCurrentTeam(e.target.value)}
          className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1.5 text-slate-100 focus:border-sky-400 focus:outline-none"
        >
          {NBA_TEAMS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <p className="mt-2 text-xs text-slate-400">Update this whenever you're traded or sign elsewhere.</p>
    </div>
  );
}
