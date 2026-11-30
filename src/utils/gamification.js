/**
 * Gamification, Roadmap Sync & Persistence Utilities for "Game of Life"
 * Separates XP, Level, Daily Strike (Streak), Rest Day protection, Roadmap Day Sync, and localStorage logic.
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
 * @param {string|null} dateA YYYY-MM-DD
 * @param {string|null} dateB YYYY-MM-DD
 * @returns {number|null}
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
 * Calculates player level based on total XP (every 100 XP = +1 Level).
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
 */
export function calculateXpStats(totalXp) {
  const safeXp = Math.max(0, Number(totalXp) || 0);
  const level = calculateLevel(safeXp);
  const currentLevelXp = safeXp % XP_PER_LEVEL;
  const xpForNextLevel = XP_PER_LEVEL;
  const xpRemainingForNextLevel = XP_PER_LEVEL - currentLevelXp;
  const progressPercentage = Math.min(
    100,
    Math.round((currentLevelXp / XP_PER_LEVEL) * 100)
  );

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
 * If more than 1 calendar day has elapsed since effectiveLastStrikeDate (diff > 1),
 * the streak is broken and resets to 0.
 */
export function evaluateStreakStatus({
  dailyStrike,
  lastStrikeDate,
  restProtectedDate = null,
  currentDate,
}) {
  const safeStreak = Math.max(0, Number(dailyStrike) || 0);
  if (!lastStrikeDate && !restProtectedDate) {
    return {
      dailyStrike: 0,
      hasStrikeToday: false,
      isStreakBroken: false,
      daysSinceLastStrike: null,
    };
  }

  const earnedToday = lastStrikeDate === currentDate;
  if (earnedToday) {
    return {
      dailyStrike: safeStreak,
      hasStrikeToday: true,
      isStreakBroken: false,
      daysSinceLastStrike: 0,
    };
  }

  // Use restProtectedDate if it is more recent than lastStrikeDate to bridge Rest Days without penalty
  const anchorDate =
    restProtectedDate &&
    (!lastStrikeDate || getDayDifference(lastStrikeDate, restProtectedDate) > 0)
      ? restProtectedDate
      : lastStrikeDate;

  const diff = getDayDifference(anchorDate, currentDate);

  if (diff === 0 || diff === 1) {
    return {
      dailyStrike: safeStreak,
      hasStrikeToday: false,
      isStreakBroken: false,
      daysSinceLastStrike: diff,
    };
  }

  return {
    dailyStrike: 0,
    hasStrikeToday: false,
    isStreakBroken: safeStreak > 0 && diff > 1,
    daysSinceLastStrike: diff,
  };
}

/**
 * Synchronizes the updated quests list back into state.roadmap.days for the currentDay if a roadmap is active.
 */
function syncQuestsToRoadmap(roadmap, quests) {
  if (!roadmap || !Array.isArray(roadmap.days)) return roadmap;
  const currentDayNum = Number(roadmap.currentDay) || 1;

  const updatedDays = roadmap.days.map((dayObj) => {
    if (Number(dayObj.dayNumber) !== currentDayNum) return dayObj;
    return {
      ...dayObj,
      quests,
    };
  });

  return {
    ...roadmap,
    days: updatedDays,
  };
}

/**
 * Computes the updated gamification state when a quest is toggled (completed or uncompleted).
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

  const updatedRoadmap = syncQuestsToRoadmap(state.roadmap, updatedQuests);

  if (isCompleting) {
    const newTotalXp = state.totalXp + Number(targetQuest.xp || 0);
    const nextXpStats = calculateXpStats(newTotalXp);
    const leveledUp = nextXpStats.level > prevXpStats.level;

    const streakEval = evaluateStreakStatus({
      dailyStrike: state.dailyStrike,
      lastStrikeDate: state.lastStrikeDate,
      restProtectedDate: state.restProtectedDate,
      currentDate,
    });

    let nextDailyStrike = streakEval.dailyStrike;
    let nextLastStrikeDate = state.lastStrikeDate;
    let nextPreTodayStrike = state.preTodayStrike ?? streakEval.dailyStrike;
    let nextPreTodayStrikeDate = state.preTodayStrikeDate ?? state.lastStrikeDate;
    let strikeIncremented = false;

    if (!streakEval.hasStrikeToday) {
      nextPreTodayStrike = streakEval.dailyStrike;
      nextPreTodayStrikeDate = streakEval.isStreakBroken
        ? null
        : state.lastStrikeDate;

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
      roadmap: updatedRoadmap,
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
    const newTotalXp = Math.max(0, state.totalXp - Number(targetQuest.xp || 0));
    const remainingCompletedToday = updatedQuests.some((q) => q.completed);

    let nextDailyStrike = state.dailyStrike;
    let nextLastStrikeDate = state.lastStrikeDate;

    if (!remainingCompletedToday && state.lastStrikeDate === currentDate) {
      nextDailyStrike = Math.max(
        0,
        state.preTodayStrike ?? state.dailyStrike - 1
      );
      nextLastStrikeDate = state.preTodayStrikeDate ?? null;
    }

    const nextState = {
      ...state,
      totalXp: newTotalXp,
      dailyStrike: nextDailyStrike,
      lastStrikeDate: nextLastStrikeDate,
      quests: updatedQuests,
      roadmap: updatedRoadmap,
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
 * If a Smart Roadmap is active and daysToAdvance === 1, also advances roadmap.currentDay
 * up to roadmap.durationDays and loads that day's quests without calling any API.
 * If the day being left was a Rest / Recovery Day, protects the user's streak from penalty.
 */
export function advanceToNextDay(state, daysToAdvance = 1) {
  const nextDate = addDaysISO(state.currentDate, daysToAdvance);
  const previousStreak = state.dailyStrike;

  // Check if current day is a Rest / Recovery Day in an active roadmap
  const activeRoadmap = state.roadmap;
  const currentRoadmapDayObj =
    activeRoadmap && Array.isArray(activeRoadmap.days)
      ? activeRoadmap.days.find(
          (d) => Number(d.dayNumber) === Number(activeRoadmap.currentDay)
        )
      : null;

  const isLeavingRestDay = Boolean(currentRoadmapDayObj?.isRestDay);

  // If leaving a Rest Day while holding an active streak, bridge restProtectedDate so the user isn't penalized
  let nextRestProtectedDate = state.restProtectedDate || null;
  if (isLeavingRestDay && daysToAdvance === 1 && state.dailyStrike > 0) {
    const currentStreakEval = evaluateStreakStatus({
      dailyStrike: state.dailyStrike,
      lastStrikeDate: state.lastStrikeDate,
      restProtectedDate: state.restProtectedDate,
      currentDate: state.currentDate,
    });
    if (!currentStreakEval.isStreakBroken) {
      nextRestProtectedDate = state.currentDate;
    }
  }

  const streakEval = evaluateStreakStatus({
    dailyStrike: state.dailyStrike,
    lastStrikeDate: state.lastStrikeDate,
    restProtectedDate: nextRestProtectedDate,
    currentDate: nextDate,
  });

  let nextRoadmap = activeRoadmap;
  let nextQuests = state.quests.map((q) => ({
    ...q,
    completed: false,
    completedAt: null,
  }));

  if (
    activeRoadmap &&
    Array.isArray(activeRoadmap.days) &&
    activeRoadmap.currentDay < activeRoadmap.durationDays
  ) {
    const nextDayNum = Math.min(
      activeRoadmap.durationDays,
      Number(activeRoadmap.currentDay) + daysToAdvance
    );
    const targetDayObj = activeRoadmap.days.find(
      (d) => Number(d.dayNumber) === nextDayNum
    );

    if (targetDayObj) {
      nextQuests = targetDayObj.quests.map((q) => ({ ...q }));
      nextRoadmap = {
        ...activeRoadmap,
        currentDay: nextDayNum,
      };
    }
  }

  const nextState = {
    ...state,
    currentDate: nextDate,
    dailyStrike: streakEval.dailyStrike,
    lastStrikeDate: streakEval.isStreakBroken ? null : state.lastStrikeDate,
    restProtectedDate: streakEval.isStreakBroken ? null : nextRestProtectedDate,
    preTodayStrike: streakEval.dailyStrike,
    preTodayStrikeDate: streakEval.isStreakBroken ? null : state.lastStrikeDate,
    quests: nextQuests,
    roadmap: nextRoadmap,
  };

  return {
    nextState,
    streakReset: streakEval.isStreakBroken,
    previousStreak,
    protectedByRestDay: isLeavingRestDay && !streakEval.isStreakBroken && state.dailyStrike > 0,
  };
}

/**
 * Applies a newly generated Smart Roadmap into the application state,
 * setting currentDay = 1 and populating the main Dashboard quests with Day 1's quests.
 */
export function applyRoadmapToState(state, roadmap) {
  if (!roadmap || !Array.isArray(roadmap.days) || roadmap.days.length === 0) {
    return state;
  }

  const day1 = roadmap.days[0];
  return {
    ...state,
    currentDate: day1.dateISO || state.currentDate,
    endGoal: {
      ...state.endGoal,
      title: roadmap.endGoalTitle || state.endGoal.title,
      updatedAt: day1.dateISO || state.currentDate,
    },
    quests: day1.quests.map((q) => ({ ...q })),
    roadmap: {
      ...roadmap,
      currentDay: 1,
    },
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
    restProtectedDate: null,
    preTodayStrike: 0,
    preTodayStrikeDate: null,
    currentDate: today,
    roadmap: null,
    quests: [
      {
        id: 'quest-1',
        title: 'Deep Work Coding / Belajar Arsitektur Sistem (60 Menit)',
        estimatedMinutes: 60,
        xp: 50,
        category: 'Intelligence',
        completed: false,
        completedAt: null,
      },
      {
        id: 'quest-2',
        title: 'Olahraga / Latihan Fisik Ringan (30 Menit)',
        estimatedMinutes: 30,
        xp: 30,
        category: 'Vitality',
        completed: false,
        completedAt: null,
      },
      {
        id: 'quest-3',
        title: 'Membaca Buku / Dokumentasi Teknis (15 Halaman)',
        estimatedMinutes: 25,
        xp: 25,
        category: 'Wisdom',
        completed: false,
        completedAt: null,
      },
      {
        id: 'quest-4',
        title: 'Review Progres Harian & Rencana Esok Hari',
        estimatedMinutes: 15,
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
    const restProtectedDate = parsed.restProtectedDate || null;
    const rawStreak =
      typeof parsed.dailyStrike === 'number' ? parsed.dailyStrike : 0;

    const streakEval = evaluateStreakStatus({
      dailyStrike: rawStreak,
      lastStrikeDate,
      restProtectedDate,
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
              targetNote:
                'Fokus konsisten setiap hari untuk mencapai Tujuan Akhir.',
              updatedAt: currentDate,
            }
          : {
              ...fallback.endGoal,
              ...(parsed.endGoal || {}),
            },
      totalXp: Math.max(0, Number(parsed.totalXp) || 0),
      dailyStrike: streakEval.dailyStrike,
      lastStrikeDate: streakEval.isStreakBroken ? null : lastStrikeDate,
      restProtectedDate: streakEval.isStreakBroken ? null : restProtectedDate,
      currentDate,
      roadmap: parsed.roadmap || null,
      quests: Array.isArray(parsed.quests) ? parsed.quests : fallback.quests,
    };
  } catch (err) {
    console.error('Failed to load Game of Life state from localStorage:', err);
    return getInitialState();
  }
}

/**
 * Saves state to localStorage safely.
 */
export function saveStateToStorage(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to save Game of Life state to localStorage:', err);
  }
}
