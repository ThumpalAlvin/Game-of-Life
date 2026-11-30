import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLevel,
  calculateXpStats,
  toggleQuestCompletion,
  toggleHabitCompletion,
  advanceToNextDay,
  applyRoadmapToState,
  getInitialState,
} from './gamification.js';
import { estimateOptimalDuration } from './durationEstimator.js';
import { generateLocalFallbackRoadmap } from './roadmapGenerator.js';

test('calculateLevel and calculateXpStats level up every 100 XP', () => {
  assert.equal(calculateLevel(0), 1);
  assert.equal(calculateLevel(99), 1);
  assert.equal(calculateLevel(100), 2);
  assert.equal(calculateLevel(250), 3);

  const stats = calculateXpStats(145);
  assert.equal(stats.level, 2);
  assert.equal(stats.currentLevelXp, 45);
  assert.equal(stats.xpRemainingForNextLevel, 55);
  assert.equal(stats.progressPercentage, 45);
});

test('completing first quest or habit today increments Daily Strike by +1 and adds XP', () => {
  const initial = {
    ...getInitialState(),
    currentDate: '2026-11-30',
    totalXp: 85,
    dailyStrike: 0,
    lastStrikeDate: null,
  };

  // Complete a Good Habit (+25 XP) -> Total XP 110 (Level 2), Daily Strike 1, Habit Streak 1
  const { nextState: state1, event: event1 } = toggleHabitCompletion(initial, 'habit-1');
  assert.equal(state1.totalXp, 110);
  assert.equal(calculateLevel(state1.totalXp), 2);
  assert.equal(state1.dailyStrike, 1);
  assert.equal(state1.habits.find((h) => h.id === 'habit-1').streak, 1);
  assert.equal(event1.leveledUp, true);
  assert.equal(event1.strikeIncremented, true);

  // Complete a Quest on the SAME day (+50 XP) -> Total XP 160, Daily Strike stays 1
  const { nextState: state2, event: event2 } = toggleQuestCompletion(state1, 'quest-1');
  assert.equal(state2.totalXp, 160);
  assert.equal(state2.dailyStrike, 1);
  assert.equal(event2.strikeIncremented, false);
});

test('long-term roadmap (e.g. 150 days / 5 months) has no duration limit and generates concrete measurable targets', () => {
  const roadmap = generateLocalFallbackRoadmap({
    endGoalTitle: 'Kuasi Full-Stack & Cloud Architecture dalam 5 Bulan',
    activeDays: [1, 2, 3, 4, 5],
    dailyMinutes: 60,
    durationDays: 150,
    startDateISO: '2026-11-30',
  });

  assert.equal(roadmap.durationDays, 150);
  assert.equal(roadmap.days.length, 150);
  assert.ok(roadmap.days[0].quests[0].measurableTarget.length > 0);
  assert.ok(roadmap.milestones[0].measurableOutcome.length > 0);
});
