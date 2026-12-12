import {
  ElevationAccuracyCategory,
  ScientificJournalEntry,
} from '../elevation/ElevationState';
import { PLAYABLE_LEVELS } from '../levels/levelRegistry';
import {
  AdvancedAchievementEvaluator,
  getLevelInitialCharcoalBudget,
  getLevelInitialWaterBudgetMl,
} from '../progression/AdvancedAchievementEvaluator';
import { AchievementManager } from '../progression/AchievementManager';
import { LEVEL_1_ID, LEVEL_2_ID } from '../progression/LevelProgressionManager';
import {
  AchievementId,
  GameCompletionSnapshot,
  LevelBestResult,
  LevelCompletionResult,
} from '../progression/LevelResult';
import { AnalyticsChartSpec, AnalyticsDataAggregator } from './AnalyticsDataAggregator';
import { GameplayHistoryManager } from './GameplayHistoryManager';
import { LifetimeStatisticsTracker } from './LifetimeStatisticsTracker';
import {
  PerformanceFeedbackEngine,
  PerformanceFeedbackItem,
} from './PerformanceFeedbackEngine';
import { PersonalRecordManager } from './PersonalRecordManager';
import { PlayerProfileManager } from './PlayerProfileManager';
import { PlayerProfile } from './PlayerProfileState';
import {
  LifetimeStatistics,
  PersonalRecordsState,
  PlaythroughRecord,
  ValidatedExperimentRecord,
} from './PlaythroughRecord';
import {
  ScientificAnalyticsService,
  ScientificAnalyticsSummary,
} from './ScientificAnalyticsService';

export interface PersistedPlayerAnalyticsState {
  readonly profile: PlayerProfile;
  readonly lifetimeStats: LifetimeStatistics;
  readonly history: readonly PlaythroughRecord[];
  readonly personalRecords: PersonalRecordsState;
  readonly validatedExperiments: readonly ValidatedExperimentRecord[];
}

export interface PlayerAnalyticsSnapshot {
  readonly profile: PlayerProfile;
  readonly lifetime: LifetimeStatistics;
  readonly history: readonly PlaythroughRecord[];
  readonly personalRecords: PersonalRecordsState;
  readonly validatedExperiments: readonly ValidatedExperimentRecord[];
  readonly scientificSummary: ScientificAnalyticsSummary;
  readonly feedback: readonly PerformanceFeedbackItem[];
  readonly charts: readonly AnalyticsChartSpec[];
}

function getLevelDisplayName(levelId: string): string {
  return PLAYABLE_LEVELS.find((l) => l.id === levelId)?.shortTitle ?? levelId;
}

export class PlayerAnalyticsCoordinator {
  public readonly profileManager = new PlayerProfileManager();
  public readonly lifetimeTracker = new LifetimeStatisticsTracker();
  public readonly historyManager = new GameplayHistoryManager();
  public readonly personalRecordManager = new PersonalRecordManager();
  public readonly achievementEvaluator = new AdvancedAchievementEvaluator();
  public readonly scientificService = new ScientificAnalyticsService();
  public readonly feedbackEngine = new PerformanceFeedbackEngine();
  public readonly chartAggregator = new AnalyticsDataAggregator();

  private validatedExperiments: ValidatedExperimentRecord[] = [];
  private activeRunKey: string = this.generateRunKey(LEVEL_1_ID);
  private completedRunKeysInSession: Set<string> = new Set();

  private generateRunKey(levelId: string): string {
    return `run-${levelId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  public startNewActiveRun(levelId: string): void {
    this.activeRunKey = this.generateRunKey(levelId);
  }

  public getActiveRunKey(): string {
    return this.activeRunKey;
  }

  public setDisplayName(name: string): PlayerProfile {
    return this.profileManager.setDisplayName(name);
  }

  public recordElevationSubmission(params: {
    levelId: string;
    entry: ScientificJournalEntry;
    passed: boolean;
    achievements: AchievementManager;
    activeTimeSeconds: number | null;
    gameCompletion: GameCompletionSnapshot;
  }): { recorded: boolean; newlyUnlocked: AchievementId[] } {
    const levelName = getLevelDisplayName(params.levelId);
    const experimentKey = `${this.activeRunKey}:${params.entry.id}:${params.entry.recordedAtIso ?? params.entry.recordedAtSeconds}`;

    const temps = params.entry.tubeReadings.map((t) => t.correctedTempC);
    const minTempC = temps.length > 0 ? Math.min(...temps) : params.entry.meanBoilingTempC;
    const maxTempC = temps.length > 0 ? Math.max(...temps) : params.entry.meanBoilingTempC;
    const tempRangeC = Math.round((maxTempC - minTempC) * 1000) / 1000;
    const referenceElevationM =
      typeof params.entry.referenceElevationM === 'number' &&
      Number.isFinite(params.entry.referenceElevationM)
        ? params.entry.referenceElevationM
        : params.entry.estimatedElevationM;
    const absoluteErrorM =
      typeof params.entry.absoluteErrorM === 'number' &&
      Number.isFinite(params.entry.absoluteErrorM)
        ? params.entry.absoluteErrorM
        : Math.abs(params.entry.estimatedElevationM - referenceElevationM);

    const validatedRecord: ValidatedExperimentRecord | undefined = params.passed
      ? {
          experimentKey,
          experimentId: params.entry.experimentId ?? params.entry.id,
          experimentName: params.entry.experimentName,
          levelId: params.levelId,
          levelName,
          recordedAtIso: params.entry.recordedAtIso ?? new Date().toISOString(),
          recordedAtSeconds: params.entry.recordedAtSeconds,
          tubeReadings: params.entry.tubeReadings.map((r) => ({ ...r })),
          meanBoilingTempC: params.entry.meanBoilingTempC,
          minTempC,
          maxTempC,
          tempRangeC,
          stdDevC: params.entry.stdDevC,
          uncertaintyC: params.entry.uncertaintyC,
          calculatedPressureKpa: params.entry.estimatedPressureKpa,
          estimatedElevationM: params.entry.estimatedElevationM,
          referenceElevationM,
          absoluteErrorM,
          accuracyCategory: params.entry.accuracyCategory,
          accuracyLabel: params.entry.accuracyLabel,
          minElevationM: params.entry.minElevationM,
          maxElevationM: params.entry.maxElevationM,
          approximateUncertaintyM: params.entry.approximateUncertaintyM,
          charcoalConsumed: params.entry.charcoalConsumed ?? null,
          waterConsumedMl: params.entry.waterConsumedMl ?? null,
          passed: true,
        }
      : undefined;

    const recorded = this.lifetimeTracker.recordElevationSubmission(
      experimentKey,
      params.entry.accuracyCategory,
      params.passed,
      validatedRecord,
    );

    if (recorded && validatedRecord) {
      this.validatedExperiments = [validatedRecord, ...this.validatedExperiments].slice(0, 100);
      this.profileManager.touch(validatedRecord.recordedAtIso);
    }

    const newlyUnlocked: AchievementId[] = [];
    if (validatedRecord) {
      const eligible = this.achievementEvaluator.evaluateEligibleIds({
        experiment: validatedRecord,
        lifetime: this.lifetimeTracker.getStats(),
        history: this.historyManager.getRecords(),
        experiments: this.validatedExperiments,
        gameCompletion: params.gameCompletion,
      });
      for (const achId of eligible) {
        if (params.achievements.unlock(achId, params.activeTimeSeconds, validatedRecord.recordedAtIso)) {
          newlyUnlocked.push(achId);
        }
      }
    }

    return { recorded, newlyUnlocked };
  }

  public recordCompletedPlaythrough(params: {
    result: LevelCompletionResult;
    meanBoilingTempC: number | null;
    calculatedPressureKpa: number | null;
    tempUncertaintyC: number | null;
    gameCompletion: GameCompletionSnapshot;
    campaignJustCompleted: boolean;
    achievements: AchievementManager;
    activeTimeSeconds: number | null;
  }): { record: PlaythroughRecord | null; newlyUnlocked: AchievementId[] } {
    if (this.completedRunKeysInSession.has(this.activeRunKey)) {
      return { record: null, newlyUnlocked: [] };
    }

    const r = params.result;
    const playthroughId = this.activeRunKey;
    const initialCharcoalBudget = getLevelInitialCharcoalBudget(r.levelId);
    const initialWaterBudgetMl = getLevelInitialWaterBudgetMl(r.levelId);
    const m = r.metrics;

    const baseRecord: PlaythroughRecord = {
      playthroughId,
      levelId: r.levelId,
      levelName: r.levelName,
      challengeName: r.challengeName,
      completedAt: r.completedAt,
      activeDurationSeconds: m.migratedPartialStats ? null : m.activeDurationSeconds,
      score: r.scoreBreakdown.normalizedScore,
      stars: r.stars,
      rankTitle: r.rankTitle,
      accuracyCategory: r.accuracyCategory,
      accuracyLabel: r.accuracyLabel,
      estimatedElevationM: r.estimatedElevationM,
      referenceElevationM: r.referenceElevationM,
      elevationErrorM: r.elevationErrorM,
      meanBoilingTempC: params.meanBoilingTempC,
      calculatedPressureKpa: params.calculatedPressureKpa,
      tempUncertaintyC: params.tempUncertaintyC,
      charcoalConsumed: m.migratedPartialStats ? null : m.totalCharcoalConsumed,
      initialCharcoalBudget,
      waterConsumedMl: m.migratedPartialStats ? null : m.totalWaterConsumedMl,
      initialWaterBudgetMl,
      mechanicalFailures: m.migratedPartialStats ? null : m.gearFailureEvents,
      equipmentStressEvents: m.migratedPartialStats ? null : (m.equipmentStressEvents ?? null),
      maintenanceApplications: m.migratedPartialStats ? null : (m.maintenanceApplications ?? null),
      overheatingEvents: m.migratedPartialStats ? null : m.furnaceOverheatEvents,
      hintsUsed: m.migratedPartialStats ? null : m.hintsUsed,
      completedObjectivesCount: m.completedObjectivesCount,
      totalObjectivesCount: m.totalObjectivesCount,
      achievementsUnlockedDuringRun: [...r.newlyUnlockedAchievementIds],
      migratedFromLegacy: m.migratedPartialStats,
    };

    const recorded = this.lifetimeTracker.recordCompletedPlaythrough(baseRecord);
    if (!recorded) {
      return { record: null, newlyUnlocked: [] };
    }

    this.completedRunKeysInSession.add(playthroughId);
    if (params.campaignJustCompleted || (r.levelId === LEVEL_2_ID && params.gameCompletion.gameCompleted)) {
      this.lifetimeTracker.recordCampaignCompletion(`campaign-${playthroughId}`);
    }

    this.personalRecordManager.evaluatePlaythrough(baseRecord);
    this.personalRecordManager.evaluateGameCompletion(params.gameCompletion);
    this.profileManager.touch(r.completedAt);

    const newlyUnlocked: AchievementId[] = [];
    const eligible = this.achievementEvaluator.evaluateEligibleIds({
      playthrough: baseRecord,
      lifetime: this.lifetimeTracker.getStats(),
      history: [baseRecord, ...this.historyManager.getRecords()],
      experiments: this.validatedExperiments,
      gameCompletion: params.gameCompletion,
    });
    for (const achId of eligible) {
      if (params.achievements.unlock(achId, params.activeTimeSeconds, r.completedAt)) {
        newlyUnlocked.push(achId);
      }
    }

    const enrichedRecord: PlaythroughRecord = {
      ...baseRecord,
      achievementsUnlockedDuringRun: Array.from(
        new Set([...baseRecord.achievementsUnlockedDuringRun, ...newlyUnlocked]),
      ),
    };
    this.historyManager.recordPlaythrough(enrichedRecord);

    return { record: enrichedRecord, newlyUnlocked };
  }

  public getValidatedExperiments(): readonly ValidatedExperimentRecord[] {
    return this.validatedExperiments.map((e) => ({
      ...e,
      tubeReadings: e.tubeReadings.map((t) => ({ ...t })),
    }));
  }

  public getSnapshot(params: {
    achievements: AchievementManager;
    gameCompletion: GameCompletionSnapshot;
  }): PlayerAnalyticsSnapshot {
    const profile = this.profileManager.getProfile();
    const lifetime = this.lifetimeTracker.getStats();
    const history = this.historyManager.getRecords();
    const personalRecords = this.personalRecordManager.getRecords();
    const validatedExperiments = this.getValidatedExperiments();
    const achievementRecords = params.achievements.getRecords();

    return {
      profile,
      lifetime,
      history,
      personalRecords,
      validatedExperiments,
      scientificSummary: this.scientificService.buildSummary(validatedExperiments),
      feedback: this.feedbackEngine.generateFeedback({
        lifetime,
        history,
        experiments: validatedExperiments,
      }),
      charts: this.chartAggregator.buildAllCharts({
        history,
        experiments: validatedExperiments,
        lifetime,
        achievements: achievementRecords,
        gameCompletion: params.gameCompletion,
      }),
    };
  }

  public serialize(): PersistedPlayerAnalyticsState {
    return {
      profile: this.profileManager.serialize(),
      lifetimeStats: this.lifetimeTracker.serialize(),
      history: this.historyManager.serialize(),
      personalRecords: this.personalRecordManager.serialize(),
      validatedExperiments: this.getValidatedExperiments(),
    };
  }

  public restore(saved?: Partial<PersistedPlayerAnalyticsState> | null): void {
    this.completedRunKeysInSession.clear();
    if (!saved || typeof saved !== 'object') {
      this.profileManager.reset();
      this.lifetimeTracker.reset();
      this.historyManager.reset();
      this.personalRecordManager.reset();
      this.validatedExperiments = [];
      return;
    }

    this.profileManager.restore(saved.profile);
    this.lifetimeTracker.restore(saved.lifetimeStats);
    this.historyManager.restore(saved.history);
    this.personalRecordManager.restore(saved.personalRecords);
    this.validatedExperiments = Array.isArray(saved.validatedExperiments)
      ? saved.validatedExperiments.filter(
          (e): e is ValidatedExperimentRecord =>
            Boolean(
              e &&
                typeof e === 'object' &&
                typeof e.experimentKey === 'string' &&
                typeof e.levelId === 'string' &&
                Number.isFinite(e.estimatedElevationM) &&
                e.passed === true,
            ),
        ).slice(0, 100)
      : [];
  }

  /**
   * Backfills analytics strictly from verified legacy (Phase 12-16) save records
   * without fabricating missing telemetry.
   */
  public migrateFromLegacyRecords(params: {
    level1Best: LevelBestResult | null;
    level2Best: LevelBestResult | null;
    latestLevel1Result: LevelCompletionResult | null;
    latestLevel2Result: LevelCompletionResult | null;
    journalEntries: readonly ScientificJournalEntry[];
    gameCompletion: GameCompletionSnapshot;
    achievements: AchievementManager;
  }): void {
    const pushBestRun = (
      levelId: string,
      best: LevelBestResult | null,
      latest: LevelCompletionResult | null,
    ) => {
      if (!best || !best.completed) return;
      const runId = `migrated-${levelId}`;
      const metrics = latest?.metrics;
      const partial = metrics ? Boolean(metrics.migratedPartialStats) : true;
      const accuracyCat: ElevationAccuracyCategory =
        latest?.accuracyCategory ??
        (best.bestAccuracyLabel === 'Excellent'
          ? 'excellent'
          : best.bestAccuracyLabel === 'Good'
            ? 'good'
            : best.bestAccuracyLabel === 'Acceptable'
              ? 'acceptable'
              : 'good');

      const record: PlaythroughRecord = {
        playthroughId: runId,
        levelId,
        levelName: getLevelDisplayName(levelId),
        challengeName:
          levelId === LEVEL_2_ID ? "The Summit Master's Trial" : "The Forge Master's Trial",
        completedAt: latest?.completedAt ?? best.lastCompletedAt,
        activeDurationSeconds: partial ? null : (metrics?.activeDurationSeconds ?? best.bestActiveDurationSeconds ?? null),
        score: latest?.scoreBreakdown.normalizedScore ?? best.bestScore,
        stars: latest?.stars ?? best.bestStars,
        rankTitle: latest?.rankTitle ?? best.bestRankTitle,
        accuracyCategory: accuracyCat,
        accuracyLabel: latest?.accuracyLabel ?? best.bestAccuracyLabel ?? 'Verified',
        estimatedElevationM: latest?.estimatedElevationM ?? best.bestEstimatedElevationM ?? 0,
        referenceElevationM: latest?.referenceElevationM ?? best.bestReferenceElevationM ?? 0,
        elevationErrorM: latest?.elevationErrorM ?? best.bestElevationErrorM ?? 0,
        meanBoilingTempC: best.bestMeanBoilingTempC ?? null,
        calculatedPressureKpa: best.bestCalculatedPressureKpa ?? null,
        tempUncertaintyC: best.bestTempUncertaintyC ?? null,
        charcoalConsumed: partial ? null : (metrics?.totalCharcoalConsumed ?? best.bestCharcoalConsumed ?? null),
        initialCharcoalBudget: getLevelInitialCharcoalBudget(levelId),
        waterConsumedMl: partial ? null : (metrics?.totalWaterConsumedMl ?? best.bestWaterConsumedMl ?? null),
        initialWaterBudgetMl: getLevelInitialWaterBudgetMl(levelId),
        mechanicalFailures: partial ? null : (metrics?.gearFailureEvents ?? null),
        equipmentStressEvents: partial ? null : (metrics?.equipmentStressEvents ?? null),
        maintenanceApplications: partial ? null : (metrics?.maintenanceApplications ?? best.bestMaintenanceUsed ?? null),
        overheatingEvents: partial ? null : (metrics?.furnaceOverheatEvents ?? null),
        hintsUsed: partial ? null : (metrics?.hintsUsed ?? null),
        completedObjectivesCount:
          metrics?.completedObjectivesCount ??
          best.bestCompletedObjectives ??
          (levelId === LEVEL_2_ID ? 60 : 50),
        totalObjectivesCount: levelId === LEVEL_2_ID ? 60 : 50,
        achievementsUnlockedDuringRun: [],
        migratedFromLegacy: partial,
      };

      if (this.lifetimeTracker.recordCompletedPlaythrough(record)) {
        this.historyManager.recordPlaythrough(record);
        this.personalRecordManager.evaluatePlaythrough(record);
      }
    };

    pushBestRun(LEVEL_1_ID, params.level1Best, params.latestLevel1Result);
    pushBestRun(LEVEL_2_ID, params.level2Best, params.latestLevel2Result);

    if (params.gameCompletion.gameCompleted) {
      this.lifetimeTracker.recordCampaignCompletion('migrated-campaign-1');
      this.personalRecordManager.evaluateGameCompletion(params.gameCompletion);
    }

    for (const entry of params.journalEntries) {
      if (!entry.completed) continue;
      const lvlId = entry.levelId ?? LEVEL_1_ID;
      const key = `migrated-exp:${lvlId}:${entry.id}:${entry.entryNumber}`;
      const temps = entry.tubeReadings.map((t) => t.correctedTempC);
      const minTempC = temps.length > 0 ? Math.min(...temps) : entry.meanBoilingTempC;
      const maxTempC = temps.length > 0 ? Math.max(...temps) : entry.meanBoilingTempC;
      const referenceElevationM =
        typeof entry.referenceElevationM === 'number' && Number.isFinite(entry.referenceElevationM)
          ? entry.referenceElevationM
          : entry.estimatedElevationM;
      const absoluteErrorM =
        typeof entry.absoluteErrorM === 'number' && Number.isFinite(entry.absoluteErrorM)
          ? entry.absoluteErrorM
          : Math.abs(entry.estimatedElevationM - referenceElevationM);

      const expRecord: ValidatedExperimentRecord = {
        experimentKey: key,
        experimentId: entry.experimentId ?? entry.id,
        experimentName: entry.experimentName,
        levelId: lvlId,
        levelName: getLevelDisplayName(lvlId),
        recordedAtIso: entry.recordedAtIso ?? params.level1Best?.lastCompletedAt ?? new Date().toISOString(),
        recordedAtSeconds: entry.recordedAtSeconds,
        tubeReadings: entry.tubeReadings.map((r) => ({ ...r })),
        meanBoilingTempC: entry.meanBoilingTempC,
        minTempC,
        maxTempC,
        tempRangeC: Math.round((maxTempC - minTempC) * 1000) / 1000,
        stdDevC: entry.stdDevC,
        uncertaintyC: entry.uncertaintyC,
        calculatedPressureKpa: entry.estimatedPressureKpa,
        estimatedElevationM: entry.estimatedElevationM,
        referenceElevationM,
        absoluteErrorM,
        accuracyCategory: entry.accuracyCategory,
        accuracyLabel: entry.accuracyLabel,
        minElevationM: entry.minElevationM,
        maxElevationM: entry.maxElevationM,
        approximateUncertaintyM: entry.approximateUncertaintyM,
        charcoalConsumed: entry.charcoalConsumed ?? null,
        waterConsumedMl: entry.waterConsumedMl ?? null,
        passed: true,
      };
      if (this.lifetimeTracker.recordElevationSubmission(key, entry.accuracyCategory, true, expRecord)) {
        this.validatedExperiments = [expRecord, ...this.validatedExperiments].slice(0, 100);
      }
    }

    // Silent backfill for eligible record-based Phase 17 achievements (never using missing/null stats)
    const eligible = this.achievementEvaluator.evaluateEligibleIds({
      lifetime: this.lifetimeTracker.getStats(),
      history: this.historyManager.getRecords(),
      experiments: this.validatedExperiments,
      gameCompletion: params.gameCompletion,
    });
    for (const id of eligible) {
      params.achievements.unlockSilently(id, null, null);
    }
  }

  public resetAll(): void {
    this.profileManager.reset();
    this.lifetimeTracker.reset();
    this.historyManager.reset();
    this.personalRecordManager.reset();
    this.validatedExperiments = [];
    this.completedRunKeysInSession.clear();
    this.activeRunKey = this.generateRunKey(LEVEL_1_ID);
  }
}
