import { useState } from 'react';
import { AppStateProvider, useAppState } from './state/useAppState';
import { NavTabs, type TabKey } from './components/layout/NavTabs';
import { ProfileSwitcher } from './components/layout/ProfileSwitcher';
import { OnboardingWizard } from './components/onboarding/OnboardingWizard';
import { DashboardScreen } from './components/dashboard/DashboardScreen';
import { LogGameScreen } from './components/log-game/LogGameScreen';
import { HistoryScreen } from './components/history/HistoryScreen';
import { AttributesScreen } from './components/attributes/AttributesScreen';
import { BadgesScreen } from './components/badges/BadgesScreen';
import { AchievementsScreen } from './components/achievements/AchievementsScreen';

function AppInner() {
  const { activeState } = useAppState();
  const [tab, setTab] = useState<TabKey>('dashboard');
  const [onboarding, setOnboarding] = useState(false);

  const showOnboarding = onboarding || activeState === null;

  if (showOnboarding) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100">
        <OnboardingWizard onComplete={() => setOnboarding(false)} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3 py-3 sm:px-4">
        <h1 className="text-base font-bold text-white sm:text-lg">
          <span className="sm:hidden">MyNBA Tracker</span>
          <span className="hidden sm:inline">NBA 2K26 MyNBA Progression Tracker</span>
        </h1>
        <ProfileSwitcher onNewSave={() => setOnboarding(true)} />
      </header>
      <NavTabs active={tab} onChange={setTab} />
      <main>
        {tab === 'dashboard' && <DashboardScreen />}
        {tab === 'log' && <LogGameScreen />}
        {tab === 'history' && <HistoryScreen />}
        {tab === 'attributes' && <AttributesScreen />}
        {tab === 'badges' && <BadgesScreen />}
        {tab === 'achievements' && <AchievementsScreen />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <AppInner />
    </AppStateProvider>
  );
}
