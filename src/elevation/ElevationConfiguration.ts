export interface ElevationAccuracyThresholds {
  readonly excellentMaxErrorM: number;
  readonly goodMaxErrorM: number;
  readonly acceptableMaxErrorM: number;
}

export interface ElevationConfig {
  readonly seaLevelPressureKpa: number;
  readonly barometricFormulaScaleM: number;
  readonly barometricFormulaExponent: number;
  readonly minValidBoilingTempC: number;
  readonly maxValidBoilingTempC: number;
  readonly minValidPressureKpa: number;
  readonly maxValidPressureKpa: number;
  readonly accuracyThresholds: ElevationAccuracyThresholds;
  readonly maxJournalEntries: number;
  readonly defaultExperimentName: string;
}

export const DEFAULT_ELEVATION_CONFIG: ElevationConfig = {
  seaLevelPressureKpa: 101.325,
  barometricFormulaScaleM: 44330,
  barometricFormulaExponent: 0.190263,
  minValidBoilingTempC: 60,
  maxValidBoilingTempC: 110,
  minValidPressureKpa: 10,
  maxValidPressureKpa: 130,
  accuracyThresholds: {
    excellentMaxErrorM: 100,
    goodMaxErrorM: 200,
    acceptableMaxErrorM: 300,
  },
  maxJournalEntries: 12,
  defaultExperimentName: 'Foothill Forge Survey',
};

export const ELEVATION_PUZZLE_HINTS: readonly string[] = [
  'Stage A–B: First complete the Hypsometer calibration and 3-tube boiling analysis on the workbench, then import all three readings and calculate the mean boiling point.',
  'Stage C: Use the Antoine vapor-pressure equation at the mean boiling temperature (T): P_mmHg = 10^(8.07131 − 1730.63 / (233.426 + T)), then multiply by 0.133322 for kPa.',
  'Stage D: Convert atmospheric pressure P into elevation h using the Standard Atmosphere approximation: h = 44330 × [1 − (P / 101.325)^0.190263]. Lower boiling points mean lower pressure and higher altitude.',
  'Stage E–F: Review the propagated elevation bounds at T − u and T + u (higher temperature corresponds to lower altitude), then submit your results. If error exceeds 300 m, recalibrate the hypsometer and re-measure.',
];

export const HIGH_RIDGE_ELEVATION_HINTS: readonly string[] = [
  'Stage A–B: First complete Precision in the Cold (thermal stabilization, two-point 0°C/100°C calibration, and 3-tube 7s measurements) on the Hypsometer, then import and compute the mean boiling point.',
  'Stage C: Apply the Antoine equation to your measured mean boiling temperature to derive High Ridge Hearth atmospheric pressure in mmHg and kPa. Atmospheric pressure is independent of wind or bellows pressure.',
  'Stage D–E: Apply the Standard Atmosphere formula h = 44330 × [1 − (P / 101.325)^0.190263] and inspect the sorted [min, max] uncertainty bounds. High-altitude surveys require ≤250 m error (≤150 m Good, ≤75 m Excellent).',
  'Stage F & Comparison: Submit your validated survey to reveal the reference elevation, then review the Comparative Scientific Analysis comparing Foothill Forge and High Ridge Hearth.',
];

export const STANDARD_ATMOSPHERE_NOTES =
  'Uses the International Standard Atmosphere (ISA) troposphere approximation (P₀ = 101.325 kPa, standard −6.5 K/km lapse rate). Propagated elevation bounds illustrate measurement spread rather than statistical confidence intervals.';
