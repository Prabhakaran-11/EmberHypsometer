import { DEFAULT_ELEVATION_CONFIG, ElevationConfig } from './ElevationConfiguration';

export interface ElevationOutcome {
  readonly ok: boolean;
  readonly elevationM: number | null;
  readonly reason: string | null;
}

/**
 * Standard-atmosphere troposphere elevation model:
 *   h = 44330 * [1 - (P / P0)^0.190263]
 * where P0 = 101.325 kPa and P is atmospheric pressure in kPa.
 *
 * Full floating-point precision is retained internally; round only for display.
 */
export function calculateElevationFromPressureKpa(
  pressureKpa: number,
  config: ElevationConfig = DEFAULT_ELEVATION_CONFIG,
): number {
  const ratio = pressureKpa / config.seaLevelPressureKpa;
  return (
    config.barometricFormulaScaleM *
    (1 - Math.pow(ratio, config.barometricFormulaExponent))
  );
}

/**
 * Computes a location's reference elevation directly from its configured atmospheric
 * pressure using the same standard-atmosphere model so reference and experiment
 * values remain mathematically consistent.
 */
export function calculateReferenceElevationFromPressure(
  atmosphericPressureKpa: number,
  config: ElevationConfig = DEFAULT_ELEVATION_CONFIG,
): number {
  if (!Number.isFinite(atmosphericPressureKpa) || atmosphericPressureKpa <= 0) {
    return 0;
  }
  return calculateElevationFromPressureKpa(atmosphericPressureKpa, config);
}

export class ElevationCalculator {
  private readonly config: ElevationConfig;

  constructor(config: ElevationConfig = DEFAULT_ELEVATION_CONFIG) {
    this.config = config;
  }

  public calculateFromPressure(pressureKpa: number): ElevationOutcome {
    if (!Number.isFinite(pressureKpa) || pressureKpa <= 0) {
      return {
        ok: false,
        elevationM: null,
        reason: 'Atmospheric pressure must be a positive finite value.',
      };
    }

    if (
      pressureKpa < this.config.minValidPressureKpa ||
      pressureKpa > this.config.maxValidPressureKpa
    ) {
      return {
        ok: false,
        elevationM: null,
        reason: `Pressure (${pressureKpa.toFixed(2)} kPa) is outside the valid standard-atmosphere calculation range.`,
      };
    }

    const elevationM = calculateElevationFromPressureKpa(pressureKpa, this.config);
    if (!Number.isFinite(elevationM)) {
      return {
        ok: false,
        elevationM: null,
        reason: 'Elevation calculation produced a non-finite result.',
      };
    }

    return {
      ok: true,
      elevationM,
      reason: null,
    };
  }
}
