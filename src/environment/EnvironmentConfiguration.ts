export type WindDirection = 'NW' | 'W' | 'N' | 'NE';

export type EnvironmentalWarningLevel = 'nominal' | 'advisory' | 'warning';

export interface EnvironmentalProfileConfig {
  readonly levelId: string;
  readonly profileName: string;
  readonly isAlpineExposed: boolean;
  readonly ambientTemperatureC: number;
  readonly atmosphericPressureKpa: number;
  readonly baseHeatLossMultiplier: number;
  readonly maxGustHeatLossBonus: number;
  readonly maxEffectiveHeatLossMultiplier: number;
  readonly windSeed: number;
  readonly minBaseWindSpeedMps: number;
  readonly maxBaseWindSpeedMps: number;
  readonly gustMinBonusMps: number;
  readonly gustMaxBonusMps: number;
  readonly gustMinDurationSeconds: number;
  readonly gustMaxDurationSeconds: number;
  readonly gustCooldownMinSeconds: number;
  readonly gustCooldownMaxSeconds: number;
  readonly snowfallBaseIntensity: number;
  readonly snowfallMaxIntensity: number;
  readonly initialWindShieldPct: number;
  /**
   * Preserves minimum combustion ventilation even at 100% Wind Shield closure:
   * residualExposure = 1 - (shieldPct / 100) * maxWindAttenuationRatio.
   */
  readonly maxWindAttenuationRatio: number;
  readonly minVentilationExposureFloor: number;
  readonly maxWindDraftPerturbationPct: number;
}

export const FOOTHILL_ENVIRONMENT_PROFILE: EnvironmentalProfileConfig = {
  levelId: 'level-01-foothill-forge',
  profileName: 'Sheltered Valley Forge',
  isAlpineExposed: false,
  ambientTemperatureC: 25,
  atmosphericPressureKpa: 93.65,
  baseHeatLossMultiplier: 1.0,
  maxGustHeatLossBonus: 0,
  maxEffectiveHeatLossMultiplier: 1.0,
  windSeed: 101,
  minBaseWindSpeedMps: 0,
  maxBaseWindSpeedMps: 0,
  gustMinBonusMps: 0,
  gustMaxBonusMps: 0,
  gustMinDurationSeconds: 0,
  gustMaxDurationSeconds: 0,
  gustCooldownMinSeconds: 0,
  gustCooldownMaxSeconds: 0,
  snowfallBaseIntensity: 0,
  snowfallMaxIntensity: 0,
  initialWindShieldPct: 100,
  maxWindAttenuationRatio: 1.0,
  minVentilationExposureFloor: 1.0,
  maxWindDraftPerturbationPct: 0,
};

/**
 * High Ridge Hearth alpine profile:
 * - Atmospheric pressure: 70.1 kPa (ISA reference elevation ~3000.9 m, Antoine Tbp ~90.0°C)
 * - Ambient temperature: -10°C
 * - Total heat-loss multiplier strictly bounded within 1.25x - 1.40x relative to Level 1
 * - Deterministic seeded mountain wind variations that challenge heat retention without
 *   making furnace stability impossible
 */
export const HIGH_RIDGE_ENVIRONMENT_PROFILE: EnvironmentalProfileConfig = {
  levelId: 'level-02-high-ridge-hearth',
  profileName: 'Exposed Alpine Summit Ridge',
  isAlpineExposed: true,
  ambientTemperatureC: -10,
  atmosphericPressureKpa: 70.1,
  baseHeatLossMultiplier: 1.25,
  maxGustHeatLossBonus: 0.15,
  maxEffectiveHeatLossMultiplier: 1.4,
  windSeed: 20260701,
  minBaseWindSpeedMps: 6.5,
  maxBaseWindSpeedMps: 13.5,
  gustMinBonusMps: 4.5,
  gustMaxBonusMps: 9.0,
  gustMinDurationSeconds: 5.5,
  gustMaxDurationSeconds: 9.5,
  gustCooldownMinSeconds: 11.0,
  gustCooldownMaxSeconds: 18.0,
  snowfallBaseIntensity: 0.42,
  snowfallMaxIntensity: 0.95,
  initialWindShieldPct: 20,
  maxWindAttenuationRatio: 0.85,
  minVentilationExposureFloor: 0.15,
  maxWindDraftPerturbationPct: 3.5,
};

export function getEnvironmentProfileForLevel(levelId: string): EnvironmentalProfileConfig {
  return levelId === HIGH_RIDGE_ENVIRONMENT_PROFILE.levelId
    ? HIGH_RIDGE_ENVIRONMENT_PROFILE
    : FOOTHILL_ENVIRONMENT_PROFILE;
}
