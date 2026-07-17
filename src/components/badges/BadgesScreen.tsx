import { useMemo, useState } from 'react';
import { useAppState } from '../../state/useAppState';
import { ScreenContainer } from '../layout/ScreenContainer';
import { BADGE_DEFS_BY_CATEGORY, BADGE_CATEGORIES, getBadgeById } from '../../data/badges';
import { BadgeCategorySection } from './BadgeCategorySection';
import { BadgeCard } from './BadgeCard';
import { checkNextTierPurchase } from '../../lib/badges';
import { BADGE_TIER_ORDER } from '../../types/badges';

export function BadgesScreen() {
  const { activeState, purchaseBadgeTier, setBadgeTier } = useAppState();
  const [staged, setStaged] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);

  const profile = activeState?.profile;

  const totalStagedCost = useMemo(() => {
    if (!profile) return 0;
    let total = 0;
    for (const badgeId of staged) {
      const badge = getBadgeById(badgeId);
      if (!badge) continue;
      const owned = profile.badges[badgeId] ?? 'None';
      // Cost is a flat global constant per tier, independent of xpAvailable passed here.
      const check = checkNextTierPurchase(badge, owned, profile.attributes, profile.heightInches, Number.MAX_SAFE_INTEGER);
      total += check.cost ?? 0;
    }
    return total;
  }, [staged, profile]);

  if (!activeState || !profile) return null;

  const remainingXp = profile.xpAvailable - totalStagedCost;

  const stageBadge = (badgeId: string) => setStaged((s) => new Set(s).add(badgeId));
  const unstageBadge = (badgeId: string) =>
    setStaged((s) => {
      const next = new Set(s);
      next.delete(badgeId);
      return next;
    });
  const clearStaged = () => setStaged(new Set());

  const confirmUpgrades = () => {
    let totalUnlocked = 0;
    for (const badgeId of staged) {
      const res = purchaseBadgeTier(badgeId);
      if (res.success) totalUnlocked += res.unlocked.length;
    }
    setStaged(new Set());
    setToast(`Badges purchased! ${totalUnlocked > 0 ? `${totalUnlocked} achievement(s) unlocked.` : ''}`);
    setTimeout(() => setToast(null), 2500);
  };

  const stagedList = [...staged];

  const toggleEditMode = () => {
    setStaged(new Set());
    setEditMode((e) => !e);
  };

  return (
    <ScreenContainer title="Badges" subtitle="Stage tiers you can afford, then confirm to purchase with XP">
      <div className="mb-4 flex items-center justify-between gap-2 rounded-lg border border-slate-700 bg-slate-800/40 p-3">
        <p className="text-xs text-slate-400">
          {editMode
            ? 'Edit Mode: set any tier directly — no stat gate or XP cost, for syncing to your real save.'
            : 'Stage tiers below, then confirm to purchase with XP.'}
        </p>
        <button
          onClick={toggleEditMode}
          className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold ${
            editMode
              ? 'bg-amber-500 text-amber-950 hover:bg-amber-400'
              : 'border border-slate-600 text-slate-300 hover:border-slate-400'
          }`}
        >
          {editMode ? 'Done Editing' : 'Edit Mode'}
        </button>
      </div>

      <div className="space-y-4 pb-24">
        {BADGE_CATEGORIES.map((cat) => (
          <BadgeCategorySection key={cat} title={cat}>
            {BADGE_DEFS_BY_CATEGORY[cat].map((b) => (
              <BadgeCard
                key={b.id}
                badge={b}
                ownedTier={profile.badges[b.id] ?? 'None'}
                attributes={profile.attributes}
                heightInches={profile.heightInches}
                remainingXp={staged.has(b.id) ? remainingXp + (checkNextTierPurchase(b, profile.badges[b.id] ?? 'None', profile.attributes, profile.heightInches, Number.MAX_SAFE_INTEGER).cost ?? 0) : remainingXp}
                staged={staged.has(b.id)}
                onStage={() => stageBadge(b.id)}
                onUnstage={() => unstageBadge(b.id)}
                editMode={editMode}
                onEditTier={(tier) => setBadgeTier(b.id, tier)}
              />
            ))}
          </BadgeCategorySection>
        ))}
      </div>

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-30 -translate-x-1/2 rounded-md border border-green-700 bg-green-900/90 px-4 py-2 text-sm text-green-200 shadow-lg sm:bottom-4">
          {toast}
        </div>
      )}

      {!editMode && stagedList.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-700 bg-slate-900/95 p-3 backdrop-blur sm:left-auto sm:right-4 sm:bottom-4 sm:w-96 sm:rounded-lg sm:border">
          <div className="mx-auto max-w-5xl sm:mx-0">
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-300">
              Staged Badge Purchases ({stagedList.length})
            </h4>
            <ul className="mb-2 max-h-32 space-y-1 overflow-y-auto text-sm">
              {stagedList.map((badgeId) => {
                const badge = getBadgeById(badgeId)!;
                const owned = profile.badges[badgeId] ?? 'None';
                const nextTier = BADGE_TIER_ORDER[BADGE_TIER_ORDER.indexOf(owned) + 1];
                const check = checkNextTierPurchase(badge, owned, profile.attributes, profile.heightInches, Number.MAX_SAFE_INTEGER);
                return (
                  <li key={badgeId} className="flex items-center justify-between text-slate-200">
                    <span>
                      {badge.name} <span className="text-slate-400">→ {nextTier}</span>
                    </span>
                    <span className="text-amber-400">{check.cost} XP</span>
                  </li>
                );
              })}
            </ul>
            <div className="flex items-center justify-between gap-2 border-t border-slate-700 pt-2">
              <span className="text-sm text-slate-300">
                Total: <span className="font-semibold text-amber-400">{totalStagedCost} XP</span>{' '}
                <span className="text-xs text-slate-500">({remainingXp} left)</span>
              </span>
              <div className="flex gap-2">
                <button
                  onClick={clearStaged}
                  className="rounded-md border border-slate-600 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-slate-400"
                >
                  Clear
                </button>
                <button
                  onClick={confirmUpgrades}
                  className="rounded-md bg-green-500 px-4 py-1.5 text-xs font-semibold text-green-950 hover:bg-green-400"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ScreenContainer>
  );
}
