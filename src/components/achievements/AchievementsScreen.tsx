import { useAppState, isUnlocked } from '../../state/useAppState';
import { ScreenContainer } from '../layout/ScreenContainer';
import { ACHIEVEMENT_DEFS } from '../../data/achievements';

export function AchievementsScreen() {
  const { activeState } = useAppState();
  if (!activeState) return null;
  const { profile } = activeState;

  const unlocked = ACHIEVEMENT_DEFS.filter((a) => isUnlocked(profile, a.id));
  const locked = ACHIEVEMENT_DEFS.filter((a) => !isUnlocked(profile, a.id));

  const renderList = (list: typeof ACHIEVEMENT_DEFS, done: boolean) => (
    <ul className="space-y-2">
      {list.map((a) => (
        <li
          key={a.id}
          className={`flex items-center justify-between rounded-md border px-3 py-2 ${
            done ? 'border-green-700 bg-green-900/20' : 'border-slate-700 bg-slate-800/50'
          }`}
        >
          <div>
            <p className={`text-sm font-semibold ${done ? 'text-green-200' : 'text-slate-200'}`}>{a.name}</p>
            <p className="text-xs text-slate-400">{a.description}</p>
          </div>
          <div className="text-right">
            <span className="block text-sm font-semibold text-amber-400">+{a.xpReward} XP</span>
            <span className="text-[10px] text-slate-500">{a.repeatable ? 'Repeatable' : 'One-time'}</span>
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <ScreenContainer title="Achievements" subtitle={`${unlocked.length}/${ACHIEVEMENT_DEFS.length} unlocked`}>
      <div className="space-y-6">
        <section>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-green-300">Unlocked</h3>
          {unlocked.length === 0 ? <p className="text-sm text-slate-400">None yet.</p> : renderList(unlocked, true)}
        </section>
        <section>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-300">Locked</h3>
          {locked.length === 0 ? <p className="text-sm text-slate-400">All unlocked!</p> : renderList(locked, false)}
        </section>
      </div>
    </ScreenContainer>
  );
}
