export type TabKey = 'dashboard' | 'log' | 'history' | 'attributes' | 'badges' | 'achievements';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'log', label: 'Log Game' },
  { key: 'history', label: 'History' },
  { key: 'attributes', label: 'Attributes' },
  { key: 'badges', label: 'Badges' },
  { key: 'achievements', label: 'Achievements' },
];

export function NavTabs({ active, onChange }: { active: TabKey; onChange: (t: TabKey) => void }) {
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-slate-700 px-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {TABS.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`shrink-0 whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors sm:px-4 ${
            active === t.key
              ? 'border-b-2 border-sky-400 text-white'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}
