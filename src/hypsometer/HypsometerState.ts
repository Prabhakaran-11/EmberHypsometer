import { TubeId } from '../barometric/BarometricConfiguration';
import { ColdSensorDriftSnapshot } from './ColdSensorDriftModel';
import {
  HypsometerProbeSource,
  ReferenceStandardId,
} from './HypsometerConfiguration';

export type HypsometerOperatingState =
  | 'uncalibrated'
  | 'calibrating'
  | 'calibrated'
  | 'measuring'
  | 'puzzle_complete';

export type CalibrationVerificationStatus =
  | 'unverified'
  | 'partial'
  | 'verified'
  | 'invalidated';

export interface HypsometerCalibrationSettings {
  readonly estimatedOffsetC: number;
  readonly estimatedScaleFactor: number;
}

export interface ReferenceVerificationRecord {
  readonly id: ReferenceStandardId;
  readonly shortLabel: string;
  readonly name: string;
  readonly certifiedTempC: number;
  readonly description: string;
  readonly verified: boolean;
  readonly invalidated: boolean;
  readonly verifiedCorrectedTempC: number | null;
  readonly verifiedErrorC: number | null;
  readonly verifiedAtOffsetC: number | null;
  readonly verifiedAtScaleFactor: number | null;
}

export interface RecordedHypsometerMeasurement {
  readonly tubeId: TubeId;
  readonly shortLabel: string;
  readonly tubeName: string;
  readonly correctedTempC: number;
  readonly rawTempC: number;
  readonly stabilityDurationSeconds: number;
  readonly recordedAtSeconds: number;
  readonly estimatedOffsetC: number;
  readonly estimatedScaleFactor: number;
  readonly waterMlAtRecord: number;
}

export type MeasurementConsistencyRating = 'excellent' | 'good' | 'fair' | 'inconsistent' | 'incomplete';

export interface MeasurementAnalysisResult {
  readonly count: number;
  readonly meanTempC: number | null;
  readonly minTempC: number | null;
  readonly maxTempC: number | null;
  readonly rangeC: number | null;
  readonly stdDevC: number | null;
  readonly uncertaintyC: number | null;
  readonly consistent: boolean;
  readonly consistencyRating: MeasurementConsistencyRating;
  readonly consistencyLabel: string;
  readonly uncertaintyLabel: string;
  readonly summaryText: string;
  readonly uncertaintyVsConfidenceNote: string;
  readonly repeatedObservationsNote: string;
}

export interface ReadOnlyElevationInputData {
  readonly validated: boolean;
  readonly meanBoilingTempC: number | null;
  readonly measurementCount: number;
  readonly atmosphericPressureKpa: number;
  readonly uncertaintyC: number | null;
  readonly stdDevC?: number | null;
  readonly tubeMeasurements?: readonly RecordedHypsometerMeasurement[];
  readonly calibrationConfirmed?: boolean;
}

export interface HypsometerSnapshot {
  readonly operatingState: HypsometerOperatingState;
  readonly operatingStateLabel: string;
  readonly calibrationStatus: CalibrationVerificationStatus;
  readonly calibrationStatusLabel: string;
  readonly activeSource: HypsometerProbeSource;
  readonly activeSourceLabel: string;
  readonly activeSourceIsReference: boolean;
  readonly referenceCertifiedTempC: number | null;
  readonly estimatedOffsetC: number;
  readonly estimatedScaleFactor: number;
  readonly rawReadingC: number;
  readonly correctedReadingC: number;
  readonly calibrationErrorOnActiveRefC: number | null;
  readonly activeSourceWithinCalibrationTolerance: boolean | null;
  readonly currentNoiseC: number;
  readonly responseElapsedSeconds: number;
  readonly responseDurationSeconds: number;
  readonly isResponseSettled: boolean;
  readonly stabilityHoldSeconds: number;
  readonly requiredStabilitySeconds: number;
  readonly isStableForMeasurement: boolean;
  readonly stabilityBlockerReason: string | null;
  readonly calibrationAccuracyLabel: string;
  readonly references: readonly ReferenceVerificationRecord[];
  readonly refAVerified: boolean;
  readonly refBVerified: boolean;
  readonly calibrationConfirmed: boolean;
  readonly canConfirmCalibration: boolean;
  readonly confirmCalibrationReason: string | null;
  readonly recordedMeasurements: readonly RecordedHypsometerMeasurement[];
  readonly recordedCount: number;
  readonly allThreeTubesRecorded: boolean;
  readonly canRecordActiveTube: boolean;
  readonly recordBlockerReason: string | null;
  readonly analysis: MeasurementAnalysisResult;
  readonly analysisCompleted: boolean;
  readonly canCompleteAnalysis: boolean;
  readonly panelInspected: boolean;
  readonly puzzleSolved: boolean;
  readonly hintLevel: number;
  readonly maxHints: number;
  readonly currentHintText: string | null;
  readonly coldDrift: ColdSensorDriftSnapshot;
  readonly hideReferenceValues: boolean;
  readonly acceptableCalibrationErrorC: number;
  readonly measurementNoiseAmplitudeC: number;
  readonly activeStatusNotice: string | null;
  readonly elevationInputReady: ReadOnlyElevationInputData;
}

export function getHypsometerOperatingStateLabel(state: HypsometerOperatingState): string {
  switch (state) {
    case 'uncalibrated':
      return 'Uncalibrated';
    case 'calibrating':
      return 'Calibrating';
    case 'calibrated':
      return 'Calibrated';
    case 'measuring':
      return 'Measuring';
    case 'puzzle_complete':
      return 'Analysis Verified';
  }
}

export function getCalibrationStatusLabel(status: CalibrationVerificationStatus): string {
  switch (status) {
    case 'unverified':
      return 'Unverified';
    case 'partial':
      return 'Single-Point Only';
    case 'verified':
      return 'Two-Point Verified';
    case 'invalidated':
      return 'Re-Verify Required';
  }
}
