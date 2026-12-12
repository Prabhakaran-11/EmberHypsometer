import { clamp } from '../utils/math';
import {
  PerformanceMetrics,
  ScoreBreakdown,
  ScoreCategoryBreakdown,
} from './LevelResult';

export interface Level2ScoringConfig {
  readonly accuracyMax: number;
  readonly resourcesMax: number;
  readonly mechanicalMax: number;
  readonly environmentalMax: number;
  readonly objectivesMax: number;
  readonly timeMax: number;
  readonly charcoalFullScoreBudget: number;
  readonly charcoalZeroSlopeLimit: number;
  readonly waterFullScoreBudgetMl: number;
  readonly waterZeroSlopeLimitMl: number;
  readonly maintenanceFullScoreCharges: number;
  readonly fastTimeThresholdSeconds: number;
  readonly slowTimeThresholdSeconds: number;
}

/**
 * Level 2 (High Ridge Hearth) 100-point rubric:
 * - Scientific accuracy:      40 pts
 * - Resource efficiency:      20 pts (10 charcoal + 6 water + 4 maintenance)
 * - Mechanical mastery:       15 pts
 * - Environmental management: 10 pts
 * - Objective completion:     10 pts
 * - Time efficiency:           5 pts
 */
export const DEFAULT_LEVEL2_SCORING_CONFIG: Level2ScoringConfig = {
  accuracyMax: 40,
  resourcesMax: 20,
  mechanicalMax: 15,
  environmentalMax: 10,
  objectivesMax: 10,
  timeMax: 5,
  charcoalFullScoreBudget: 62,
  charcoalZeroSlopeLimit: 79,
  waterFullScoreBudgetMl: 1450,
  waterZeroSlopeLimitMl: 2900,
  maintenanceFullScoreCharges: 3,
  fastTimeThresholdSeconds: 1800,
  slowTimeThresholdSeconds: 4200,
};

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

export class Level2PerformanceScoreCalculator {
  public readonly config: Level2ScoringConfig;

  constructor(config: Level2ScoringConfig = DEFAULT_LEVEL2_SCORING_CONFIG) {
    this.config = config;
  }

  public calculate(metrics: PerformanceMetrics): ScoreBreakdown {
    const categories: ScoreCategoryBreakdown[] = [];

    // 1. Scientific Accuracy (40 pts) — uses Level 2 thresholds (75 / 150 / 250 m)
    if (metrics.elevationErrorM === null || !Number.isFinite(metrics.elevationErrorM)) {
      categories.push({
        key: 'accuracy',
        label: 'Scientific Accuracy',
        earnedPoints: null,
        maxPoints: this.config.accuracyMax,
        available: false,
        detail: 'Submit a valid Level 2 mountain elevation survey to score scientific accuracy.',
      });
    } else {
      const err = Math.max(0, metrics.elevationErrorM);
      let pts: number;
      if (err <= 25) {
        pts = this.config.accuracyMax;
      } else if (err <= 75) {
        pts = 40 - ((err - 25) / 50) * 4;
      } else if (err <= 150) {
        pts = 35 - ((err - 75) / 75) * 6;
      } else if (err <= 250) {
        pts = 28 - ((err - 150) / 100) * 6;
      } else {
        pts = Math.max(0, 20 - (err - 250) / 25);
      }
      const cleanPts = roundTenth(clamp(pts, 0, this.config.accuracyMax));
      categories.push({
        key: 'accuracy',
        label: 'Scientific Accuracy',
        earnedPoints: cleanPts,
        maxPoints: this.config.accuracyMax,
        available: true,
        detail: `±${err.toFixed(1)} m vs. mountain reference elevation`,
      });
    }

    // 2. Resource Efficiency (20 pts: charcoal 10 + water 6 + maintenance 4)
    if (
      metrics.totalCharcoalConsumed === null ||
      metrics.totalWaterConsumedMl === null
    ) {
      categories.push({
        key: 'resources',
        label: 'Resource Efficiency',
        earnedPoints: null,
        maxPoints: this.config.resourcesMax,
        available: false,
        detail: 'Unavailable (Migrated Save) — remaining reserves displayed without penalty.',
      });
    } else {
      const charcoalMax = 10;
      const waterMax = 6;
      const maintMax = this.config.resourcesMax - charcoalMax - waterMax; // 4

      const charcoalUsed = Math.max(0, metrics.totalCharcoalConsumed);
      let charcoalPts = charcoalMax;
      if (charcoalUsed > this.config.charcoalFullScoreBudget) {
        const span = Math.max(
          1,
          this.config.charcoalZeroSlopeLimit - this.config.charcoalFullScoreBudget,
        );
        const ratio = clamp(
          (charcoalUsed - this.config.charcoalFullScoreBudget) / span,
          0,
          1,
        );
        charcoalPts = charcoalMax - ratio * (charcoalMax - 3);
      }

      const waterUsed = Math.max(0, metrics.totalWaterConsumedMl);
      let waterPts = waterMax;
      if (waterUsed > this.config.waterFullScoreBudgetMl) {
        const span = Math.max(
          1,
          this.config.waterZeroSlopeLimitMl - this.config.waterFullScoreBudgetMl,
        );
        const ratio = clamp(
          (waterUsed - this.config.waterFullScoreBudgetMl) / span,
          0,
          1,
        );
        waterPts = waterMax - ratio * (waterMax - 2);
      }

      const maintUsed =
        typeof metrics.maintenanceApplications === 'number' &&
        Number.isFinite(metrics.maintenanceApplications)
          ? Math.max(0, metrics.maintenanceApplications)
          : 0;
      let maintPts = maintMax;
      if (maintUsed > this.config.maintenanceFullScoreCharges) {
        const extra = maintUsed - this.config.maintenanceFullScoreCharges;
        maintPts = Math.max(2, maintMax - extra * 0.75);
      }

      const cleanPts = roundTenth(
        clamp(charcoalPts + waterPts + maintPts, 0, this.config.resourcesMax),
      );
      categories.push({
        key: 'resources',
        label: 'Resource Efficiency',
        earnedPoints: cleanPts,
        maxPoints: this.config.resourcesMax,
        available: true,
        detail: `${charcoalUsed.toFixed(1)} u charcoal · ${Math.round(waterUsed)} mL water · ${maintUsed} lubricant used`,
      });
    }

    // 3. Mechanical Mastery (15 pts)
    if (
      metrics.gearFailureEvents === null &&
      (metrics.equipmentStressEvents === null || metrics.equipmentStressEvents === undefined)
    ) {
      categories.push({
        key: 'mechanical',
        label: 'Mechanical Mastery',
        earnedPoints: null,
        maxPoints: this.config.mechanicalMax,
        available: false,
        detail: 'Unavailable (Migrated Save) — normalized across available categories.',
      });
    } else {
      const gearFails = Math.max(0, metrics.gearFailureEvents ?? 0);
      const stressEvents = Math.max(0, metrics.equipmentStressEvents ?? 0);
      const invalidMeas = Math.max(0, metrics.invalidMeasurementAttempts ?? 0);

      // First learning fault is unpenalized; subsequent recoverable faults incur gentle deductions
      const failPenalty = gearFails <= 1 ? 0 : Math.min(6, (gearFails - 1) * 1.8);
      const stressPenalty = stressEvents <= 1 ? 0 : Math.min(5, (stressEvents - 1) * 1.4);
      const readingPenalty = invalidMeas <= 2 ? 0 : Math.min(2, (invalidMeas - 2) * 0.5);

      const cleanPts = roundTenth(
        clamp(
          this.config.mechanicalMax - failPenalty - stressPenalty - readingPenalty,
          0,
          this.config.mechanicalMax,
        ),
      );
      categories.push({
        key: 'mechanical',
        label: 'Mechanical Mastery',
        earnedPoints: cleanPts,
        maxPoints: this.config.mechanicalMax,
        available: true,
        detail: `${gearFails} gear fault · ${stressEvents} stress event · compound drive & bellows`,
      });
    }

    // 4. Environmental Management (10 pts)
    if (
      metrics.furnaceOverheatEvents === null &&
      (metrics.environmentalStabilityRatingPct === null ||
        metrics.environmentalStabilityRatingPct === undefined)
    ) {
      categories.push({
        key: 'environmental',
        label: 'Environmental Management',
        earnedPoints: null,
        maxPoints: this.config.environmentalMax,
        available: false,
        detail: 'Unavailable (Migrated Save) — normalized across available categories.',
      });
    } else {
      const overheats = Math.max(0, metrics.furnaceOverheatEvents ?? 0);
      const stabilityPct = clamp(metrics.environmentalStabilityRatingPct ?? 100, 0, 100);
      const stabilityPts =
        stabilityPct >= 80
          ? 6
          : 6 * clamp(stabilityPct / 80, 0.35, 1);
      const overheatPenalty = overheats === 0 ? 0 : Math.min(4, 1.0 + Math.max(0, overheats - 1) * 1.5);
      const thermalPts = Math.max(0, 4 - overheatPenalty);
      const cleanPts = roundTenth(
        clamp(stabilityPts + thermalPts, 0, this.config.environmentalMax),
      );
      categories.push({
        key: 'environmental',
        label: 'Environmental Management',
        earnedPoints: cleanPts,
        maxPoints: this.config.environmentalMax,
        available: true,
        detail: `${Math.round(stabilityPct)}% wind-shield stability · ${overheats} overheat event`,
      });
    }

    // 5. Objective Completion (10 pts)
    const objRatio = clamp(
      metrics.completedObjectivesCount / Math.max(1, metrics.totalObjectivesCount),
      0,
      1,
    );
    const objPts = roundTenth(objRatio * this.config.objectivesMax);
    categories.push({
      key: 'objectives',
      label: 'Objective Completion',
      earnedPoints: objPts,
      maxPoints: this.config.objectivesMax,
      available: true,
      detail: `${metrics.completedObjectivesCount}/${metrics.totalObjectivesCount} Level 2 objectives verified`,
    });

    // 6. Time Efficiency (5 pts)
    if (metrics.activeDurationSeconds === null) {
      categories.push({
        key: 'time',
        label: 'Time Efficiency',
        earnedPoints: null,
        maxPoints: this.config.timeMax,
        available: false,
        detail: 'Unavailable (Migrated Save) — active timer not recorded prior to migration.',
      });
    } else {
      const activeSec = Math.max(0, metrics.activeDurationSeconds);
      let timePts = this.config.timeMax;
      if (activeSec > this.config.fastTimeThresholdSeconds) {
        const span = Math.max(
          1,
          this.config.slowTimeThresholdSeconds - this.config.fastTimeThresholdSeconds,
        );
        const ratio = clamp(
          (activeSec - this.config.fastTimeThresholdSeconds) / span,
          0,
          1,
        );
        timePts = this.config.timeMax - ratio * (this.config.timeMax - 2);
      }
      const cleanPts = roundTenth(clamp(timePts, 0, this.config.timeMax));
      const mins = Math.floor(activeSec / 60);
      const secs = Math.floor(activeSec % 60);
      categories.push({
        key: 'time',
        label: 'Time Efficiency',
        earnedPoints: cleanPts,
        maxPoints: this.config.timeMax,
        available: true,
        detail: `${mins}m ${String(secs).padStart(2, '0')}s active mountain time`,
      });
    }

    let rawEarnedPoints = 0;
    let rawAvailableMaxPoints = 0;
    let partialNormalizationApplied = false;

    for (const cat of categories) {
      if (cat.available && cat.earnedPoints !== null) {
        rawEarnedPoints += cat.earnedPoints;
        rawAvailableMaxPoints += cat.maxPoints;
      } else {
        partialNormalizationApplied = true;
      }
    }

    rawEarnedPoints = roundTenth(rawEarnedPoints);
    const normalizedScore =
      rawAvailableMaxPoints > 0
        ? Math.round(clamp((rawEarnedPoints / rawAvailableMaxPoints) * 100, 0, 100))
        : 0;

    return {
      rawEarnedPoints,
      rawAvailableMaxPoints,
      normalizedScore,
      maxScore: 100,
      partialNormalizationApplied,
      categories,
    };
  }
}
