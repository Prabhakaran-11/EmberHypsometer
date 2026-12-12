import {
  PersistedPlayerAnalyticsState,
  PlayerAnalyticsCoordinator,
  PlayerAnalyticsSnapshot,
} from '../analytics/PlayerAnalyticsCoordinator';
import { ScientificJournalEntry } from '../elevation/ElevationState';
import { PLAYABLE_LEVELS } from '../levels/levelRegistry';
import { clamp } from '../utils/math';
import { AchievementManager, PersistedAchievementEntry } from './AchievementManager';
import {
  GameCompletionController,
  PersistedGameCompletionState,
} from './GameCompletionController';
import {
  Level2CompletionController,
  PersistedSummitTrialState,
} from './Level2CompletionController';
import { Level1ValidationInput, LevelCompletionValidator } from './LevelCompletionValidator';
import {
  AchievementId,
  GameCompletionSnapshot,
  LevelBestResult,
  LevelCompletionResult,
  LevelCompletionSnapshot,
  PerformanceMetrics,
  StarRankTitle,
  StarRating,
  SummitTrialChecklistStatus,
  SummitTrialState,
  TrialChecklistStatus,
  TrialState,
} from './LevelResult';
import { PerformanceScoreCalculator } from './PerformanceScoreCalculator';
import { LivePerformanceContext, PerformanceTracker } from './PerformanceTracker';
import { evaluateLevel2StarRating, evaluateStarRating, evaluateStarRatingForLevel } from './StarRatingSystem';
import { Level2ValidationInput } from './SummitTrialValidator';

export const LEVEL_1_ID = PLAYABLE_LEVELS[0].id;
export const LEVEL_2_ID = PLAYABLE_LEVELS[1].id;
export const LEVEL_2_COMING_SOON_NOTICE =
  'Complete Level 1 (Foothill Forge) to unlock High Ridge Hearth.';

export interface PersistedProgressionState {
  readonly completedLevelIds: readonly string[];
  readonly unlockedLevelIds: readonly string[];
  readonly bestLevelResults: Readonly<Record<string, LevelBestResult>>;
  readonly latestLevel1Result: LevelCompletionResult | null;
  readonly latestLevel2Result?: LevelCompletionResult | null;
  readonly gameCompletionState?: PersistedGameCompletionState;
  readonly unlockedAchievements: readonly PersistedAchievementEntry[];
  readonly analyticsState?: PersistedPlayerAnalyticsState;
}

export interface PersistedTrialState {
  readonly journalReviewed: boolean;
  readonly equipmentVerified: boolean;
  readonly efficiencyReviewed: boolean;
  readonly trialSubmitted: boolean;
  readonly evaluationAcknowledged: boolean;
}

export interface TrialSubmissionOutcome {
  readonly ok: boolean;
  readonly reason: string | null;
  readonly result: LevelCompletionResult | null;
  readonly newlyUnlockedAchievements: readonly AchievementId[];
  readonly gameJustCompleted?: boolean;
  readonly shouldAutoPlayEnding?: boolean;
}

export class LevelProgressionManager {
  public readonly tracker: PerformanceTracker;
  public readonly calculator: PerformanceScoreCalculator;
  public readonly validator: LevelCompletionValidator;
  public readonly level2Controller: Level2CompletionController;
  public readonly gameCompletion: GameCompletionController;
  public readonly achievements: AchievementManager;
  public readonly analytics: PlayerAnalyticsCoordinator;

  private completedLevelIds: Set<string> = new Set();
  private unlockedLevelIds: Set<string> = new Set([LEVEL_1_ID]);
  private bestLevelResults: Record<string, LevelBestResult> = {};
  private latestLevel1Result: LevelCompletionResult | null = null;
  private latestLevel2Result: LevelCompletionResult | null = null;

  private trialState: TrialState = {
    journalReviewed: false,
    equipmentVerified: false,
    efficiencyReviewed: false,
    trialSubmitted: false,
    evaluationAcknowledged: false,
  };

  constructor() {
    this.tracker = new PerformanceTracker();
    this.calculator = new PerformanceScoreCalculator();
    this.validator = new LevelCompletionValidator();
    this.level2Controller = new Level2CompletionController();
    this.gameCompletion = new GameCompletionController();
    this.achievements = new AchievementManager();
    this.analytics = new PlayerAnalyticsCoordinator();
  }

  public getTrialState(): TrialState {
    return { ...this.trialState };
  }

  public getSummitTrialState(): SummitTrialState {
    return this.level2Controller.getState();
  }

  public isLevelCompleted(levelId: string): boolean {
    return this.completedLevelIds.has(levelId);
  }

  public isGameCompleted(): boolean {
    return this.getGameCompletionSnapshot().gameCompleted;
  }

  public isLevelUnlocked(levelId: string): boolean {
    if (levelId === LEVEL_1_ID) {
      return true;
    }
    return (
      this.unlockedLevelIds.has(levelId) &&
      this.completedLevelIds.has(LEVEL_1_ID)
    );
  }

  public getCompletedLevelIds(): string[] {
    return Array.from(this.completedLevelIds);
  }

  public getUnlockedLevelIds(): string[] {
    const out = new Set<string>([LEVEL_1_ID]);
    if (this.completedLevelIds.has(LEVEL_1_ID) && this.unlockedLevelIds.has(LEVEL_2_ID)) {
      out.add(LEVEL_2_ID);
    }
    return Array.from(out);
  }

  public getBestResult(levelId: string): LevelBestResult | null {
    return this.bestLevelResults[levelId] ?? null;
  }

  public getLatestLevel1Result(): LevelCompletionResult | null {
    return this.latestLevel1Result;
  }

  public getLatestLevel2Result(): LevelCompletionResult | null {
    return this.latestLevel2Result;
  }

  public getGameCompletionSnapshot(): GameCompletionSnapshot {
    return this.gameCompletion.getSnapshot({
      completedLevelIds: this.completedLevelIds,
      level1Best: this.bestLevelResults[LEVEL_1_ID] ?? null,
      level2Best: this.bestLevelResults[LEVEL_2_ID] ?? null,
      latestLevel1Result: this.latestLevel1Result,
      latestLevel2Result: this.latestLevel2Result,
    });
  }

  public evaluateChecklist(
    input: Omit<Level1ValidationInput, 'trial'>,
  ): TrialChecklistStatus {
    return this.validator.evaluate({
      ...input,
      trial: this.trialState,
    });
  }

  public evaluateSummitChecklist(
    input: Omit<Level2ValidationInput, 'summitTrial'>,
  ): SummitTrialChecklistStatus {
    return this.level2Controller.evaluateChecklist(input);
  }

  public markJournalReviewed(): void {
    this.trialState = { ...this.trialState, journalReviewed: true };
  }

  public markEquipmentVerified(): void {
    this.trialState = { ...this.trialState, equipmentVerified: true };
  }

  public markEfficiencyReviewed(): void {
    this.trialState = { ...this.trialState, efficiencyReviewed: true };
  }

  public invalidateTrialReviewsIfIncomplete(): void {
    if (!this.trialState.trialSubmitted) {
      this.trialState = {
        ...this.trialState,
        equipmentVerified: false,
      };
    }
    this.level2Controller.invalidatePreSubmissionVerification();
  }

  public acknowledgeEvaluation(): void {
    this.trialState = { ...this.trialState, evaluationAcknowledged: true };
  }

  public markEndingWatched(): void {
    this.gameCompletion.markEndingWatched();
  }

  private mergeBestResult(params: {
    levelId: string;
    result: LevelCompletionResult;
    meanBoilingTempC?: number | null;
    calculatedPressureKpa?: number | null;
    tempUncertaintyC?: number | null;
    minElevationM?: number | null;
    maxElevationM?: number | null;
    elevationUncertaintyM?: number | null;
  }): LevelBestResult {
    const prevBest = this.bestLevelResults[params.levelId];
    const { result } = params;
    const score = result.scoreBreakdown.normalizedScore;

    const nextBestScore = prevBest ? Math.max(prevBest.bestScore, score) : score;
    const nextBestStars = prevBest
      ? (Math.max(prevBest.bestStars, result.stars) as StarRating)
      : result.stars;
    const nextBestRank: StarRankTitle = evaluateStarRatingForLevel(
      params.levelId,
      nextBestScore,
    ).rankTitle;

    let bestError = prevBest?.bestElevationErrorM ?? null;
    let bestAccLabel = prevBest?.bestAccuracyLabel ?? null;
    let useNewScientific = false;
    if (bestError === null || result.elevationErrorM <= bestError) {
      bestError = result.elevationErrorM;
      bestAccLabel = result.accuracyLabel;
      useNewScientific = true;
    }

    const useNewRunStats = !prevBest || score >= prevBest.bestScore;

    const merged: LevelBestResult = {
      levelId: params.levelId,
      completed: true,
      bestScore: nextBestScore,
      bestStars: nextBestStars,
      bestRankTitle: nextBestRank,
      bestAccuracyLabel: bestAccLabel,
      bestElevationErrorM: bestError,
      bestEstimatedElevationM: useNewScientific
        ? result.estimatedElevationM
        : (prevBest?.bestEstimatedElevationM ?? result.estimatedElevationM),
      bestReferenceElevationM: useNewScientific
        ? result.referenceElevationM
        : (prevBest?.bestReferenceElevationM ?? result.referenceElevationM),
      bestMeanBoilingTempC: useNewScientific
        ? (params.meanBoilingTempC ?? prevBest?.bestMeanBoilingTempC ?? null)
        : (prevBest?.bestMeanBoilingTempC ?? params.meanBoilingTempC ?? null),
      bestCalculatedPressureKpa: useNewScientific
        ? (params.calculatedPressureKpa ?? prevBest?.bestCalculatedPressureKpa ?? null)
        : (prevBest?.bestCalculatedPressureKpa ?? params.calculatedPressureKpa ?? null),
      bestTempUncertaintyC: useNewScientific
        ? (params.tempUncertaintyC ?? prevBest?.bestTempUncertaintyC ?? null)
        : (prevBest?.bestTempUncertaintyC ?? params.tempUncertaintyC ?? null),
      bestMinElevationM: useNewScientific
        ? (params.minElevationM ?? prevBest?.bestMinElevationM ?? null)
        : (prevBest?.bestMinElevationM ?? params.minElevationM ?? null),
      bestMaxElevationM: useNewScientific
        ? (params.maxElevationM ?? prevBest?.bestMaxElevationM ?? null)
        : (prevBest?.bestMaxElevationM ?? params.maxElevationM ?? null),
      bestElevationUncertaintyM: useNewScientific
        ? (params.elevationUncertaintyM ?? prevBest?.bestElevationUncertaintyM ?? null)
        : (prevBest?.bestElevationUncertaintyM ?? params.elevationUncertaintyM ?? null),
      bestActiveDurationSeconds: useNewRunStats
        ? (result.metrics.activeDurationSeconds ?? prevBest?.bestActiveDurationSeconds ?? null)
        : (prevBest?.bestActiveDurationSeconds ?? result.metrics.activeDurationSeconds ?? null),
      bestCharcoalConsumed: useNewRunStats
        ? (result.metrics.totalCharcoalConsumed ?? prevBest?.bestCharcoalConsumed ?? null)
        : (prevBest?.bestCharcoalConsumed ?? result.metrics.totalCharcoalConsumed ?? null),
      bestWaterConsumedMl: useNewRunStats
        ? (result.metrics.totalWaterConsumedMl ?? prevBest?.bestWaterConsumedMl ?? null)
        : (prevBest?.bestWaterConsumedMl ?? result.metrics.totalWaterConsumedMl ?? null),
      bestMaintenanceUsed: useNewRunStats
        ? (result.metrics.maintenanceApplications ?? prevBest?.bestMaintenanceUsed ?? null)
        : (prevBest?.bestMaintenanceUsed ?? result.metrics.maintenanceApplications ?? null),
      bestCompletedObjectives: Math.max(
        prevBest?.bestCompletedObjectives ?? 0,
        result.metrics.completedObjectivesCount,
      ),
      bestTotalObjectives: result.metrics.totalObjectivesCount,
      completionCount: (prevBest?.completionCount ?? 0) + 1,
      lastCompletedAt: result.completedAt,
    };

    this.bestLevelResults[params.levelId] = merged;
    return merged;
  }

  public submitLevel1Trial(params: {
    validationInput: Omit<Level1ValidationInput, 'trial'>;
    performanceContext: LivePerformanceContext;
  }): TrialSubmissionOutcome {
    const checklist = this.evaluateChecklist(params.validationInput);
    if (!checklist.readyForTrialSubmission) {
      return {
        ok: false,
        reason:
          checklist.blockingReasons[0] ??
          'All Level 1 trial requirements must be satisfied before final submission.',
        result: null,
        newlyUnlockedAchievements: [],
      };
    }

    const elev = params.validationInput.elevation;
    const assessment = elev.accuracyAssessment!;
    const completedContext: LivePerformanceContext = {
      ...params.performanceContext,
      completedObjectivesCount: params.performanceContext.totalObjectivesCount,
    };
    const metrics = this.tracker.buildMetrics(completedContext);
    const scoreBreakdown = this.calculator.calculate(metrics);
    const rating = evaluateStarRating(scoreBreakdown.normalizedScore);
    const activeTime = this.tracker.getActiveDurationSeconds();

    const newlyUnlocked: AchievementId[] = [];
    const tryUnlock = (id: AchievementId) => {
      if (this.achievements.unlock(id, activeTime)) {
        newlyUnlocked.push(id);
      }
    };

    tryUnlock('forge-master');
    if (assessment.category === 'excellent') {
      tryUnlock('scientific-excellence');
    }
    if (rating.stars === 3) {
      tryUnlock('master-artificer');
    }

    const estimatedElevationM =
      elev.estimatedElevationM ?? assessment.referenceElevationM;

    const completedAt = new Date().toISOString();
    const result: LevelCompletionResult = {
      levelId: LEVEL_1_ID,
      levelName: PLAYABLE_LEVELS[0].shortTitle,
      challengeName: "The Forge Master's Trial",
      completedAt,
      estimatedElevationM,
      referenceElevationM: assessment.referenceElevationM,
      elevationErrorM: assessment.absoluteErrorM,
      accuracyCategory: assessment.category,
      accuracyLabel: assessment.label,
      metrics,
      scoreBreakdown,
      stars: rating.stars,
      rankTitle: rating.rankTitle,
      unlockedAchievements: this.achievements.getRecords().filter((r) => r.unlocked),
      newlyUnlockedAchievementIds: newlyUnlocked,
      nextLevelUnlockedId: LEVEL_2_ID,
      nextLevelName: PLAYABLE_LEVELS[1].shortTitle,
    };

    this.trialState = {
      ...this.trialState,
      trialSubmitted: true,
      evaluationAcknowledged: true,
    };
    this.latestLevel1Result = result;
    this.completedLevelIds.add(LEVEL_1_ID);
    this.unlockedLevelIds.add(LEVEL_1_ID);
    this.unlockedLevelIds.add(LEVEL_2_ID);

    this.mergeBestResult({
      levelId: LEVEL_1_ID,
      result,
      meanBoilingTempC: elev.meanBoilingTempC,
      calculatedPressureKpa: elev.calculatedPressureKpa,
      tempUncertaintyC: elev.uncertaintyC,
      minElevationM: elev.uncertainty?.minElevationM ?? null,
      maxElevationM: elev.uncertainty?.maxElevationM ?? null,
      elevationUncertaintyM: elev.uncertainty?.approximateUncertaintyM ?? null,
    });

    // If Level 2 was already completed (replay of Level 1), refresh combined mastery & 6-star achievement
    const completionOutcome = this.gameCompletion.evaluateAndRecord({
      completedLevelIds: this.completedLevelIds,
      level1Best: this.bestLevelResults[LEVEL_1_ID] ?? null,
      level2Best: this.bestLevelResults[LEVEL_2_ID] ?? null,
      latestLevel1Result: this.latestLevel1Result,
      latestLevel2Result: this.latestLevel2Result,
      completedAt,
    });
    if (completionOutcome.gameCompleted && completionOutcome.snapshot.totalStarsEarned >= 6) {
      tryUnlock('grand-master-of-ember');
    }

    const analyticsOutcome = this.analytics.recordCompletedPlaythrough({
      result: {
        ...result,
        unlockedAchievements: this.achievements.getRecords().filter((r) => r.unlocked),
        newlyUnlockedAchievementIds: newlyUnlocked,
      },
      meanBoilingTempC: elev.meanBoilingTempC,
      calculatedPressureKpa: elev.calculatedPressureKpa,
      tempUncertaintyC: elev.uncertaintyC,
      gameCompletion: completionOutcome.snapshot,
      campaignJustCompleted: completionOutcome.newlyCompleted,
      achievements: this.achievements,
      activeTimeSeconds: activeTime,
    });
    for (const achId of analyticsOutcome.newlyUnlocked) {
      if (!newlyUnlocked.includes(achId)) {
        newlyUnlocked.push(achId);
      }
    }

    const finalResult: LevelCompletionResult = {
      ...result,
      unlockedAchievements: this.achievements.getRecords().filter((r) => r.unlocked),
      newlyUnlockedAchievementIds: newlyUnlocked,
    };
    this.latestLevel1Result = finalResult;

    return {
      ok: true,
      reason: null,
      result: finalResult,
      newlyUnlockedAchievements: newlyUnlocked,
      gameJustCompleted: completionOutcome.newlyCompleted,
      shouldAutoPlayEnding: false,
    };
  }

  public submitLevel2Trial(params: {
    validationInput: Omit<Level2ValidationInput, 'summitTrial'>;
    performanceContext: LivePerformanceContext;
  }): TrialSubmissionOutcome {
    const checklist = this.evaluateSummitChecklist(params.validationInput);
    if (!checklist.readyForSubmission) {
      return {
        ok: false,
        reason:
          checklist.blockingReasons[0] ??
          "All Summit Master's Trial prerequisites must be validated before submission.",
        result: null,
        newlyUnlockedAchievements: [],
      };
    }

    const elev = params.validationInput.elevation;
    const assessment = elev.accuracyAssessment!;
    const completedContext: LivePerformanceContext = {
      ...params.performanceContext,
      completedObjectivesCount: params.performanceContext.totalObjectivesCount,
    };
    const metrics = this.tracker.buildMetrics(completedContext);
    const activeTime = this.tracker.getActiveDurationSeconds();
    const scoreBreakdown = this.level2Controller.calculator.calculate(metrics);
    const rating = evaluateLevel2StarRating(scoreBreakdown.normalizedScore);

    const newlyUnlocked: AchievementId[] = [];
    const tryUnlock = (id: AchievementId) => {
      if (this.achievements.unlock(id, activeTime)) {
        newlyUnlocked.push(id);
      }
    };

    tryUnlock('summit-master');
    if (assessment.category === 'excellent') {
      tryUnlock('mountain-excellence');
    }
    if (rating.stars === 3) {
      tryUnlock('alpine-artificer');
    }

    const estimatedElevationM =
      elev.estimatedElevationM ?? assessment.referenceElevationM;
    const completedAt = new Date().toISOString();

    const baseResult = this.level2Controller.buildCompletionResult({
      metrics,
      estimatedElevationM,
      referenceElevationM: assessment.referenceElevationM,
      elevationErrorM: assessment.absoluteErrorM,
      accuracyCategory: assessment.category,
      accuracyLabel: assessment.label,
      unlockedAchievements: this.achievements.getRecords().filter((r) => r.unlocked),
      newlyUnlockedAchievementIds: newlyUnlocked,
      completedAt,
    });

    this.level2Controller.markSubmitted();
    this.latestLevel2Result = baseResult;
    this.completedLevelIds.add(LEVEL_2_ID);

    this.mergeBestResult({
      levelId: LEVEL_2_ID,
      result: baseResult,
      meanBoilingTempC: elev.meanBoilingTempC,
      calculatedPressureKpa: elev.calculatedPressureKpa,
      tempUncertaintyC: elev.uncertaintyC,
      minElevationM: elev.uncertainty?.minElevationM ?? null,
      maxElevationM: elev.uncertainty?.maxElevationM ?? null,
      elevationUncertaintyM: elev.uncertainty?.approximateUncertaintyM ?? null,
    });

    const completionOutcome = this.gameCompletion.evaluateAndRecord({
      completedLevelIds: this.completedLevelIds,
      level1Best: this.bestLevelResults[LEVEL_1_ID] ?? null,
      level2Best: this.bestLevelResults[LEVEL_2_ID] ?? null,
      latestLevel1Result: this.latestLevel1Result,
      latestLevel2Result: this.latestLevel2Result,
      completedAt,
    });

    if (completionOutcome.gameCompleted) {
      tryUnlock('journey-complete');
      if (completionOutcome.snapshot.totalStarsEarned >= 6) {
        tryUnlock('grand-master-of-ember');
      }
    }

    const analyticsOutcome = this.analytics.recordCompletedPlaythrough({
      result: {
        ...baseResult,
        unlockedAchievements: this.achievements.getRecords().filter((r) => r.unlocked),
        newlyUnlockedAchievementIds: newlyUnlocked,
      },
      meanBoilingTempC: elev.meanBoilingTempC,
      calculatedPressureKpa: elev.calculatedPressureKpa,
      tempUncertaintyC: elev.uncertaintyC,
      gameCompletion: completionOutcome.snapshot,
      campaignJustCompleted: completionOutcome.newlyCompleted,
      achievements: this.achievements,
      activeTimeSeconds: activeTime,
    });
    for (const achId of analyticsOutcome.newlyUnlocked) {
      if (!newlyUnlocked.includes(achId)) {
        newlyUnlocked.push(achId);
      }
    }

    const finalResult: LevelCompletionResult = {
      ...baseResult,
      unlockedAchievements: this.achievements.getRecords().filter((r) => r.unlocked),
      newlyUnlockedAchievementIds: newlyUnlocked,
    };
    this.latestLevel2Result = finalResult;

    return {
      ok: true,
      reason: null,
      result: finalResult,
      newlyUnlockedAchievements: newlyUnlocked,
      gameJustCompleted: completionOutcome.newlyCompleted,
      shouldAutoPlayEnding: completionOutcome.shouldAutoPlayEnding,
    };
  }

  public getSnapshot(params: {
    validationInput: Omit<Level1ValidationInput, 'trial'>;
    level2ValidationInput: Omit<Level2ValidationInput, 'summitTrial'>;
    performanceContext: LivePerformanceContext;
  }): LevelCompletionSnapshot {
    const checklist = this.evaluateChecklist(params.validationInput);
    const summitChecklist = this.evaluateSummitChecklist(params.level2ValidationInput);
    const metrics = this.tracker.buildMetrics(params.performanceContext);
    const liveScorePreview = this.calculator.calculate(metrics);
    const level2LiveScorePreview = this.level2Controller.calculator.calculate(metrics);
    const allAchievements = this.achievements.getRecords();
    const level1Completed = this.completedLevelIds.has(LEVEL_1_ID);
    const level2Completed = this.completedLevelIds.has(LEVEL_2_ID);
    const level2Unlocked = this.isLevelUnlocked(LEVEL_2_ID);

    const gameCompletion = this.getGameCompletionSnapshot();
    const analytics = this.analytics.getSnapshot({
      achievements: this.achievements,
      gameCompletion,
    });

    return {
      trial: this.getTrialState(),
      checklist,
      summitTrial: this.getSummitTrialState(),
      summitChecklist,
      metrics,
      liveScorePreview,
      level2LiveScorePreview,
      result: this.latestLevel1Result,
      level2Result: this.latestLevel2Result,
      gameCompletion,
      analytics,
      achievements: allAchievements,
      unlockedAchievementCount: allAchievements.filter((a) => a.unlocked).length,
      totalAchievementCount: allAchievements.length,
      completedLevelIds: this.getCompletedLevelIds(),
      unlockedLevelIds: this.getUnlockedLevelIds(),
      bestLevelResults: { ...this.bestLevelResults },
      level1Completed,
      level2Completed,
      level2Unlocked,
      level2Notice: LEVEL_2_COMING_SOON_NOTICE,
    };
  }

  public recordElevationExperiment(params: {
    levelId: string;
    entry: ScientificJournalEntry;
    passed: boolean;
  }): { recorded: boolean; newlyUnlocked: AchievementId[] } {
    return this.analytics.recordElevationSubmission({
      levelId: params.levelId,
      entry: params.entry,
      passed: params.passed,
      achievements: this.achievements,
      activeTimeSeconds: this.tracker.getActiveDurationSeconds(),
      gameCompletion: this.getGameCompletionSnapshot(),
    });
  }

  public recordRejectedElevationAttempt(levelId: string): void {
    const key = `rejected-${this.analytics.getActiveRunKey()}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    this.analytics.lifetimeTracker.recordElevationSubmission(
      key,
      'recalibration_required',
      false,
    );
    void levelId;
  }

  public getAnalyticsSnapshot(): PlayerAnalyticsSnapshot {
    return this.analytics.getSnapshot({
      achievements: this.achievements,
      gameCompletion: this.getGameCompletionSnapshot(),
    });
  }

  /**
   * Resets per-run trial and tracker state when replaying a level,
   * while preserving permanent unlocks, best scores, game completion,
   * achievements, profile, lifetime stats, history, and personal records.
   */
  public resetForReplay(levelId: string = LEVEL_1_ID): void {
    this.tracker.reset();
    this.trialState = {
      journalReviewed: false,
      equipmentVerified: false,
      efficiencyReviewed: false,
      trialSubmitted: false,
      evaluationAcknowledged: false,
    };
    this.level2Controller.reset();
    this.achievements.clearPendingNotifications();
    this.analytics.startNewActiveRun(levelId);
  }

  /**
   * Complete reset used ONLY when starting a brand-new game from Confirm New Game
   * or explicit Reset All Player Data confirmation.
   */
  public resetAll(): void {
    this.tracker.reset();
    this.achievements.resetAll();
    this.completedLevelIds.clear();
    this.unlockedLevelIds = new Set([LEVEL_1_ID]);
    this.bestLevelResults = {};
    this.latestLevel1Result = null;
    this.latestLevel2Result = null;
    this.trialState = {
      journalReviewed: false,
      equipmentVerified: false,
      efficiencyReviewed: false,
      trialSubmitted: false,
      evaluationAcknowledged: false,
    };
    this.level2Controller.reset();
    this.gameCompletion.resetAll();
    this.analytics.resetAll();
  }

  public serializeTrial(): PersistedTrialState {
    return {
      journalReviewed: this.trialState.journalReviewed,
      equipmentVerified: this.trialState.equipmentVerified,
      efficiencyReviewed: this.trialState.efficiencyReviewed,
      trialSubmitted: this.trialState.trialSubmitted,
      evaluationAcknowledged: this.trialState.evaluationAcknowledged,
    };
  }

  public serializeSummitTrial(): PersistedSummitTrialState {
    return this.level2Controller.serialize();
  }

  public serializeProgression(): PersistedProgressionState {
    return {
      completedLevelIds: this.getCompletedLevelIds(),
      unlockedLevelIds: this.getUnlockedLevelIds(),
      bestLevelResults: { ...this.bestLevelResults },
      latestLevel1Result: this.latestLevel1Result,
      latestLevel2Result: this.latestLevel2Result,
      gameCompletionState: this.gameCompletion.serialize(),
      unlockedAchievements: this.achievements.serialize(),
      analyticsState: this.analytics.serialize(),
    };
  }

  private sanitizeBestRecord(
    levelId: string,
    savedBest: LevelBestResult,
  ): LevelBestResult {
    const cleanScore = clamp(Math.round(savedBest.bestScore), 0, 100);
    const rating = evaluateStarRatingForLevel(levelId, cleanScore);
    const safeFinite = (v: unknown): number | null =>
      typeof v === 'number' && Number.isFinite(v) ? v : null;

    return {
      levelId,
      completed: true,
      bestScore: cleanScore,
      bestStars: rating.stars,
      bestRankTitle: rating.rankTitle,
      bestAccuracyLabel: savedBest.bestAccuracyLabel ?? null,
      bestElevationErrorM:
        safeFinite(savedBest.bestElevationErrorM) !== null
          ? Math.max(0, savedBest.bestElevationErrorM!)
          : null,
      bestEstimatedElevationM: safeFinite(savedBest.bestEstimatedElevationM),
      bestReferenceElevationM: safeFinite(savedBest.bestReferenceElevationM),
      bestMeanBoilingTempC: safeFinite(savedBest.bestMeanBoilingTempC),
      bestCalculatedPressureKpa: safeFinite(savedBest.bestCalculatedPressureKpa),
      bestTempUncertaintyC: safeFinite(savedBest.bestTempUncertaintyC),
      bestMinElevationM: safeFinite(savedBest.bestMinElevationM),
      bestMaxElevationM: safeFinite(savedBest.bestMaxElevationM),
      bestElevationUncertaintyM: safeFinite(savedBest.bestElevationUncertaintyM),
      bestActiveDurationSeconds: safeFinite(savedBest.bestActiveDurationSeconds),
      bestCharcoalConsumed: safeFinite(savedBest.bestCharcoalConsumed),
      bestWaterConsumedMl: safeFinite(savedBest.bestWaterConsumedMl),
      bestMaintenanceUsed: safeFinite(savedBest.bestMaintenanceUsed),
      bestCompletedObjectives:
        typeof savedBest.bestCompletedObjectives === 'number' &&
        Number.isFinite(savedBest.bestCompletedObjectives)
          ? Math.max(0, Math.floor(savedBest.bestCompletedObjectives))
          : levelId === LEVEL_2_ID
            ? 60
            : 50,
      bestTotalObjectives: levelId === LEVEL_2_ID ? 60 : 50,
      completionCount: Math.max(1, Math.floor(savedBest.completionCount || 1)),
      lastCompletedAt: savedBest.lastCompletedAt || new Date().toISOString(),
    };
  }

  public restore(params: {
    trial?: PersistedTrialState;
    summitTrial?: PersistedSummitTrialState;
    progression?: PersistedProgressionState;
    completedLevelIdsFromRoot?: readonly string[];
    journalEntries?: readonly ScientificJournalEntry[];
  }): void {
    this.trialState = params.trial
      ? {
          journalReviewed: Boolean(params.trial.journalReviewed),
          equipmentVerified: Boolean(params.trial.equipmentVerified),
          efficiencyReviewed: Boolean(params.trial.efficiencyReviewed),
          trialSubmitted: Boolean(params.trial.trialSubmitted),
          evaluationAcknowledged: Boolean(params.trial.evaluationAcknowledged),
        }
      : {
          journalReviewed: false,
          equipmentVerified: false,
          efficiencyReviewed: false,
          trialSubmitted: false,
          evaluationAcknowledged: false,
        };

    this.level2Controller.restore(params.summitTrial);
    this.achievements.restore(params.progression?.unlockedAchievements);

    this.completedLevelIds.clear();
    this.unlockedLevelIds = new Set([LEVEL_1_ID]);
    this.bestLevelResults = {};
    this.latestLevel1Result = null;
    this.latestLevel2Result = null;
    this.gameCompletion.resetAll();

    if (params.progression) {
      // --- Level 1 restoration & derived recalculation ---
      const savedBest1 = params.progression.bestLevelResults?.[LEVEL_1_ID];
      const savedLatest1 = params.progression.latestLevel1Result;
      const rootHasLevel1 = Boolean(params.completedLevelIdsFromRoot?.includes(LEVEL_1_ID));
      const progHasLevel1 = params.progression.completedLevelIds.includes(LEVEL_1_ID);

      if (savedLatest1 && savedLatest1.levelId === LEVEL_1_ID) {
        const cleanMetrics: PerformanceMetrics = { ...savedLatest1.metrics };
        const recomputedScore = this.calculator.calculate(cleanMetrics);
        const recomputedRating = evaluateStarRating(recomputedScore.normalizedScore);
        this.latestLevel1Result = {
          ...savedLatest1,
          scoreBreakdown: recomputedScore,
          stars: recomputedRating.stars,
          rankTitle: recomputedRating.rankTitle,
          unlockedAchievements: this.achievements.getRecords().filter((r) => r.unlocked),
        };
      }

      const hasValidLevel1Record =
        Boolean(savedBest1 && savedBest1.completed) ||
        this.latestLevel1Result !== null;

      if ((progHasLevel1 || rootHasLevel1) && hasValidLevel1Record) {
        this.completedLevelIds.add(LEVEL_1_ID);
        this.unlockedLevelIds.add(LEVEL_2_ID);
      }

      if (savedBest1 && savedBest1.completed && this.completedLevelIds.has(LEVEL_1_ID)) {
        this.bestLevelResults[LEVEL_1_ID] = this.sanitizeBestRecord(LEVEL_1_ID, savedBest1);
      } else if (this.latestLevel1Result && this.completedLevelIds.has(LEVEL_1_ID)) {
        this.bestLevelResults[LEVEL_1_ID] = {
          levelId: LEVEL_1_ID,
          completed: true,
          bestScore: this.latestLevel1Result.scoreBreakdown.normalizedScore,
          bestStars: this.latestLevel1Result.stars,
          bestRankTitle: this.latestLevel1Result.rankTitle,
          bestAccuracyLabel: this.latestLevel1Result.accuracyLabel,
          bestElevationErrorM: this.latestLevel1Result.elevationErrorM,
          bestEstimatedElevationM: this.latestLevel1Result.estimatedElevationM,
          bestReferenceElevationM: this.latestLevel1Result.referenceElevationM,
          bestActiveDurationSeconds: this.latestLevel1Result.metrics.activeDurationSeconds,
          bestCharcoalConsumed: this.latestLevel1Result.metrics.totalCharcoalConsumed,
          bestWaterConsumedMl: this.latestLevel1Result.metrics.totalWaterConsumedMl,
          bestCompletedObjectives: 50,
          bestTotalObjectives: 50,
          completionCount: 1,
          lastCompletedAt: this.latestLevel1Result.completedAt,
        };
      }

      // --- Level 2 restoration & derived recalculation (ONLY valid if Level 1 is also completed) ---
      const savedBest2 = params.progression.bestLevelResults?.[LEVEL_2_ID];
      const savedLatest2 = params.progression.latestLevel2Result ?? null;
      const rootHasLevel2 = Boolean(params.completedLevelIdsFromRoot?.includes(LEVEL_2_ID));
      const progHasLevel2 = params.progression.completedLevelIds.includes(LEVEL_2_ID);

      if (savedLatest2 && savedLatest2.levelId === LEVEL_2_ID) {
        const cleanMetrics: PerformanceMetrics = { ...savedLatest2.metrics };
        const recomputedScore = this.level2Controller.calculator.calculate(cleanMetrics);
        const recomputedRating = evaluateLevel2StarRating(recomputedScore.normalizedScore);
        this.latestLevel2Result = {
          ...savedLatest2,
          scoreBreakdown: recomputedScore,
          stars: recomputedRating.stars,
          rankTitle: recomputedRating.rankTitle,
          unlockedAchievements: this.achievements.getRecords().filter((r) => r.unlocked),
        };
      }

      const hasValidLevel2Record =
        Boolean(savedBest2 && savedBest2.completed) ||
        this.latestLevel2Result !== null;

      if (
        this.completedLevelIds.has(LEVEL_1_ID) &&
        (progHasLevel2 || rootHasLevel2) &&
        hasValidLevel2Record
      ) {
        this.completedLevelIds.add(LEVEL_2_ID);
      }

      if (savedBest2 && savedBest2.completed && this.completedLevelIds.has(LEVEL_2_ID)) {
        this.bestLevelResults[LEVEL_2_ID] = this.sanitizeBestRecord(LEVEL_2_ID, savedBest2);
      } else if (this.latestLevel2Result && this.completedLevelIds.has(LEVEL_2_ID)) {
        this.bestLevelResults[LEVEL_2_ID] = {
          levelId: LEVEL_2_ID,
          completed: true,
          bestScore: this.latestLevel2Result.scoreBreakdown.normalizedScore,
          bestStars: this.latestLevel2Result.stars,
          bestRankTitle: this.latestLevel2Result.rankTitle,
          bestAccuracyLabel: this.latestLevel2Result.accuracyLabel,
          bestElevationErrorM: this.latestLevel2Result.elevationErrorM,
          bestEstimatedElevationM: this.latestLevel2Result.estimatedElevationM,
          bestReferenceElevationM: this.latestLevel2Result.referenceElevationM,
          bestActiveDurationSeconds: this.latestLevel2Result.metrics.activeDurationSeconds,
          bestCharcoalConsumed: this.latestLevel2Result.metrics.totalCharcoalConsumed,
          bestWaterConsumedMl: this.latestLevel2Result.metrics.totalWaterConsumedMl,
          bestMaintenanceUsed: this.latestLevel2Result.metrics.maintenanceApplications ?? null,
          bestCompletedObjectives: 60,
          bestTotalObjectives: 60,
          completionCount: 1,
          lastCompletedAt: this.latestLevel2Result.completedAt,
        };
      }

      // --- Authoritative Game Completion restoration & derived recalculation ---
      this.gameCompletion.restore({
        saved: params.progression.gameCompletionState,
        completedLevelIds: this.completedLevelIds,
        level1Best: this.bestLevelResults[LEVEL_1_ID] ?? null,
        level2Best: this.bestLevelResults[LEVEL_2_ID] ?? null,
        latestLevel1Result: this.latestLevel1Result,
        latestLevel2Result: this.latestLevel2Result,
      });

      if (params.progression.analyticsState) {
        this.analytics.restore(params.progression.analyticsState);
      } else {
        this.analytics.resetAll();
        this.analytics.migrateFromLegacyRecords({
          level1Best: this.bestLevelResults[LEVEL_1_ID] ?? null,
          level2Best: this.bestLevelResults[LEVEL_2_ID] ?? null,
          latestLevel1Result: this.latestLevel1Result,
          latestLevel2Result: this.latestLevel2Result,
          journalEntries: params.journalEntries ?? [],
          gameCompletion: this.getGameCompletionSnapshot(),
          achievements: this.achievements,
        });
      }
    } else {
      this.analytics.resetAll();
    }
  }
}
