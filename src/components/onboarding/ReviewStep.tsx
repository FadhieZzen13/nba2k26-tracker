import { ATTRIBUTE_DEFS_BY_CATEGORY, ATTRIBUTE_CATEGORIES } from '../../data/attributes';
import type { OnboardingForm } from './OnboardingWizard';

export function ReviewStep({ form }: { form: OnboardingForm }) {
  const totalInches = form.heightFeet * 12 + form.heightInchesPart;
  const attrs = form.startingAttributes;
  const avg = Math.round(
    Object.values(attrs).reduce((a, b) => a + b, 0) / Math.max(1, Object.keys(attrs).length)
  );

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-5">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-300">Identity</h3>
        <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <div><dt className="text-slate-400">Name</dt><dd className="text-white">{form.name}</dd></div>
          <div><dt className="text-slate-400">Age</dt><dd className="text-white">{form.age}</dd></div>
          <div><dt className="text-slate-400">Position</dt><dd className="text-white">{form.position}</dd></div>
          <div><dt className="text-slate-400">Height</dt><dd className="text-white">{form.heightFeet}&apos;{form.heightInchesPart}&quot; ({totalInches} in)</dd></div>
          <div><dt className="text-slate-400">Team</dt><dd className="text-white">{form.currentTeam}</dd></div>
        </dl>
      </div>

      <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">Starting Attributes</h3>
          <span className="text-xs text-slate-400">Avg {avg} · {Object.keys(attrs).length} attributes</span>
        </div>
        <div className="space-y-3">
          {ATTRIBUTE_CATEGORIES.map((cat) => (
            <div key={cat}>
              <p className="mb-1 text-xs font-semibold text-slate-400">{cat}</p>
              <div className="flex flex-wrap gap-1.5">
                {ATTRIBUTE_DEFS_BY_CATEGORY[cat].map((a) => (
                  <span
                    key={a.id}
                    className="rounded bg-slate-700 px-2 py-0.5 text-xs text-slate-200"
                  >
                    {a.label}: <span className="font-semibold text-white">{attrs[a.id] ?? '-'}</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
