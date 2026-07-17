import { useMemo, useState } from 'react';
import { useAppState } from '../../state/useAppState';
import { ScreenContainer } from '../layout/ScreenContainer';
import { SeasonAverages } from '../dashboard/SeasonAverages';

export function HistoryScreen() {
  const { activeState } = useAppState();
  const [seasonFilter, setSeasonFilter] = useState<string>('All');
  const [opponentFilter, setOpponentFilter] = useState<string>('All');

  const games = activeState?.games ?? [];

  const seasons = useMemo(() => {
    const set = new Set(games.map((g) => g.season));
    return ['All', ...[...set].sort().reverse()];
  }, [games]);

  const opponents = useMemo(() => {
    const set = new Set(games.map((g) => g.opponent));
    return ['All', ...[...set].sort()];
  }, [games]);

  const filteredGames = useMemo(
    () =>
      games.filter(
        (g) => (seasonFilter === 'All' || g.season === seasonFilter) && (opponentFilter === 'All' || g.opponent === opponentFilter)
      ),
    [games, seasonFilter, opponentFilter]
  );

  const sortedDesc = useMemo(() => [...filteredGames].reverse(), [filteredGames]);

  if (!activeState) return null;

  return (
    <ScreenContainer title="Game History" subtitle="Every logged game, filterable by season">
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:max-w-md">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-slate-300">Season</span>
            <select
              value={seasonFilter}
              onChange={(e) => setSeasonFilter(e.target.value)}
              className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1.5 text-slate-100 focus:border-sky-400 focus:outline-none"
            >
              {seasons.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-slate-300">Opponent</span>
            <select
              value={opponentFilter}
              onChange={(e) => setOpponentFilter(e.target.value)}
              className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1.5 text-slate-100 focus:border-sky-400 focus:outline-none"
            >
              {opponents.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>
        </div>

        <SeasonAverages games={filteredGames} />

        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-300">
            Games {seasonFilter !== 'All' ? `· ${seasonFilter}` : ''} ({filteredGames.length})
          </h3>
          {sortedDesc.length === 0 ? (
            <p className="text-sm text-slate-400">No games logged for this season yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="text-left text-[10px] uppercase tracking-wide text-slate-400">
                    <th className="pb-2 pr-3">Date</th>
                    <th className="pb-2 pr-3">Season</th>
                    <th className="pb-2 pr-3">Opponent</th>
                    <th className="pb-2 pr-3">W/L</th>
                    <th className="pb-2 pr-3">PTS</th>
                    <th className="pb-2 pr-3">REB</th>
                    <th className="pb-2 pr-3">AST</th>
                    <th className="pb-2 pr-3">STL</th>
                    <th className="pb-2 pr-3">BLK</th>
                    <th className="pb-2 pr-3">TOV</th>
                    <th className="pb-2 pr-3">FG</th>
                    <th className="pb-2 pr-3">3PT</th>
                    <th className="pb-2 pr-3">FT</th>
                    <th className="pb-2 pr-3 text-right">XP</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedDesc.map((g) => (
                    <tr key={g.id} className="border-t border-slate-800 text-slate-200">
                      <td className="py-1.5 pr-3 text-slate-400">{g.date}</td>
                      <td className="py-1.5 pr-3 text-slate-400">{g.season}</td>
                      <td className="py-1.5 pr-3 text-slate-400">{g.opponent}</td>
                      <td className={`py-1.5 pr-3 font-semibold ${g.stats.won ? 'text-green-400' : 'text-red-400'}`}>
                        {g.stats.won ? 'W' : 'L'}
                      </td>
                      <td className="py-1.5 pr-3">{g.stats.pts}</td>
                      <td className="py-1.5 pr-3">{g.stats.reb}</td>
                      <td className="py-1.5 pr-3">{g.stats.ast}</td>
                      <td className="py-1.5 pr-3">{g.stats.stl}</td>
                      <td className="py-1.5 pr-3">{g.stats.blk}</td>
                      <td className="py-1.5 pr-3">{g.stats.tov}</td>
                      <td className="py-1.5 pr-3">
                        {g.stats.fgm}/{g.stats.fga}
                      </td>
                      <td className="py-1.5 pr-3">
                        {g.stats.tpm}/{g.stats.tpa}
                      </td>
                      <td className="py-1.5 pr-3">
                        {g.stats.ftm}/{g.stats.fta}
                      </td>
                      <td className="py-1.5 pr-3 text-right font-semibold text-green-400">+{g.xpEarned}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </ScreenContainer>
  );
}
