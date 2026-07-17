import type { AchievementDefExt } from '../../data/achievements';

export function AchievementPreview({ unlocked }: { unlocked: AchievementDefExt[] }) {
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-300">
        Achievements Unlocked
      </h3>
      {unlocked.length === 0 ? (
        <p className="text-sm text-slate-400">None for this line.</p>
      ) : (
        <ul className="space-y-1">
          {unlocked.map((a) => (
            <li key={a.id} className="flex items-center justify-between text-sm">
              <span className="text-slate-100">{a.name}</span>
              <span className="font-semibold text-amber-400">+{a.xpReward} XP</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
