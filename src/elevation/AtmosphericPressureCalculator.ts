import {
  calculateVaporPressureKpa,
  calculateVaporPressureMmHg,
} from '../barometric/BoilingPointModel';
import { DEFAULT_ELEVATION_CONFIG, ElevationConfig } from './ElevationConfiguration';

export interface AtmosphericPressureOutcome {
  readonly ok: boolean;
  readonly pressureMmHg: number | null;
  readonly pressureKpa: number | null;
  readonly reason: string | null;
}

/**
 * Converts a validated boiling temperature in Celsius to atmospheric pressure
 * by reusing the Phase 9 Antoine equation implementation.
 * Full double precision is retained internally; callers round only for display.
 */
export class AtmosphericPressureCalculator {
  private readonly config: ElevationConfig;

  constructor(config: ElevationConfig = DEFAULT_ELEVATION_CONFIG) {
    this.config = config;
  }

  public calculateFromBoilingTemp(meanBoilingTempC: number): AtmosphericPressureOutcome {
    if (!Number.isFinite(meanBoilingTempC)) {
      return {
        ok: false,
        pressureMmHg: null,
        pressureKpa: null,
        reason: 'Mean boiling temperature is not a valid finite number.',
      };
    }

    if (
      meanBoilingTempC < this.config.minValidBoilingTempC ||
      meanBoilingTempC > this.config.maxValidBoilingTempC
    ) {
      return {
        ok: false,
        pressureMmHg: null,
        pressureKpa: null,
        reason: `Boiling temperature (${meanBoilingTempC.toFixed(2)}°C) falls outside the valid Antoine range (${this.config.minValidBoilingTempC}–${this.config.maxValidBoilingTempC}°C).`,
      };
    }

    const pressureMmHg = calculateVaporPressureMmHg(meanBoilingTempC);
    const pressureKpa = calculateVaporPressureKpa(meanBoilingTempC);

    if (
      !Number.isFinite(pressureMmHg) ||
      !Number.isFinite(pressureKpa) ||
      pressureKpa < this.config.minValidPressureKpa ||
      pressureKpa > this.config.maxValidPressureKpa
    ) {
      return {
        ok: false,
        pressureMmHg: null,
        pressureKpa: null,
        reason: 'Calculated atmospheric pressure fell outside physical limits.',
      };
    }

    return {
      ok: true,
      pressureMmHg,
      pressureKpa,
      reason: null,
    };
  }
}
