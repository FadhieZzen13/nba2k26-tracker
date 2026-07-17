import type { BadgeDef, BadgeTier } from '../../types/badges';
import { BADGE_TIER_ORDER } from '../../types/badges';
import { getAttributeLabel } from '../../data/attributes';
import { checkNextTierPurchase } from '../../lib/badges';
import { TierBadgeIcon } from '../shared/TierBadgeIcon';

const TIER_LABEL: Record<BadgeTier, string> = {
  None: 'None',
  Bronze: 'Bronze',
  Silver: 'Silver',
  Gold: 'Gold',
  HallOfFame: 'Hall of Fame',
  Legend: 'Legend',
};

function heightRange(min: number, max: number): string {
  const f = (i: number) => `${Math.floor(i / 12)}'${i % 12}"`;
  return `${f(min)}–${f(max)}`;
}

function requirementText(badge: BadgeDef, ownedTier: BadgeTier): string {
  const nextIdx = BADGE_TIER_ORDER.indexOf(ownedTier) + 1; // threshold index for the next tier
  const parts = badge.gates.map((g) => {
    const need = g.thresholds[nextIdx];
    return `Need ${need} ${getAttributeLabel(g.attrId)}`;
  });
  const joiner = badge.gateLogic === 'all' ? ' AND ' : ' OR ';
  return parts.join(joiner);
}

export function BadgeCard({
  badge,
  ownedTier,
  attributes,
  heightInches,
  remainingXp,
  staged,
  onStage,
  onUnstage,
  editMode = false,
  onEditTier,
}: {
  badge: BadgeDef;
  ownedTier: BadgeTier;
  attributes: Record<string, number>;
  heightInches: number;
  remainingXp: number;
  staged: boolean;
  onStage: () => void;
  onUnstage: () => void;
  editMode?: boolean;
  onEditTier?: (tier: BadgeTier) => void;
}) {
  const heightOk = heightInches >= badge.minHeightInches && heightInches <= badge.maxHeightInches;
  const check = checkNextTierPurchase(badge, ownedTier, attributes, heightInches, remainingXp);

  if (editMode) {
    return (
      <div className="rounded-md border border-slate-700 bg-slate-800 p-3">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold text-slate-100">{badge.name}</p>
          <TierBadgeIcon tier={ownedTier} />
        </div>
        <p className="mt-1 text-xs text-slate-400">{badge.description}</p>
        <label className="mt-2 flex flex-col gap-1 text-xs">
          <span className="text-slate-300">Tier</span>
          <select
            value={ownedTier}
            onChange={(e) => onEditTier?.(e.target.value as BadgeTier)}
            className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-slate-100 focus:border-sky-400 focus:outline-none"
          >
            {BADGE_TIER_ORDER.map((t) => (
              <option key={t} value={t}>
                {TIER_LABEL[t]}
              </option>
            ))}
          </select>
        </label>
      </div>
    );
  }

  let button: React.ReactNode;
  if (ownedTier === 'Legend') {
    button = <span className="text-xs font-semibold text-slate-400">MAXED</span>;
  } else if (!heightOk) {
    button = (
      <span className="text-xs text-slate-400">Height req: {heightRange(badge.minHeightInches, badge.maxHeightInches)}</span>
    );
  } else if (staged) {
    button = (
      <button
        onClick={onUnstage}
        className="rounded-md border border-amber-400 bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/30"
      >
        Staged {TIER_LABEL[check.nextTier ?? BADGE_TIER_ORDER[BADGE_TIER_ORDER.indexOf(ownedTier) + 1]]} ✓ (undo)
      </button>
    );
  } else if (check.canPurchase) {
    button = (
      <button
        onClick={onStage}
        className="rounded-md bg-amber-500 px-3 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-400"
      >
        Stage {TIER_LABEL[check.nextTier!]} — {check.cost} XP
      </button>
    );
  } else if (check.reason === 'insufficient-xp') {
    button = <span className="text-xs text-rose-400">Need {check.cost} more XP</span>;
  } else {
    // stat-gate-not-met
    button = <span className="text-xs text-slate-400">{requirementText(badge, ownedTier)}</span>;
  }

  return (
    <div className="rounded-md border border-slate-700 bg-slate-800 p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-slate-100">{badge.name}</p>
        <TierBadgeIcon tier={ownedTier} />
      </div>
      <p className="mt-1 text-xs text-slate-400">{badge.description}</p>
      <div className="mt-2 flex items-center justify-between gap-2">{button}</div>
    </div>
  );
}
