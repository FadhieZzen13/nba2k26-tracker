import { useAppState } from '../../state/useAppState';
import { ScreenContainer } from '../layout/ScreenContainer';
import { OverallCard } from './OverallCard';
import { MultiplierControl } from './MultiplierControl';
import { TeamTracker } from './TeamTracker';
import { BadgeTierSummary } from './BadgeTierSummary';
import { AwardsPanel } from './AwardsPanel';
import { SeasonAverages } from './SeasonAverages';
import { RecentGamesList } from './RecentGamesList';

export function DashboardScreen() {
  const { activeState } = useAppState();
  if (!activeState) return null;
  const { profile, games, awards } = activeState;

  return (
    <ScreenContainer title="Dashboard" subtitle={`${profile.name} · ${profile.position} · ${profile.heightFeet}'${profile.heightInchesPart}"`}>
      <div className="space-y-4">
        <OverallCard profile={profile} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <MultiplierControl profile={profile} />
          <TeamTracker profile={profile} />
        </div>
        <BadgeTierSummary profile={profile} />
        <AwardsPanel awards={awards} currentSeason={profile.currentSeason} />
        <SeasonAverages games={games} />
        <RecentGamesList games={games} />
      </div>
    </ScreenContainer>
  );
}
