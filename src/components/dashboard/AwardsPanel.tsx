import { useState } from 'react';
import type { AwardEntry, AwardTypeId } from '../../types/awards';
import { AWARD_TYPE_DEFS, getAwardTypeById } from '../../data/awards';
import { useAppState } from '../../state/useAppState';

function AwardList({ awards, onRemove }: { awards: AwardEntry[]; onRemove: (id: string) => void }) {
  if (awards.length === 0) return <p className="text-sm text-slate-400">None yet.</p>;
  const sorted = [...awards].sort((a, b) => b.season.localeCompare(a.season));
  return (
    <ul className="space-y-1.5">
      {sorted.map((a) => (
        <li
          key={a.id}
          className="flex items-center justify-between gap-2 rounded-md bg-slate-800 px-3 py-2 text-sm"
        >
          <span className="text-slate-200">
            {getAwardTypeById(a.typeId)?.label ?? a.typeId}{' '}
            <span className="text-slate-500">· {a.season}</span>
          </span>
          <button
            onClick={() => onRemove(a.id)}
            className="shrink-0 text-xs text-slate-500 hover:text-rose-400"
          >
            Remove
          </button>
        </li>
      ))}
    </ul>
  );
}

export function AwardsPanel({ awards, currentSeason }: { awards: AwardEntry[]; currentSeason: string }) {
  const { addAward, removeAward } = useAppState();
  const [typeId, setTypeId] = useState<AwardTypeId>('mvp');
  const [season, setSeason] = useState(currentSeason);

  const individual = awards.filter((a) => getAwardTypeById(a.typeId)?.scope === 'individual');
  const team = awards.filter((a) => getAwardTypeById(a.typeId)?.scope === 'team');

  const add = () => addAward(typeId, season);

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-300">Awards & Achievements</h3>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-300">Award</span>
          <select
            value={typeId}
            onChange={(e) => setTypeId(e.target.value as AwardTypeId)}
            className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1.5 text-slate-100 focus:border-sky-400 focus:outline-none"
          >
            {AWARD_TYPE_DEFS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-slate-300">Season</span>
          <input
            type="text"
            value={season}
            onChange={(e) => setSeason(e.target.value)}
            placeholder="e.g. 2025-26"
            className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1.5 text-slate-100 focus:border-sky-400 focus:outline-none"
          />
        </label>
        <button
          onClick={add}
          className="self-end rounded-md bg-sky-500 px-4 py-1.5 text-sm font-semibold text-white hover:bg-sky-400"
        >
          Add
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Individual Awards</p>
          <AwardList awards={individual} onRemove={removeAward} />
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Career (Championships)</p>
          <AwardList awards={team} onRemove={removeAward} />
        </div>
      </div>
    </div>
  );
}
