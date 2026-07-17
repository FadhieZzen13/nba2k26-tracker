import type { GameLog } from '../../types/game';

export function RecentGamesList({ games }: { games: GameLog[] }) {
  const recent = [...games].slice(-5).reverse();
  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-300">Recent Games</h3>
      {recent.length === 0 ? (
        <p className="text-sm text-slate-400">No games logged yet.</p>
      ) : (
        <ul className="space-y-2">
          {recent.map((g) => (
            <li
              key={g.id}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-md bg-slate-800 px-3 py-2 text-sm"
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-slate-400">{g.date}</span>
                <span className="text-[10px] uppercase tracking-wide text-slate-500">{g.season}</span>
                <span className="text-slate-500">vs {g.opponent}</span>
                <span className={g.stats.won ? 'text-green-400' : 'text-red-400'}>
                  {g.stats.won ? 'W' : 'L'}
                </span>
                <span className="text-slate-200">
                  {g.stats.pts}/{g.stats.reb}/{g.stats.ast}
                  <span className="text-slate-500">
                    {' '}· {g.stats.stl}st/{g.stats.blk}bl/{g.stats.tov}to
                  </span>
                </span>
              </div>
              <span className="font-semibold text-green-400">+{g.xpEarned} XP</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
