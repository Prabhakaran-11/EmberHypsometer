import { PLAYABLE_LEVELS } from '../levels/levelRegistry';
import { clamp } from '../utils/math';
import { AchievementManager, PersistedAchievementEntry } from './AchievementManager';
import { LevelCompletionValidator, Level1ValidationInput } from './LevelCompletionValidator';
import {
  AchievementId,
  LevelBestResult,
  LevelCompletionResult,
  LevelCompletionSnapshot,
  PerformanceMetrics,
  StarRankTitle,
  StarRating,
  TrialChecklistStatus,
  TrialState,
} from './LevelResult';
import { PerformanceScoreCalculator } from './PerformanceScoreCalculator';
import { LivePerformanceContext, PerformanceTracker } from './PerformanceTracker';
import { evaluateStarRating } from './StarRatingSystem';

export const LEVEL_1_ID = PLAYABLE_LEVELS[0].id;
export const LEVEL_2_ID = PLAYABLE_LEVELS[1].id;
export const LEVEL_2_COMING_SOON_NOTICE =
  'Unlocked upon completing Level 1. Coming in the Next Development Phase — full High Ridge Hearth ascent is not yet active.';

export interface PersistedProgressionState {
  readonly completedLevelIds: readonly string[];
  readonly unlockedLevelIds: readonly string[];
  readonly bestLevelResults: Readonly<Record<string, LevelBestResult>>;
  readonly latestLevel1Result: LevelCompletionResult | null;
  readonly unlockedAchievements: readonly PersistedAchievementEntry[];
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
}

export class LevelProgressionManager {
  public readonly tracker: PerformanceTracker;
  public readonly calculator: PerformanceScoreCalculator;
  public readonly validator: LevelCompletionValidator;
  public readonly achievements: AchievementManager;

  private completedLevelIds: Set<string> = new Set();
  private unlockedLevelIds: Set<string> = new Set([LEVEL_1_ID]);
  private bestLevelResults: Record<string, LevelBestResult> = {};
  private latestLevel1Result: LevelCompletionResult | null = null;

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
    this.achievements = new AchievementManager();
  }

  public getTrialState(): TrialState {
    return { ...this.trialState };
  }

  public isLevelCompleted(levelId: string): boolean {
    return this.completedLevelIds.has(levelId);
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

  public evaluateChecklist(
    input: Omit<Level1ValidationInput, 'trial'>,
  ): TrialChecklistStatus {
    return this.validator.evaluate({
      ...input,
      trial: this.trialState,
    });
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
    if (this.trialState.trialSubmitted) {
      return;
    }
    this.trialState = {
      ...this.trialState,
      equipmentVerified: false,
    };
  }

  public acknowledgeEvaluation(): void {
    this.trialState = { ...this.trialState, evaluationAcknowledged: true };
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

    const assessment = params.validationInput.elevation.accuracyAssessment!;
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
      params.validationInput.elevation.estimatedElevationM ??
      assessment.referenceElevationM;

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

    const prevBest = this.bestLevelResults[LEVEL_1_ID];
    const nextBestScore = prevBest
      ? Math.max(prevBest.bestScore, scoreBreakdown.normalizedScore)
      : scoreBreakdown.normalizedScore;
    const nextBestStars = prevBest
      ? (Math.max(prevBest.bestStars, rating.stars) as StarRating)
      : rating.stars;
    const nextBestRank: StarRankTitle = evaluateStarRating(nextBestScore).rankTitle;

    let bestError = prevBest?.bestElevationErrorM ?? null;
    let bestAccLabel = prevBest?.bestAccuracyLabel ?? null;
    if (
      bestError === null ||
      assessment.absoluteErrorM <= bestError
    ) {
      bestError = assessment.absoluteErrorM;
      bestAccLabel = assessment.label;
    }

    this.bestLevelResults[LEVEL_1_ID] = {
      levelId: LEVEL_1_ID,
      completed: true,
      bestScore: nextBestScore,
      bestStars: nextBestStars,
      bestRankTitle: nextBestRank,
      bestAccuracyLabel: bestAccLabel,
      bestElevationErrorM: bestError,
      completionCount: (prevBest?.completionCount ?? 0) + 1,
      lastCompletedAt: completedAt,
    };

    return {
      ok: true,
      reason: null,
      result,
      newlyUnlockedAchievements: newlyUnlocked,
    };
  }

  public getSnapshot(params: {
    validationInput: Omit<Level1ValidationInput, 'trial'>;
    performanceContext: LivePerformanceContext;
  }): LevelCompletionSnapshot {
    const checklist = this.evaluateChecklist(params.validationInput);
    const metrics = this.tracker.buildMetrics(params.performanceContext);
    const liveScorePreview = this.calculator.calculate(metrics);
    const allAchievements = this.achievements.getRecords();
    const level1Completed = this.completedLevelIds.has(LEVEL_1_ID);
    const level2Unlocked = this.isLevelUnlocked(LEVEL_2_ID);

    return {
      trial: this.getTrialState(),
      checklist,
      metrics,
      liveScorePreview,
      result: this.latestLevel1Result,
      achievements: allAchievements,
      unlockedAchievementCount: allAchievements.filter((a) => a.unlocked).length,
      totalAchievementCount: allAchievements.length,
      completedLevelIds: this.getCompletedLevelIds(),
      unlockedLevelIds: this.getUnlockedLevelIds(),
      bestLevelResults: { ...this.bestLevelResults },
      level1Completed,
      level2Unlocked,
      level2Notice: LEVEL_2_COMING_SOON_NOTICE,
    };
  }

  /**
   * Resets per-run trial and tracker state when replaying Level 1,
   * while preserving permanent unlocks, best scores, and achievements.
   */
  public resetForReplay(): void {
    this.tracker.reset();
    this.trialState = {
      journalReviewed: false,
      equipmentVerified: false,
      efficiencyReviewed: false,
      trialSubmitted: false,
      evaluationAcknowledged: false,
    };
    this.achievements.clearPendingNotifications();
  }

  /**
   * Complete reset used ONLY when starting a brand-new game from Confirm New Game.
   */
  public resetAll(): void {
    this.tracker.reset();
    this.achievements.resetAll();
    this.completedLevelIds.clear();
    this.unlockedLevelIds = new Set([LEVEL_1_ID]);
    this.bestLevelResults = {};
    this.latestLevel1Result = null;
    this.trialState = {
      journalReviewed: false,
      equipmentVerified: false,
      efficiencyReviewed: false,
      trialSubmitted: false,
      evaluationAcknowledged: false,
    };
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

  public serializeProgression(): PersistedProgressionState {
    return {
      completedLevelIds: this.getCompletedLevelIds(),
      unlockedLevelIds: this.getUnlockedLevelIds(),
      bestLevelResults: { ...this.bestLevelResults },
      latestLevel1Result: this.latestLevel1Result,
      unlockedAchievements: this.achievements.serialize(),
    };
  }

  public restore(params: {
    trial?: PersistedTrialState;
    progression?: PersistedProgressionState;
    completedLevelIdsFromRoot?: readonly string[];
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

    this.achievements.restore(params.progression?.unlockedAchievements);

    this.completedLevelIds.clear();
    this.unlockedLevelIds = new Set([LEVEL_1_ID]);
    this.bestLevelResults = {};
    this.latestLevel1Result = null;

    if (params.progression) {
      const savedBest = params.progression.bestLevelResults?.[LEVEL_1_ID];
      const savedLatest = params.progression.latestLevel1Result;
      const rootHasLevel1 = Boolean(params.completedLevelIdsFromRoot?.includes(LEVEL_1_ID));
      const progHasLevel1 = params.progression.completedLevelIds.includes(LEVEL_1_ID);

      // Recompute derived score & stars from saved metrics if latest result exists
      if (savedLatest && savedLatest.levelId === LEVEL_1_ID) {
        const cleanMetrics: PerformanceMetrics = {
          ...savedLatest.metrics,
        };
        const recomputedScore = this.calculator.calculate(cleanMetrics);
        const recomputedRating = evaluateStarRating(recomputedScore.normalizedScore);
        this.latestLevel1Result = {
          ...savedLatest,
          scoreBreakdown: recomputedScore,
          stars: recomputedRating.stars,
          rankTitle: recomputedRating.rankTitle,
          unlockedAchievements: this.achievements.getRecords().filter((r) => r.unlocked),
        };
      }

      // Consistency guard: Level 1 completion requires valid best record OR valid latest result
      const hasValidLevel1Record =
        Boolean(savedBest && savedBest.completed) ||
        this.latestLevel1Result !== null;

      if ((progHasLevel1 || rootHasLevel1) && hasValidLevel1Record) {
        this.completedLevelIds.add(LEVEL_1_ID);
        this.unlockedLevelIds.add(LEVEL_2_ID);
      }

      if (savedBest && savedBest.completed && this.completedLevelIds.has(LEVEL_1_ID)) {
        const cleanScore = clamp(Math.round(savedBest.bestScore), 0, 100);
        const rating = evaluateStarRating(cleanScore);
        this.bestLevelResults[LEVEL_1_ID] = {
          levelId: LEVEL_1_ID,
          completed: true,
          bestScore: cleanScore,
          bestStars: rating.stars,
          bestRankTitle: rating.rankTitle,
          bestAccuracyLabel: savedBest.bestAccuracyLabel ?? null,
          bestElevationErrorM:
            typeof savedBest.bestElevationErrorM === 'number' &&
            Number.isFinite(savedBest.bestElevationErrorM)
              ? Math.max(0, savedBest.bestElevationErrorM)
              : null,
          completionCount: Math.max(1, Math.floor(savedBest.completionCount || 1)),
          lastCompletedAt: savedBest.lastCompletedAt || new Date().toISOString(),
        };
      } else if (this.latestLevel1Result && this.completedLevelIds.has(LEVEL_1_ID)) {
        this.bestLevelResults[LEVEL_1_ID] = {
          levelId: LEVEL_1_ID,
          completed: true,
          bestScore: this.latestLevel1Result.scoreBreakdown.normalizedScore,
          bestStars: this.latestLevel1Result.stars,
          bestRankTitle: this.latestLevel1Result.rankTitle,
          bestAccuracyLabel: this.latestLevel1Result.accuracyLabel,
          bestElevationErrorM: this.latestLevel1Result.elevationErrorM,
          completionCount: 1,
          lastCompletedAt: this.latestLevel1Result.completedAt,
        };
      }
    }
  }
}
