import { create } from 'zustand';
import { GamificationState, BadgeId, Badge } from '../types';
import { ALL_BADGES, BADGE_POINTS } from '../constants/achievements';
import { getLevelForPoints } from '../constants/levels';
import { saveData, loadData } from '../utils/storage';

const DEFAULT_STATE: GamificationState = {
  currentStreak: 0,
  longestStreak: 0,
  lastCheckInDate: null,
  budgetScore: 0,
  totalPoints: 0,
  level: 1,
  badges: ALL_BADGES,
  weeklyReviewDone: false,
  lastWeeklyReviewDate: null,
};

interface GamificationStore extends GamificationState {
  newlyUnlockedBadge: Badge | null;
  init: () => Promise<void>;
  checkIn: () => { streakContinued: boolean; newStreak: number };
  unlockBadge: (id: BadgeId) => void;
  addPoints: (points: number) => void;
  updateBudgetScore: (score: number) => void;
  setBudgetScore: (score: number) => void;
  completeWeeklyReview: () => void;
  clearNewBadge: () => void;
  reset: () => void;
  persist: () => Promise<void>;
}

export const useGamificationStore = create<GamificationStore>((set, get) => ({
  ...DEFAULT_STATE,
  newlyUnlockedBadge: null,

  init: async () => {
    const saved = await loadData<GamificationState>('GAMIFICATION');
    if (saved) {
      // Merge saved badges with any new badges from updates
      const mergedBadges = ALL_BADGES.map(badge => {
        const savedBadge = saved.badges?.find(b => b.id === badge.id);
        return savedBadge ?? badge;
      });
      set({ ...saved, badges: mergedBadges });
    }
  },

  checkIn: () => {
    const { currentStreak, longestStreak, lastCheckInDate } = get();
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();

    let newStreak = 1;
    let streakContinued = false;

    if (lastCheckInDate === yesterday) {
      newStreak = currentStreak + 1;
      streakContinued = true;
    } else if (lastCheckInDate === today) {
      // Already checked in today
      return { streakContinued: true, newStreak: currentStreak };
    }

    const newLongest = Math.max(longestStreak, newStreak);

    set({
      currentStreak: newStreak,
      longestStreak: newLongest,
      lastCheckInDate: today,
    });

    get().addPoints(10 + (newStreak > 7 ? 5 : 0)); // bonus for long streaks

    // Check streak badges
    if (newStreak === 1 && !get().badges.find(b => b.id === 'first_checkin')?.isUnlocked) {
      get().unlockBadge('first_checkin');
    }
    if (newStreak >= 7 && !get().badges.find(b => b.id === 'seven_day_streak')?.isUnlocked) {
      get().unlockBadge('seven_day_streak');
    }
    if (newStreak >= 30 && !get().badges.find(b => b.id === 'thirty_day_streak')?.isUnlocked) {
      get().unlockBadge('thirty_day_streak');
    }

    get().persist();
    return { streakContinued, newStreak };
  },

  unlockBadge: (id) => {
    const badge = get().badges.find(b => b.id === id);
    if (!badge || badge.isUnlocked) return;

    const unlockedBadge: Badge = {
      ...badge,
      isUnlocked: true,
      unlockedAt: new Date().toISOString(),
    };

    set(state => ({
      badges: state.badges.map(b => b.id === id ? unlockedBadge : b),
      newlyUnlockedBadge: unlockedBadge,
    }));

    get().addPoints(BADGE_POINTS[id] ?? 50);
    get().persist();
  },

  addPoints: (points) => {
    set(state => {
      const newTotal = state.totalPoints + points;
      const newLevel = getLevelForPoints(newTotal).level;
      return { totalPoints: newTotal, level: newLevel };
    });
    get().persist();
  },

  updateBudgetScore: (score) => {
    set({ budgetScore: score });
    // Award points based on score
    if (score >= 80) get().addPoints(5);
    else if (score >= 60) get().addPoints(2);
    get().persist();
  },

  setBudgetScore: (score) => {
    set({ budgetScore: score });
  },

  completeWeeklyReview: () => {
    const today = new Date().toISOString();
    set({ weeklyReviewDone: true, lastWeeklyReviewDate: today });
    get().addPoints(50);
    if (!get().badges.find(b => b.id === 'monthly_reviewer')?.isUnlocked) {
      get().unlockBadge('monthly_reviewer');
    }
    get().persist();
  },

  clearNewBadge: () => set({ newlyUnlockedBadge: null }),

  reset: () => {
    set({ ...DEFAULT_STATE, badges: ALL_BADGES, newlyUnlockedBadge: null });
    get().persist();
  },

  persist: async () => {
    const state = get();
    const data: GamificationState = {
      currentStreak: state.currentStreak,
      longestStreak: state.longestStreak,
      lastCheckInDate: state.lastCheckInDate,
      budgetScore: state.budgetScore,
      totalPoints: state.totalPoints,
      level: state.level,
      badges: state.badges,
      weeklyReviewDone: state.weeklyReviewDone,
      lastWeeklyReviewDate: state.lastWeeklyReviewDate,
    };
    await saveData('GAMIFICATION', data);
  },
}));
