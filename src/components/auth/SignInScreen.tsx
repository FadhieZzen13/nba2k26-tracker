import { useState } from 'react';
import { useAuth } from '../../state/useAuth';
import { useAppState } from '../../state/useAppState';

export function SignInScreen() {
  const { signInWithEmail, verifyOtp, configured } = useAuth();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Enter your email.');
      return;
    }
    setSubmitting(true);
    const { error: err } = await signInWithEmail(trimmed);
    setSubmitting(false);
    if (err) {
      setError(err);
      return;
    }
    setInfo(`We sent a 6-digit code to ${trimmed}. It expires in a few minutes.`);
    setStep('code');
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = code.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      setError('Enter the 6-digit code.');
      return;
    }
    setSubmitting(true);
    const { error: err } = await verifyOtp(email.trim(), trimmed);
    setSubmitting(false);
    if (err) {
      setError(err);
      return;
    }
    // onAuthStateChange flips the auth gate in App.tsx; nothing else to do here.
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-8">
        <h1 className="text-2xl font-bold text-white">Sign in to sync</h1>
        <p className="mt-1 text-sm text-slate-400">
          {step === 'email'
            ? 'Use your email for a one-time code. No password.'
            : 'Enter the code we just sent to your inbox.'}
        </p>

        {!configured && (
          <p className="mt-4 rounded-md border border-amber-700/60 bg-amber-900/30 px-3 py-2 text-xs text-amber-300">
            Cloud sync isn't configured on this build, so sign-in will fail. Ask the developer to
            set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.
          </p>
        )}

        {step === 'email' ? (
          <form onSubmit={handleSendCode} className="mt-6 space-y-3">
            <input
              type="email"
              inputMode="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-md border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-400 focus:outline-none"
            />
            {error && <p className="text-xs text-red-400">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-sky-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40 hover:bg-sky-400"
            >
              {submitting ? 'Sending…' : 'Send code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="mt-6 space-y-3">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className="w-full rounded-md border border-slate-600 bg-slate-800 px-3 py-2 text-center text-lg tracking-[0.5em] text-slate-100 placeholder-slate-600 focus:border-sky-400 focus:outline-none"
            />
            {error && <p className="text-xs text-red-400">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-green-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40 hover:bg-green-400"
            >
              {submitting ? 'Verifying…' : 'Verify & sign in'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setCode('');
                setError(null);
                setInfo(null);
              }}
              className="w-full text-xs text-slate-400 hover:text-slate-200"
            >
              ← Use a different email
            </button>
          </form>
        )}

        {info && <p className="mt-4 text-xs text-green-400">{info}</p>}
      </div>
    </div>
  );
}

// Small header control: sync-status chip + sign out. Rendered next to ProfileSwitcher.
export function SyncStatusChip() {
  const { syncStatus } = useAppState();
  const label =
    syncStatus === 'synced'
      ? 'Synced'
      : syncStatus === 'syncing'
      ? 'Syncing…'
      : syncStatus === 'error'
      ? 'Sync error'
      : 'Offline';
  const color =
    syncStatus === 'synced'
      ? 'border-green-700/60 bg-green-900/30 text-green-300'
      : syncStatus === 'syncing'
      ? 'border-sky-700/60 bg-sky-900/30 text-sky-300'
      : syncStatus === 'error'
      ? 'border-red-700/60 bg-red-900/30 text-red-300'
      : 'border-slate-700 bg-slate-800 text-slate-400';
  return (
    <span
      className={`hidden items-center gap-1 rounded-md border px-2 py-1 text-xs sm:inline-flex ${color}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

export function SignOutButton() {
  const { signOut } = useAuth();
  return (
    <button
      onClick={() => signOut()}
      className="rounded-md border border-slate-600 bg-slate-800 px-2 py-1.5 text-xs text-slate-200 hover:border-slate-400"
    >
      Sign out
    </button>
  );
}
