import {
  EnvironmentalWarningLevel,
  WindDirection,
} from './EnvironmentConfiguration';

export interface EnvironmentStateSnapshot {
  readonly levelId: string;
  readonly profileName: string;
  readonly isAlpineExposed: boolean;
  readonly ambientTemperatureC: number;
  readonly windSpeedMps: number;
  readonly windIntensityPct: number;
  readonly windDirection: WindDirection;
  readonly windDirectionLabel: string;
  readonly gustActive: boolean;
  readonly gustRemainingSeconds: number;
  readonly gustDurationSeconds: number;
  readonly timeUntilNextGustSeconds: number;
  readonly windShieldPositionPct: number;
  readonly windShieldAdjusted: boolean;
  readonly effectiveWindExposureRatio: number;
  readonly effectiveWindExposurePct: number;
  readonly minVentilationPct: number;
  readonly environmentalHeatLossMultiplier: number;
  readonly windDraftPerturbationPct: number;
  readonly snowfallIntensity: number;
  readonly snowfallLabel: string;
  readonly warningLevel: EnvironmentalWarningLevel;
  readonly warningLabel: string;
  readonly warningMessage: string | null;
  readonly weatherStationInspected: boolean;
  readonly windShieldInspected: boolean;
  readonly simulationElapsedSeconds: number;
}

export interface PersistedEnvironmentState {
  readonly seedState: number;
  readonly simulationElapsedSeconds: number;
  readonly windSpeedMps: number;
  readonly targetWindSpeedMps: number;
  readonly windDirection: WindDirection;
  readonly gustActive: boolean;
  readonly gustRemainingSeconds: number;
  readonly gustDurationSeconds: number;
  readonly timeUntilNextGustSeconds: number;
  readonly gustBonusMps: number;
  readonly snowfallIntensity: number;
  readonly windShieldPositionPct: number;
  readonly windShieldAdjusted: boolean;
  readonly weatherStationInspected: boolean;
  readonly windShieldInspected: boolean;
}

export function getWindDirectionLabel(dir: WindDirection): string {
  switch (dir) {
    case 'NW':
      return 'Northwest Ridge Crosswind';
    case 'W':
      return 'Westward Pass Gale';
    case 'N':
      return 'North Crest Downdraft';
    case 'NE':
      return 'Northeast Ice Squall';
  }
}

export function isValidWindDirection(value: unknown): value is WindDirection {
  return value === 'NW' || value === 'W' || value === 'N' || value === 'NE';
}
