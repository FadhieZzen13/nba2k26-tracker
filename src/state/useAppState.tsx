import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ProfilesStore, OnboardingInput } from '../types/store';
import type { AppState, PlayerProfile } from '../types/profile';
import type { GameStats, GameLog, CareerStats } from '../types/game';
import type { BadgeTier } from '../types/badges';
import type { AwardEntry, AwardTypeId } from '../types/awards';
import { BADGE_TIER_ORDER } from '../types/badges';
import { ATTR_MIN, ATTR_MAX } from '../types/player';
import { getBadgeById } from '../data/badges';
import { getAchievementById, type AchievementDefExt } from '../data/achievements';
import { computeGameXP, levelForXP } from '../lib/xp';
import { applyAttributeIncrement, computeOverall } from '../lib/attributes';
import { checkNextTierPurchase } from '../lib/badges';
import { evaluateAchievements } from '../lib/achievements';
import { loadStore, saveStore, downloadPlayer } from '../lib/storage';
import { createProfile as createProfileFn, uuid } from '../lib/newProfile';

function mergeUnlocked(existing: string[], adds: string[]): string[] {
  const set = new Set(existing);
  for (const a of adds) set.add(a);
  return [...set];
}

// An achievement counts as unlocked if its plain id OR any `id::badgeId` per-badge marker is present.
export function isUnlocked(profile: PlayerProfile, id: string): boolean {
  return profile.achievementsUnlocked.some((u) => u === id || u.startsWith(id + '::'));
}

function applyGameToCareer(career: CareerStats, stats: GameStats): CareerStats {
  const t = career.totals;
  const won = stats.won;
  return {
    gamesPlayed: career.gamesPlayed + 1,
    wins: career.wins + (won ? 1 : 0),
    currentWinStreak: won ? career.currentWinStreak + 1 : 0,
    totals: {
      pts: t.pts + stats.pts,
      reb: t.reb + stats.reb,
      ast: t.ast + stats.ast,
      stl: t.stl + stats.stl,
      blk: t.blk + stats.blk,
      tov: t.tov + stats.tov,
      fgm: t.fgm + stats.fgm,
      fga: t.fga + stats.fga,
      tpm: t.tpm + stats.tpm,
      tpa: t.tpa + stats.tpa,
      ftm: t.ftm + stats.ftm,
      fta: t.fta + stats.fta,
      won: false,
    },
    badgesAtGoldPlus: career.badgesAtGoldPlus,
  };
}

function applyXpGain(profile: PlayerProfile, xpEarned: number, unlockedIds: string[]): PlayerProfile {
  const xpTotal = profile.xpTotal + xpEarned;
  return {
    ...profile,
    xpTotal,
    xpAvailable: profile.xpAvailable + xpEarned,
    level: levelForXP(xpTotal),
    achievementsUnlocked: mergeUnlocked(profile.achievementsUnlocked, unlockedIds),
  };
}

function buildGameLog(
  stats: GameStats,
  season: string,
  opponent: string,
  xpEarned: number,
  multiplier: number,
  unlockedIds: string[]
): GameLog {
  return {
    id: uuid(),
    date: new Date().toISOString().slice(0, 10),
    season,
    opponent,
    stats,
    xpEarned,
    multiplierApplied: multiplier,
    achievementsUnlocked: unlockedIds,
  };
}

function countGoldPlus(badges: Record<string, BadgeTier>): number {
  let n = 0;
  for (const id of Object.keys(badges)) {
    if (BADGE_TIER_ORDER.indexOf(badges[id]) >= BADGE_TIER_ORDER.indexOf('Gold')) n++;
  }
  return n;
}

function checkOverallAchievements(
  prevOverall: number,
  newOverall: number,
  already: string[]
): { unlocked: string[]; bonusXp: number } {
  const out: { unlocked: string[]; bonusXp: number } = { unlocked: [], bonusXp: 0 };
  const defs = [
    { id: 'overall90', threshold: 90 },
    { id: 'overall99', threshold: 99 },
  ];
  for (const d of defs) {
    if (prevOverall < d.threshold && newOverall >= d.threshold && !already.includes(d.id)) {
      out.unlocked.push(d.id);
      out.bonusXp += getAchievementById(d.id)?.xpReward ?? 0;
    }
  }
  return out;
}

function checkBadgeAchievements(
  prevTier: BadgeTier,
  newTier: BadgeTier,
  badgeId: string,
  already: string[],
  badgesAtGoldPlus: number
): { unlocked: string[]; bonusXp: number } {
  const out: { unlocked: string[]; bonusXp: number } = { unlocked: [], bonusXp: 0 };
  const reward = (id: string) => getAchievementById(id)?.xpReward ?? 0;

  if (prevTier === 'None' && newTier !== 'None' && !already.includes('firstBadge')) {
    out.unlocked.push('firstBadge');
    out.bonusXp += reward('firstBadge');
  }
  if (BADGE_TIER_ORDER.indexOf(newTier) >= BADGE_TIER_ORDER.indexOf('Gold') && !already.includes('firstGold::' + badgeId)) {
    out.unlocked.push('firstGold::' + badgeId);
    out.bonusXp += reward('firstGold');
  }
  if (BADGE_TIER_ORDER.indexOf(newTier) >= BADGE_TIER_ORDER.indexOf('HallOfFame') && !already.includes('firstHof::' + badgeId)) {
    out.unlocked.push('firstHof::' + badgeId);
    out.bonusXp += reward('firstHof');
  }
  if (newTier === 'Legend' && !already.includes('firstLegend::' + badgeId)) {
    out.unlocked.push('firstLegend::' + badgeId);
    out.bonusXp += reward('firstLegend');
  }
  if (badgesAtGoldPlus >= 10 && !already.includes('badgeCollector')) {
    out.unlocked.push('badgeCollector');
    out.bonusXp += reward('badgeCollector');
  }
  if (badgesAtGoldPlus >= 40 && !already.includes('badgeLegend')) {
    out.unlocked.push('badgeLegend');
    out.bonusXp += reward('badgeLegend');
  }
  return out;
}

export interface LogGameResult {
  xpEarned: number;
  unlocked: AchievementDefExt[];
}
export interface SpendAttrResult {
  success: boolean;
  cost?: number;
  newValue?: number;
  unlocked: AchievementDefExt[];
}
export interface PurchaseBadgeResult {
  success: boolean;
  nextTier?: BadgeTier;
  cost?: number;
  unlocked: AchievementDefExt[];
  reason?: 'maxed' | 'stat-gate-not-met' | 'insufficient-xp';
}

export interface AppStateApi {
  store: ProfilesStore;
  activeState: AppState | null;
  activeProfileId: string | null;
  profileList: { id: string; name: string; position: string; overall: number }[];
  createProfile: (input: OnboardingInput) => AppState;
  switchProfile: (id: string) => void;
  logGame: (stats: GameStats, season?: string, opponent?: string, overrideMultiplier?: number) => LogGameResult;
  spendXpOnAttribute: (attrId: string) => SpendAttrResult;
  purchaseBadgeTier: (badgeId: string) => PurchaseBadgeResult;
  setMultiplier: (n: number) => void;
  setCurrentTeam: (team: string) => void;
  addAward: (typeId: AwardTypeId, season: string) => AwardEntry;
  removeAward: (awardId: string) => void;
  setAttributeValue: (attrId: string, value: number) => void;
  setBadgeTier: (badgeId: string, tier: BadgeTier) => void;
  exportPlayer: (id: string) => void;
  importPlayer: (state: AppState) => { importedName: string };
}

const Ctx = createContext<AppStateApi | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<ProfilesStore>(() => loadStore());
  const storeRef = useRef(store);

  function commit(nextStore: ProfilesStore) {
    storeRef.current = nextStore;
    setStore(nextStore);
    saveStore(nextStore);
  }

  const api = useMemo<AppStateApi>(() => {
    const activeId = storeRef.current.activeProfileId;
    const current = activeId ? storeRef.current.profiles[activeId] : null;

    const profileList = Object.values(storeRef.current.profiles).map((st) => ({
      id: st.profile.id,
      name: st.profile.name,
      position: st.profile.position,
      overall: computeOverall(st.profile.attributes),
    }));

    function createProfile(input: OnboardingInput): AppState {
      const newState = createProfileFn(input);
      const id = newState.profile.id;
      const nextStore: ProfilesStore = {
        ...storeRef.current,
        profiles: { ...storeRef.current.profiles, [id]: newState },
        activeProfileId: id,
      };
      commit(nextStore);
      return newState;
    }

    function switchProfile(id: string) {
      if (!storeRef.current.profiles[id]) return;
      commit({ ...storeRef.current, activeProfileId: id });
    }

    function logGame(stats: GameStats, season?: string, opponent?: string, overrideMultiplier?: number): LogGameResult {
      const st = storeRef.current.profiles[storeRef.current.activeProfileId!];
      const multiplier = overrideMultiplier ?? st.profile.multiplier;
      const seasonLabel = season && season.trim() ? season.trim() : st.profile.currentSeason;
      const opponentLabel = opponent && opponent.trim() ? opponent.trim() : 'Unknown';

      // 1. Compute everything OUTSIDE setState.
      const postCareer = applyGameToCareer(st.career, stats);
      const tentative = buildGameLog(stats, seasonLabel, opponentLabel, 0, multiplier, []);
      const { unlocked, bonusXp } = evaluateAchievements(tentative, postCareer, st.profile.achievementsUnlocked);
      const xpEarned = computeGameXP(stats, multiplier, bonusXp);
      const finalGameLog = { ...tentative, xpEarned };
      const profileWithXp = applyXpGain(st.profile, xpEarned, unlocked.map((a) => a.id));
      const nextProfile: PlayerProfile = { ...profileWithXp, currentSeason: seasonLabel };
      const nextState: AppState = { profile: nextProfile, games: [...st.games, finalGameLog], career: postCareer, awards: st.awards };

      // 2. Write the already-computed value.
      const nextStore: ProfilesStore = {
        ...storeRef.current,
        profiles: { ...storeRef.current.profiles, [st.profile.id]: nextState },
      };
      commit(nextStore);

      // 3. Return directly from the action.
      return { xpEarned, unlocked };
    }

    function spendXpOnAttribute(attrId: string): SpendAttrResult {
      const st = storeRef.current.profiles[storeRef.current.activeProfileId!];
      const { profile: incremented, cost, newValue, changed } = applyAttributeIncrement(st.profile, attrId);
      if (!changed) return { success: false, unlocked: [] };

      const prevOverall = computeOverall(st.profile.attributes);
      const newOverall = computeOverall(incremented.attributes);
      const ov = checkOverallAchievements(prevOverall, newOverall, st.profile.achievementsUnlocked);
      const finalProfile = ov.bonusXp > 0 ? applyXpGain(incremented, ov.bonusXp, ov.unlocked) : incremented;
      const nextState: AppState = { ...st, profile: finalProfile };
      const nextStore: ProfilesStore = {
        ...storeRef.current,
        profiles: { ...storeRef.current.profiles, [st.profile.id]: nextState },
      };
      commit(nextStore);

      return {
        success: true,
        cost,
        newValue,
        unlocked: ov.unlocked.map((id) => getAchievementById(id)).filter(Boolean) as AchievementDefExt[],
      };
    }

    function purchaseBadgeTier(badgeId: string): PurchaseBadgeResult {
      const st = storeRef.current.profiles[storeRef.current.activeProfileId!];
      const badge = getBadgeById(badgeId)!;
      const owned = st.profile.badges[badgeId];
      const check = checkNextTierPurchase(badge, owned, st.profile.attributes, st.profile.heightInches, st.profile.xpAvailable);
      if (!check.canPurchase) {
        return { success: false, reason: check.reason, nextTier: check.nextTier, unlocked: [] };
      }
      const nextTier = check.nextTier!;
      const cost = check.cost!;
      const nextBadges = { ...st.profile.badges, [badgeId]: nextTier };
      const badgesAtGoldPlus = countGoldPlus(nextBadges);
      const badgeAch = checkBadgeAchievements(owned, nextTier, badgeId, st.profile.achievementsUnlocked, badgesAtGoldPlus);

      const profileWithBadge: PlayerProfile = {
        ...st.profile,
        badges: nextBadges,
        xpSpent: st.profile.xpSpent + cost,
        xpAvailable: st.profile.xpAvailable - cost,
      };
      const finalProfile = badgeAch.bonusXp > 0
        ? applyXpGain(profileWithBadge, badgeAch.bonusXp, badgeAch.unlocked)
        : profileWithBadge;
      const nextCareer: CareerStats = { ...st.career, badgesAtGoldPlus };
      const nextState: AppState = { profile: finalProfile, games: st.games, career: nextCareer, awards: st.awards };
      const nextStore: ProfilesStore = {
        ...storeRef.current,
        profiles: { ...storeRef.current.profiles, [st.profile.id]: nextState },
      };
      commit(nextStore);

      return {
        success: true,
        nextTier,
        cost,
        unlocked: badgeAch.unlocked.map((id) => getAchievementById(id)).filter(Boolean) as AchievementDefExt[],
      };
    }

    function setMultiplier(n: number) {
      const st = storeRef.current.profiles[storeRef.current.activeProfileId!];
      const clamped = Math.max(0.1, n);
      const nextState: AppState = { ...st, profile: { ...st.profile, multiplier: clamped } };
      const nextStore: ProfilesStore = {
        ...storeRef.current,
        profiles: { ...storeRef.current.profiles, [st.profile.id]: nextState },
      };
      commit(nextStore);
    }

    function setCurrentTeam(team: string) {
      const st = storeRef.current.profiles[storeRef.current.activeProfileId!];
      const nextState: AppState = { ...st, profile: { ...st.profile, currentTeam: team } };
      const nextStore: ProfilesStore = {
        ...storeRef.current,
        profiles: { ...storeRef.current.profiles, [st.profile.id]: nextState },
      };
      commit(nextStore);
    }

    function addAward(typeId: AwardTypeId, season: string): AwardEntry {
      const st = storeRef.current.profiles[storeRef.current.activeProfileId!];
      const entry: AwardEntry = {
        id: uuid(),
        typeId,
        season: season.trim() || st.profile.currentSeason,
        awardedAt: new Date().toISOString(),
      };
      const nextState: AppState = { ...st, awards: [...st.awards, entry] };
      const nextStore: ProfilesStore = {
        ...storeRef.current,
        profiles: { ...storeRef.current.profiles, [st.profile.id]: nextState },
      };
      commit(nextStore);
      return entry;
    }

    function removeAward(awardId: string) {
      const st = storeRef.current.profiles[storeRef.current.activeProfileId!];
      const nextState: AppState = { ...st, awards: st.awards.filter((a) => a.id !== awardId) };
      const nextStore: ProfilesStore = {
        ...storeRef.current,
        profiles: { ...storeRef.current.profiles, [st.profile.id]: nextState },
      };
      commit(nextStore);
    }

    // Edit-mode overrides: free-form corrections to sync with a real save.
    // No XP cost/refund, no stat-gate checks, no achievement grants.
    function setAttributeValue(attrId: string, value: number) {
      const st = storeRef.current.profiles[storeRef.current.activeProfileId!];
      const clamped = Math.max(ATTR_MIN, Math.min(ATTR_MAX, Math.round(value)));
      const nextProfile: PlayerProfile = {
        ...st.profile,
        attributes: { ...st.profile.attributes, [attrId]: clamped },
      };
      const nextState: AppState = { ...st, profile: nextProfile };
      const nextStore: ProfilesStore = {
        ...storeRef.current,
        profiles: { ...storeRef.current.profiles, [st.profile.id]: nextState },
      };
      commit(nextStore);
    }

    function setBadgeTier(badgeId: string, tier: BadgeTier) {
      const st = storeRef.current.profiles[storeRef.current.activeProfileId!];
      const nextBadges: Record<string, BadgeTier> = { ...st.profile.badges, [badgeId]: tier };
      const badgesAtGoldPlus = countGoldPlus(nextBadges);
      const nextProfile: PlayerProfile = { ...st.profile, badges: nextBadges };
      const nextCareer: CareerStats = { ...st.career, badgesAtGoldPlus };
      const nextState: AppState = { ...st, profile: nextProfile, career: nextCareer };
      const nextStore: ProfilesStore = {
        ...storeRef.current,
        profiles: { ...storeRef.current.profiles, [st.profile.id]: nextState },
      };
      commit(nextStore);
    }

    function exportPlayer(id: string) {
      const target = storeRef.current.profiles[id];
      if (!target) return;
      downloadPlayer(target);
    }

    function importPlayer(state: AppState): { importedName: string } {
      const existing = storeRef.current.profiles[state.profile.id];
      let imported: AppState = state;
      if (existing) {
        const newId = uuid();
        imported = {
          ...state,
          profile: {
            ...state.profile,
            id: newId,
            name: state.profile.name + ' (imported)',
          },
        };
      }
      const key = imported.profile.id;
      const nextStore: ProfilesStore = {
        ...storeRef.current,
        profiles: { ...storeRef.current.profiles, [key]: imported },
      };
      commit(nextStore);
      return { importedName: imported.profile.name };
    }

    return {
      store: storeRef.current,
      activeState: current,
      activeProfileId: activeId,
      profileList,
      createProfile,
      switchProfile,
      logGame,
      spendXpOnAttribute,
      purchaseBadgeTier,
      setMultiplier,
      setCurrentTeam,
      addAward,
      removeAward,
      setAttributeValue,
      setBadgeTier,
      exportPlayer,
      importPlayer,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useAppState(): AppStateApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppState must be used within AppStateProvider');
  return v;
}
