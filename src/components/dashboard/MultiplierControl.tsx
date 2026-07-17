import type { PlayerProfile } from '../../types/profile';
import { useAppState } from '../../state/useAppState';

export function MultiplierControl({ profile }: { profile: PlayerProfile }) {
  const { setMultiplier } = useAppState();
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
      <div className="flex items-end gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-300">XP Multiplier</span>
          <input
            type="number"
            step={0.1}
            min={0.1}
            value={profile.multiplier}
            onChange={(e) => setMultiplier(Number(e.target.value))}
            className="w-24 rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-slate-100 focus:border-sky-400 focus:outline-none"
          />
        </label>
        <span className="pb-1 text-xs text-slate-400">
          Applied to every logged game. Raise to speed up progression.
        </span>
      </div>
    </div>
  );
}
