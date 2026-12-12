import assert from 'node:assert/strict';
import {
  ACHIEVEMENT_REGISTRY,
  ACHIEVEMENT_CATEGORY_ORDER,
  ACHIEVEMENT_RARITY_ORDER,
} from '../src/progression/AchievementRegistry';
import { AchievementManager } from '../src/progression/AchievementManager';
import {
  AdvancedAchievementEvaluator,
  getLevelInitialCharcoalBudget,
  getLevelInitialWaterBudgetMl,
} from '../src/progression/AdvancedAchievementEvaluator';
import {
  LEVEL_1_ID,
  LEVEL_2_ID,
  LevelProgressionManager,
} from '../src/progression/LevelProgressionManager';
import {
  FOOTHILL_TUTORIAL_OBJECTIVES,
  HIGH_RIDGE_OBJECTIVES,
} from '../src/levels/LevelObjectiveRegistry';
import { PLAYABLE_LEVELS } from '../src/levels/levelRegistry';
import { BoilingPointModel } from '../src/barometric/BoilingPointModel';
import { calculateReferenceElevationFromPressure } from '../src/elevation/ElevationCalculator';
import { MechanicalSimulation } from '../src/mechanics/MechanicalSimulation';
import {
  DEFAULT_MECHANICAL_CONFIG,
  FROZEN_TRANSMISSION_CONFIG,
} from '../src/mechanics/MechanicalConfiguration';
import {
  PlayerAnalyticsCoordinator,
} from '../src/analytics/PlayerAnalyticsCoordinator';
import {
  AnalyticsFilterController,
  createDefaultAnalyticsFilterState,
} from '../src/analytics/AnalyticsFilterController';
import { CSVExportService, formatSafeCsvCell } from '../src/analytics/CSVExportService';
import { GameplayHistoryManager } from '../src/analytics/GameplayHistoryManager';
import { PlaythroughRecord, ValidatedExperimentRecord } from '../src/analytics/PlaythroughRecord';
import { inspectSaveData, createNewSaveData, writeSaveData } from '../src/utils/storage';
import { GAME_PHASE, GAME_VERSION, SAVE_SCHEMA_VERSION, STORAGE_KEYS } from '../src/utils/constants';

// Mock localStorage in memory (isolated test fixture, never touches real browser storage)
const memStore = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (k: string) => memStore.get(k) ?? null,
    setItem: (k: string, v: string) => { memStore.set(k, v); },
    removeItem: (k: string) => { memStore.delete(k); },
  },
};

// 1. Version & Baseline Levels / Objectives Regression (Phases 01-16)
assert.equal(GAME_VERSION, '0.17.0');
assert.equal(GAME_PHASE, 'Phase 17');
assert.equal(SAVE_SCHEMA_VERSION, 5);
assert.equal(PLAYABLE_LEVELS.length, 2);
assert.equal(FOOTHILL_TUTORIAL_OBJECTIVES.length, 50);
assert.equal(HIGH_RIDGE_OBJECTIVES.length, 60);
assert.equal(FOOTHILL_TUTORIAL_OBJECTIVES.length + HIGH_RIDGE_OBJECTIVES.length, 110);

// Scientific math & mechanical regressions
const boil = new BoilingPointModel();
assert.ok(Math.abs(boil.calculateBoilingPointC(93.65) - 97.8137) < 0.01);
assert.ok(Math.abs(boil.calculateBoilingPointC(70.1) - 90.0263) < 0.01);
assert.ok(Math.abs(calculateReferenceElevationFromPressure(93.65) - 659.41) < 0.2);
assert.ok(Math.abs(calculateReferenceElevationFromPressure(70.1) - 3000.9) < 0.2);

const mech1 = new MechanicalSimulation(DEFAULT_MECHANICAL_CONFIG);
assert.equal(mech1.placeGear('mid-primary', 'gear-medium-1').ok, true);
assert.equal(mech1.startDrive().ok, true);
assert.equal(mech1.engageTransmission().ok, true);
assert.ok(Math.abs(mech1.getSnapshot().outputRpmMagnitude - 20) < 0.01);

const mech2 = new MechanicalSimulation(FROZEN_TRANSMISSION_CONFIG);
assert.equal(mech2.removeGear('l2-input-shaft').ok, true);
assert.equal(mech2.removeGear('l2-output-shaft').ok, true);
assert.equal(mech2.placeGear('l2-input-shaft', 'l2-gear-24-1').ok, true);
assert.equal(mech2.placeGear('l2-compound-front', 'l2-gear-36-1').ok, true);
assert.equal(mech2.placeGear('l2-compound-rear', 'l2-gear-24-2').ok, true);
assert.equal(mech2.placeGear('l2-output-shaft', 'l2-gear-60-1').ok, true);
assert.equal(mech2.startDrive().ok, true);
assert.equal(mech2.engageTransmission().ok, true);
assert.ok(Math.abs(mech2.getSnapshot().outputRpmMagnitude - 16) < 0.01);

// 2. Achievement Registry (30 total: 20 preserved + 10 Phase 17)
assert.equal(ACHIEVEMENT_REGISTRY.length, 30);
const uniqueAchIds = new Set(ACHIEVEMENT_REGISTRY.map((a) => a.id));
assert.equal(uniqueAchIds.size, 30);
for (const ach of ACHIEVEMENT_REGISTRY) {
  assert.ok(ACHIEVEMENT_CATEGORY_ORDER.includes(ach.category));
  assert.ok(ACHIEVEMENT_RARITY_ORDER.includes(ach.rarity));
  assert.ok(ach.requirement.length > 5);
}

// 3. Empty Analytics State & 12 Charts
const emptyCoord = new PlayerAnalyticsCoordinator();
const emptyAchMgr = new AchievementManager();
const emptyProg = new LevelProgressionManager();
const emptySnap = emptyCoord.getSnapshot({
  achievements: emptyAchMgr,
  gameCompletion: emptyProg.getGameCompletionSnapshot(),
});
assert.equal(emptySnap.charts.length, 12);
assert.equal(emptySnap.history.length, 0);
assert.equal(emptySnap.feedback[0]?.tone, 'neutral');
assert.equal(emptySnap.charts.filter((c) => c.id !== 'chart-09-achievements').every((c) => !c.hasData), true);

// 4. Null/Missing Historical Metrics Never Trigger Zero-Failure or Resource Achievements
const evaluator = new AdvancedAchievementEvaluator();
const nullMetricsRun: PlaythroughRecord = {
  playthroughId: 'run-null-test',
  levelId: LEVEL_2_ID,
  levelName: 'High Ridge Hearth',
  challengeName: "The Summit Master's Trial",
  completedAt: '2026-12-12T10:00:00.000Z',
  activeDurationSeconds: null,
  score: 85,
  stars: 2,
  rankTitle: 'Mountain Artificer',
  accuracyCategory: 'good',
  accuracyLabel: 'Good',
  estimatedElevationM: 2950,
  referenceElevationM: 3000.9,
  elevationErrorM: 50.9,
  meanBoilingTempC: 90.05,
  calculatedPressureKpa: 70.2,
  tempUncertaintyC: 0.1,
  charcoalConsumed: null,
  initialCharcoalBudget: getLevelInitialCharcoalBudget(LEVEL_2_ID),
  waterConsumedMl: null,
  initialWaterBudgetMl: getLevelInitialWaterBudgetMl(LEVEL_2_ID),
  mechanicalFailures: null,
  equipmentStressEvents: null,
  maintenanceApplications: null,
  overheatingEvents: null,
  hintsUsed: null,
  completedObjectivesCount: 60,
  totalObjectivesCount: 60,
  achievementsUnlockedDuringRun: [],
  migratedFromLegacy: true,
};
const nullUnlocked = evaluator.evaluateEligibleIds({
  playthrough: nullMetricsRun,
  lifetime: emptyCoord.lifetimeTracker.getStats(),
  history: [nullMetricsRun],
  experiments: [],
  gameCompletion: emptyProg.getGameCompletionSnapshot(),
});
assert.equal(nullUnlocked.includes('charcoal-strategist'), false);
assert.equal(nullUnlocked.includes('water-guardian'), false);
assert.equal(nullUnlocked.includes('mechanical-perfection'), false);
assert.equal(nullUnlocked.includes('thermal-guardian'), false);
assert.equal(nullUnlocked.includes('silent-scholar'), false);

// 5. Phase 17 Achievements 21-30 Positive Conditions, Idempotency & 50-Run History Bound
const coord = new PlayerAnalyticsCoordinator();
const achMgr = new AchievementManager();
coord.setDisplayName('=SUM(A1:A2)');

const expFixture = (idx: number, levelId: string, errM: number): ValidatedExperimentRecord => ({
  experimentKey: `exp-key-${idx}`,
  experimentId: `exp-${idx}`,
  experimentName: `Survey ${idx}`,
  levelId,
  levelName: levelId === LEVEL_2_ID ? 'High Ridge Hearth' : 'Foothill Forge',
  recordedAtIso: `2026-12-12T0${idx}:00:00.000Z`,
  recordedAtSeconds: 300 + idx * 10,
  tubeReadings: [
    { tubeId: 'tube-left', shortLabel: 'Tube A', tubeName: 'Tube A', correctedTempC: levelId === LEVEL_2_ID ? 90.0 : 97.8 },
    { tubeId: 'tube-center', shortLabel: 'Tube B', tubeName: 'Tube B', correctedTempC: levelId === LEVEL_2_ID ? 90.05 : 97.82 },
    { tubeId: 'tube-right', shortLabel: 'Tube C', tubeName: 'Tube C', correctedTempC: levelId === LEVEL_2_ID ? 90.02 : 97.81 },
  ],
  meanBoilingTempC: levelId === LEVEL_2_ID ? 90.02 : 97.81,
  minTempC: levelId === LEVEL_2_ID ? 90.0 : 97.8,
  maxTempC: levelId === LEVEL_2_ID ? 90.05 : 97.82,
  tempRangeC: 0.05,
  stdDevC: 0.02,
  uncertaintyC: 0.1,
  calculatedPressureKpa: levelId === LEVEL_2_ID ? 70.1 : 93.65,
  estimatedElevationM: (levelId === LEVEL_2_ID ? 3000.9 : 659.4) + errM,
  referenceElevationM: levelId === LEVEL_2_ID ? 3000.9 : 659.4,
  absoluteErrorM: errM,
  accuracyCategory: 'excellent',
  accuracyLabel: 'Excellent',
  minElevationM: 2980,
  maxElevationM: 3020,
  approximateUncertaintyM: 20,
  charcoalConsumed: 35,
  waterConsumedMl: 450,
  passed: true,
});

for (let i = 1; i <= 5; i++) {
  const exp = expFixture(i, i % 2 === 0 ? LEVEL_2_ID : LEVEL_1_ID, i === 1 ? 12 : 40);
  assert.equal(
    coord.lifetimeTracker.recordElevationSubmission(exp.experimentKey, exp.accuracyCategory, true, exp),
    true,
  );
  // Duplicate experiment key must be ignored
  assert.equal(
    coord.lifetimeTracker.recordElevationSubmission(exp.experimentKey, exp.accuracyCategory, true, exp),
    false,
  );
}
assert.equal(coord.lifetimeTracker.getStats().totalValidExperiments, 5);

// Bounded 50-run history test (55 runs -> 50 stored in history, 55 counted in lifetime!)
const historyMgr = new GameplayHistoryManager(50);
for (let i = 1; i <= 55; i++) {
  const lvlId = i % 2 === 0 ? LEVEL_2_ID : LEVEL_1_ID;
  const run: PlaythroughRecord = {
    playthroughId: `run-${i}`,
    levelId: lvlId,
    levelName: lvlId === LEVEL_2_ID ? 'High Ridge Hearth' : 'Foothill Forge',
    challengeName: lvlId === LEVEL_2_ID ? "The Summit Master's Trial" : "The Forge Master's Trial",
    completedAt: new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString(),
    activeDurationSeconds: 600 + i * 5,
    score: i >= 54 ? 96 : 84,
    stars: i >= 54 ? 3 : 2,
    rankTitle: lvlId === LEVEL_2_ID ? 'Summit Master' : 'Master of the Forge',
    accuracyCategory: 'excellent',
    accuracyLabel: 'Excellent',
    estimatedElevationM: lvlId === LEVEL_2_ID ? 3010 : 665,
    referenceElevationM: lvlId === LEVEL_2_ID ? 3000.9 : 659.4,
    elevationErrorM: i === 54 ? 10 : 35,
    meanBoilingTempC: lvlId === LEVEL_2_ID ? 90.02 : 97.81,
    calculatedPressureKpa: lvlId === LEVEL_2_ID ? 70.1 : 93.65,
    tempUncertaintyC: 0.1,
    charcoalConsumed: lvlId === LEVEL_2_ID ? 40 : 50,
    initialCharcoalBudget: getLevelInitialCharcoalBudget(lvlId),
    waterConsumedMl: 450,
    initialWaterBudgetMl: getLevelInitialWaterBudgetMl(lvlId),
    mechanicalFailures: 0,
    equipmentStressEvents: 0,
    maintenanceApplications: 1,
    overheatingEvents: 0,
    hintsUsed: 0,
    completedObjectivesCount: lvlId === LEVEL_2_ID ? 60 : 50,
    totalObjectivesCount: lvlId === LEVEL_2_ID ? 60 : 50,
    achievementsUnlockedDuringRun: [],
  };
  assert.equal(coord.lifetimeTracker.recordCompletedPlaythrough(run), true);
  // Duplicate playthrough must not double-count
  assert.equal(coord.lifetimeTracker.recordCompletedPlaythrough(run), false);
  historyMgr.recordPlaythrough(run);
  coord.personalRecordManager.evaluatePlaythrough(run);
}
assert.equal(historyMgr.getCount(), 50);
assert.equal(coord.lifetimeTracker.getStats().totalCompletedPlaythroughs, 55);

// Invalid run must not replace personal records
const invalidRun: PlaythroughRecord = {
  ...nullMetricsRun,
  playthroughId: 'invalid-run',
  score: 99,
  accuracyCategory: 'recalibration_required',
  elevationErrorM: 1,
};
coord.personalRecordManager.evaluatePlaythrough(invalidRun);
assert.equal(coord.personalRecordManager.getRecords().highestLevel2Score?.value, 96);
assert.equal(coord.personalRecordManager.getRecords().lowestElevationError?.value, 10);

// Evaluate all 10 new achievements on qualifying campaign data
const mockCompletion = {
  ...emptyProg.getGameCompletionSnapshot(),
  gameCompleted: true,
  combinedScore: 192,
  bestOverallScore: 192,
  totalStarsEarned: 6,
  masteryTitle: 'Grand Master of Ember' as const,
  bestMasteryTitle: 'Grand Master of Ember' as const,
  level1Best: {
    levelId: LEVEL_1_ID,
    completed: true,
    bestScore: 96,
    bestStars: 3 as const,
    bestRankTitle: 'Master of the Forge' as const,
    bestAccuracyLabel: 'Excellent',
    bestElevationErrorM: 10,
    completionCount: 2,
    lastCompletedAt: '2026-12-12T10:00:00.000Z',
  },
  level2Best: {
    levelId: LEVEL_2_ID,
    completed: true,
    bestScore: 96,
    bestStars: 3 as const,
    bestRankTitle: 'Summit Master' as const,
    bestAccuracyLabel: 'Excellent',
    bestElevationErrorM: 15,
    completionCount: 2,
    lastCompletedAt: '2026-12-12T11:00:00.000Z',
  },
};
const qualifyingRun = historyMgr.getRecords().find((r) => r.levelId === LEVEL_2_ID)!; // Level 2 run with 0 jams, 0 overheats, 0 hints, <=70% charcoal, <=30% water, <=25m error
const earnedNew = evaluator.evaluateEligibleIds({
  playthrough: qualifyingRun,
  experiment: expFixture(1, LEVEL_1_ID, 12),
  lifetime: coord.lifetimeTracker.getStats(),
  history: historyMgr.getRecords(),
  experiments: [expFixture(1, LEVEL_1_ID, 12)],
  gameCompletion: mockCompletion,
});
for (const id of [
  'charcoal-strategist',
  'water-guardian',
  'mechanical-perfection',
  'thermal-guardian',
  'silent-scholar',
  'precision-master',
  'scientific-veteran',
  'forge-veteran',
  'double-excellence',
  'legendary-artificer',
] as const) {
  assert.ok(earnedNew.includes(id), `Expected ${id} to unlock`);
  assert.equal(achMgr.unlock(id, 420), true);
  assert.equal(achMgr.unlock(id, 420), false, `Duplicate unlock of ${id} must return false`);
}

// 6. Filtering & Sorting
const filterCtrl = new AnalyticsFilterController();
const l2Filtered = filterCtrl.filterAndSortHistory(historyMgr.getRecords(), {
  ...createDefaultAnalyticsFilterState(),
  levelId: LEVEL_2_ID,
  sortBy: 'score',
  sortDirection: 'desc',
});
assert.ok(l2Filtered.length > 0 && l2Filtered.every((r) => r.levelId === LEVEL_2_ID));
assert.ok(l2Filtered[0].score >= l2Filtered[l2Filtered.length - 1].score);

// 7. CSV Export & Formula Injection Protection
assert.equal(formatSafeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
assert.equal(formatSafeCsvCell('+1+1'), `"'+1+1"`);
assert.equal(formatSafeCsvCell('-2+3'), `"'-2+3"`);
assert.equal(formatSafeCsvCell('@SUM(A1)'), `"'@SUM(A1)"`);
assert.equal(formatSafeCsvCell('\t=evil'), `"'	=evil"`);
assert.equal(formatSafeCsvCell(42.5), '42.5');

const csvSvc = new CSVExportService();
const historyCsv = csvSvc.buildGameplayHistoryCsv('=EVIL()', historyMgr.getRecords().slice(0, 2));
assert.ok(historyCsv.includes(`"'=EVIL()"`));
assert.ok(historyCsv.includes('Playthrough ID'));

// 8. Save Schema v4 -> v5 Migration & Anti-Tamper Check
const v4Save = {
  ...createNewSaveData(LEVEL_1_ID, [LEVEL_1_ID]),
  schemaVersion: 4,
  progressionState: {
    completedLevelIds: [LEVEL_1_ID],
    unlockedLevelIds: [LEVEL_1_ID, LEVEL_2_ID],
    bestLevelResults: {
      [LEVEL_1_ID]: mockCompletion.level1Best,
    },
    latestLevel1Result: null,
    latestLevel2Result: null,
    unlockedAchievements: [{ id: 'forge-master' as const, unlockedAtSeconds: 500 }],
  },
};
writeSaveData(v4Save);
const migrated = inspectSaveData([LEVEL_1_ID, LEVEL_2_ID]);
assert.equal(migrated.status, 'valid');
assert.equal(migrated.saveData?.schemaVersion, 5);
assert.equal(migrated.saveData?.progressionState?.analyticsState?.history.length, 1);
assert.equal(
  migrated.saveData?.progressionState?.analyticsState?.personalRecords.highestLevel1Score?.value,
  96,
);

// Anti-tamper check: fabricated completedLevelIds without progression record must be stripped
const tampered = {
  ...createNewSaveData(LEVEL_1_ID),
  completedLevelIds: [LEVEL_1_ID, LEVEL_2_ID],
};
window.localStorage.setItem(STORAGE_KEYS.SAVE_DATA, JSON.stringify(tampered));
const inspectedTampered = inspectSaveData([LEVEL_1_ID, LEVEL_2_ID]);
assert.deepEqual(inspectedTampered.saveData?.completedLevelIds, []);

console.log(
  JSON.stringify(
    {
      status: 'ALL_PHASE_17_CHECKS_PASSED',
      achievementsRegistered: ACHIEVEMENT_REGISTRY.length,
      objectivesTotal: FOOTHILL_TUTORIAL_OBJECTIVES.length + HIGH_RIDGE_OBJECTIVES.length,
      chartsVerified: emptySnap.charts.length,
      boundedHistoryCount: historyMgr.getCount(),
      lifetimePlaythroughsAfterPrune: coord.lifetimeTracker.getStats().totalCompletedPlaythroughs,
      saveSchemaVersion: SAVE_SCHEMA_VERSION,
    },
    null,
    2,
  ),
);
