import { costToIncrement } from '../../lib/attributes';
import { ATTR_MIN, ATTR_MAX } from '../../types/player';
import type { AttributeDef } from '../../types/player';
import { StatInput } from '../shared/StatInput';

export function AttributeRow({
  attr,
  value,
  staged,
  remainingXp,
  onStage,
  onUnstage,
  editMode = false,
  onEditValue,
}: {
  attr: AttributeDef;
  value: number;
  staged: number;
  remainingXp: number;
  onStage: () => void;
  onUnstage: () => void;
  editMode?: boolean;
  onEditValue?: (value: number) => void;
}) {
  const stagedValue = value + staged;
  const atCap = stagedValue >= ATTR_MAX;
  const nextUnitCost = costToIncrement(stagedValue);
  const affordable = !atCap && remainingXp >= nextUnitCost;

  if (editMode) {
    return (
      <div className="rounded-md bg-slate-800 px-3 py-2">
        <StatInput
          label={attr.label}
          value={value}
          min={ATTR_MIN}
          max={ATTR_MAX}
          onChange={(v) => onEditValue?.(v)}
        />
      </div>
    );
  }

  return (
    <div className="rounded-md bg-slate-800 px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-sm text-slate-200">{attr.label}</p>
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          {staged > 0 && (
            <button
              onClick={onUnstage}
              className="rounded-md bg-slate-700 px-2 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-600"
            >
              −1
            </button>
          )}
          <span className="w-14 text-right text-lg font-bold text-white">
            {value}
            {staged > 0 && <span className="text-amber-400"> →{stagedValue}</span>}
          </span>
          <button
            onClick={onStage}
            disabled={!affordable}
            className="rounded-md bg-sky-600 px-3 py-1 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-500 hover:bg-sky-500"
            title={atCap ? 'At cap (99)' : affordable ? `Stage +1 for ${nextUnitCost} XP` : `Need ${nextUnitCost} XP`}
          >
            {atCap ? 'MAX' : `+1 (${nextUnitCost})`}
          </button>
        </div>
      </div>
    </div>
  );
}
