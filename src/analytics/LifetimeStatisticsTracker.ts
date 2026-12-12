import { ElevationAccuracyCategory } from '../elevation/ElevationState';
import {
  AccuracyDistributionCounts,
  LifetimeStatistics,
  PlaythroughRecord,
  ValidatedExperimentRecord,
} from './PlaythroughRecord';

const EMPTY_DISTRIBUTION: AccuracyDistributionCounts = {
  excellent: 0,
  good: 0,
  acceptable: 0,
  recalibration_required: 0,
};

function createEmptyLifetimeStats(): LifetimeStatistics {
  return {
    totalActiveDurationSeconds: 0,
    durationTrackedPlaythroughs: 0,
    totalCompletedPlaythroughs: 0,
    totalCompletedCampaigns: 0,
    totalObjectivesCompleted: 0,
    totalValidExperiments: 0,
    lifetimeCharcoalConsumed: 0,
    charcoalTrackedPlaythroughs: 0,
    lifetimeWaterConsumedMl: 0,
    waterTrackedPlaythroughs: 0,
    totalMechanicalFailures: 0,
    mechanicalTrackedPlaythroughs: 0,
    totalEquipmentStressEvents: 0,
    totalMaintenanceApplications: 0,
    totalOverheatingEvents: 0,
    overheatTrackedPlaythroughs: 0,
    totalHintsUsed: 0,
    hintsTrackedPlaythroughs: 0,
    accuracyDistribution: { ...EMPTY_DISTRIBUTION },
    recordedPlaythroughIds: [],
    recordedExperimentKeys: [],
    recordedCampaignKeys: [],
  };
}

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

function safeNonNegative(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

/**
 * Authoritative cumulative lifetime statistics tracker.
 * Uses idempotent run/experiment/campaign IDs so reloads never double-count
 * and pruning history past 50 records never erases lifetime totals.
 */
export class LifetimeStatisticsTracker {
  private stats: LifetimeStatistics = createEmptyLifetimeStats();

  public getStats(): LifetimeStatistics {
    return {
      ...this.stats,
      accuracyDistribution: { ...this.stats.accuracyDistribution },
      recordedPlaythroughIds: [...this.stats.recordedPlaythroughIds],
      recordedExperimentKeys: [...this.stats.recordedExperimentKeys],
      recordedCampaignKeys: [...this.stats.recordedCampaignKeys],
    };
  }

  public recordCompletedPlaythrough(record: PlaythroughRecord): boolean {
    if (this.stats.recordedPlaythroughIds.includes(record.playthroughId)) {
      return false;
    }

    const duration = safeNonNegative(record.activeDurationSeconds);
    const charcoal = safeNonNegative(record.charcoalConsumed);
    const water = safeNonNegative(record.waterConsumedMl);
    const mechFailures = safeNonNegative(record.mechanicalFailures);
    const stressEvents = safeNonNegative(record.equipmentStressEvents);
    const maintenanceUsed = safeNonNegative(record.maintenanceApplications);
    const overheats = safeNonNegative(record.overheatingEvents);
    const hints = safeNonNegative(record.hintsUsed);

    this.stats = {
      ...this.stats,
      totalCompletedPlaythroughs: this.stats.totalCompletedPlaythroughs + 1,
      totalObjectivesCompleted:
        this.stats.totalObjectivesCompleted + Math.max(0, Math.floor(record.completedObjectivesCount)),
      totalActiveDurationSeconds:
        duration !== null
          ? roundTenth(this.stats.totalActiveDurationSeconds + duration)
          : this.stats.totalActiveDurationSeconds,
      durationTrackedPlaythroughs:
        this.stats.durationTrackedPlaythroughs + (duration !== null ? 1 : 0),
      lifetimeCharcoalConsumed:
        charcoal !== null
          ? roundTenth(this.stats.lifetimeCharcoalConsumed + charcoal)
          : this.stats.lifetimeCharcoalConsumed,
      charcoalTrackedPlaythroughs:
        this.stats.charcoalTrackedPlaythroughs + (charcoal !== null ? 1 : 0),
      lifetimeWaterConsumedMl:
        water !== null
          ? roundTenth(this.stats.lifetimeWaterConsumedMl + water)
          : this.stats.lifetimeWaterConsumedMl,
      waterTrackedPlaythroughs:
        this.stats.waterTrackedPlaythroughs + (water !== null ? 1 : 0),
      totalMechanicalFailures:
        mechFailures !== null
          ? this.stats.totalMechanicalFailures + Math.floor(mechFailures)
          : this.stats.totalMechanicalFailures,
      mechanicalTrackedPlaythroughs:
        this.stats.mechanicalTrackedPlaythroughs + (mechFailures !== null ? 1 : 0),
      totalEquipmentStressEvents:
        stressEvents !== null
          ? this.stats.totalEquipmentStressEvents + Math.floor(stressEvents)
          : this.stats.totalEquipmentStressEvents,
      totalMaintenanceApplications:
        maintenanceUsed !== null
          ? this.stats.totalMaintenanceApplications + Math.floor(maintenanceUsed)
          : this.stats.totalMaintenanceApplications,
      totalOverheatingEvents:
        overheats !== null
          ? this.stats.totalOverheatingEvents + Math.floor(overheats)
          : this.stats.totalOverheatingEvents,
      overheatTrackedPlaythroughs:
        this.stats.overheatTrackedPlaythroughs + (overheats !== null ? 1 : 0),
      totalHintsUsed:
        hints !== null
          ? this.stats.totalHintsUsed + Math.floor(hints)
          : this.stats.totalHintsUsed,
      hintsTrackedPlaythroughs:
        this.stats.hintsTrackedPlaythroughs + (hints !== null ? 1 : 0),
      recordedPlaythroughIds: [...this.stats.recordedPlaythroughIds, record.playthroughId].slice(-500),
    };
    return true;
  }

  public recordElevationSubmission(
    experimentKey: string,
    category: ElevationAccuracyCategory,
    passed: boolean,
    validatedRecord?: ValidatedExperimentRecord,
  ): boolean {
    if (this.stats.recordedExperimentKeys.includes(experimentKey)) {
      return false;
    }

    const nextDist: AccuracyDistributionCounts = {
      ...this.stats.accuracyDistribution,
      [category]: (this.stats.accuracyDistribution[category] ?? 0) + 1,
    };

    this.stats = {
      ...this.stats,
      totalValidExperiments:
        this.stats.totalValidExperiments + (passed && validatedRecord ? 1 : 0),
      accuracyDistribution: nextDist,
      recordedExperimentKeys: [...this.stats.recordedExperimentKeys, experimentKey].slice(-500),
    };
    return true;
  }

  public recordCampaignCompletion(campaignKey: string): boolean {
    if (this.stats.recordedCampaignKeys.includes(campaignKey)) {
      return false;
    }
    this.stats = {
      ...this.stats,
      totalCompletedCampaigns: this.stats.totalCompletedCampaigns + 1,
      recordedCampaignKeys: [...this.stats.recordedCampaignKeys, campaignKey].slice(-200),
    };
    return true;
  }

  public serialize(): LifetimeStatistics {
    return this.getStats();
  }

  public restore(saved?: Partial<LifetimeStatistics> | null): void {
    const empty = createEmptyLifetimeStats();
    if (!saved || typeof saved !== 'object') {
      this.stats = empty;
      return;
    }

    const cleanInt = (v: unknown): number =>
      typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
    const cleanNum = (v: unknown): number =>
      typeof v === 'number' && Number.isFinite(v) && v >= 0 ? roundTenth(v) : 0;
    const cleanIds = (v: unknown, max: number): string[] =>
      Array.isArray(v)
        ? Array.from(new Set(v.filter((item): item is string => typeof item === 'string' && item.length > 0))).slice(-max)
        : [];

    const dist = saved.accuracyDistribution;
    this.stats = {
      totalActiveDurationSeconds: cleanNum(saved.totalActiveDurationSeconds),
      durationTrackedPlaythroughs: cleanInt(saved.durationTrackedPlaythroughs),
      totalCompletedPlaythroughs: cleanInt(saved.totalCompletedPlaythroughs),
      totalCompletedCampaigns: cleanInt(saved.totalCompletedCampaigns),
      totalObjectivesCompleted: cleanInt(saved.totalObjectivesCompleted),
      totalValidExperiments: cleanInt(saved.totalValidExperiments),
      lifetimeCharcoalConsumed: cleanNum(saved.lifetimeCharcoalConsumed),
      charcoalTrackedPlaythroughs: cleanInt(saved.charcoalTrackedPlaythroughs),
      lifetimeWaterConsumedMl: cleanNum(saved.lifetimeWaterConsumedMl),
      waterTrackedPlaythroughs: cleanInt(saved.waterTrackedPlaythroughs),
      totalMechanicalFailures: cleanInt(saved.totalMechanicalFailures),
      mechanicalTrackedPlaythroughs: cleanInt(saved.mechanicalTrackedPlaythroughs),
      totalEquipmentStressEvents: cleanInt(saved.totalEquipmentStressEvents),
      totalMaintenanceApplications: cleanInt(saved.totalMaintenanceApplications),
      totalOverheatingEvents: cleanInt(saved.totalOverheatingEvents),
      overheatTrackedPlaythroughs: cleanInt(saved.overheatTrackedPlaythroughs),
      totalHintsUsed: cleanInt(saved.totalHintsUsed),
      hintsTrackedPlaythroughs: cleanInt(saved.hintsTrackedPlaythroughs),
      accuracyDistribution: {
        excellent: cleanInt(dist?.excellent),
        good: cleanInt(dist?.good),
        acceptable: cleanInt(dist?.acceptable),
        recalibration_required: cleanInt(dist?.recalibration_required),
      },
      recordedPlaythroughIds: cleanIds(saved.recordedPlaythroughIds, 500),
      recordedExperimentKeys: cleanIds(saved.recordedExperimentKeys, 500),
      recordedCampaignKeys: cleanIds(saved.recordedCampaignKeys, 200),
    };
  }

  public reset(): void {
    this.stats = createEmptyLifetimeStats();
  }
}
