import { ElevationAccuracyCategory } from './ElevationState';

export interface LevelScientificSummaryRecord {
  readonly levelId: string;
  readonly levelName: string;
  readonly experimentName: string;
  readonly recordedAt: string;
  readonly meanBoilingTempC: number;
  readonly tempUncertaintyC: number;
  readonly calculatedPressureKpa: number;
  readonly estimatedElevationM: number;
  readonly minElevationM: number;
  readonly maxElevationM: number;
  readonly elevationUncertaintyM: number;
  readonly referenceElevationM: number;
  readonly absoluteErrorM: number;
  readonly accuracyCategory: ElevationAccuracyCategory;
  readonly accuracyLabel: string;
  readonly charcoalConsumed: number | null;
  readonly waterConsumedMl: number | null;
}

export interface ComparativeMetricDelta {
  readonly boilingTempDeltaC: number | null;
  readonly pressureDeltaKpa: number | null;
  readonly elevationDeltaM: number | null;
  readonly uncertaintyTempDeltaC: number | null;
  readonly uncertaintyElevationDeltaM: number | null;
  readonly charcoalDeltaUnits: number | null;
  readonly waterDeltaMl: number | null;
}

export interface ComparativeAnalysisSnapshot {
  readonly foothill: LevelScientificSummaryRecord | null;
  readonly highRidge: LevelScientificSummaryRecord | null;
  readonly foothillAvailable: boolean;
  readonly highRidgeAvailable: boolean;
  readonly bothAvailable: boolean;
  readonly deltas: ComparativeMetricDelta;
  readonly comparisonReviewed: boolean;
  readonly educationalSummary: string;
  readonly physicalRelationshipNotes: readonly string[];
  readonly missingDataNotice: string | null;
}

/**
 * Pure scientific comparative analyzer comparing actual saved Foothill Forge (Level 1)
 * observations against actual saved High Ridge Hearth (Level 2) observations.
 * Never fabricates missing Level 1 data when no validated Foothill record exists.
 */
export class ComparativeExperimentAnalyzer {
  public analyze(params: {
    foothill: LevelScientificSummaryRecord | null;
    highRidge: LevelScientificSummaryRecord | null;
    comparisonReviewed: boolean;
  }): ComparativeAnalysisSnapshot {
    const { foothill, highRidge, comparisonReviewed } = params;
    const foothillAvailable = foothill !== null;
    const highRidgeAvailable = highRidge !== null;
    const bothAvailable = foothillAvailable && highRidgeAvailable;

    const deltas: ComparativeMetricDelta = {
      boilingTempDeltaC: bothAvailable
        ? highRidge.meanBoilingTempC - foothill.meanBoilingTempC
        : null,
      pressureDeltaKpa: bothAvailable
        ? highRidge.calculatedPressureKpa - foothill.calculatedPressureKpa
        : null,
      elevationDeltaM: bothAvailable
        ? highRidge.estimatedElevationM - foothill.estimatedElevationM
        : null,
      uncertaintyTempDeltaC: bothAvailable
        ? highRidge.tempUncertaintyC - foothill.tempUncertaintyC
        : null,
      uncertaintyElevationDeltaM: bothAvailable
        ? highRidge.elevationUncertaintyM - foothill.elevationUncertaintyM
        : null,
      charcoalDeltaUnits:
        bothAvailable &&
        foothill.charcoalConsumed !== null &&
        highRidge.charcoalConsumed !== null
          ? highRidge.charcoalConsumed - foothill.charcoalConsumed
          : null,
      waterDeltaMl:
        bothAvailable &&
        foothill.waterConsumedMl !== null &&
        highRidge.waterConsumedMl !== null
          ? highRidge.waterConsumedMl - foothill.waterConsumedMl
          : null,
    };

    const educationalSummary = bothAvailable
      ? `Ascending approximately ${Math.round(
          Math.abs(deltas.elevationDeltaM ?? 0),
        )} m from ${foothill.levelName} to ${highRidge.levelName} reduced measured atmospheric pressure by ${Math.abs(
          deltas.pressureDeltaKpa ?? 0,
        ).toFixed(2)} kPa, lowering pure water's boiling equilibrium by ${Math.abs(
          deltas.boilingTempDeltaC ?? 0,
        ).toFixed(2)}°C.`
      : highRidgeAvailable
        ? `At ${highRidge.levelName}, pure water boiled at ${highRidge.meanBoilingTempC.toFixed(
            2,
          )}°C (${highRidge.calculatedPressureKpa.toFixed(2)} kPa), indicating an alpine elevation near ${Math.round(
            highRidge.estimatedElevationM,
          )} m. Complete a validated Foothill Forge survey to compare both altitudes side by side.`
        : 'Submit a validated High Ridge Hearth elevation survey to compare high-altitude boiling physics against Foothill Forge.';

    const physicalRelationshipNotes: string[] = [
      'Higher elevation means less overlying air column mass, lowering ambient atmospheric pressure exponentially with altitude.',
      'Water boils when its saturated vapor pressure equals surrounding atmospheric pressure; lower pressure therefore requires a lower boiling temperature (Antoine curve).',
      'Because the barometric slope (dh/dP) steepens at lower pressures, equal temperature noise produces a wider altitude uncertainty band at ~3000 m than at ~660 m.',
      'Alpine wind and sub-zero cold accelerate convective heat loss from hearth and tubes, increasing fuel demand without altering static atmospheric pressure.',
    ];

    let missingDataNotice: string | null = null;
    if (!foothillAvailable && highRidgeAvailable) {
      missingDataNotice =
        'No saved Foothill Forge scientific survey was found in this ledger. Level 1 values are shown as unavailable rather than fabricated.';
    } else if (!highRidgeAvailable) {
      missingDataNotice =
        'Submit a valid High Ridge Hearth scientific experiment (Acceptable or better) to populate alpine comparative data.';
    }

    return {
      foothill,
      highRidge,
      foothillAvailable,
      highRidgeAvailable,
      bothAvailable,
      deltas,
      comparisonReviewed,
      educationalSummary,
      physicalRelationshipNotes,
      missingDataNotice,
    };
  }
}
