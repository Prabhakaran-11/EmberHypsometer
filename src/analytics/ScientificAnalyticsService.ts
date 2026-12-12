import {
  ComparativeAnalysisSnapshot,
  ComparativeExperimentAnalyzer,
  LevelScientificSummaryRecord,
} from '../elevation/ComparativeExperimentAnalyzer';
import { calculateReferenceElevationFromPressure } from '../elevation/ElevationCalculator';
import { getScientificProfileForLevel } from '../elevation/LevelScientificConfiguration';
import { LEVEL_1_ID, LEVEL_2_ID } from '../progression/LevelProgressionManager';
import { ValidatedExperimentRecord } from './PlaythroughRecord';

export interface ScientificPhysicsExplanation {
  readonly title: string;
  readonly antoineSummary: string;
  readonly isaSummary: string;
  readonly alpineContrastSummary: string;
}

export interface ScientificAnalyticsSummary {
  readonly totalExperiments: number;
  readonly foothillExperiments: readonly ValidatedExperimentRecord[];
  readonly highRidgeExperiments: readonly ValidatedExperimentRecord[];
  readonly bestErrorM: number | null;
  readonly averageErrorM: number | null;
  readonly comparative: ComparativeAnalysisSnapshot;
  readonly physicsExplanation: ScientificPhysicsExplanation;
}

function experimentToSummaryRecord(exp: ValidatedExperimentRecord): LevelScientificSummaryRecord {
  return {
    levelId: exp.levelId,
    levelName: exp.levelName,
    experimentName: exp.experimentName,
    recordedAt: exp.recordedAtIso,
    meanBoilingTempC: exp.meanBoilingTempC,
    tempUncertaintyC: exp.uncertaintyC,
    calculatedPressureKpa: exp.calculatedPressureKpa,
    estimatedElevationM: exp.estimatedElevationM,
    minElevationM: exp.minElevationM,
    maxElevationM: exp.maxElevationM,
    elevationUncertaintyM: exp.approximateUncertaintyM,
    referenceElevationM: exp.referenceElevationM,
    absoluteErrorM: exp.absoluteErrorM,
    accuracyCategory: exp.accuracyCategory,
    accuracyLabel: exp.accuracyLabel,
    charcoalConsumed: exp.charcoalConsumed,
    waterConsumedMl: exp.waterConsumedMl,
  };
}

/**
 * Provides detailed scientific analytics from persisted validated experiment records
 * and authoritative physics formulas without duplicating equations or exposing
 * unsubmitted reference values.
 */
export class ScientificAnalyticsService {
  private readonly comparativeAnalyzer = new ComparativeExperimentAnalyzer();

  public buildSummary(
    experiments: readonly ValidatedExperimentRecord[],
  ): ScientificAnalyticsSummary {
    const valid = experiments.filter((e) => e.passed);
    const foothill = valid.filter((e) => e.levelId === LEVEL_1_ID);
    const highRidge = valid.filter((e) => e.levelId === LEVEL_2_ID);

    const bestErrorM =
      valid.length > 0
        ? Math.min(...valid.map((e) => e.absoluteErrorM))
        : null;
    const averageErrorM =
      valid.length > 0
        ? Math.round((valid.reduce((acc, e) => acc + e.absoluteErrorM, 0) / valid.length) * 100) / 100
        : null;

    const latestFoothill = foothill.length > 0 ? experimentToSummaryRecord(foothill[0]) : null;
    const latestHighRidge = highRidge.length > 0 ? experimentToSummaryRecord(highRidge[0]) : null;
    const comparative = this.comparativeAnalyzer.analyze({
      foothill: latestFoothill,
      highRidge: latestHighRidge,
      comparisonReviewed: Boolean(latestFoothill && latestHighRidge),
    });

    const l1Profile = getScientificProfileForLevel(LEVEL_1_ID);
    const l2Profile = getScientificProfileForLevel(LEVEL_2_ID);
    const l1RefElev = calculateReferenceElevationFromPressure(
      l1Profile.barometricConfig.atmosphericPressureKpa,
    );
    const l2RefElev = calculateReferenceElevationFromPressure(
      l2Profile.barometricConfig.atmosphericPressureKpa,
    );

    const physicsExplanation: ScientificPhysicsExplanation = {
      title: 'Pressure–Boiling–Elevation Physics Relationship',
      antoineSummary:
        'Antoine Vapor-Pressure Law: water boils when its saturated vapor pressure equals ambient atmospheric pressure: P_mmHg = 10^(8.07131 − 1730.63 / (233.426 + T_boil)), converted via P_kPa = P_mmHg × 0.133322.',
      isaSummary:
        'International Standard Atmosphere (ISA): lower ambient pressure at higher elevation satisfies h = 44330 × [1 − (P_kPa / 101.325)^0.190263]. A drop of 1°C in boiling point corresponds to roughly 285–315 m of altitude gain.',
      alpineContrastSummary: `Validated baseline profiles span Foothill Forge (${l1Profile.barometricConfig.atmosphericPressureKpa.toFixed(2)} kPa, ~${Math.round(l1RefElev)} m) to High Ridge Hearth (${l2Profile.barometricConfig.atmosphericPressureKpa.toFixed(1)} kPa, ~${Math.round(l2RefElev)} m), where thinner mountain air reduces the boiling point by ~7.8°C.`,
    };

    return {
      totalExperiments: valid.length,
      foothillExperiments: foothill,
      highRidgeExperiments: highRidge,
      bestErrorM,
      averageErrorM,
      comparative,
      physicsExplanation,
    };
  }
}
