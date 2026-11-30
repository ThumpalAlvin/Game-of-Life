/**
 * Gamification, Sub-Task Steps Checklist, Good Habits Tracker, Roadmap Sync & Persistence Utilities
 * Includes automatic `updatedAt` ISO timestamp tracking for Cross-Device Sync conflict prevention.
 */

import {
  normalizeQuest,
  cloneQuest,
} from './questDetails.js';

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

export const ADVENTURER_RANKS = [
  {
    minLevel: 1,
    maxLevel: 2,
    title: 'Novice Scribe',
    subtitle: 'Juru Tulis Pemula',
    crest: 'scroll',
    nextTitle: 'Apprentice Seeker (Lv. 3)',
  },
  {
    minLevel: 3,
    maxLevel: 4,
    title: 'Apprentice Seeker',
    subtitle: 'Penjelajah Aksara',
    crest: 'compass',
    nextTitle: 'Arcane Scholar (Lv. 5)',
  },
  {
    minLevel: 5,
    maxLevel: 7,
    title: 'Arcane Scholar',
    subtitle: 'Cendekiawan Arkana',
    crest: 'book',
    nextTitle: 'Vanguard Tactician (Lv. 8)',
  },
  {
    minLevel: 8,
    maxLevel: 11,
    title: 'Vanguard Tactician',
    subtitle: 'Ahli Strategi',
    crest: 'swords',
    nextTitle: 'Grandmaster Sage (Lv. 12)',
  },
  {
    minLevel: 12,
    maxLevel: 17,
    title: 'Grandmaster Sage',
    subtitle: 'Mahaguru Menara Emas',
    crest: 'shield',
    nextTitle: 'Mythic Archmage (Lv. 18)',
  },
  {
    minLevel: 18,
    maxLevel: 9999,
    title: 'Mythic Archmage',
    subtitle: 'Legenda Takdir Abadi',
    crest: 'crown',
    nextTitle: 'Puncak Legenda',
  },
];

/**
 * Returns the RPG Adventurer Rank metadata for a given player level.
 * @param {number} level
 */
export function getAdventurerRank(level = 1) {
  const safeLevel = Math.max(1, Number(level) || 1);
  return (
    ADVENTURER_RANKS.find(
      (r) => safeLevel >= r.minLevel && safeLevel <= r.maxLevel
    ) || ADVENTURER_RANKS[ADVENTURER_RANKS.length - 1]
  );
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
 * Default starter Good Habits (Kebiasaan Baik) with concrete, measurable daily metrics.
 */
export function getDefaultHabits() {
  return [
    {
      id: 'habit-1',
      title: 'Olahraga / Latihan Fisik & Gerak Aktif',
      targetMetric: 'Minimal 20 menit olahraga atau 3.000 langkah kaki',
      category: 'Vitality',
      xp: 25,
      streak: 0,
      bestStreak: 0,
      totalCompletions: 0,
      completedToday: false,
      lastCompletedDate: null,
    },
    {
      id: 'habit-2',
      title: 'Membaca Buku / Dokumentasi Berkualitas',
      targetMetric: 'Minimal 10 halaman buku atau 1 artikel teknis utuh',
      category: 'Wisdom',
      xp: 20,
      streak: 0,
      bestStreak: 0,
      totalCompletions: 0,
      completedToday: false,
      lastCompletedDate: null,
    },
    {
      id: 'habit-3',
      title: 'Deep Focus Block (Tanpa Distraksi Medsos)',
      targetMetric: 'Minimal 45 menit kerja/belajar fokus tanpa buka medsos',
      category: 'Discipline',
      xp: 25,
      streak: 0,
      bestStreak: 0,
      totalCompletions: 0,
      completedToday: false,
      lastCompletedDate: null,
    },
    {
      id: 'habit-4',
      title: 'Jurnal Evaluasi Diri & Rencana Esok Hari',
      targetMetric: 'Tulis 3 hal yang disyukuri/dicapai & 3 target utama besok',
      category: 'Mindfulness',
      xp: 15,
      streak: 0,
      bestStreak: 0,
      totalCompletions: 0,
      completedToday: false,
      lastCompletedDate: null,
    },
  ];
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
 * Toggles an individual sub-task step (`step.completed`) inside a quest and updates `updatedAt`.
 */
export function toggleQuestStep(state, questId, stepId, dayNumber = null) {
  const toggleStepInQuestList = (questList = []) =>
    questList.map((q) => {
      if (q.id !== questId) return q;
      const normalized = normalizeQuest(q);
      const updatedSteps = (normalized.steps || []).map((s) =>
        s.id === stepId ? { ...s, completed: !s.completed } : s
      );
      return {
        ...normalized,
        steps: updatedSteps,
      };
    });

  const currentDayNum = Number(state.roadmap?.currentDay) || 1;
  const isCurrentDayTarget =
    dayNumber === null || Number(dayNumber) === currentDayNum;

  const updatedQuests = isCurrentDayTarget
    ? toggleStepInQuestList(state.quests)
    : state.quests;

  let updatedRoadmap = state.roadmap;
  if (updatedRoadmap && Array.isArray(updatedRoadmap.days)) {
    const targetDay = dayNumber !== null ? Number(dayNumber) : currentDayNum;
    updatedRoadmap = {
      ...updatedRoadmap,
      days: updatedRoadmap.days.map((dayObj) => {
        if (Number(dayObj.dayNumber) !== targetDay) return dayObj;
        return {
          ...dayObj,
          quests: toggleStepInQuestList(dayObj.quests),
        };
      }),
    };
  }

  return {
    ...state,
    updatedAt: new Date().toISOString(),
    quests: updatedQuests,
    roadmap: updatedRoadmap,
  };
}

/**
 * Computes the updated gamification state when a Daily Quest is toggled (completed or uncompleted).
 */
export function toggleQuestCompletion(state, questId) {
  const targetQuest = state.quests.find((q) => q.id === questId);
  if (!targetQuest) {
    return { nextState: state, event: null };
  }

  const isCompleting = !targetQuest.completed;
  const currentDate = state.currentDate;
  const prevXpStats = calculateXpStats(state.totalXp);
  const nowIso = new Date().toISOString();

  const updatedQuests = state.quests.map((q) => {
    if (q.id !== questId) return q;
    const normalized = normalizeQuest(q);
    return {
      ...normalized,
      completed: isCompleting,
      completedAt: isCompleting ? currentDate : null,
    };
  });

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
      updatedAt: nowIso,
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
    const anyQuestCompletedToday = updatedQuests.some((q) => q.completed);
    const anyHabitCompletedToday = (state.habits || []).some((h) => h.completedToday);

    let nextDailyStrike = state.dailyStrike;
    let nextLastStrikeDate = state.lastStrikeDate;

    if (
      !anyQuestCompletedToday &&
      !anyHabitCompletedToday &&
      state.lastStrikeDate === currentDate
    ) {
      nextDailyStrike = Math.max(
        0,
        state.preTodayStrike ?? state.dailyStrike - 1
      );
      nextLastStrikeDate = state.preTodayStrikeDate ?? null;
    }

    const nextState = {
      ...state,
      updatedAt: nowIso,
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
 * Toggles completion of a Good Habit (Kebiasaan Baik) for today.
 */
export function toggleHabitCompletion(state, habitId) {
  const habits = Array.isArray(state.habits) ? state.habits : getDefaultHabits();
  const targetHabit = habits.find((h) => h.id === habitId);
  if (!targetHabit) {
    return { nextState: state, event: null };
  }

  const isCompleting = !targetHabit.completedToday;
  const currentDate = state.currentDate;
  const prevXpStats = calculateXpStats(state.totalXp);
  const nowIso = new Date().toISOString();

  if (isCompleting) {
    const newTotalXp = state.totalXp + Number(targetHabit.xp || 0);
    const nextXpStats = calculateXpStats(newTotalXp);
    const leveledUp = nextXpStats.level > prevXpStats.level;

    const diff = getDayDifference(targetHabit.lastCompletedDate, currentDate);
    const baseHabitStreak =
      diff === 1 || diff === 0 ? Number(targetHabit.streak) || 0 : 0;
    const nextHabitStreak = baseHabitStreak + 1;
    const nextBestStreak = Math.max(
      Number(targetHabit.bestStreak) || 0,
      nextHabitStreak
    );

    const updatedHabits = habits.map((h) =>
      h.id === habitId
        ? {
            ...h,
            completedToday: true,
            preTodayStreak: targetHabit.streak || 0,
            preTodayLastDate: targetHabit.lastCompletedDate || null,
            streak: nextHabitStreak,
            bestStreak: nextBestStreak,
            totalCompletions: (Number(h.totalCompletions) || 0) + 1,
            lastCompletedDate: currentDate,
          }
        : h
    );

    const streakEval = evaluateStreakStatus({
      dailyStrike: state.dailyStrike,
      lastStrikeDate: state.lastStrikeDate,
      restProtectedDate: state.restProtectedDate,
      currentDate,
    });

    let nextDailyStrike = streakEval.dailyStrike;
    let nextLastStrikeDate = state.lastStrikeDate;
    let nextPreTodayStrike = state.preTodayStrike ?? streakEval.dailyStrike;
    let nextPreTodayStrikeDate =
      state.preTodayStrikeDate ?? state.lastStrikeDate;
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

    return {
      nextState: {
        ...state,
        updatedAt: nowIso,
        totalXp: newTotalXp,
        dailyStrike: nextDailyStrike,
        lastStrikeDate: nextLastStrikeDate,
        preTodayStrike: nextPreTodayStrike,
        preTodayStrikeDate: nextPreTodayStrikeDate,
        habits: updatedHabits,
      },
      event: {
        type: 'HABIT_COMPLETED',
        habitTitle: targetHabit.title,
        xpGained: targetHabit.xp,
        habitStreak: nextHabitStreak,
        leveledUp,
        newLevel: nextXpStats.level,
        strikeIncremented,
        newStrike: nextDailyStrike,
      },
    };
  } else {
    const newTotalXp = Math.max(0, state.totalXp - Number(targetHabit.xp || 0));
    const updatedHabits = habits.map((h) =>
      h.id === habitId
        ? {
            ...h,
            completedToday: false,
            streak: Math.max(0, Number(h.preTodayStreak ?? (h.streak - 1)) || 0),
            totalCompletions: Math.max(0, (Number(h.totalCompletions) || 1) - 1),
            lastCompletedDate: h.preTodayLastDate ?? null,
          }
        : h
    );

    const anyQuestCompletedToday = (state.quests || []).some((q) => q.completed);
    const anyHabitCompletedToday = updatedHabits.some((h) => h.completedToday);

    let nextDailyStrike = state.dailyStrike;
    let nextLastStrikeDate = state.lastStrikeDate;

    if (
      !anyQuestCompletedToday &&
      !anyHabitCompletedToday &&
      state.lastStrikeDate === currentDate
    ) {
      nextDailyStrike = Math.max(
        0,
        state.preTodayStrike ?? state.dailyStrike - 1
      );
      nextLastStrikeDate = state.preTodayStrikeDate ?? null;
    }

    return {
      nextState: {
        ...state,
        updatedAt: nowIso,
        totalXp: newTotalXp,
        dailyStrike: nextDailyStrike,
        lastStrikeDate: nextLastStrikeDate,
        habits: updatedHabits,
      },
      event: {
        type: 'HABIT_UNCHECKED',
        habitTitle: targetHabit.title,
        xpLost: targetHabit.xp,
      },
    };
  }
}

/**
 * Advances the application state to the next calendar day (or by N days).
 */
export function advanceToNextDay(state, daysToAdvance = 1) {
  const nextDate = addDaysISO(state.currentDate, daysToAdvance);
  const previousStreak = state.dailyStrike;

  const activeRoadmap = state.roadmap;
  const currentRoadmapDayObj =
    activeRoadmap && Array.isArray(activeRoadmap.days)
      ? activeRoadmap.days.find(
          (d) => Number(d.dayNumber) === Number(activeRoadmap.currentDay)
        )
      : null;

  const isLeavingRestDay = Boolean(currentRoadmapDayObj?.isRestDay);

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
  let nextQuests = state.quests.map((q) => cloneQuest(q, { reset: true }));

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
      nextQuests = targetDayObj.quests.map((q) => cloneQuest(q));
      nextRoadmap = {
        ...activeRoadmap,
        currentDay: nextDayNum,
      };
    }
  }

  const currentHabits = Array.isArray(state.habits)
    ? state.habits
    : getDefaultHabits();
  const nextHabits = currentHabits.map((h) => {
    const diff = getDayDifference(h.lastCompletedDate, nextDate);
    const habitStreakAlive = diff !== null && diff <= 1;
    return {
      ...h,
      completedToday: false,
      streak: habitStreakAlive ? Number(h.streak) || 0 : 0,
      preTodayStreak: habitStreakAlive ? Number(h.streak) || 0 : 0,
      preTodayLastDate: habitStreakAlive ? h.lastCompletedDate : null,
    };
  });

  const nextState = {
    ...state,
    updatedAt: new Date().toISOString(),
    currentDate: nextDate,
    dailyStrike: streakEval.dailyStrike,
    lastStrikeDate: streakEval.isStreakBroken ? null : state.lastStrikeDate,
    restProtectedDate: streakEval.isStreakBroken ? null : nextRestProtectedDate,
    preTodayStrike: streakEval.dailyStrike,
    preTodayStrikeDate: streakEval.isStreakBroken ? null : state.lastStrikeDate,
    quests: nextQuests,
    habits: nextHabits,
    roadmap: nextRoadmap,
  };

  return {
    nextState,
    streakReset: streakEval.isStreakBroken,
    previousStreak,
    protectedByRestDay:
      isLeavingRestDay && !streakEval.isStreakBroken && state.dailyStrike > 0,
  };
}

/**
 * Applies a newly generated Smart Roadmap into the application state.
 */
export function applyRoadmapToState(state, roadmap) {
  if (!roadmap || !Array.isArray(roadmap.days) || roadmap.days.length === 0) {
    return state;
  }

  const normalizedDays = roadmap.days.map((d) => ({
    ...d,
    quests: (d.quests || []).map((q) => cloneQuest(q)),
  }));

  const day1 = normalizedDays[0];
  return {
    ...state,
    updatedAt: new Date().toISOString(),
    currentDate: day1.dateISO || state.currentDate,
    endGoal: {
      ...state.endGoal,
      title: roadmap.endGoalTitle || state.endGoal.title,
      updatedAt: day1.dateISO || state.currentDate,
    },
    quests: day1.quests.map((q) => cloneQuest(q)),
    roadmap: {
      ...roadmap,
      currentDay: 1,
      days: normalizedDays,
    },
  };
}

/**
 * Default initial state for first-time visitors (complete with objective, steps, keyConcepts, and updatedAt).
 */
export function getInitialState() {
  const today = formatDateISO(new Date());
  const nowIso = new Date().toISOString();
  return {
    endGoal: {
      title: 'Menjadi Full-Stack Software Engineer & Meluncurkan Produk SaaS Mandiri',
      category: 'Karier & Mastery',
      targetNote: 'Fokus konsisten setiap hari menyelesaikan misi terukur dan membangun kebiasaan baik.',
      updatedAt: today,
    },
    totalXp: 40,
    dailyStrike: 0,
    lastStrikeDate: null,
    restProtectedDate: null,
    preTodayStrike: 0,
    preTodayStrikeDate: null,
    currentDate: today,
    updatedAt: nowIso,
    roadmap: null,
    habits: getDefaultHabits(),
    quests: [
      normalizeQuest({
        id: 'quest-1',
        title: 'Deep Work Coding: Implementasi 2 Komponen Fitur Utama & Unit Test',
        objective: 'Menyelesaikan 2 komponen UI interaktif beserta state management dan memastikannya lulus uji tanpa error.',
        measurableTarget: 'Target Terukur: 2 komponen selesai & berjalan tanpa error di browser',
        steps: [
          { id: 'quest-1-s1', text: 'Rancang struktur props dan state untuk kedua komponen (±10 menit).', completed: false },
          { id: 'quest-1-s2', text: 'Tulis kode implementasi komponen dan sambungkan event handler utama (±25 menit).', completed: false },
          { id: 'quest-1-s3', text: 'Jalankan pengujian interaksi dan pastikan 0 error di console (±10 menit).', completed: false },
        ],
        keyConcepts: ['Component State', 'Modular UI', 'Unit Testing'],
        estimatedMinutes: 45,
        xp: 50,
        category: 'Intelligence',
        completed: false,
        completedAt: null,
      }),
      normalizeQuest({
        id: 'quest-2',
        title: 'Bedah Arsitektur & Catat 5 Poin Penting Dokumentasi Teknis',
        objective: 'Memahami alur data sistem dan menghasilkan rangkuman 5 poin arsitektur yang siap dipraktikkan.',
        measurableTarget: 'Target Terukur: Minimal 5 poin arsitektur tercatat rapi di dokumen',
        steps: [
          { id: 'quest-2-s1', text: 'Baca bagian inti dokumentasi teknis tanpa distraksi (±15 menit).', completed: false },
          { id: 'quest-2-s2', text: 'Rangkum 5 poin arsitektur dan buat 1 diagram/catatan alur singkat (±10 menit).', completed: false },
        ],
        keyConcepts: ['System Architecture', 'Data Flow', 'Technical Docs'],
        estimatedMinutes: 25,
        xp: 30,
        category: 'Wisdom',
        completed: false,
        completedAt: null,
      }),
      normalizeQuest({
        id: 'quest-3',
        title: 'Latihan Problem Solving / Refactoring Kode (1 Studi Kasus)',
        objective: 'Meningkatkan kualitas kode dengan me-refactor 1 modul agar lebih bersih, modular, dan mudah dirawat.',
        measurableTarget: 'Target Terukur: 1 fungsi/algoritma selesai dioptimasi dan diuji',
        steps: [
          { id: 'quest-3-s1', text: 'Identifikasi 1 fungsi/modul yang berulang atau kurang efisien.', completed: false },
          { id: 'quest-3-s2', text: 'Pisahkan logika ke fungsi helper murni dan uji dengan contoh input.', completed: false },
        ],
        keyConcepts: ['Clean Code', 'Refactoring', 'Algorithm'],
        estimatedMinutes: 20,
        xp: 25,
        category: 'Discipline',
        completed: false,
        completedAt: null,
      }),
    ],
  };
}

/**
 * Loads state from localStorage safely and normalizes streak status and quest details.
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

    const normalizedQuests = Array.isArray(parsed.quests)
      ? parsed.quests.map((q) => normalizeQuest(q))
      : fallback.quests;

    const normalizedRoadmap =
      parsed.roadmap && Array.isArray(parsed.roadmap.days)
        ? {
            ...parsed.roadmap,
            days: parsed.roadmap.days.map((d) => ({
              ...d,
              quests: Array.isArray(d.quests)
                ? d.quests.map((q) => normalizeQuest(q))
                : [],
            })),
          }
        : null;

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
      updatedAt: parsed.updatedAt || fallback.updatedAt,
      roadmap: normalizedRoadmap,
      habits:
        Array.isArray(parsed.habits) && parsed.habits.length > 0
          ? parsed.habits
          : fallback.habits,
      quests: normalizedQuests,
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
