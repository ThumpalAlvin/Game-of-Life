import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLevel,
  calculateXpStats,
  toggleQuestCompletion,
  toggleQuestStep,
  toggleHabitCompletion,
  advanceToNextDay,
  applyRoadmapToState,
  getInitialState,
} from './gamification.js';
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

  const { nextState: state1, event: event1 } = toggleHabitCompletion(initial, 'habit-1');
  assert.equal(state1.totalXp, 110);
  assert.equal(calculateLevel(state1.totalXp), 2);
  assert.equal(state1.dailyStrike, 1);
  assert.equal(event1.leveledUp, true);
  assert.equal(event1.strikeIncremented, true);

  const { nextState: state2, event: event2 } = toggleQuestCompletion(state1, 'quest-1');
  assert.equal(state2.totalXp, 160);
  assert.equal(state2.dailyStrike, 1);
  assert.equal(event2.strikeIncremented, false);
});

test('generator outputs rich quest structure (objective, 2-4 steps, keyConcepts) and toggleQuestStep updates checklist', () => {
  const roadmap = generateLocalFallbackRoadmap({
    endGoalTitle: 'Kuasi React, Node.js & Cloud Architecture',
    activeDays: [1, 2, 3, 4, 5],
    dailyMinutes: 60,
    durationDays: 30,
    startDateISO: '2026-11-30',
  });

  assert.equal(roadmap.days.length, 30);
  const firstQuest = roadmap.days[0].quests[0];
  assert.ok(typeof firstQuest.title === 'string' && firstQuest.title.length > 0);
  assert.ok(typeof firstQuest.objective === 'string' && firstQuest.objective.length > 0);
  assert.ok(Array.isArray(firstQuest.steps) && firstQuest.steps.length >= 2 && firstQuest.steps.length <= 4);
  assert.ok(Array.isArray(firstQuest.keyConcepts) && firstQuest.keyConcepts.length >= 1);
  assert.equal(firstQuest.steps[0].completed, false);

  // Apply roadmap to state and toggle step 1 of quest 1
  let state = applyRoadmapToState(getInitialState(), roadmap);
  const targetQuestId = state.quests[0].id;
  const targetStepId = state.quests[0].steps[0].id;

  state = toggleQuestStep(state, targetQuestId, targetStepId);
  assert.equal(state.quests[0].steps[0].completed, true);
  assert.equal(state.roadmap.days[0].quests[0].steps[0].completed, true);

  // Advancing to next day loads Day 2 quests with fresh uncompleted steps (0 API calls)
  const { nextState: day2State } = advanceToNextDay(state, 1);
  assert.equal(day2State.roadmap.currentDay, 2);
  assert.equal(day2State.quests[0].steps[0].completed, false);
});
