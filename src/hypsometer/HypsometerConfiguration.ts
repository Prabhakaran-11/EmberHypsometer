import { TubeId } from '../barometric/BarometricConfiguration';

export type ReferenceStandardId = 'ref-a' | 'ref-b';
export type HypsometerProbeSource = ReferenceStandardId | TubeId;

export interface ReferenceStandardSpec {
  readonly id: ReferenceStandardId;
  readonly shortLabel: string;
  readonly name: string;
  readonly certifiedTempC: number;
  readonly description: string;
}

export const CERTIFIED_REFERENCE_STANDARDS: readonly ReferenceStandardSpec[] = [
  {
    id: 'ref-a',
    shortLabel: 'Ref A (0°C)',
    name: 'Certified Reference A · Triple-Point Ice Bath',
    certifiedTempC: 0.0,
    description:
      'Sealed ice-water triple-point calibration cell maintained strictly at 0.0°C independent of forge air pressure.',
  },
  {
    id: 'ref-b',
    shortLabel: 'Ref B (100°C)',
    name: 'Certified Reference B · 100°C Reference Bath',
    certifiedTempC: 100.0,
    description:
      'Hermetic sea-level-pressurized steam calibration standard held at 100.0°C (independent of local forge atmospheric pressure).',
  },
] as const;

export interface HypsometerConfig {
  /** True uncalibrated factory offset error in °C (+2.5°C). */
  readonly instrumentOffsetC: number;
  /** True uncalibrated scale slope error (1.015). */
  readonly instrumentScaleFactor: number;
  /** Bounded deterministic noise amplitude in ±°C (±0.15°C). */
  readonly measurementNoiseAmplitudeC: number;
  /** Instrument digital readout resolution in °C (0.1°C). */
  readonly displayResolutionC: number;
  /** Maximum acceptable error for reference verification and measurement acceptance (±0.3°C). */
  readonly acceptableCalibrationErrorC: number;
  /** Time in seconds for probe sensor lag to settle after switching sources (3.0s). */
  readonly responseTimeSeconds: number;
  /** Consecutive seconds of valid stable conditions required before recording (5.0s). */
  readonly requiredStabilitySeconds: number;
  /** Minimum water volume required inside a barometric tube for valid immersion measurement (mL). */
  readonly minTubeWaterMl: number;
  /** Calibration screw bounds & initial player screw settings. */
  readonly initialEstimatedOffsetC: number;
  readonly initialEstimatedScaleFactor: number;
  readonly minEstimatedOffsetC: number;
  readonly maxEstimatedOffsetC: number;
  readonly minEstimatedScaleFactor: number;
  readonly maxEstimatedScaleFactor: number;
  /** Maximum spread across the 3 recorded tubes to deem analysis consistent (°C). */
  readonly maxConsistentRangeC: number;
  /** Deterministic noise PRNG seed. */
  readonly noiseSeed: number;
}

export const DEFAULT_HYPSOMETER_CONFIG: HypsometerConfig = {
  instrumentOffsetC: 2.5,
  instrumentScaleFactor: 1.015,
  measurementNoiseAmplitudeC: 0.15,
  displayResolutionC: 0.1,
  acceptableCalibrationErrorC: 0.3,
  responseTimeSeconds: 3.0,
  requiredStabilitySeconds: 5.0,
  minTubeWaterMl: 50,
  initialEstimatedOffsetC: 0.0,
  initialEstimatedScaleFactor: 1.0,
  minEstimatedOffsetC: -10.0,
  maxEstimatedOffsetC: 10.0,
  minEstimatedScaleFactor: 0.9,
  maxEstimatedScaleFactor: 1.1,
  maxConsistentRangeC: 0.8,
  noiseSeed: 104729,
};

export const HYPSOMETER_PUZZLE_HINTS: readonly string[] = [
  'Compare the Raw Reading on Reference A (0.0°C) and Reference B (100.0°C): the thermometer reads too high at 0°C and climbs slightly faster than 1°C per degree toward 100°C.',
  'Because Corrected = (Raw − Offset) / Scale, at 0°C true temperature only the Zero-Point Offset screw shifts the reading back toward 0.0°C.',
  'First settle on Ref A (0.0°C) and set Zero Offset near +2.5°C, verify Ref A, then switch to Ref B (100.0°C) and adjust Scale Factor until 100.0°C reads cleanly (near 1.015).',
  'Verify both Ref A and Ref B within ±0.3°C, confirm Two-Point Calibration, then connect sequentially to boiling Tubes A, B, and C for 5.0 consecutive seconds each to record and finalize your analysis.',
] as const;

export const HIGH_RIDGE_HYPSOMETER_HINTS: readonly string[] = [
  'In the -10°C mountain forge, first activate Thermal Stabilization to warm the hypsometer housing and eliminate cold-start sensor drift before adjusting calibration screws.',
  'Never treat local mountain boiling water as 100°C. Use Certified Reference A (0.0°C ice bath) first: settle for 4.0s and adjust Zero-Point Offset toward +3.5°C until within ±0.3°C, then verify Ref A.',
  'Switch to Certified Reference B (100.0°C pressurized steam bath), wait 4.0s to settle, adjust Scale Factor near 1.025 until 100.0°C reads within ±0.3°C, verify Ref B, and confirm Two-Point Calibration.',
  'Connect sequentially to boiling Tubes A, B, and C. Each tube requires 7.0 consecutive seconds of steady boiling and probe equilibrium before recording. Finally click Complete Scientific Analysis.',
] as const;

export function isValidReferenceStandardId(value: unknown): value is ReferenceStandardId {
  return value === 'ref-a' || value === 'ref-b';
}

export function isValidHypsometerProbeSource(value: unknown): value is HypsometerProbeSource {
  return (
    value === 'ref-a' ||
    value === 'ref-b' ||
    value === 'tube-left' ||
    value === 'tube-center' ||
    value === 'tube-right'
  );
}
