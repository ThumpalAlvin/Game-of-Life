import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLevel,
  calculateXpStats,
  toggleQuestCompletion,
  advanceToNextDay,
  getInitialState,
} from './gamification.js';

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

test('completing first quest today increments Daily Strike by +1 and adds XP', () => {
  const initial = {
    ...getInitialState(),
    currentDate: '2026-11-30',
    totalXp: 60,
    dailyStrike: 0,
    lastStrikeDate: null,
  };

  // Complete Quest 1 (+50 XP) -> Total XP 110 (Level 2), Strike 1
  const { nextState: state1, event: event1 } = toggleQuestCompletion(initial, 'quest-1');
  assert.equal(state1.totalXp, 110);
  assert.equal(calculateLevel(state1.totalXp), 2);
  assert.equal(state1.dailyStrike, 1);
  assert.equal(state1.lastStrikeDate, '2026-11-30');
  assert.equal(event1.leveledUp, true);
  assert.equal(event1.strikeIncremented, true);

  // Complete Quest 2 on the SAME day (+30 XP) -> Total XP 140, Strike stays 1
  const { nextState: state2, event: event2 } = toggleQuestCompletion(state1, 'quest-2');
  assert.equal(state2.totalXp, 140);
  assert.equal(state2.dailyStrike, 1);
  assert.equal(event2.strikeIncremented, false);
});

test('advancing to consecutive next day preserves streak, and completing a quest increments it', () => {
  let state = {
    ...getInitialState(),
    currentDate: '2026-11-30',
    totalXp: 50,
    dailyStrike: 0,
    lastStrikeDate: null,
  };

  // Day 1: complete quest-1 -> strike = 1
  state = toggleQuestCompletion(state, 'quest-1').nextState;
  assert.equal(state.dailyStrike, 1);

  // Advance +1 day to 2026-12-01
  const { nextState: day2State, streakReset } = advanceToNextDay(state, 1);
  assert.equal(day2State.currentDate, '2026-12-01');
  assert.equal(streakReset, false);
  assert.equal(day2State.dailyStrike, 1);
  assert.equal(day2State.quests.every((q) => !q.completed), true);

  // Complete quest-2 on Day 2 -> strike = 2
  const { nextState: day2AfterQuest } = toggleQuestCompletion(day2State, 'quest-2');
  assert.equal(day2AfterQuest.dailyStrike, 2);
  assert.equal(day2AfterQuest.lastStrikeDate, '2026-12-01');
});

test('missing more than 1 day without activity resets Daily Strike to 0', () => {
  let state = {
    ...getInitialState(),
    currentDate: '2026-11-30',
    totalXp: 50,
    dailyStrike: 3,
    lastStrikeDate: '2026-11-30',
  };

  // Advance to Day 2 (2026-12-01) without doing any quests
  const { nextState: day2State } = advanceToNextDay(state, 1);
  assert.equal(day2State.dailyStrike, 3);

  // Advance to Day 3 (2026-12-02) still without doing any quests on Day 2 -> diff is 2 days (>1 day)
  const { nextState: day3State, streakReset } = advanceToNextDay(day2State, 1);
  assert.equal(streakReset, true);
  assert.equal(day3State.dailyStrike, 0);

  // Completing a quest on Day 3 starts a fresh streak of 1
  const { nextState: day3AfterQuest } = toggleQuestCompletion(day3State, 'quest-1');
  assert.equal(day3AfterQuest.dailyStrike, 1);
});
