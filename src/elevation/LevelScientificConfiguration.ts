import {
  BarometricSystemConfig,
  DEFAULT_BAROMETRIC_CONFIG,
} from '../barometric/BarometricConfiguration';
import {
  DEFAULT_HYPSOMETER_CONFIG,
  HypsometerConfig,
} from '../hypsometer/HypsometerConfiguration';
import { HIGH_RIDGE_HEARTH_RESOURCES } from '../levels/LevelResourceConfiguration';
import { LEVEL_1_ID, LEVEL_2_ID } from '../progression/LevelProgressionManager';
import {
  DEFAULT_ELEVATION_CONFIG,
  ElevationConfig,
} from './ElevationConfiguration';

export interface ColdSensorDriftConfig {
  readonly enabled: boolean;
  readonly initialColdDriftC: number;
  readonly warmupDurationSeconds: number;
  readonly residualDriftToleranceC: number;
  readonly ambientReferenceTempC: number;
}

export interface LevelScientificProfile {
  readonly levelId: string;
  readonly levelName: string;
  readonly isHighAltitude: boolean;
  readonly hideReferenceValuesUntilSubmission: boolean;
  readonly barometricConfig: BarometricSystemConfig;
  readonly hypsometerConfig: HypsometerConfig;
  readonly coldSensorDrift: ColdSensorDriftConfig;
  readonly elevationConfig: ElevationConfig;
  readonly chartMaxElevationM: number;
  readonly defaultExperimentName: string;
  readonly rejectInvalidJournalSubmissions: boolean;
}

export const FOOTHILL_COLD_DRIFT_CONFIG: ColdSensorDriftConfig = {
  enabled: false,
  initialColdDriftC: 0,
  warmupDurationSeconds: 0,
  residualDriftToleranceC: 0.05,
  ambientReferenceTempC: 25,
};

/**
 * High Ridge Hearth cold-start sensor drift configuration (-10°C alpine forge).
 * Deterministic warmup over 6 seconds removes initial cold-start zero drift so
 * the player must thermally stabilize the brass probe before two-point calibration.
 */
export const HIGH_RIDGE_COLD_DRIFT_CONFIG: ColdSensorDriftConfig = {
  enabled: true,
  initialColdDriftC: -4.2,
  warmupDurationSeconds: 6.0,
  residualDriftToleranceC: 0.05,
  ambientReferenceTempC: -10,
};

export const FOOTHILL_BAROMETRIC_SCIENTIFIC_CONFIG: BarometricSystemConfig = {
  ...DEFAULT_BAROMETRIC_CONFIG,
};

/**
 * High Ridge Hearth barometric configuration:
 * - Atmospheric pressure: 70.1 kPa (exact Antoine Tbp ~90.0°C, ISA ref ~3000 m)
 * - Increased alpine ambient heat loss (0.0165/°C * 1.25x..1.40x env multiplier)
 * - 20 consecutive seconds of stable boiling required for The Mountain Boiling Experiment
 * - Preserves 2400 mL reservoir + 3x250 mL tubes water conservation budget
 */
export const HIGH_RIDGE_BAROMETRIC_SCIENTIFIC_CONFIG: BarometricSystemConfig = {
  ...HIGH_RIDGE_HEARTH_RESOURCES.barometric,
  atmosphericPressureKpa: 70.1,
  initialValvePct: 0,
  ambientWaterTempC: 2,
  ambientLossPerDegreeC: 0.0165,
  stableBoilingHoldSeconds: 20,
  latentEvapMlPerHeatUnit: 0.42,
};

export const FOOTHILL_HYPSOMETER_SCIENTIFIC_CONFIG: HypsometerConfig = {
  ...DEFAULT_HYPSOMETER_CONFIG,
};

/**
 * High Ridge Hearth precision hypsometer configuration:
 * - Initial zero offset: +3.5°C
 * - Initial scale error: 1.025
 * - Deterministic measurement noise: ±0.20°C
 * - Sensor response time: 4.0 seconds
 * - Required consecutive stability per tube recording: 7.0 seconds
 * - Calibration tolerance: ±0.30°C
 */
export const HIGH_RIDGE_HYPSOMETER_SCIENTIFIC_CONFIG: HypsometerConfig = {
  ...DEFAULT_HYPSOMETER_CONFIG,
  instrumentOffsetC: 3.5,
  instrumentScaleFactor: 1.025,
  measurementNoiseAmplitudeC: 0.2,
  responseTimeSeconds: 4.0,
  acceptableCalibrationErrorC: 0.3,
  requiredStabilitySeconds: 7.0,
  minTubeWaterMl: 50,
  initialEstimatedOffsetC: 0.0,
  initialEstimatedScaleFactor: 1.0,
  minEstimatedOffsetC: -10.0,
  maxEstimatedOffsetC: 10.0,
  minEstimatedScaleFactor: 0.9,
  maxEstimatedScaleFactor: 1.1,
  maxConsistentRangeC: 0.9,
  noiseSeed: 20260715,
};

export const FOOTHILL_ELEVATION_SCIENTIFIC_CONFIG: ElevationConfig = {
  ...DEFAULT_ELEVATION_CONFIG,
};

/**
 * High Ridge Hearth elevation evaluation configuration:
 * - Tighter high-altitude scientific accuracy thresholds:
 *   Excellent <= 75 m, Good <= 150 m, Acceptable <= 250 m, > 250 m Recalibration Required
 */
export const HIGH_RIDGE_ELEVATION_SCIENTIFIC_CONFIG: ElevationConfig = {
  ...DEFAULT_ELEVATION_CONFIG,
  accuracyThresholds: {
    excellentMaxErrorM: 75,
    goodMaxErrorM: 150,
    acceptableMaxErrorM: 250,
  },
  minValidBoilingTempC: 60,
  maxValidBoilingTempC: 110,
  minValidPressureKpa: 10,
  maxValidPressureKpa: 130,
  defaultExperimentName: 'High Ridge Hearth Survey',
};

export const FOOTHILL_SCIENTIFIC_PROFILE: LevelScientificProfile = {
  levelId: LEVEL_1_ID,
  levelName: 'Foothill Forge',
  isHighAltitude: false,
  hideReferenceValuesUntilSubmission: false,
  barometricConfig: FOOTHILL_BAROMETRIC_SCIENTIFIC_CONFIG,
  hypsometerConfig: FOOTHILL_HYPSOMETER_SCIENTIFIC_CONFIG,
  coldSensorDrift: FOOTHILL_COLD_DRIFT_CONFIG,
  elevationConfig: FOOTHILL_ELEVATION_SCIENTIFIC_CONFIG,
  chartMaxElevationM: 2000,
  defaultExperimentName: 'Foothill Forge Survey',
  rejectInvalidJournalSubmissions: false,
};

export const HIGH_RIDGE_SCIENTIFIC_PROFILE: LevelScientificProfile = {
  levelId: LEVEL_2_ID,
  levelName: 'High Ridge Hearth',
  isHighAltitude: true,
  hideReferenceValuesUntilSubmission: true,
  barometricConfig: HIGH_RIDGE_BAROMETRIC_SCIENTIFIC_CONFIG,
  hypsometerConfig: HIGH_RIDGE_HYPSOMETER_SCIENTIFIC_CONFIG,
  coldSensorDrift: HIGH_RIDGE_COLD_DRIFT_CONFIG,
  elevationConfig: HIGH_RIDGE_ELEVATION_SCIENTIFIC_CONFIG,
  chartMaxElevationM: 4000,
  defaultExperimentName: 'High Ridge Hearth Survey',
  rejectInvalidJournalSubmissions: true,
};

export function getScientificProfileForLevel(levelId: string): LevelScientificProfile {
  return levelId === LEVEL_2_ID
    ? HIGH_RIDGE_SCIENTIFIC_PROFILE
    : FOOTHILL_SCIENTIFIC_PROFILE;
}
