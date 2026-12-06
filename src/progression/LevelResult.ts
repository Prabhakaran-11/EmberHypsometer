import { ElevationAccuracyCategory } from '../elevation/ElevationState';

export type StarRating = 1 | 2 | 3;

export type StarRankTitle =
  | 'Master of the Forge'
  | 'Skilled Artificer'
  | 'Apprentice Scientist';

export type AchievementId =
  | 'first-flame'
  | 'mechanical-mind'
  | 'steam-scholar'
  | 'precision-scientist'
  | 'height-seeker'
  | 'forge-master'
  | 'scientific-excellence'
  | 'master-artificer';

export interface AchievementDefinition {
  readonly id: AchievementId;
  readonly title: string;
  readonly description: string;
  readonly badgeSymbol: string;
}

export interface AchievementRecord {
  readonly id: AchievementId;
  readonly title: string;
  readonly description: string;
  readonly badgeSymbol: string;
  readonly unlocked: boolean;
  readonly unlockedAtSeconds: number | null;
}

export interface UnlockedAchievementEvent {
  readonly id: AchievementId;
  readonly title: string;
  readonly description: string;
  readonly badgeSymbol: string;
}

export interface PerformanceMetrics {
  readonly activeDurationSeconds: number | null;
  readonly totalCharcoalCollected: number | null;
  readonly totalCharcoalConsumed: number | null;
  readonly remainingCharcoal: number;
  readonly totalWaterConsumedMl: number | null;
  readonly remainingWaterMl: number;
  readonly furnaceOverheatEvents: number | null;
  readonly gearFailureEvents: number | null;
  readonly invalidMeasurementAttempts: number | null;
  readonly calibrationAttempts: number | null;
  readonly elevationErrorM: number | null;
  readonly hintsUsed: number;
  readonly completedObjectivesCount: number;
  readonly totalObjectivesCount: number;
  readonly migratedPartialStats: boolean;
}

export type ScoreCategoryKey =
  | 'accuracy'
  | 'resources'
  | 'equipment'
  | 'objectives'
  | 'time';

export interface ScoreCategoryBreakdown {
  readonly key: ScoreCategoryKey;
  readonly label: string;
  readonly earnedPoints: number | null;
  readonly maxPoints: number;
  readonly available: boolean;
  readonly detail: string;
}

export interface ScoreBreakdown {
  readonly rawEarnedPoints: number;
  readonly rawAvailableMaxPoints: number;
  readonly normalizedScore: number;
  readonly maxScore: 100;
  readonly partialNormalizationApplied: boolean;
  readonly categories: readonly ScoreCategoryBreakdown[];
}

export interface ScoringConfig {
  readonly accuracyMax: number;
  readonly resourcesMax: number;
  readonly equipmentMax: number;
  readonly objectivesMax: number;
  readonly timeMax: number;
  readonly charcoalFullScoreBudget: number;
  readonly charcoalZeroSlopeLimit: number;
  readonly waterFullScoreBudgetMl: number;
  readonly waterZeroSlopeLimitMl: number;
  readonly fastTimeThresholdSeconds: number;
  readonly slowTimeThresholdSeconds: number;
}

export interface TrialGateStatus {
  readonly id:
    | 'objectives_1_44'
    | 'gear_operational'
    | 'hypsometer_calibrated'
    | 'three_measurements'
    | 'elevation_stages_complete'
    | 'experiment_submitted'
    | 'error_within_tolerance'
    | 'trial_reviews_complete';
  readonly label: string;
  readonly passed: boolean;
  readonly detail: string;
}

export interface TrialChecklistStatus {
  readonly allCorePrerequisitesMet: boolean;
  readonly readyForTrialSubmission: boolean;
  readonly gates: readonly TrialGateStatus[];
  readonly blockingReasons: readonly string[];
}

export interface TrialState {
  readonly journalReviewed: boolean;
  readonly equipmentVerified: boolean;
  readonly efficiencyReviewed: boolean;
  readonly trialSubmitted: boolean;
  readonly evaluationAcknowledged: boolean;
}

export interface LevelBestResult {
  readonly levelId: string;
  readonly completed: boolean;
  readonly bestScore: number;
  readonly bestStars: StarRating;
  readonly bestRankTitle: StarRankTitle;
  readonly bestAccuracyLabel: string | null;
  readonly bestElevationErrorM: number | null;
  readonly completionCount: number;
  readonly lastCompletedAt: string;
}

export interface LevelCompletionResult {
  readonly levelId: string;
  readonly levelName: string;
  readonly challengeName: string;
  readonly completedAt: string;
  readonly estimatedElevationM: number;
  readonly referenceElevationM: number;
  readonly elevationErrorM: number;
  readonly accuracyCategory: ElevationAccuracyCategory;
  readonly accuracyLabel: string;
  readonly metrics: PerformanceMetrics;
  readonly scoreBreakdown: ScoreBreakdown;
  readonly stars: StarRating;
  readonly rankTitle: StarRankTitle;
  readonly unlockedAchievements: readonly AchievementRecord[];
  readonly newlyUnlockedAchievementIds: readonly AchievementId[];
  readonly nextLevelUnlockedId: string;
  readonly nextLevelName: string;
}

export interface LevelCompletionSnapshot {
  readonly trial: TrialState;
  readonly checklist: TrialChecklistStatus;
  readonly metrics: PerformanceMetrics;
  readonly liveScorePreview: ScoreBreakdown;
  readonly result: LevelCompletionResult | null;
  readonly achievements: readonly AchievementRecord[];
  readonly unlockedAchievementCount: number;
  readonly totalAchievementCount: number;
  readonly completedLevelIds: readonly string[];
  readonly unlockedLevelIds: readonly string[];
  readonly bestLevelResults: Readonly<Record<string, LevelBestResult>>;
  readonly level1Completed: boolean;
  readonly level2Unlocked: boolean;
  readonly level2Notice: string;
}
