import { create } from "zustand";
import { persist, StateStorage, createJSONStorage } from "zustand/middleware";
import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';
import { getLocalDateStr, getLocalTomorrowStr, getLocalYesterdayStr } from "@/utils/dateUtils";
import { getAllTopics } from "@/data/vocabulary";

// Shared storage adapter for Capacitor (native) and localStorage (web).
// Also used by parent backup/export so web & native behave identically.
export const appStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (Capacitor.isNativePlatform()) {
      const { value } = await Preferences.get({ key: name });
      return value;
    }
    return typeof localStorage !== "undefined" ? localStorage.getItem(name) : null;
  },
  setItem: async (name: string, value: string): Promise<void> => {
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key: name, value });
    } else if (typeof localStorage !== "undefined") {
      localStorage.setItem(name, value);
    }
  },
  removeItem: async (name: string): Promise<void> => {
    if (Capacitor.isNativePlatform()) {
      await Preferences.remove({ key: name });
    } else if (typeof localStorage !== "undefined") {
      localStorage.removeItem(name);
    }
  },
};

// ===== SRS (Spaced Repetition) Types =====
export interface SRSCard {
  wordEn: string;
  categoryId: string;
  nextReview: string; // ISO date string
  interval: number;   // days until next review
  easeFactor: number; // SM-2 ease factor (min 1.3)
  repetitions: number;
}

// SRS cards are keyed by "categoryId:wordEn" so homonyms in different topics
// (e.g. "Orange" in colors vs fruits) never collide.
export const makeSrsKey = (categoryId: string, wordEn: string): string =>
  `${categoryId}:${wordEn.trim().toLowerCase()}`;

export function resolveSrsKey(
  cards: Record<string, SRSCard>,
  wordEn: string,
  categoryId?: string
): string | undefined {
  const normalized = wordEn.trim().toLowerCase();
  if (categoryId) {
    const exact = makeSrsKey(categoryId, normalized);
    if (cards[exact]) return exact;
  }
  const byWord = Object.keys(cards).find((key) => {
    const card = cards[key];
    return card && card.wordEn.trim().toLowerCase() === normalized &&
      (!categoryId || card.categoryId === categoryId);
  });
  return byWord;
}

// SM-2 quality ratings
export type SRSQuality = 0 | 1 | 2 | 3 | 4 | 5;
// 0-1: complete blackout, 2: wrong but remembered after seeing answer
// 3: correct with difficulty, 4: correct, 5: perfect/easy

// ===== Daily Reward =====
const DAILY_REWARDS = [2, 3, 4, 5, 6, 8, 10]; // Stars per day in a 7-day cycle

// ===== Khu Vui Chơi (trò chơi 3-5 tuổi) =====
export interface GameProgress {
  plays: number;
  starsEarned: number;
  bestStars: number;
  completed: number;
  lastPlayed: string;
}

interface ProgressState {
  learnedWords: Record<string, string[]>; // categoryId -> learned word EN names
  streak: number;
  lastActiveDate: string;
  totalStars: number;      // spendable balance
  lifetimeStars: number;   // total ever earned, never decreases — used for unlocks & badges
  dailyStarAwards: Record<string, string>; // awardKey -> dateStr, prevents repeat farming
  quizHighScore: number;
  unlockedStickers: string[];

  // Khu Vui Chơi (trò chơi 3-5 tuổi)
  gameProgress: Record<string, GameProgress>;
  recordGamePlay: (gameId: string, level: number, stars: number, completed: boolean) => void;

  srsCards: Record<string, SRSCard>; // key = "categoryId:wordEn"
  
  // Daily Reward
  lastDailyReward: string;     // ISO date of last claim
  dailyRewardStreak: number;   // consecutive days claimed

  // Screen Time
  screenTimeLimit: number; // in minutes. 0 = unlimited
  dailyPlayTime: number; // in seconds
  lastPlayDate: string; // ISO date to reset time
  screenTimeResetToken: number; // bumps when parent resets today's time
  syncDayRollover: () => void;

  markWordLearned: (categoryId: string, wordEn: string) => void;
  addStars: (count: number) => void;
  awardDailyStars: (key: string, count: number) => number;
  spendStars: (count: number) => boolean;
  updateStreak: () => void;
  setQuizHighScore: (score: number) => void;
  unlockSticker: (id: string) => void;
  resetProgress: () => void;

  // AI API Keys
  aiApiKeys: string[];
  addApiKey: (key: string) => void;
  removeApiKey: (key: string) => void;

  // SRS actions
  addToSRS: (categoryId: string, wordEn: string) => void;
  reviewWord: (wordEn: string, quality: SRSQuality, categoryId?: string) => void;
  findSrsCardByWord: (wordEn: string, categoryId?: string) => SRSCard | undefined;
  getDueWords: () => SRSCard[];
  
  // Daily Reward actions
  canClaimDailyReward: () => boolean;
  claimDailyReward: () => number; // returns stars earned

  // Screen Time actions
  incrementPlayTime: () => void;
  addPlayTime: (seconds: number) => void;
  setScreenTimeLimit: (limit: number) => void;
  resetDailyPlayTime: () => void;

  // Music BGM
  bgmEnabled: boolean;
  toggleBgm: () => void;
  setBgmEnabled: (enabled: boolean) => void;

  // Badges & Achievements
  unlockedBadges: string[];
  unlockBadge: (badgeId: string) => void;

  // Daily Chest Quest
  dailyWordsLearned: Record<string, string[]>; // dateStr -> words learned today
  hasClaimedDailyChest: Record<string, boolean>; // dateStr -> boolean
  claimDailyChest: () => number;

  // Weekly Study History & Smart Cache
  studyHistory: Record<string, number>; // dateStr -> seconds
  getWeeklyStudyStats: () => { dayLabel: string; dateStr: string; minutes: number; isToday: boolean }[];
  clearTempCache: () => { freedKB: number };

  // Guided 10-minute lesson
  sessionsCompleted: number;
  lastSessionDate: string;
  recordSession: () => void;

  // 100% English Immersion Mode
  immersionMode: boolean;
  toggleImmersionMode: () => void;

  // Cool Tablet & Battery Saver Eco Mode
  ecoMode: boolean;
  toggleEcoMode: () => void;
}

const getTodayStr = () => getLocalDateStr();

// SM-2 Algorithm Implementation
function calculateSM2(card: SRSCard, quality: SRSQuality): Partial<SRSCard> {
  let { interval, easeFactor, repetitions } = card;

  if (quality >= 3) {
    // Correct response
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 3;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions += 1;
  } else {
    // Incorrect - reset
    repetitions = 0;
    interval = 1;
  }

  // Update ease factor
  easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;

  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + interval);

  return {
    interval,
    easeFactor: Math.round(easeFactor * 100) / 100,
    repetitions,
    nextReview: getLocalDateStr(nextDate),
  };
}

export const useAppStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      learnedWords: {},
      streak: 0,
      lastActiveDate: "",
      totalStars: 0,
      lifetimeStars: 0,
      dailyStarAwards: {},
      quizHighScore: 0,
      unlockedStickers: [],
      gameProgress: {},
      srsCards: {},
      lastDailyReward: "",
      dailyRewardStreak: 0,
      screenTimeLimit: 30, // Default 30 mins
      dailyPlayTime: 0,
      lastPlayDate: "",
      screenTimeResetToken: 0,
      aiApiKeys: [],
      studyHistory: {},
      sessionsCompleted: 0,
      lastSessionDate: "",
      bgmEnabled: false,
      unlockedBadges: [],
      dailyWordsLearned: {},
      hasClaimedDailyChest: {},
      immersionMode: false,
      ecoMode: false,

      toggleBgm: () => {
        set({ bgmEnabled: !get().bgmEnabled });
      },

      setBgmEnabled: (enabled: boolean) => {
        set({ bgmEnabled: enabled });
      },

      toggleImmersionMode: () => {
        set({ immersionMode: !get().immersionMode });
      },

      toggleEcoMode: () => {
        const next = !get().ecoMode;
        set({ ecoMode: next });
        if (typeof document !== "undefined") {
          document.body.classList.toggle("eco-mode", next);
        }
      },

      unlockBadge: (badgeId) => {
        const current = get().unlockedBadges || [];
        if (!current.includes(badgeId)) {
          set({ unlockedBadges: [...current, badgeId] });
        }
      },

      claimDailyChest: () => {
        const today = getTodayStr();
        const claimed = get().hasClaimedDailyChest || {};
        if (claimed[today]) return 0;
        
        const currentWords = get().dailyWordsLearned?.[today] || [];
        if (currentWords.length < 3) return 0;

        set({
          hasClaimedDailyChest: { ...claimed, [today]: true },
        });
        get().addStars(10);
        get().unlockBadge("badge_daily_chest");
        return 10;
      },

      markWordLearned: (categoryId, wordEn) => {
        const current = get().learnedWords;
        const catWords = current[categoryId] || [];
        if (!catWords.includes(wordEn)) {
          set({
            learnedWords: {
              ...current,
              [categoryId]: [...catWords, wordEn],
            },
          });
          get().addToSRS(categoryId, wordEn);
        }

        // Track daily unique words learned
        const today = getTodayStr();
        const currentDailyMap = get().dailyWordsLearned || {};
        const todayWords = currentDailyMap[today] || [];
        if (!todayWords.includes(wordEn)) {
          set({
            dailyWordsLearned: {
              ...currentDailyMap,
              [today]: [...todayWords, wordEn],
            },
          });
        }

        // Auto check badge criteria
        const totalLearnedCount = Object.values(get().learnedWords).flat().length;
        if (totalLearnedCount >= 10) get().unlockBadge("badge_words_10");
        if (totalLearnedCount >= 30) get().unlockBadge("badge_words_30");
        if (totalLearnedCount >= 50) get().unlockBadge("badge_words_50");
      },

      addStars: (count) => {
        if (count <= 0) return;
        const lifetime = get().lifetimeStars + count;
        set({
          totalStars: get().totalStars + count,
          lifetimeStars: lifetime,
        });
        if (lifetime >= 50) get().unlockBadge("badge_stars_50");
        if (lifetime >= 100) get().unlockBadge("badge_stars_100");
      },

      awardDailyStars: (key, count) => {
        const today = getTodayStr();
        const awards = get().dailyStarAwards || {};
        if (awards[key] === today) return 0;
        set({ dailyStarAwards: { ...awards, [key]: today } });
        get().addStars(count);
        return count;
      },

      recordGamePlay: (gameId, level, stars, completed) => {
        const key = `${gameId}:${level}`;
        const current = get().gameProgress || {};
        const prev = current[key];
        set({
          gameProgress: {
            ...current,
            [key]: {
              plays: (prev?.plays || 0) + 1,
              starsEarned: (prev?.starsEarned || 0) + stars,
              bestStars: Math.max(prev?.bestStars || 0, stars),
              completed: (prev?.completed || 0) + (completed ? 1 : 0),
              lastPlayed: getTodayStr(),
            },
          },
        });
      },

      spendStars: (count) => {
        const currentStars = get().totalStars;
        if (currentStars >= count) {
          set({ totalStars: currentStars - count });
          return true;
        }
        return false;
      },

      unlockSticker: (id) => {
        const current = get().unlockedStickers;
        if (!current.includes(id)) {
          set({ unlockedStickers: [...current, id] });
        }
      },

      updateStreak: () => {
        const today = getTodayStr();
        const last = get().lastActiveDate;
        if (last === today) return;

        const yesterdayStr = getLocalYesterdayStr();

        const newStreak = last === yesterdayStr ? get().streak + 1 : 1;
        set({
          streak: newStreak,
          lastActiveDate: today,
        });

        if (newStreak >= 3) get().unlockBadge("badge_streak_3");
        if (newStreak >= 7) get().unlockBadge("badge_streak_7");
      },

      setQuizHighScore: (score) => {
        if (score > get().quizHighScore) {
          set({ quizHighScore: score });
        }
        if (score >= 8) get().unlockBadge("badge_quiz_master");
      },

      resetProgress: () => {
        set({
          learnedWords: {},
          streak: 0,
          lastActiveDate: "",
          totalStars: 0,
          lifetimeStars: 0,
          dailyStarAwards: {},
          quizHighScore: 0,
          unlockedStickers: [],
          gameProgress: {},
          unlockedBadges: [],
          dailyWordsLearned: {},
          hasClaimedDailyChest: {},
          srsCards: {},
          lastDailyReward: "",
          dailyRewardStreak: 0,
          dailyPlayTime: 0,
          studyHistory: {},
          sessionsCompleted: 0,
          lastSessionDate: "",
        });
      },

      // ===== AI API Keys =====
      addApiKey: (key) => {
        const current = get().aiApiKeys || [];
        if (!current.includes(key)) {
          set({ aiApiKeys: [...current, key] });
        }
      },

      removeApiKey: (key) => {
        const current = get().aiApiKeys || [];
        set({ aiApiKeys: current.filter((k) => k !== key) });
      },

      // ===== SRS Actions =====
      addToSRS: (categoryId, wordEn) => {
        const cards = get().srsCards || {};
        const key = makeSrsKey(categoryId, wordEn);
        if (cards[key]) return; // Already in SRS

        set({
          srsCards: {
            ...cards,
            [key]: {
              wordEn,
              categoryId,
              nextReview: getLocalTomorrowStr(),
              interval: 1,
              easeFactor: 2.5,
              repetitions: 0,
            },
          },
        });
      },

      findSrsCardByWord: (wordEn, categoryId) => {
        const cards = get().srsCards || {};
        const key = resolveSrsKey(cards, wordEn, categoryId);
        return key ? cards[key] : undefined;
      },

      reviewWord: (wordEn, quality, categoryId) => {
        const cards = get().srsCards || {};
        const key = resolveSrsKey(cards, wordEn, categoryId);
        if (!key) return;
        const card = cards[key];

        const updates = calculateSM2(card, quality);
        set({
          srsCards: {
            ...cards,
            [key]: { ...card, ...updates },
          },
        });
      },

      getDueWords: () => {
        const today = getTodayStr();
        const cards = get().srsCards || {};
        return Object.values(cards).filter(
          (card) => card && card.nextReview && card.nextReview <= today
        );
      },

      // ===== Guided 10-minute lesson (max 1 counted session per day) =====
      recordSession: () => {
        const today = getTodayStr();
        if (get().lastSessionDate === today) return;
        set({
          sessionsCompleted: (get().sessionsCompleted || 0) + 1,
          lastSessionDate: today,
        });
      },

      // ===== Daily Reward Actions =====
      canClaimDailyReward: () => {
        const today = getTodayStr();
        return get().lastDailyReward !== today;
      },

      claimDailyReward: () => {
        const today = getTodayStr();
        if (!get().canClaimDailyReward()) return 0;

        const last = get().lastDailyReward;
        const yesterdayStr = getLocalYesterdayStr();

        const isConsecutive = last === yesterdayStr;
        const newStreak = isConsecutive ? get().dailyRewardStreak + 1 : 1;
        const dayIndex = (newStreak - 1) % DAILY_REWARDS.length;
        const stars = DAILY_REWARDS[dayIndex];

        set({
          lastDailyReward: today,
          dailyRewardStreak: newStreak,
        });
        get().addStars(stars);

        return stars;
      },

      // ===== Screen Time Actions =====
      syncDayRollover: () => {
        const today = getTodayStr();
        if (get().lastPlayDate !== today) {
          set({ dailyPlayTime: 0, lastPlayDate: today });
        }
      },

      addPlayTime: (seconds: number) => {
        if (seconds <= 0) return;
        const today = getTodayStr();
        const last = get().lastPlayDate;
        const currentHistory = get().studyHistory || {};
        const todaySeconds = (last === today ? (currentHistory[today] || 0) : 0) + seconds;
        const updatedHistory = { ...currentHistory, [today]: todaySeconds };

        if (last !== today) {
          // Reset if new day
          set({ dailyPlayTime: seconds, lastPlayDate: today, studyHistory: updatedHistory });
        } else {
          set({ dailyPlayTime: get().dailyPlayTime + seconds, studyHistory: updatedHistory });
        }
      },

      incrementPlayTime: () => {
        get().addPlayTime(1);
      },

      setScreenTimeLimit: (limit: number) => {
        set({ screenTimeLimit: limit });
      },

      resetDailyPlayTime: () => {
        set((state) => ({
          dailyPlayTime: 0,
          lastPlayDate: getTodayStr(),
          studyHistory: { ...(state.studyHistory || {}), [getTodayStr()]: 0 },
          screenTimeResetToken: state.screenTimeResetToken + 1,
        }));
      },

      getWeeklyStudyStats: () => {
        const history = get().studyHistory || {};
        const todayStr = getTodayStr();
        const todayPlayTime = get().dailyPlayTime || 0;
        
        // Compute last 7 days ending today
        const days = [];
        const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dateStr = getLocalDateStr(d);
          const dayOfWeek = dayNames[d.getDay()];
          const seconds = dateStr === todayStr 
            ? Math.max(history[dateStr] || 0, todayPlayTime)
            : (history[dateStr] || 0);
          const minutes = Math.round((seconds / 60) * 10) / 10;
          days.push({
            dayLabel: dayOfWeek,
            dateStr,
            minutes,
            isToday: dateStr === todayStr,
          });
        }
        return days;
      },

      clearTempCache: () => {
        let freedBytes = 0;
        try {
          if (typeof window !== "undefined") {
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
              const k = localStorage.key(i);
              if (k && (k.startsWith("temp_") || k.startsWith("log_") || k.includes("debug"))) {
                const value = localStorage.getItem(k) || "";
                freedBytes += new Blob([k + value]).size;
                keysToRemove.push(k);
              }
            }
            keysToRemove.forEach(k => localStorage.removeItem(k));
          }
        } catch (e) {
          console.error("Failed to clear temp cache", e);
        }
        return { freedKB: Math.round((freedBytes / 1024) * 10) / 10 };
      },
    }),
    {
      name: "kidstar-progress",
      version: 2,
      storage: createJSONStorage(() => appStorage),
      migrate: (persisted: unknown, version: number) => {
        const state = (persisted || {}) as Partial<ProgressState>;
        const totalStars = typeof state.totalStars === "number" ? state.totalStars : 0;
        const today = getTodayStr();

        // Migrate legacy wordEn-keyed SRS cards to "categoryId:wordEn"
        const migratedCards: Record<string, SRSCard> = {};
        for (const [key, card] of Object.entries(state.srsCards || {})) {
          if (!card || !card.wordEn) continue;
          const categoryId =
            card.categoryId ||
            getAllTopics().find((t) =>
              t.items.some((i) => i.en.toLowerCase() === card.wordEn.toLowerCase())
            )?.id ||
            "unknown";
          const newKey = key.includes(":") ? key : makeSrsKey(categoryId, card.wordEn);
          if (!migratedCards[newKey]) {
            migratedCards[newKey] = { ...card, categoryId };
          }
        }

        void version;
        return {
          ...state,
          lifetimeStars:
            typeof state.lifetimeStars === "number" ? state.lifetimeStars : totalStars,
          dailyStarAwards: state.dailyStarAwards || {},
          screenTimeResetToken: state.screenTimeResetToken || 0,
          srsCards: migratedCards,
          dailyPlayTime: state.lastPlayDate === today ? state.dailyPlayTime || 0 : 0,
          lastPlayDate: today,
        } as ProgressState;
      },
    }
  )
);
