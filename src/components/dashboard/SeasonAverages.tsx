import type { GameLog } from '../../types/game';

function avg(n: number, games: number): string {
  if (games === 0) return '0.0';
  return (n / games).toFixed(1);
}

export function SeasonAverages({ games }: { games: GameLog[] }) {
  const n = games.length;
  const totals = games.reduce(
    (acc, g) => {
      acc.pts += g.stats.pts;
      acc.reb += g.stats.reb;
      acc.ast += g.stats.ast;
      acc.stl += g.stats.stl;
      acc.blk += g.stats.blk;
      acc.fgm += g.stats.fgm;
      acc.fga += g.stats.fga;
      acc.tpm += g.stats.tpm;
      acc.tpa += g.stats.tpa;
      acc.ftm += g.stats.ftm;
      acc.fta += g.stats.fta;
      return acc;
    },
    { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0 }
  );

  const fgPct = totals.fga > 0 ? Math.round((totals.fgm / totals.fga) * 100) : 0;
  const tpPct = totals.tpa > 0 ? Math.round((totals.tpm / totals.tpa) * 100) : 0;
  const ftPct = totals.fta > 0 ? Math.round((totals.ftm / totals.fta) * 100) : 0;

  const stats: [string, string][] = [
    ['PPG', avg(totals.pts, n)],
    ['RPG', avg(totals.reb, n)],
    ['APG', avg(totals.ast, n)],
    ['SPG', avg(totals.stl, n)],
    ['BPG', avg(totals.blk, n)],
    ['FG%', `${fgPct}`],
    ['3P%', `${tpPct}`],
    ['FT%', `${ftPct}`],
  ];

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-300">
        Season Averages ({n} games)
      </h3>
      <div className="grid grid-cols-4 gap-3">
        {stats.map(([label, val]) => (
          <div key={label}>
            <p className="text-[10px] uppercase tracking-wide text-slate-400">{label}</p>
            <p className="text-lg font-semibold text-white">{val}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
