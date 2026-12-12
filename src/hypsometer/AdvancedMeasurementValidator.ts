import { TubeId } from '../barometric/BarometricConfiguration';
import { BarometricTubeSnapshot } from '../barometric/BarometricTube';
import { ColdSensorDriftSnapshot } from './ColdSensorDriftModel';
import { HypsometerConfig, HypsometerProbeSource } from './HypsometerConfiguration';
import { RecordedHypsometerMeasurement } from './HypsometerState';

export interface AdvancedMeasurementEligibility {
  readonly canTrackStability: boolean;
  readonly canRecord: boolean;
  readonly blockerReason: string | null;
}

export interface AdvancedMeasurementCheckInput {
  readonly activeSource: HypsometerProbeSource;
  readonly activeTube: BarometricTubeSnapshot | null;
  readonly calibrationConfirmed: boolean;
  readonly coldDrift: ColdSensorDriftSnapshot;
  readonly correctedReadingC: number;
  readonly sensorTrueTempC: number;
  readonly isResponseSettled: boolean;
  readonly stabilityHoldSeconds: number;
  readonly recordedMeasurements: ReadonlyMap<TubeId, RecordedHypsometerMeasurement>;
  readonly hideReferenceValues: boolean;
}

/**
 * High-altitude measurement eligibility validator enforcing:
 * - Cold-start thermal stabilization before calibration or tube recording
 * - Verified two-point calibration (0°C & 100°C certified standards)
 * - Active boiling tube selection with sufficient water (>= minTubeWaterMl)
 * - Noise-aware steady probe settling + consecutive 7s stability window
 * - Duplicate tube prevention
 * - Anti-spoiler status messaging (never exposes hidden boiling point before submission)
 */
export class AdvancedMeasurementValidator {
  private readonly config: HypsometerConfig;

  constructor(config: HypsometerConfig) {
    this.config = config;
  }

  public evaluateBlocker(input: AdvancedMeasurementCheckInput): string | null {
    if (input.coldDrift.enabled && !input.coldDrift.isStabilized) {
      return input.coldDrift.warmingActive
        ? `Probe enclosure stabilizing (${input.coldDrift.remainingWarmupSeconds.toFixed(1)}s remaining).`
        : 'Activate Instrument Stabilization to eliminate alpine cold-start drift before measuring.';
    }

    if (!input.calibrationConfirmed) {
      return 'Complete and confirm two-point calibration (Ref A 0.0°C & Ref B 100.0°C) first.';
    }

    if (
      !input.activeTube ||
      input.activeSource === 'ref-a' ||
      input.activeSource === 'ref-b'
    ) {
      return 'Connect the calibrated probe to Barometric Tube A, B, or C to record boiling temperature.';
    }

    const tube = input.activeTube;

    if (tube.isEmpty || tube.waterMl < this.config.minTubeWaterMl) {
      return `${tube.name} needs at least ${this.config.minTubeWaterMl} mL of water (currently ${tube.waterMl.toFixed(0)} mL).`;
    }

    if (!tube.isBoiling || !tube.isStableBoiling) {
      return input.hideReferenceValues
        ? `${tube.name} (${tube.temperatureC.toFixed(1)}°C) has not reached steady local boiling equilibrium.`
        : `${tube.name} is not actively boiling (${tube.temperatureC.toFixed(1)}°C / ${tube.boilingPointC.toFixed(1)}°C).`;
    }

    if (!input.isResponseSettled || Math.abs(input.sensorTrueTempC - tube.temperatureC) > 0.35) {
      return `Waiting for ${this.config.responseTimeSeconds.toFixed(1)}s instrument thermal lag to settle on ${tube.name}.`;
    }

    // Noise-aware precision check: accounts for ±0.30°C calibration tolerance + deterministic noise amplitude
    const maxAllowedDeviation =
      this.config.acceptableCalibrationErrorC + this.config.measurementNoiseAmplitudeC + 0.06;
    if (Math.abs(input.correctedReadingC - tube.temperatureC) > maxAllowedDeviation) {
      return 'Corrected reading deviates beyond calibrated precision bounds. Re-verify two-point calibration.';
    }

    return null;
  }

  public evaluate(input: AdvancedMeasurementCheckInput): AdvancedMeasurementEligibility {
    const blocker = this.evaluateBlocker(input);
    if (blocker !== null) {
      return {
        canTrackStability: false,
        canRecord: false,
        blockerReason: blocker,
      };
    }

    const tube = input.activeTube!;
    if (input.recordedMeasurements.has(tube.id)) {
      const existing = input.recordedMeasurements.get(tube.id)!;
      return {
        canTrackStability: true,
        canRecord: false,
        blockerReason: `${tube.name} is already recorded (${existing.correctedTempC.toFixed(1)}°C). Duplicate tube observations are prevented.`,
      };
    }

    if (input.stabilityHoldSeconds < this.config.requiredStabilitySeconds - 1e-4) {
      return {
        canTrackStability: true,
        canRecord: false,
        blockerReason: `Hold steady boiling & probe contact for ${this.config.requiredStabilitySeconds.toFixed(0)}s (${input.stabilityHoldSeconds.toFixed(1)}/${this.config.requiredStabilitySeconds.toFixed(1)}s).`,
      };
    }

    return {
      canTrackStability: true,
      canRecord: true,
      blockerReason: null,
    };
  }
}
