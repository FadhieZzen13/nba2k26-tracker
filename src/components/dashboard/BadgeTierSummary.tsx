import type { PlayerProfile } from '../../types/profile';
import { BADGE_TIER_ORDER } from '../../types/badges';
import { TierBadgeIcon } from '../shared/TierBadgeIcon';

export function BadgeTierSummary({ profile }: { profile: PlayerProfile }) {
  const counts: Record<string, number> = {};
  for (const tier of BADGE_TIER_ORDER) counts[tier] = 0;
  for (const id of Object.keys(profile.badges)) {
    counts[profile.badges[id]] = (counts[profile.badges[id]] ?? 0) + 1;
  }
  const total = Object.keys(profile.badges).length;

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-4">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-300">
        Badge Tiers ({total} badges)
      </h3>
      <div className="flex flex-wrap gap-2">
        {BADGE_TIER_ORDER.map((tier) => (
          <div key={tier} className="flex items-center gap-1.5">
            <TierBadgeIcon tier={tier as PlayerProfile['badges'][string]} />
            <span className="text-sm text-slate-300">{counts[tier]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
