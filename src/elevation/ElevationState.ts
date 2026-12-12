import { TubeId } from '../barometric/BarometricConfiguration';

export type ElevationCalculationStage =
  | 'idle'
  | 'measurements_imported'
  | 'mean_calculated'
  | 'pressure_calculated'
  | 'elevation_calculated'
  | 'uncertainty_reviewed'
  | 'submitted';

export type ElevationAccuracyCategory =
  | 'excellent'
  | 'good'
  | 'acceptable'
  | 'recalibration_required';

export interface ImportedTubeReading {
  readonly tubeId: TubeId;
  readonly shortLabel: string;
  readonly tubeName: string;
  readonly correctedTempC: number;
}

export interface ElevationUncertaintyResult {
  readonly estimatedElevationM: number;
  readonly minElevationM: number;
  readonly maxElevationM: number;
  readonly approximateUncertaintyM: number;
  readonly lowTempBoundC: number;
  readonly highTempBoundC: number;
  readonly elevationAtLowTempM: number;
  readonly elevationAtHighTempM: number;
  readonly confidenceLabel: string;
  readonly disclaimerText: string;
}

export interface ElevationAccuracyAssessment {
  readonly category: ElevationAccuracyCategory;
  readonly label: string;
  readonly referenceElevationM: number;
  readonly absoluteErrorM: number;
  readonly signedErrorM: number;
  readonly passed: boolean;
  readonly feedbackText: string;
}

export interface ScientificJournalEntry {
  readonly id: string;
  readonly entryNumber: number;
  readonly levelId?: string;
  readonly experimentId?: string;
  readonly experimentName: string;
  readonly tubeReadings: readonly ImportedTubeReading[];
  readonly calibrationStatusLabel: string;
  readonly meanBoilingTempC: number;
  readonly stdDevC: number;
  readonly uncertaintyC: number;
  readonly estimatedPressureKpa: number;
  readonly estimatedPressureMmHg: number;
  readonly estimatedElevationM: number;
  readonly minElevationM: number;
  readonly maxElevationM: number;
  readonly approximateUncertaintyM: number;
  readonly referenceElevationM?: number;
  readonly absoluteErrorM?: number;
  readonly accuracyCategory: ElevationAccuracyCategory;
  readonly accuracyLabel: string;
  readonly charcoalConsumed?: number | null;
  readonly waterConsumedMl?: number | null;
  readonly completed: boolean;
  readonly recordedAtSeconds: number;
  readonly recordedAtIso?: string;
}

export interface ElevationCalculationSnapshot {
  readonly levelId: string;
  readonly chartMaxElevationM: number;
  readonly defaultExperimentName: string;
  readonly accuracyThresholds: {
    readonly excellentMaxErrorM: number;
    readonly goodMaxErrorM: number;
    readonly acceptableMaxErrorM: number;
  };
  readonly stage: ElevationCalculationStage;
  readonly stageIndex: number;
  readonly stageLabel: string;
  readonly panelInspected: boolean;
  readonly sourceValidated: boolean;
  readonly sourceCalibrationConfirmed: boolean;
  readonly sourceMeasurementsCount: number;
  readonly sourceInvalidated: boolean;
  readonly importedMeasurements: readonly ImportedTubeReading[];
  readonly meanBoilingTempC: number | null;
  readonly stdDevC: number | null;
  readonly uncertaintyC: number | null;
  readonly calculatedPressureMmHg: number | null;
  readonly calculatedPressureKpa: number | null;
  readonly estimatedElevationM: number | null;
  readonly uncertainty: ElevationUncertaintyResult | null;
  readonly accuracyAssessment: ElevationAccuracyAssessment | null;
  readonly canImportMeasurements: boolean;
  readonly canCalculateMean: boolean;
  readonly canCalculatePressure: boolean;
  readonly canCalculateElevation: boolean;
  readonly canReviewUncertainty: boolean;
  readonly canSubmitResults: boolean;
  readonly canCalculateNext: boolean;
  readonly nextActionLabel: string;
  readonly blockerReason: string | null;
  readonly puzzleSolved: boolean;
  readonly hintLevel: number;
  readonly maxHints: number;
  readonly currentHintText: string | null;
  readonly activeStatusNotice: string | null;
  readonly journalEntries: readonly ScientificJournalEntry[];
  readonly journalCount: number;
  readonly lastSubmittedEntry: ScientificJournalEntry | null;
}

export function getElevationStageIndex(stage: ElevationCalculationStage): number {
  switch (stage) {
    case 'idle':
      return 0;
    case 'measurements_imported':
      return 1;
    case 'mean_calculated':
      return 2;
    case 'pressure_calculated':
      return 3;
    case 'elevation_calculated':
      return 4;
    case 'uncertainty_reviewed':
      return 5;
    case 'submitted':
      return 6;
  }
}

export function getElevationStageLabel(stage: ElevationCalculationStage): string {
  switch (stage) {
    case 'idle':
      return 'Awaiting Import';
    case 'measurements_imported':
      return 'Stage A — Measurements Imported';
    case 'mean_calculated':
      return 'Stage B — Mean Boiling Point';
    case 'pressure_calculated':
      return 'Stage C — Atmospheric Pressure';
    case 'elevation_calculated':
      return 'Stage D — Elevation Estimated';
    case 'uncertainty_reviewed':
      return 'Stage E — Uncertainty Reviewed';
    case 'submitted':
      return 'Stage F — Results Submitted';
  }
}

export function getElevationAccuracyLabel(category: ElevationAccuracyCategory): string {
  switch (category) {
    case 'excellent':
      return 'Excellent';
    case 'good':
      return 'Good';
    case 'acceptable':
      return 'Acceptable';
    case 'recalibration_required':
      return 'Recalibration Required';
  }
}
