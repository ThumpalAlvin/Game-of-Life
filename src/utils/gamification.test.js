import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLevel,
  calculateXpStats,
  getAdventurerRank,
  toggleQuestCompletion,
  toggleQuestStep,
  toggleHabitCompletion,
  advanceToNextDay,
  applyRoadmapToState,
  getInitialState,
} from './gamification.js';
import { generateLocalFallbackRoadmap } from './roadmapGenerator.js';
import {
  createExportBundle,
  validateAndParseProgressJson,
  compareSyncTimestamps,
} from './syncManager.js';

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

  assert.equal(getAdventurerRank(1).title, 'Novice Scribe');
  assert.equal(getAdventurerRank(3).title, 'Apprentice Seeker');
  assert.equal(getAdventurerRank(5).title, 'Arcane Scholar');
  assert.equal(getAdventurerRank(8).title, 'Vanguard Tactician');
  assert.equal(getAdventurerRank(12).title, 'Grandmaster Sage');
  assert.equal(getAdventurerRank(20).title, 'Mythic Archmage');
});

test('completing first quest or habit today increments Daily Strike by +1, adds XP, and updates updatedAt', () => {
  const initial = {
    ...getInitialState(),
    currentDate: '2026-11-30',
    updatedAt: '2026-11-30T01:00:00.000Z',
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
  assert.notEqual(state1.updatedAt, '2026-11-30T01:00:00.000Z');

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

  let state = applyRoadmapToState(getInitialState(), roadmap);
  const targetQuestId = state.quests[0].id;
  const targetStepId = state.quests[0].steps[0].id;

  state = toggleQuestStep(state, targetQuestId, targetStepId);
  assert.equal(state.quests[0].steps[0].completed, true);
  assert.equal(state.roadmap.days[0].quests[0].steps[0].completed, true);

  const { nextState: day2State } = advanceToNextDay(state, 1);
  assert.equal(day2State.roadmap.currentDay, 2);
  assert.equal(day2State.quests[0].steps[0].completed, false);
});

test('syncManager validates export/import JSON format and compares updatedAt timestamps accurately', () => {
  const state = {
    ...getInitialState(),
    totalXp: 230,
    dailyStrike: 5,
    updatedAt: '2026-11-30T10:00:00.000Z',
  };

  const bundle = createExportBundle(state);
  const jsonStr = JSON.stringify(bundle);

  const validResult = validateAndParseProgressJson(jsonStr);
  assert.equal(validResult.valid, true);
  assert.equal(validResult.summary.level, 3);
  assert.equal(validResult.summary.totalXp, 230);
  assert.equal(validResult.summary.dailyStrike, 5);

  const invalidSyntax = validateAndParseProgressJson('{not-valid-json');
  assert.equal(invalidSyntax.valid, false);
  assert.ok(invalidSyntax.error.includes('Syntax Error'));

  const invalidSchema = validateAndParseProgressJson(JSON.stringify({ foo: 'bar' }));
  assert.equal(invalidSchema.valid, false);

  // Compare timestamps: newer incoming vs older local
  const olderLocal = { updatedAt: '2026-11-30T08:00:00.000Z' };
  const newerRemote = { updatedAt: '2026-11-30T12:00:00.000Z' };
  assert.equal(compareSyncTimestamps(olderLocal, newerRemote).decision, 'incoming_newer');
  assert.equal(compareSyncTimestamps(newerRemote, olderLocal).decision, 'local_newer');
  assert.equal(compareSyncTimestamps(newerRemote, newerRemote).decision, 'equal');
});
