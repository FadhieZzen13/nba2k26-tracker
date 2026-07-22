import type { PlayerProfile } from '../../types/profile';
import { computeOverall } from '../../lib/attributes';
import { levelForXP } from '../../lib/xp';

export function OverallCard({ profile }: { profile: PlayerProfile }) {
  const overall = computeOverall(profile.attributes, profile.position);
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className="rounded-lg border border-slate-700 bg-slate-800/60 p-4">
        <p className="text-xs uppercase tracking-wide text-slate-400">Overall</p>
        <p className="mt-1 text-3xl font-bold text-white">{overall}</p>
      </div>
      <div className="rounded-lg border border-slate-700 bg-slate-800/60 p-4">
        <p className="text-xs uppercase tracking-wide text-slate-400">Level</p>
        <p className="mt-1 text-3xl font-bold text-sky-400">{profile.level}</p>
        <p className="text-[10px] text-slate-500">lvl {levelForXP(profile.xpTotal)}</p>
      </div>
      <div className="rounded-lg border border-slate-700 bg-slate-800/60 p-4">
        <p className="text-xs uppercase tracking-wide text-slate-400">XP Available</p>
        <p className="mt-1 text-3xl font-bold text-green-400">{profile.xpAvailable}</p>
      </div>
      <div className="rounded-lg border border-slate-700 bg-slate-800/60 p-4">
        <p className="text-xs uppercase tracking-wide text-slate-400">XP Total</p>
        <p className="mt-1 text-3xl font-bold text-slate-200">{profile.xpTotal}</p>
      </div>
    </div>
  );
}
