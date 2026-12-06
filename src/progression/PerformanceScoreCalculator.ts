import { clamp } from '../utils/math';
import {
  PerformanceMetrics,
  ScoreBreakdown,
  ScoreCategoryBreakdown,
  ScoringConfig,
} from './LevelResult';

export const DEFAULT_SCORING_CONFIG: ScoringConfig = {
  accuracyMax: 40,
  resourcesMax: 25,
  equipmentMax: 20,
  objectivesMax: 10,
  timeMax: 5,
  charcoalFullScoreBudget: 50,
  charcoalZeroSlopeLimit: 98,
  waterFullScoreBudgetMl: 750,
  waterZeroSlopeLimitMl: 2500,
  fastTimeThresholdSeconds: 1500,
  slowTimeThresholdSeconds: 3600,
};

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

export class PerformanceScoreCalculator {
  public readonly config: ScoringConfig;

  constructor(config: ScoringConfig = DEFAULT_SCORING_CONFIG) {
    this.config = config;
  }

  public calculate(metrics: PerformanceMetrics): ScoreBreakdown {
    const categories: ScoreCategoryBreakdown[] = [];

    // 1. Scientific Accuracy (40 pts)
    if (metrics.elevationErrorM === null || !Number.isFinite(metrics.elevationErrorM)) {
      categories.push({
        key: 'accuracy',
        label: 'Scientific Accuracy',
        earnedPoints: null,
        maxPoints: this.config.accuracyMax,
        available: false,
        detail: 'Submit elevation survey at the Workbench to score accuracy.',
      });
    } else {
      const err = Math.max(0, metrics.elevationErrorM);
      let pts: number;
      if (err <= 25) {
        pts = this.config.accuracyMax;
      } else if (err <= 100) {
        pts = 40 - ((err - 25) / 75) * 4;
      } else if (err <= 200) {
        pts = 35 - ((err - 100) / 100) * 6;
      } else if (err <= 300) {
        pts = 28 - ((err - 200) / 100) * 6;
      } else {
        pts = Math.max(0, 20 - (err - 300) / 30);
      }
      const cleanPts = roundTenth(clamp(pts, 0, this.config.accuracyMax));
      categories.push({
        key: 'accuracy',
        label: 'Scientific Accuracy',
        earnedPoints: cleanPts,
        maxPoints: this.config.accuracyMax,
        available: true,
        detail: `±${err.toFixed(1)} m vs. reference elevation`,
      });
    }

    // 2. Resource Efficiency (25 pts)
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
        detail: 'Unavailable (Pre-v0.12.0 Save) — remaining reserves shown for review.',
      });
    } else {
      const charcoalMax = 14;
      const waterMax = this.config.resourcesMax - charcoalMax;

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
        charcoalPts = charcoalMax - ratio * (charcoalMax - 4);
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
        waterPts = waterMax - ratio * (waterMax - 3);
      }

      const cleanPts = roundTenth(
        clamp(charcoalPts + waterPts, 0, this.config.resourcesMax),
      );
      categories.push({
        key: 'resources',
        label: 'Resource Efficiency',
        earnedPoints: cleanPts,
        maxPoints: this.config.resourcesMax,
        available: true,
        detail: `${charcoalUsed.toFixed(1)} charcoal · ${Math.round(waterUsed)} mL water used`,
      });
    }

    // 3. Equipment Management (20 pts)
    if (
      metrics.furnaceOverheatEvents === null ||
      metrics.gearFailureEvents === null ||
      metrics.invalidMeasurementAttempts === null
    ) {
      categories.push({
        key: 'equipment',
        label: 'Equipment Management',
        earnedPoints: null,
        maxPoints: this.config.equipmentMax,
        available: false,
        detail: 'Unavailable (Pre-v0.12.0 Save) — normalized across available categories.',
      });
    } else {
      const overheats = Math.max(0, metrics.furnaceOverheatEvents);
      const gearFails = Math.max(0, metrics.gearFailureEvents);
      const invalids = Math.max(0, metrics.invalidMeasurementAttempts);

      const overheatPenalty =
        overheats === 0 ? 0 : Math.min(10, 1.5 + Math.max(0, overheats - 1) * 2.5);
      const gearPenalty =
        gearFails <= 1 ? 0 : Math.min(7, (gearFails - 1) * 2.0);
      const invalidPenalty =
        invalids <= 1 ? 0 : Math.min(5, (invalids - 1) * 1.0);

      const cleanPts = roundTenth(
        clamp(
          this.config.equipmentMax - overheatPenalty - gearPenalty - invalidPenalty,
          0,
          this.config.equipmentMax,
        ),
      );
      categories.push({
        key: 'equipment',
        label: 'Equipment Management',
        earnedPoints: cleanPts,
        maxPoints: this.config.equipmentMax,
        available: true,
        detail: `${overheats} overheat · ${gearFails} gear fault · ${invalids} invalid reading`,
      });
    }

    // 4. Objective Completion (10 pts)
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
      detail: `${metrics.completedObjectivesCount}/${metrics.totalObjectivesCount} objectives verified`,
    });

    // 5. Time Efficiency (5 pts)
    if (metrics.activeDurationSeconds === null) {
      categories.push({
        key: 'time',
        label: 'Time Efficiency',
        earnedPoints: null,
        maxPoints: this.config.timeMax,
        available: false,
        detail: 'Unavailable (Pre-v0.12.0 Save) — active timer not recorded prior to v0.12.0.',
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
        detail: `${mins}m ${String(secs).padStart(2, '0')}s active forge time`,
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
