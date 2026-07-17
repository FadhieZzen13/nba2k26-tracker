import type { BadgeTier } from '../../types/badges';

const TIER_STYLES: Record<BadgeTier, string> = {
  None: 'bg-slate-700 text-slate-300 border-slate-600',
  Bronze: 'bg-amber-700 text-amber-50 border-amber-500',
  Silver: 'bg-slate-400 text-slate-900 border-slate-300',
  Gold: 'bg-yellow-500 text-yellow-950 border-yellow-300',
  HallOfFame: 'bg-purple-600 text-purple-50 border-purple-300',
  Legend: 'bg-gradient-to-r from-pink-500 to-orange-400 text-white border-pink-300',
};

const TIER_LABELS: Record<BadgeTier, string> = {
  None: 'None',
  Bronze: 'Bronze',
  Silver: 'Silver',
  Gold: 'Gold',
  HallOfFame: 'HOF',
  Legend: 'Legend',
};

export function TierBadgeIcon({ tier, className = '' }: { tier: BadgeTier; className?: string }) {
  return (
    <span
      className={`inline-block rounded-full border px-2 py-0.5 text-xs font-semibold ${TIER_STYLES[tier]} ${className}`}
    >
      {TIER_LABELS[tier]}
    </span>
  );
}
