import type { GameStats } from '../../types/game';

export function emptyGameStats(): GameStats {
  return {
    pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0,
    fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0,
    won: false,
  };
}

const NUM_FIELDS: { key: keyof GameStats; label: string }[] = [
  { key: 'pts', label: 'Points' },
  { key: 'reb', label: 'Rebounds' },
  { key: 'ast', label: 'Assists' },
  { key: 'stl', label: 'Steals' },
  { key: 'blk', label: 'Blocks' },
  { key: 'tov', label: 'Turnovers' },
  { key: 'fgm', label: 'FG Made' },
  { key: 'fga', label: 'FG Attempts' },
  { key: 'tpm', label: '3PT Made' },
  { key: 'tpa', label: '3PT Attempts' },
  { key: 'ftm', label: 'FT Made' },
  { key: 'fta', label: 'FT Attempts' },
];

export function BoxScoreForm({
  stats,
  onChange,
}: {
  stats: GameStats;
  onChange: (patch: Partial<GameStats>) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {NUM_FIELDS.map((f) => (
          <label key={f.key} className="flex flex-col gap-1 text-sm">
            <span className="text-slate-300">{f.label}</span>
            <input
              type="number"
              min={0}
              value={stats[f.key] as number}
              onChange={(e) => {
                const v = Math.max(0, Number(e.target.value) || 0);
                onChange({ [f.key]: v } as Partial<GameStats>);
              }}
              className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-slate-100 focus:border-sky-400 focus:outline-none"
            />
          </label>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-300">
        <input
          type="checkbox"
          checked={stats.won}
          onChange={(e) => onChange({ won: e.target.checked })}
        />
        Won the game
      </label>
    </div>
  );
}
