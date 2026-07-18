import { useRef, useState } from 'react';
import { useAppState } from '../../state/useAppState';
import { validateImportedState, ImportValidationError } from '../../lib/storage';

export function ProfileSwitcher({ onNewSave }: { onNewSave: () => void }) {
  const { profileList, activeProfileId, switchProfile, exportPlayer, importPlayer } = useAppState();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const active = profileList.find((p) => p.id === activeProfileId);

  function handleImportClick() {
    setError(null);
    setSuccess(null);
    fileInputRef.current?.click();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const state = validateImportedState(parsed);
        const { importedName } = importPlayer(state);
        setSuccess(`Imported "${importedName}"`);
        setOpen(false);
      } catch (err) {
        setError(err instanceof ImportValidationError ? err.message : 'Failed to parse JSON file.');
      }
    };
    reader.onerror = () => setError('Failed to read file.');
    reader.readAsText(file);
  }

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
          <div className="mt-1 border-t border-slate-700 px-3 py-2">
            <div className="flex gap-2">
              <button
                disabled={!active}
                onClick={() => {
                  if (active) exportPlayer(active.id);
                }}
                className="flex-1 rounded-md border border-slate-600 bg-slate-700 px-2 py-1.5 text-xs text-slate-100 hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Export
              </button>
              <button
                onClick={handleImportClick}
                className="flex-1 rounded-md border border-slate-600 bg-slate-700 px-2 py-1.5 text-xs text-slate-100 hover:border-slate-400"
              >
                Import
              </button>
            </div>
            {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
            {success && <p className="mt-2 text-xs text-green-400">{success}</p>}
          </div>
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

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
