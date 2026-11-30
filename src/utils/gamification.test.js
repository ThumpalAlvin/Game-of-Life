import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLevel,
  calculateXpStats,
  toggleQuestCompletion,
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

test('completing first quest today increments Daily Strike by +1 and adds XP', () => {
  const initial = {
    ...getInitialState(),
    currentDate: '2026-11-30',
    totalXp: 60,
    dailyStrike: 0,
    lastStrikeDate: null,
  };

  const { nextState: state1, event: event1 } = toggleQuestCompletion(initial, 'quest-1');
  assert.equal(state1.totalXp, 110);
  assert.equal(calculateLevel(state1.totalXp), 2);
  assert.equal(state1.dailyStrike, 1);
  assert.equal(state1.lastStrikeDate, '2026-11-30');
  assert.equal(event1.leveledUp, true);
  assert.equal(event1.strikeIncremented, true);

  const { nextState: state2, event: event2 } = toggleQuestCompletion(state1, 'quest-2');
  assert.equal(state2.totalXp, 140);
  assert.equal(state2.dailyStrike, 1);
  assert.equal(event2.strikeIncremented, false);
});

test('missing more than 1 active day without activity resets Daily Strike to 0', () => {
  let state = {
    ...getInitialState(),
    currentDate: '2026-11-30',
    totalXp: 50,
    dailyStrike: 3,
    lastStrikeDate: '2026-11-30',
  };

  const { nextState: day2State } = advanceToNextDay(state, 1);
  assert.equal(day2State.dailyStrike, 3);

  const { nextState: day3State, streakReset } = advanceToNextDay(day2State, 1);
  assert.equal(streakReset, true);
  assert.equal(day3State.dailyStrike, 0);
});

test('estimateOptimalDuration and generateLocalFallbackRoadmap handle active vs rest days and protect streak on rest days', () => {
  const estimation = estimateOptimalDuration({
    endGoalTitle: 'Kuasi React & System Design',
    pdfText: '',
    manualMilestones: [{ title: 'Tahap 1' }, { title: 'Tahap 2' }, { title: 'Tahap 3' }],
    activeDays: [1, 3, 5], // Mon, Wed, Fri
    dailyMinutes: 60,
  });

  assert.equal(estimation.usedFallbackEstimation, true);
  assert.ok(estimation.recommendedDurationDays >= 3);

  // 2026-11-30 is Monday (active), 2026-12-01 is Tuesday (rest day if activeDays = [1, 3, 5])
  const roadmap = generateLocalFallbackRoadmap({
    endGoalTitle: 'Kuasi React & System Design',
    activeDays: [1, 3, 5],
    dailyMinutes: 60,
    durationDays: 5,
    startDateISO: '2026-11-30',
  });

  assert.equal(roadmap.days.length, 5);
  assert.equal(roadmap.days[0].isRestDay, false); // Monday
  assert.equal(roadmap.days[1].isRestDay, true);  // Tuesday (Rest Day)

  // Apply roadmap to state on Day 1 (Monday)
  let state = applyRoadmapToState(getInitialState(), roadmap);
  assert.equal(state.roadmap.currentDay, 1);

  // Complete a quest on Day 1 (Monday) -> Strike = 1
  const day1QuestId = state.quests[0].id;
  state = toggleQuestCompletion(state, day1QuestId).nextState;
  assert.equal(state.dailyStrike, 1);

  // Advance to Day 2 (Tuesday - Rest Day)
  state = advanceToNextDay(state, 1).nextState;
  assert.equal(state.roadmap.currentDay, 2);
  assert.equal(state.dailyStrike, 1);

  // Skip optional quest on Day 2 (Rest Day) and advance to Day 3 (Wednesday - Active Day)
  // Streak MUST be preserved (not penalized on Rest Day!)
  const { nextState: day3State, streakReset } = advanceToNextDay(state, 1);
  assert.equal(day3State.roadmap.currentDay, 3);
  assert.equal(streakReset, false);
  assert.equal(day3State.dailyStrike, 1);
});
