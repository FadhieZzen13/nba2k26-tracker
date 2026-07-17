import { useMemo, useState } from 'react';
import type { GameStats } from '../../types/game';
import { useAppState } from '../../state/useAppState';
import { ScreenContainer } from '../layout/ScreenContainer';
import { BoxScoreForm, emptyGameStats } from './BoxScoreForm';
import { XPPreview } from './XPPreview';
import { AchievementPreview } from './AchievementPreview';
import { computeGameXP } from '../../lib/xp';
import { evaluateAchievements } from '../../lib/achievements';
import { NBA_TEAMS } from '../../data/teams';

export function LogGameScreen() {
  const { activeState, logGame } = useAppState();
  const [stats, setStats] = useState<GameStats>(emptyGameStats);
  const [season, setSeason] = useState<string | null>(null);
  const [opponent, setOpponent] = useState<string>(NBA_TEAMS[0]);
  const [overrideMult, setOverrideMult] = useState<number | ''>('');
  const [lastResult, setLastResult] = useState<{ xp: number; count: number } | null>(null);

  const profile = activeState?.profile;
  const career = activeState?.career;
  const seasonValue = season ?? profile?.currentSeason ?? '';

  const multiplier = overrideMult === '' ? profile?.multiplier ?? 1 : overrideMult;

  // Live preview computed directly from current form (no React state inside updater).
  const preview = useMemo(() => {
    if (!profile || !career) return { xp: 0, unlocked: [] as ReturnType<typeof evaluateAchievements>['unlocked'] };
    const tentative = {
      id: 'preview',
      date: '',
      season: seasonValue,
      opponent,
      stats,
      xpEarned: 0,
      multiplierApplied: multiplier,
      achievementsUnlocked: [],
    };
    const { unlocked, bonusXp } = evaluateAchievements(tentative, career, profile.achievementsUnlocked);
    const xp = computeGameXP(stats, multiplier, bonusXp);
    return { xp, unlocked };
  }, [stats, multiplier, profile, career, seasonValue, opponent]);

  if (!activeState) return null;

  const submit = () => {
    const result = logGame(stats, seasonValue, opponent, overrideMult === '' ? undefined : overrideMult);
    setLastResult({ xp: result.xpEarned, count: result.unlocked.length });
    setStats(emptyGameStats());
  };

  return (
    <ScreenContainer title="Log Game" subtitle="Enter the box score from your player-locked game">
      <div className="space-y-4">
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
          <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-slate-300">Season</span>
              <input
                type="text"
                value={seasonValue}
                onChange={(e) => setSeason(e.target.value)}
                placeholder="e.g. 2025-26"
                className="w-full rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-slate-300">Opponent</span>
              <select
                value={opponent}
                onChange={(e) => setOpponent(e.target.value)}
                className="w-full rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                {NBA_TEAMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <BoxScoreForm stats={stats} onChange={(patch) => setStats((s) => ({ ...s, ...patch }))} />
          <label className="mt-3 flex flex-col gap-1 text-sm">
            <span className="text-slate-300">
              Per-game Multiplier Override (blank = profile default {profile?.multiplier})
            </span>
            <input
              type="number"
              step={0.1}
              min={0.1}
              value={overrideMult}
              placeholder={String(profile?.multiplier ?? 1)}
              onChange={(e) => setOverrideMult(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-32 rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-slate-100 focus:border-sky-400 focus:outline-none"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <XPPreview xp={preview.xp} />
          <AchievementPreview unlocked={preview.unlocked} />
        </div>

        <button
          onClick={submit}
          className="w-full rounded-md bg-sky-500 px-4 py-3 text-sm font-semibold text-white hover:bg-sky-400"
        >
          Log Game (+{preview.xp} XP)
        </button>

        {lastResult && (
          <div className="rounded-md border border-green-700 bg-green-900/30 p-3 text-sm text-green-200">
            Logged! Earned <strong>{lastResult.xp} XP</strong>
            {lastResult.count > 0 && ` · ${lastResult.count} achievement(s) unlocked`}.
          </div>
        )}
      </div>
    </ScreenContainer>
  );
}
