import type { PlayerAnalyticsSnapshot } from '../analytics/PlayerAnalyticsCoordinator';
import { ElevationAccuracyCategory } from '../elevation/ElevationState';

export type StarRating = 1 | 2 | 3;

export type StarRankTitle =
  | 'Master of the Forge'
  | 'Skilled Artificer'
  | 'Apprentice Scientist'
  | 'Summit Master'
  | 'Mountain Artificer'
  | 'Alpine Scientist';

export type OverallMasteryTitle =
  | 'Grand Master of Ember'
  | 'Master Hypsometrist'
  | 'Distinguished Artificer'
  | 'Mountain Scholar'
  | 'Forge Explorer';

export type AchievementCategory =
  | 'exploration'
  | 'thermal_mastery'
  | 'mechanical_mastery'
  | 'scientific_mastery'
  | 'resource_management'
  | 'progression'
  | 'exceptional_performance';

export type AchievementRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type AchievementId =
  | 'first-flame'
  | 'mechanical-mind'
  | 'steam-scholar'
  | 'precision-scientist'
  | 'height-seeker'
  | 'forge-master'
  | 'scientific-excellence'
  | 'master-artificer'
  | 'mountain-explorer'
  | 'winter-flame'
  | 'gear-architect'
  | 'wind-conqueror'
  | 'steam-pioneer'
  | 'cold-precision'
  | 'summit-scientist'
  | 'summit-master'
  | 'mountain-excellence'
  | 'alpine-artificer'
  | 'journey-complete'
  | 'grand-master-of-ember'
  | 'charcoal-strategist'
  | 'water-guardian'
  | 'mechanical-perfection'
  | 'thermal-guardian'
  | 'silent-scholar'
  | 'precision-master'
  | 'scientific-veteran'
  | 'forge-veteran'
  | 'double-excellence'
  | 'legendary-artificer';

export interface AchievementDefinition {
  readonly id: AchievementId;
  readonly title: string;
  readonly description: string;
  readonly requirement: string;
  readonly badgeSymbol: string;
  readonly category: AchievementCategory;
  readonly rarity: AchievementRarity;
  readonly targetCount?: number;
}

export interface AchievementRecord {
  readonly id: AchievementId;
  readonly title: string;
  readonly description: string;
  readonly requirement: string;
  readonly badgeSymbol: string;
  readonly category: AchievementCategory;
  readonly rarity: AchievementRarity;
  readonly targetCount?: number;
  readonly unlocked: boolean;
  readonly unlockedAtSeconds: number | null;
  readonly unlockedAtIso: string | null;
}

export interface UnlockedAchievementEvent {
  readonly id: AchievementId;
  readonly title: string;
  readonly description: string;
  readonly requirement: string;
  readonly badgeSymbol: string;
  readonly category: AchievementCategory;
  readonly rarity: AchievementRarity;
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
  readonly equipmentStressEvents?: number | null;
  readonly maintenanceApplications?: number | null;
  readonly environmentalStabilityRatingPct?: number | null;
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
  | 'mechanical'
  | 'environmental'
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

export type SummitStageId =
  | 'stage_1_mechanical'
  | 'stage_2_environmental'
  | 'stage_3_scientific'
  | 'stage_4_elevation'
  | 'stage_5_report';

export interface SummitTrialStageStatus {
  readonly id: SummitStageId;
  readonly stageNumber: number;
  readonly title: string;
  readonly passed: boolean;
  readonly verifiedByPlayer: boolean;
  readonly detail: string;
}

export interface SummitTrialGateStatus {
  readonly id:
    | 'level_1_completed'
    | 'objectives_1_50'
    | 'frozen_hearth_complete'
    | 'frozen_transmission_complete'
    | 'against_mountain_wind_complete'
    | 'mountain_boiling_complete'
    | 'precision_cold_complete'
    | 'height_of_mountain_complete'
    | 'valid_scientific_experiment'
    | 'three_validated_observations'
    | 'valid_two_point_calibration'
    | 'error_within_l2_threshold'
    | 'comparative_analysis_reviewed'
    | 'summit_stages_reviewed';
  readonly label: string;
  readonly passed: boolean;
  readonly detail: string;
}

export interface SummitTrialChecklistStatus {
  readonly allCorePrerequisitesMet: boolean;
  readonly readyForSubmission: boolean;
  readonly stages: readonly SummitTrialStageStatus[];
  readonly gates: readonly SummitTrialGateStatus[];
  readonly blockingReasons: readonly string[];
}

export interface SummitTrialState {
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

export interface LevelBestResult {
  readonly levelId: string;
  readonly completed: boolean;
  readonly bestScore: number;
  readonly bestStars: StarRating;
  readonly bestRankTitle: StarRankTitle;
  readonly bestAccuracyLabel: string | null;
  readonly bestElevationErrorM: number | null;
  readonly bestEstimatedElevationM?: number | null;
  readonly bestReferenceElevationM?: number | null;
  readonly bestMeanBoilingTempC?: number | null;
  readonly bestCalculatedPressureKpa?: number | null;
  readonly bestTempUncertaintyC?: number | null;
  readonly bestMinElevationM?: number | null;
  readonly bestMaxElevationM?: number | null;
  readonly bestElevationUncertaintyM?: number | null;
  readonly bestActiveDurationSeconds?: number | null;
  readonly bestCharcoalConsumed?: number | null;
  readonly bestWaterConsumedMl?: number | null;
  readonly bestMaintenanceUsed?: number | null;
  readonly bestCompletedObjectives?: number;
  readonly bestTotalObjectives?: number;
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
  readonly nextLevelUnlockedId: string | null;
  readonly nextLevelName: string | null;
}

export interface GameCompletionSnapshot {
  readonly gameCompleted: boolean;
  readonly firstCompletedAt: string | null;
  readonly endingWatched: boolean;
  readonly endingViewCount: number;
  readonly combinedScore: number | null;
  readonly maxCombinedScore: 200;
  readonly overallPercentage: number | null;
  readonly totalStarsEarned: number;
  readonly maxTotalStars: 6;
  readonly totalCompletedObjectives: number;
  readonly maxTotalObjectives: 110;
  readonly totalActiveDurationSeconds: number | null;
  readonly combinedCharcoalConsumed: number | null;
  readonly combinedWaterConsumedMl: number | null;
  readonly masteryTitle: OverallMasteryTitle | null;
  readonly masterySummary: string | null;
  readonly bestOverallScore: number | null;
  readonly bestOverallPercentage: number | null;
  readonly bestMasteryTitle: OverallMasteryTitle | null;
  readonly level1Best: LevelBestResult | null;
  readonly level2Best: LevelBestResult | null;
  readonly latestLevel1Result: LevelCompletionResult | null;
  readonly latestLevel2Result: LevelCompletionResult | null;
}

export interface LevelCompletionSnapshot {
  readonly trial: TrialState;
  readonly checklist: TrialChecklistStatus;
  readonly summitTrial: SummitTrialState;
  readonly summitChecklist: SummitTrialChecklistStatus;
  readonly metrics: PerformanceMetrics;
  readonly liveScorePreview: ScoreBreakdown;
  readonly level2LiveScorePreview: ScoreBreakdown;
  readonly result: LevelCompletionResult | null;
  readonly level2Result: LevelCompletionResult | null;
  readonly gameCompletion: GameCompletionSnapshot;
  readonly analytics: PlayerAnalyticsSnapshot;
  readonly achievements: readonly AchievementRecord[];
  readonly unlockedAchievementCount: number;
  readonly totalAchievementCount: number;
  readonly completedLevelIds: readonly string[];
  readonly unlockedLevelIds: readonly string[];
  readonly bestLevelResults: Readonly<Record<string, LevelBestResult>>;
  readonly level1Completed: boolean;
  readonly level2Completed: boolean;
  readonly level2Unlocked: boolean;
  readonly level2Notice: string;
}
