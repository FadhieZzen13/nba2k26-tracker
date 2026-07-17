import { ATTRIBUTE_DEFS_BY_CATEGORY, ATTRIBUTE_CATEGORIES } from '../../data/attributes';
import { ATTR_MIN, ATTR_MAX } from '../../types/player';
import { StatInput } from '../shared/StatInput';
import { AttributeCategorySection } from '../attributes/AttributeCategorySection';

export function StartingAttributesStep({
  attributes,
  setAttr,
}: {
  attributes: Record<string, number>;
  setAttr: (id: string, value: number) => void;
}) {
  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-400">
        Enter the player&apos;s <strong>current in-game ratings</strong> at the moment Player Progression is switched off.
        These seed your attribute costs and badge eligibility immediately (not defaulted to 25).
      </p>
      {ATTRIBUTE_CATEGORIES.map((cat) => (
        <AttributeCategorySection key={cat} title={cat}>
          {ATTRIBUTE_DEFS_BY_CATEGORY[cat].map((a) => (
            <StatInput
              key={a.id}
              label={a.label}
              value={attributes[a.id] ?? ATTR_MIN}
              min={ATTR_MIN}
              max={ATTR_MAX}
              onChange={(v) => setAttr(a.id, v)}
            />
          ))}
        </AttributeCategorySection>
      ))}
    </div>
  );
}
