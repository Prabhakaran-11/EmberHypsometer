import { PLAYABLE_LEVELS } from '../levels/levelRegistry';
import {
  AchievementId,
  AchievementRecord,
  LevelCompletionResult,
  PerformanceMetrics,
  SummitTrialChecklistStatus,
  SummitTrialState,
} from './LevelResult';
import { Level2PerformanceScoreCalculator } from './Level2PerformanceScoreCalculator';
import { evaluateLevel2StarRating } from './StarRatingSystem';
import { Level2ValidationInput, SummitTrialValidator } from './SummitTrialValidator';

export interface PersistedSummitTrialState {
  readonly requirementsReviewed: boolean;
  readonly mechanicalVerified: boolean;
  readonly environmentalVerified: boolean;
  readonly scientificVerified: boolean;
  readonly elevationVerified: boolean;
  readonly efficiencyReviewed: boolean;
  readonly reportPrepared: boolean;
  readonly trialSubmitted: boolean;
  readonly evaluationAcknowledged: boolean;
}

export const INITIAL_SUMMIT_TRIAL_STATE: SummitTrialState = {
  requirementsReviewed: false,
  mechanicalVerified: false,
  environmentalVerified: false,
  scientificVerified: false,
  elevationVerified: false,
  efficiencyReviewed: false,
  reportPrepared: false,
  trialSubmitted: false,
  evaluationAcknowledged: false,
};

export class Level2CompletionController {
  public readonly validator: SummitTrialValidator;
  public readonly calculator: Level2PerformanceScoreCalculator;
  private state: SummitTrialState = { ...INITIAL_SUMMIT_TRIAL_STATE };

  constructor() {
    this.validator = new SummitTrialValidator();
    this.calculator = new Level2PerformanceScoreCalculator();
  }

  public getState(): SummitTrialState {
    return { ...this.state };
  }

  public evaluateChecklist(
    input: Omit<Level2ValidationInput, 'summitTrial'>,
  ): SummitTrialChecklistStatus {
    return this.validator.evaluate({
      ...input,
      summitTrial: this.state,
    });
  }

  public markRequirementsReviewed(): void {
    this.state = { ...this.state, requirementsReviewed: true };
  }

  public markMechanicalVerified(): void {
    this.state = { ...this.state, mechanicalVerified: true };
  }

  public markEnvironmentalVerified(): void {
    this.state = { ...this.state, environmentalVerified: true };
  }

  public markScientificVerified(): void {
    this.state = { ...this.state, scientificVerified: true };
  }

  public markElevationVerified(): void {
    this.state = { ...this.state, elevationVerified: true };
  }

  public markEfficiencyReviewed(): void {
    this.state = { ...this.state, efficiencyReviewed: true };
  }

  public markReportPrepared(): void {
    this.state = { ...this.state, reportPrepared: true };
  }

  public markSubmitted(): void {
    this.state = {
      ...this.state,
      trialSubmitted: true,
      evaluationAcknowledged: true,
    };
  }

  public acknowledgeEvaluation(): void {
    this.state = { ...this.state, evaluationAcknowledged: true };
  }

  public invalidatePreSubmissionVerification(): void {
    if (this.state.trialSubmitted) {
      return;
    }
    this.state = {
      ...this.state,
      scientificVerified: false,
      elevationVerified: false,
      reportPrepared: false,
    };
  }

  public buildCompletionResult(params: {
    metrics: PerformanceMetrics;
    estimatedElevationM: number;
    referenceElevationM: number;
    elevationErrorM: number;
    accuracyCategory: LevelCompletionResult['accuracyCategory'];
    accuracyLabel: string;
    unlockedAchievements: readonly AchievementRecord[];
    newlyUnlockedAchievementIds: readonly AchievementId[];
    completedAt?: string;
  }): LevelCompletionResult {
    const scoreBreakdown = this.calculator.calculate(params.metrics);
    const rating = evaluateLevel2StarRating(scoreBreakdown.normalizedScore);
    const level2Meta = PLAYABLE_LEVELS[1];

    return {
      levelId: level2Meta.id,
      levelName: level2Meta.shortTitle,
      challengeName: "The Summit Master's Trial",
      completedAt: params.completedAt ?? new Date().toISOString(),
      estimatedElevationM: params.estimatedElevationM,
      referenceElevationM: params.referenceElevationM,
      elevationErrorM: params.elevationErrorM,
      accuracyCategory: params.accuracyCategory,
      accuracyLabel: params.accuracyLabel,
      metrics: params.metrics,
      scoreBreakdown,
      stars: rating.stars,
      rankTitle: rating.rankTitle,
      unlockedAchievements: params.unlockedAchievements,
      newlyUnlockedAchievementIds: params.newlyUnlockedAchievementIds,
      nextLevelUnlockedId: null,
      nextLevelName: null,
    };
  }

  public reset(): void {
    this.state = { ...INITIAL_SUMMIT_TRIAL_STATE };
  }

  public serialize(): PersistedSummitTrialState {
    return { ...this.state };
  }

  public restore(saved?: PersistedSummitTrialState): void {
    if (!saved) {
      this.reset();
      return;
    }
    this.state = {
      requirementsReviewed: Boolean(saved.requirementsReviewed),
      mechanicalVerified: Boolean(saved.mechanicalVerified),
      environmentalVerified: Boolean(saved.environmentalVerified),
      scientificVerified: Boolean(saved.scientificVerified),
      elevationVerified: Boolean(saved.elevationVerified),
      efficiencyReviewed: Boolean(saved.efficiencyReviewed),
      reportPrepared: Boolean(saved.reportPrepared),
      trialSubmitted: Boolean(saved.trialSubmitted),
      evaluationAcknowledged: Boolean(saved.evaluationAcknowledged),
    };
  }
}
