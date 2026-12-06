import { clamp } from '../utils/math';
import { BarometricSystemConfig, DEFAULT_BAROMETRIC_CONFIG } from './BarometricConfiguration';

export interface SteamEvaluation {
  readonly bubbleIntensity: number; // 0..1
  readonly steamIntensity: number; // 0..1
  readonly evaporationRateMlPerSec: number;
}

/**
 * Computes bubble nucleation, steam plume density, and latent vaporization mass loss
 * for a single vented barometric water column.
 */
export class SteamSystem {
  private readonly config: BarometricSystemConfig;

  constructor(config: BarometricSystemConfig = DEFAULT_BAROMETRIC_CONFIG) {
    this.config = config;
  }

  public evaluate(params: {
    waterMl: number;
    temperatureC: number;
    boilingPointC: number;
    excessBoilPower: number;
    isHeatIsolated: boolean;
  }): SteamEvaluation {
    const { waterMl, temperatureC, boilingPointC, excessBoilPower, isHeatIsolated } = params;

    if (waterMl <= 0.001 || isHeatIsolated) {
      return {
        bubbleIntensity: 0,
        steamIntensity: 0,
        evaporationRateMlPerSec: 0,
      };
    }

    const distToBoil = boilingPointC - temperatureC;

    // Micro-convection bubbles appear near boiling; vigorous rolling boil at T_bp
    let bubbleIntensity = 0;
    if (distToBoil <= 0.35 && excessBoilPower > 0) {
      bubbleIntensity = clamp(0.45 + excessBoilPower * 0.14, 0.35, 1);
    } else if (distToBoil <= this.config.nearBoilingMarginC) {
      const proximity = 1 - distToBoil / this.config.nearBoilingMarginC;
      bubbleIntensity = clamp(proximity * 0.42, 0, 0.42);
    }

    // Steam rises lightly near boiling and strongly while actively vaporizing
    let steamIntensity = 0;
    if (distToBoil <= this.config.boilingToleranceC && excessBoilPower > 0) {
      steamIntensity = clamp(0.4 + excessBoilPower * 0.16, 0.35, 1);
    } else if (distToBoil <= this.config.nearBoilingMarginC) {
      const proximity = 1 - distToBoil / this.config.nearBoilingMarginC;
      steamIntensity = clamp(proximity * 0.28, 0, 0.28);
    }

    // Energy consumed by phase-change vaporization keeps water at T_bp while boiling off mass
    const evaporationRateMlPerSec =
      distToBoil <= 0.15 && excessBoilPower > 0
        ? excessBoilPower * this.config.latentEvapMlPerHeatUnit
        : 0;

    return {
      bubbleIntensity,
      steamIntensity,
      evaporationRateMlPerSec,
    };
  }
}
