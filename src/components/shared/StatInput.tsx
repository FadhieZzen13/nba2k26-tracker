import { useEffect, useState } from 'react';

interface StatInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  suffix?: string;
  className?: string;
}

export function StatInput({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  disabled = false,
  suffix,
  className = '',
}: StatInputProps) {
  // Free-typing draft, decoupled from the clamped `value` prop so a user can type
  // multi-digit numbers (e.g. "80") without every keystroke snapping to `min`.
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = (raw: string) => {
    if (raw === '' || raw === '-' || Number.isNaN(Number(raw))) {
      setDraft(String(value));
      return;
    }
    let n = Number(raw);
    if (min !== undefined) n = Math.max(min, n);
    if (max !== undefined) n = Math.min(max, n);
    setDraft(String(n));
    if (n !== value) onChange(n);
  };

  return (
    <label className={`flex flex-col gap-1 text-sm ${className}`}>
      <span className="text-slate-300">{label}</span>
      <div className="flex items-center gap-1">
        <input
          type="number"
          inputMode="numeric"
          className="w-full rounded-md border border-slate-600 bg-slate-800 px-2 py-1 text-slate-100 focus:border-sky-400 focus:outline-none disabled:opacity-50"
          value={draft}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              commit(e.currentTarget.value);
              e.currentTarget.blur();
            }
          }}
        />
        {suffix && <span className="text-xs text-slate-400">{suffix}</span>}
      </div>
    </label>
  );
}
