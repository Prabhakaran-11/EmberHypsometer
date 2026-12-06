import { AtmosphericPressureCalculator } from './AtmosphericPressureCalculator';
import { ElevationCalculator } from './ElevationCalculator';
import {
  DEFAULT_ELEVATION_CONFIG,
  ElevationConfig,
} from './ElevationConfiguration';
import { ElevationUncertaintyResult } from './ElevationState';

export interface UncertaintyOutcome {
  readonly ok: boolean;
  readonly result: ElevationUncertaintyResult | null;
  readonly reason: string | null;
}

/**
 * Propagates Phase 10 temperature uncertainty (±u °C) through the Antoine and
 * Standard Atmosphere equations by evaluating h(T - u) and h(T + u) and sorting
 * the resulting bounds (since boiling temperature decreases as elevation rises).
 */
export class UncertaintyCalculator {
  private readonly config: ElevationConfig;
  private readonly pressureCalculator: AtmosphericPressureCalculator;
  private readonly elevationCalculator: ElevationCalculator;

  constructor(config: ElevationConfig = DEFAULT_ELEVATION_CONFIG) {
    this.config = config;
    this.pressureCalculator = new AtmosphericPressureCalculator(config);
    this.elevationCalculator = new ElevationCalculator(config);
  }

  public evaluate(params: {
    meanTempC: number;
    uncertaintyC: number;
    estimatedElevationM: number;
  }): UncertaintyOutcome {
    const { meanTempC, uncertaintyC, estimatedElevationM } = params;

    if (
      !Number.isFinite(meanTempC) ||
      !Number.isFinite(uncertaintyC) ||
      !Number.isFinite(estimatedElevationM) ||
      uncertaintyC < 0
    ) {
      return {
        ok: false,
        result: null,
        reason: 'Invalid or non-finite uncertainty inputs cannot be propagated.',
      };
    }

    const lowTempBoundC = meanTempC - uncertaintyC;
    const highTempBoundC = meanTempC + uncertaintyC;

    const lowTempPressure = this.pressureCalculator.calculateFromBoilingTemp(lowTempBoundC);
    const highTempPressure = this.pressureCalculator.calculateFromBoilingTemp(highTempBoundC);
    if (
      !lowTempPressure.ok ||
      lowTempPressure.pressureKpa === null ||
      !highTempPressure.ok ||
      highTempPressure.pressureKpa === null
    ) {
      return {
        ok: false,
        result: null,
        reason:
          lowTempPressure.reason ??
          highTempPressure.reason ??
          'Temperature uncertainty bounds fell outside valid Antoine range.',
      };
    }

    const lowTempElev = this.elevationCalculator.calculateFromPressure(
      lowTempPressure.pressureKpa,
    );
    const highTempElev = this.elevationCalculator.calculateFromPressure(
      highTempPressure.pressureKpa,
    );
    if (
      !lowTempElev.ok ||
      lowTempElev.elevationM === null ||
      !highTempElev.ok ||
      highTempElev.elevationM === null
    ) {
      return {
        ok: false,
        result: null,
        reason:
          lowTempElev.reason ??
          highTempElev.reason ??
          'Propagated elevation bounds fell outside valid atmosphere range.',
      };
    }

    // Lower boiling temperature implies lower pressure -> HIGHER elevation.
    // Sort explicitly so minElevationM <= maxElevationM always holds.
    const elevationAtLowTempM = lowTempElev.elevationM;
    const elevationAtHighTempM = highTempElev.elevationM;
    const minElevationM = Math.min(elevationAtLowTempM, elevationAtHighTempM);
    const maxElevationM = Math.max(elevationAtLowTempM, elevationAtHighTempM);
    const approximateUncertaintyM = (maxElevationM - minElevationM) / 2;

    let confidenceLabel: string;
    if (approximateUncertaintyM <= 65) {
      confidenceLabel = 'Tight Spread';
    } else if (approximateUncertaintyM <= 140) {
      confidenceLabel = 'Moderate Spread';
    } else {
      confidenceLabel = 'Wide Spread';
    }

    return {
      ok: true,
      result: {
        estimatedElevationM,
        minElevationM,
        maxElevationM,
        approximateUncertaintyM,
        lowTempBoundC,
        highTempBoundC,
        elevationAtLowTempM,
        elevationAtHighTempM,
        confidenceLabel,
        disclaimerText:
          'Plausible elevation range propagated from ±°C measurement uncertainty (not a guaranteed statistical confidence interval).',
      },
      reason: null,
    };
  }
}
