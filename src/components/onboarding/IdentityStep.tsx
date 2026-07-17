import { StatInput } from '../shared/StatInput';
import { NBA_TEAMS } from '../../data/teams';
import type { OnboardingForm } from './OnboardingWizard';

export function IdentityStep({
  form,
  positions,
  update,
}: {
  form: OnboardingForm;
  positions: string[];
  update: (patch: Partial<OnboardingForm>) => void;
}) {
  return (
    <div className="space-y-4 rounded-lg border border-slate-700 bg-slate-800/50 p-5">
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-slate-300">Player Name</span>
        <input
          type="text"
          className="w-full rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-slate-100 focus:border-sky-400 focus:outline-none"
          value={form.name}
          onChange={(e) => update({ name: e.target.value })}
        />
      </label>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatInput label="Age" value={form.age} min={16} max={60} onChange={(v) => update({ age: v })} />
        <div className="flex flex-col gap-1 text-sm">
          <span className="text-slate-300">Position</span>
          <select
            className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-slate-100 focus:border-sky-400 focus:outline-none"
            value={form.position}
            onChange={(e) => update({ position: e.target.value })}
          >
            {positions.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <StatInput label="Height (ft)" value={form.heightFeet} min={5} max={7} onChange={(v) => update({ heightFeet: v })} />
        <StatInput label="Height (in)" value={form.heightInchesPart} min={0} max={11} onChange={(v) => update({ heightInchesPart: v })} />
      </div>
      <p className="text-xs text-slate-500">
        Height is fixed after creation. Total: {form.heightFeet}&apos;{form.heightInchesPart}&quot; (
        {form.heightFeet * 12 + form.heightInchesPart} in).
      </p>

      <div className="flex flex-col gap-1 text-sm sm:max-w-xs">
        <span className="text-slate-300">Current Team</span>
        <select
          className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-slate-100 focus:border-sky-400 focus:outline-none"
          value={form.currentTeam}
          onChange={(e) => update({ currentTeam: e.target.value })}
        >
          {NBA_TEAMS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <span className="text-xs text-slate-500">Changeable later from the Dashboard (trades, free agency).</span>
      </div>
    </div>
  );
}
