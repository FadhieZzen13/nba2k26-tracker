import { useState } from 'react';
import { useAppState } from '../../state/useAppState';

export function ProfileSwitcher({ onNewSave }: { onNewSave: () => void }) {
  const { profileList, activeProfileId, switchProfile } = useAppState();
  const [open, setOpen] = useState(false);

  const active = profileList.find((p) => p.id === activeProfileId);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex max-w-[55vw] items-center gap-2 rounded-md border border-slate-600 bg-slate-800 px-3 py-1.5 text-sm text-slate-100 hover:border-slate-400 sm:max-w-none"
      >
        <span className="truncate font-semibold">{active ? active.name : 'No save'}</span>
        {active && <span className="hidden shrink-0 text-xs text-slate-400 sm:inline">OVR {active.overall}</span>}
        <span className="shrink-0 text-xs text-slate-400">▾</span>
      </button>

      {open && (
        <div className="absolute right-0 z-20 mt-1 w-[min(16rem,85vw)] rounded-md border border-slate-600 bg-slate-800 py-1 shadow-lg">
          {profileList.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                switchProfile(p.id);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-700 ${
                p.id === activeProfileId ? 'bg-slate-700' : ''
              }`}
            >
              <span className="text-slate-100">{p.name}</span>
              <span className="text-xs text-slate-400">
                {p.position} · OVR {p.overall}
              </span>
            </button>
          ))}
          <button
            onClick={() => {
              setOpen(false);
              onNewSave();
            }}
            className="mt-1 w-full border-t border-slate-700 px-3 py-2 text-left text-sm font-semibold text-sky-400 hover:bg-slate-700"
          >
            + New Save
          </button>
        </div>
      )}
    </div>
  );
}
