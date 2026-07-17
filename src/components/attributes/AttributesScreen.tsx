import { useMemo, useState } from 'react';
import { useAppState } from '../../state/useAppState';
import { ScreenContainer } from '../layout/ScreenContainer';
import { ATTRIBUTE_DEFS_BY_CATEGORY, ATTRIBUTE_CATEGORIES, getAttributeLabel } from '../../data/attributes';
import { AttributeCategorySection } from './AttributeCategorySection';
import { AttributeRow } from './AttributeRow';
import { costForRange } from '../../lib/attributes';
import { ATTR_MIN, ATTR_MAX } from '../../types/player';

export function AttributesScreen() {
  const { activeState, spendXpOnAttribute, setAttributeValue } = useAppState();
  const [staged, setStaged] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);

  const profile = activeState?.profile;

  const totalStagedCost = useMemo(() => {
    if (!profile) return 0;
    let total = 0;
    for (const attrId of Object.keys(staged)) {
      const base = profile.attributes[attrId] ?? ATTR_MIN;
      total += costForRange(base, base + staged[attrId]);
    }
    return total;
  }, [staged, profile]);

  if (!activeState || !profile) return null;

  const remainingXp = profile.xpAvailable - totalStagedCost;

  const stageOne = (attrId: string) => {
    const base = profile.attributes[attrId] ?? ATTR_MIN;
    const current = staged[attrId] ?? 0;
    if (base + current >= ATTR_MAX) return;
    setStaged((s) => ({ ...s, [attrId]: current + 1 }));
  };

  const unstageOne = (attrId: string) => {
    setStaged((s) => {
      const next = { ...s };
      const current = next[attrId] ?? 0;
      if (current <= 1) delete next[attrId];
      else next[attrId] = current - 1;
      return next;
    });
  };

  const clearStaged = () => setStaged({});

  const confirmUpgrades = () => {
    let totalUnlocked = 0;
    for (const [attrId, count] of Object.entries(staged)) {
      for (let i = 0; i < count; i++) {
        const res = spendXpOnAttribute(attrId);
        if (res.success) totalUnlocked += res.unlocked.length;
      }
    }
    setStaged({});
    setToast(`Upgrades confirmed! ${totalUnlocked > 0 ? `${totalUnlocked} achievement(s) unlocked.` : ''}`);
    setTimeout(() => setToast(null), 2500);
  };

  const stagedEntries = Object.entries(staged).filter(([, c]) => c > 0);

  const toggleEditMode = () => {
    setStaged({});
    setEditMode((e) => !e);
  };

  return (
    <ScreenContainer title="Attributes" subtitle={`XP Available: ${profile.xpAvailable}`}>
      <div className="mb-4 flex items-center justify-between gap-2 rounded-lg border border-slate-700 bg-slate-800/40 p-3">
        <p className="text-xs text-slate-400">
          {editMode
            ? 'Edit Mode: type any value directly — no XP cost, for syncing to your real save.'
            : 'Stage +1 upgrades below, then confirm to spend XP.'}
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
        {ATTRIBUTE_CATEGORIES.map((cat) => (
          <AttributeCategorySection key={cat} title={cat}>
            {ATTRIBUTE_DEFS_BY_CATEGORY[cat].map((a) => (
              <AttributeRow
                key={a.id}
                attr={a}
                value={profile.attributes[a.id] ?? ATTR_MIN}
                staged={staged[a.id] ?? 0}
                remainingXp={remainingXp}
                onStage={() => stageOne(a.id)}
                onUnstage={() => unstageOne(a.id)}
                editMode={editMode}
                onEditValue={(v) => setAttributeValue(a.id, v)}
              />
            ))}
          </AttributeCategorySection>
        ))}
      </div>

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-30 -translate-x-1/2 rounded-md border border-green-700 bg-green-900/90 px-4 py-2 text-sm text-green-200 shadow-lg sm:bottom-4">
          {toast}
        </div>
      )}

      {!editMode && stagedEntries.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-700 bg-slate-900/95 p-3 backdrop-blur sm:left-auto sm:right-4 sm:bottom-4 sm:w-96 sm:rounded-lg sm:border">
          <div className="mx-auto max-w-5xl sm:mx-0">
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-300">
              Staged Upgrades ({stagedEntries.length})
            </h4>
            <ul className="mb-2 max-h-32 space-y-1 overflow-y-auto text-sm">
              {stagedEntries.map(([attrId, count]) => {
                const base = profile.attributes[attrId] ?? ATTR_MIN;
                return (
                  <li key={attrId} className="flex items-center justify-between text-slate-200">
                    <span>
                      {getAttributeLabel(attrId)}{' '}
                      <span className="text-slate-400">
                        {base} → {base + count}
                      </span>
                    </span>
                    <span className="text-amber-400">{costForRange(base, base + count)} XP</span>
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
