import { ElevationAccuracyCategory, ImportedTubeReading } from '../elevation/ElevationState';
import {
  AchievementId,
  OverallMasteryTitle,
  StarRankTitle,
  StarRating,
} from '../progression/LevelResult';

export interface PlaythroughRecord {
  readonly playthroughId: string;
  readonly levelId: string;
  readonly levelName: string;
  readonly challengeName: string;
  readonly completedAt: string;
  readonly activeDurationSeconds: number | null;
  readonly score: number;
  readonly stars: StarRating;
  readonly rankTitle: StarRankTitle;
  readonly accuracyCategory: ElevationAccuracyCategory;
  readonly accuracyLabel: string;
  readonly estimatedElevationM: number;
  readonly referenceElevationM: number;
  readonly elevationErrorM: number;
  readonly meanBoilingTempC: number | null;
  readonly calculatedPressureKpa: number | null;
  readonly tempUncertaintyC: number | null;
  readonly charcoalConsumed: number | null;
  readonly initialCharcoalBudget: number;
  readonly waterConsumedMl: number | null;
  readonly initialWaterBudgetMl: number;
  readonly mechanicalFailures: number | null;
  readonly equipmentStressEvents: number | null;
  readonly maintenanceApplications: number | null;
  readonly overheatingEvents: number | null;
  readonly hintsUsed: number | null;
  readonly completedObjectivesCount: number;
  readonly totalObjectivesCount: number;
  readonly achievementsUnlockedDuringRun: readonly AchievementId[];
  readonly migratedFromLegacy?: boolean;
}

export interface ValidatedExperimentRecord {
  readonly experimentKey: string;
  readonly experimentId: string;
  readonly experimentName: string;
  readonly levelId: string;
  readonly levelName: string;
  readonly recordedAtIso: string;
  readonly recordedAtSeconds: number;
  readonly tubeReadings: readonly ImportedTubeReading[];
  readonly meanBoilingTempC: number;
  readonly minTempC: number;
  readonly maxTempC: number;
  readonly tempRangeC: number;
  readonly stdDevC: number;
  readonly uncertaintyC: number;
  readonly calculatedPressureKpa: number;
  readonly estimatedElevationM: number;
  readonly referenceElevationM: number;
  readonly absoluteErrorM: number;
  readonly accuracyCategory: ElevationAccuracyCategory;
  readonly accuracyLabel: string;
  readonly minElevationM: number;
  readonly maxElevationM: number;
  readonly approximateUncertaintyM: number;
  readonly charcoalConsumed: number | null;
  readonly waterConsumedMl: number | null;
  readonly passed: boolean;
}

export interface AccuracyDistributionCounts {
  readonly excellent: number;
  readonly good: number;
  readonly acceptable: number;
  readonly recalibration_required: number;
}

export interface LifetimeStatistics {
  readonly totalActiveDurationSeconds: number;
  readonly durationTrackedPlaythroughs: number;
  readonly totalCompletedPlaythroughs: number;
  readonly totalCompletedCampaigns: number;
  readonly totalObjectivesCompleted: number;
  readonly totalValidExperiments: number;
  readonly lifetimeCharcoalConsumed: number;
  readonly charcoalTrackedPlaythroughs: number;
  readonly lifetimeWaterConsumedMl: number;
  readonly waterTrackedPlaythroughs: number;
  readonly totalMechanicalFailures: number;
  readonly mechanicalTrackedPlaythroughs: number;
  readonly totalEquipmentStressEvents: number;
  readonly totalMaintenanceApplications: number;
  readonly totalOverheatingEvents: number;
  readonly overheatTrackedPlaythroughs: number;
  readonly totalHintsUsed: number;
  readonly hintsTrackedPlaythroughs: number;
  readonly accuracyDistribution: AccuracyDistributionCounts;
  readonly recordedPlaythroughIds: readonly string[];
  readonly recordedExperimentKeys: readonly string[];
  readonly recordedCampaignKeys: readonly string[];
}

export interface PersonalRecordEntry<TValue = number> {
  readonly value: TValue;
  readonly levelId: string;
  readonly levelName: string;
  readonly achievedAt: string;
  readonly detail: string;
  readonly playthroughId?: string;
}

export interface PersonalRecordsState {
  readonly highestLevel1Score: PersonalRecordEntry<number> | null;
  readonly highestLevel2Score: PersonalRecordEntry<number> | null;
  readonly highestCombinedCampaignScore: PersonalRecordEntry<number> | null;
  readonly fastestLevel1Completion: PersonalRecordEntry<number> | null;
  readonly fastestLevel2Completion: PersonalRecordEntry<number> | null;
  readonly lowestElevationError: PersonalRecordEntry<number> | null;
  readonly lowestLevel1ElevationError: PersonalRecordEntry<number> | null;
  readonly lowestLevel2ElevationError: PersonalRecordEntry<number> | null;
  readonly lowestLevel1Charcoal: PersonalRecordEntry<number> | null;
  readonly lowestLevel2Charcoal: PersonalRecordEntry<number> | null;
  readonly lowestCharcoalRatioPct: PersonalRecordEntry<number> | null;
  readonly lowestLevel1WaterMl: PersonalRecordEntry<number> | null;
  readonly lowestLevel2WaterMl: PersonalRecordEntry<number> | null;
  readonly lowestWaterRatioPct: PersonalRecordEntry<number> | null;
  readonly bestMechanicalPerformance: PersonalRecordEntry<number> | null;
  readonly highestScientificAccuracy: PersonalRecordEntry<number> | null;
  readonly highestStarRating: PersonalRecordEntry<number> | null;
  readonly highestMasteryTitle: PersonalRecordEntry<OverallMasteryTitle> | null;
}
