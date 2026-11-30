/**
 * Gamification & Persistence Utilities for "Game of Life" MVP Stage 1
 * Separates XP, Level, Daily Strike (Streak), Date Simulation, and localStorage logic.
 */

export const STORAGE_KEY = 'game_of_life_mvp_v1';
export const XP_PER_LEVEL = 100;

/**
 * Formats a Date object or YYYY-MM-DD string into a normalized 'YYYY-MM-DD' string (local time).
 * @param {Date|string} [dateInput]
 * @returns {string} YYYY-MM-DD
 */
export function formatDateISO(dateInput = new Date()) {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    return dateInput;
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a YYYY-MM-DD string into a human-readable Indonesian date.
 * @param {string} dateStr YYYY-MM-DD
 * @returns {string}
 */
export function formatDisplayDate(dateStr) {
  if (!dateStr) return '-';
  const [year, month, day] = dateStr.split('-').map(Number);
  const dateObj = new Date(year, month - 1, day);
  return dateObj.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Adds a specified number of days to a 'YYYY-MM-DD' date string.
 * @param {string} dateStr YYYY-MM-DD
 * @param {number} daysToAdd
 * @returns {string} YYYY-MM-DD
 */
export function addDaysISO(dateStr, daysToAdd = 1) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  d.setDate(d.getDate() + daysToAdd);
  return formatDateISO(d);
}

/**
 * Calculates the exact calendar day difference between two 'YYYY-MM-DD' dates (dateB - dateA).
 * @param {string|null} dateA YYYY-MM-DD (earlier date, e.g. lastStrikeDate)
 * @param {string|null} dateB YYYY-MM-DD (later date, e.g. currentDate)
 * @returns {number|null} Number of days between dateA and dateB
 */
export function getDayDifference(dateA, dateB) {
  if (!dateA || !dateB) return null;
  const [yA, mA, dA] = dateA.split('-').map(Number);
  const [yB, mB, dB] = dateB.split('-').map(Number);
  const utcA = Date.UTC(yA, mA - 1, dA);
  const utcB = Date.UTC(yB, mB - 1, dB);
  const MS_PER_DAY = 1000 * 60 * 60 * 24;
  return Math.round((utcB - utcA) / MS_PER_DAY);
}

/**
 * Calculates player level based on total XP.
 * Every 100 XP increases the level by 1 (0-99 XP = Level 1, 100-199 XP = Level 2, etc.).
 * @param {number} totalXp
 * @returns {number}
 */
export function calculateLevel(totalXp) {
  const safeXp = Math.max(0, Number(totalXp) || 0);
  return Math.floor(safeXp / XP_PER_LEVEL) + 1;
}

/**
 * Calculates detailed XP progress metrics for the current level.
 * @param {number} totalXp
 * @returns {{
 *   level: number,
 *   totalXp: number,
 *   currentLevelXp: number,
 *   xpForNextLevel: number,
 *   xpRemainingForNextLevel: number,
 *   progressPercentage: number
 * }}
 */
export function calculateXpStats(totalXp) {
  const safeXp = Math.max(0, Number(totalXp) || 0);
  const level = calculateLevel(safeXp);
  const currentLevelXp = safeXp % XP_PER_LEVEL;
  const xpForNextLevel = XP_PER_LEVEL;
  const xpRemainingForNextLevel = XP_PER_LEVEL - currentLevelXp;
  const progressPercentage = Math.min(100, Math.round((currentLevelXp / XP_PER_LEVEL) * 100));

  return {
    level,
    totalXp: safeXp,
    currentLevelXp,
    xpForNextLevel,
    xpRemainingForNextLevel,
    progressPercentage,
  };
}

/**
 * Checks whether the player has already earned their Daily Strike today.
 * @param {string|null} lastStrikeDate YYYY-MM-DD
 * @param {string} currentDate YYYY-MM-DD
 * @returns {boolean}
 */
export function hasEarnedStrikeToday(lastStrikeDate, currentDate) {
  if (!lastStrikeDate || !currentDate) return false;
  return lastStrikeDate === currentDate;
}

/**
 * Evaluates and normalizes streak state for a given currentDate.
 * If more than 1 calendar day has elapsed since lastStrikeDate (diff > 1),
 * the streak is broken and resets to 0.
 *
 * @param {{
 *   dailyStrike: number,
 *   lastStrikeDate: string | null,
 *   currentDate: string
 * }} params
 * @returns {{
 *   dailyStrike: number,
 *   hasStrikeToday: boolean,
 *   isStreakBroken: boolean,
 *   daysSinceLastStrike: number | null
 * }}
 */
export function evaluateStreakStatus({ dailyStrike, lastStrikeDate, currentDate }) {
  const safeStreak = Math.max(0, Number(dailyStrike) || 0);
  if (!lastStrikeDate) {
    return {
      dailyStrike: 0,
      hasStrikeToday: false,
      isStreakBroken: false,
      daysSinceLastStrike: null,
    };
  }

  const diff = getDayDifference(lastStrikeDate, currentDate);

  // Same day: strike already earned today
  if (diff === 0) {
    return {
      dailyStrike: safeStreak,
      hasStrikeToday: true,
      isStreakBroken: false,
      daysSinceLastStrike: 0,
    };
  }

  // Next consecutive day: streak is still alive, waiting for today's first completed quest
  if (diff === 1) {
    return {
      dailyStrike: safeStreak,
      hasStrikeToday: false,
      isStreakBroken: false,
      daysSinceLastStrike: 1,
    };
  }

  // Missed more than 1 day (or invalid past date): streak resets to 0
  return {
    dailyStrike: 0,
    hasStrikeToday: false,
    isStreakBroken: safeStreak > 0 && diff > 1,
    daysSinceLastStrike: diff,
  };
}

/**
 * Computes the updated gamification state when a quest is toggled (completed or uncompleted).
 *
 * Rules:
 * 1. Checking an incomplete quest:
 *    - Adds quest.xp to totalXp
 *    - Updates level automatically
 *    - If this is the FIRST quest completed today:
 *      - If previous streak was broken (diff > 1), resets base streak to 0 first, then +1 => 1
 *      - If consecutive day (diff === 1) or starting fresh, increments dailyStrike by +1
 *      - Sets lastStrikeDate = currentDate
 * 2. Unchecking a completed quest (undo support):
 *    - Subtracts quest.xp from totalXp (min 0)
 *    - If no completed quests remain today, reverts today's strike increment cleanly
 *
 * @param {object} state Current application state
 * @param {string} questId ID of the quest being toggled
 * @returns {{ nextState: object, event: object | null }}
 */
export function toggleQuestCompletion(state, questId) {
  const targetQuest = state.quests.find((q) => q.id === questId);
  if (!targetQuest) {
    return { nextState: state, event: null };
  }

  const isCompleting = !targetQuest.completed;
  const currentDate = state.currentDate;
  const prevXpStats = calculateXpStats(state.totalXp);

  const updatedQuests = state.quests.map((q) =>
    q.id === questId
      ? {
          ...q,
          completed: isCompleting,
          completedAt: isCompleting ? currentDate : null,
        }
      : q
  );

  if (isCompleting) {
    const newTotalXp = state.totalXp + Number(targetQuest.xp || 0);
    const nextXpStats = calculateXpStats(newTotalXp);
    const leveledUp = nextXpStats.level > prevXpStats.level;

    // Evaluate current streak validity before applying today's strike
    const streakEval = evaluateStreakStatus({
      dailyStrike: state.dailyStrike,
      lastStrikeDate: state.lastStrikeDate,
      currentDate,
    });

    let nextDailyStrike = streakEval.dailyStrike;
    let nextLastStrikeDate = state.lastStrikeDate;
    let nextPreTodayStrike = state.preTodayStrike ?? streakEval.dailyStrike;
    let nextPreTodayStrikeDate = state.preTodayStrikeDate ?? state.lastStrikeDate;
    let strikeIncremented = false;

    if (!streakEval.hasStrikeToday) {
      // Save snapshot before today's first completion so accidental uncheck can revert accurately
      nextPreTodayStrike = streakEval.dailyStrike;
      nextPreTodayStrikeDate = streakEval.isStreakBroken ? null : state.lastStrikeDate;

      nextDailyStrike = streakEval.dailyStrike + 1;
      nextLastStrikeDate = currentDate;
      strikeIncremented = true;
    }

    const nextState = {
      ...state,
      totalXp: newTotalXp,
      dailyStrike: nextDailyStrike,
      lastStrikeDate: nextLastStrikeDate,
      preTodayStrike: nextPreTodayStrike,
      preTodayStrikeDate: nextPreTodayStrikeDate,
      quests: updatedQuests,
    };

    return {
      nextState,
      event: {
        type: 'QUEST_COMPLETED',
        questTitle: targetQuest.title,
        xpGained: targetQuest.xp,
        leveledUp,
        newLevel: nextXpStats.level,
        strikeIncremented,
        newStrike: nextDailyStrike,
      },
    };
  } else {
    // Undo completion
    const newTotalXp = Math.max(0, state.totalXp - Number(targetQuest.xp || 0));
    const remainingCompletedToday = updatedQuests.some((q) => q.completed);

    let nextDailyStrike = state.dailyStrike;
    let nextLastStrikeDate = state.lastStrikeDate;

    // If the user unchecked the only quest completed today, revert today's strike bonus
    if (!remainingCompletedToday && state.lastStrikeDate === currentDate) {
      nextDailyStrike = Math.max(0, state.preTodayStrike ?? state.dailyStrike - 1);
      nextLastStrikeDate = state.preTodayStrikeDate ?? null;
    }

    const nextState = {
      ...state,
      totalXp: newTotalXp,
      dailyStrike: nextDailyStrike,
      lastStrikeDate: nextLastStrikeDate,
      quests: updatedQuests,
    };

    return {
      nextState,
      event: {
        type: 'QUEST_UNCHECKED',
        questTitle: targetQuest.title,
        xpLost: targetQuest.xp,
      },
    };
  }
}

/**
 * Advances the application state to the next calendar day (or by N days).
 * Resets all daily quests' completed flags to false and evaluates whether
 * the Daily Strike is preserved (if yesterday had a strike) or reset to 0
 * (if a full day passed without any completed quest).
 *
 * @param {object} state Current application state
 * @param {number} [daysToAdvance=1] Number of days to advance (default 1)
 * @returns {{ nextState: object, streakReset: boolean, previousStreak: number }}
 */
export function advanceToNextDay(state, daysToAdvance = 1) {
  const nextDate = addDaysISO(state.currentDate, daysToAdvance);
  const previousStreak = state.dailyStrike;

  const streakEval = evaluateStreakStatus({
    dailyStrike: state.dailyStrike,
    lastStrikeDate: state.lastStrikeDate,
    currentDate: nextDate,
  });

  const resetQuests = state.quests.map((q) => ({
    ...q,
    completed: false,
    completedAt: null,
  }));

  const nextState = {
    ...state,
    currentDate: nextDate,
    dailyStrike: streakEval.dailyStrike,
    // If streak was broken (>1 day without activity), clear lastStrikeDate so UI clearly reflects 0 streak
    lastStrikeDate: streakEval.isStreakBroken ? null : state.lastStrikeDate,
    preTodayStrike: streakEval.dailyStrike,
    preTodayStrikeDate: streakEval.isStreakBroken ? null : state.lastStrikeDate,
    quests: resetQuests,
  };

  return {
    nextState,
    streakReset: streakEval.isStreakBroken,
    previousStreak,
  };
}

/**
 * Default initial state for first-time visitors.
 */
export function getInitialState() {
  const today = formatDateISO(new Date());
  return {
    endGoal: {
      title: 'Menjadi Full-Stack Software Engineer & Meluncurkan Produk SaaS Mandiri',
      category: 'Karier & Mastery',
      targetNote: 'Fokus konsisten setiap hari minimal 1 misi selesai untuk menjaga momentum.',
      updatedAt: today,
    },
    totalXp: 40,
    dailyStrike: 0,
    lastStrikeDate: null,
    preTodayStrike: 0,
    preTodayStrikeDate: null,
    currentDate: today,
    quests: [
      {
        id: 'quest-1',
        title: 'Deep Work Coding / Belajar Arsitektur Sistem (60 Menit)',
        xp: 50,
        category: 'Intelligence',
        completed: false,
        completedAt: null,
      },
      {
        id: 'quest-2',
        title: 'Olahraga / Latihan Fisik Ringan (30 Menit)',
        xp: 30,
        category: 'Vitality',
        completed: false,
        completedAt: null,
      },
      {
        id: 'quest-3',
        title: 'Membaca Buku / Dokumentasi Teknis (15 Halaman)',
        xp: 25,
        category: 'Wisdom',
        completed: false,
        completedAt: null,
      },
      {
        id: 'quest-4',
        title: 'Review Progres Harian & Rencana Esok Hari',
        xp: 20,
        category: 'Discipline',
        completed: false,
        completedAt: null,
      },
    ],
  };
}

/**
 * Loads state from localStorage safely and normalizes streak status for the saved/active date.
 * @returns {object}
 */
export function loadStateFromStorage() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return getInitialState();
    }
    const parsed = JSON.parse(raw);
    const fallback = getInitialState();

    const currentDate = parsed.currentDate || fallback.currentDate;
    const lastStrikeDate = parsed.lastStrikeDate || null;
    const rawStreak = typeof parsed.dailyStrike === 'number' ? parsed.dailyStrike : 0;

    // Evaluate if streak is still valid on the active date
    const streakEval = evaluateStreakStatus({
      dailyStrike: rawStreak,
      lastStrikeDate,
      currentDate,
    });

    return {
      ...fallback,
      ...parsed,
      endGoal:
        typeof parsed.endGoal === 'string'
          ? {
              title: parsed.endGoal,
              category: 'Tujuan Utama',
              targetNote: 'Fokus konsisten setiap hari untuk mencapai Tujuan Akhir.',
              updatedAt: currentDate,
            }
          : {
              ...fallback.endGoal,
              ...(parsed.endGoal || {}),
            },
      totalXp: Math.max(0, Number(parsed.totalXp) || 0),
      dailyStrike: streakEval.dailyStrike,
      lastStrikeDate: streakEval.isStreakBroken ? null : lastStrikeDate,
      currentDate,
      quests: Array.isArray(parsed.quests) ? parsed.quests : fallback.quests,
    };
  } catch (err) {
    console.error('Failed to load Game of Life state from localStorage:', err);
    return getInitialState();
  }
}

/**
 * Saves state to localStorage safely.
 * @param {object} state
 */
export function saveStateToStorage(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to save Game of Life state to localStorage:', err);
  }
}
