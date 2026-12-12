import {
  BAROMETRIC_TUBE_DESCRIPTORS,
  BarometricSystemConfig,
  DEFAULT_BAROMETRIC_CONFIG,
} from '../barometric/BarometricConfiguration';
import {
  EnvironmentalProfileConfig,
  FOOTHILL_ENVIRONMENT_PROFILE,
  HIGH_RIDGE_ENVIRONMENT_PROFILE,
} from '../environment/EnvironmentConfiguration';
import { DEFAULT_HEAT_CONFIG, HeatSystemConfig } from '../heat/HeatConfiguration';

export interface LevelResourceProfile {
  readonly levelId: string;
  readonly environment: EnvironmentalProfileConfig;
  readonly heat: HeatSystemConfig;
  readonly barometric: BarometricSystemConfig;
  readonly waterBudgetDefinition: string;
  readonly totalSystemWaterMl: number;
  readonly frozenHearthStabilityHoldSeconds: number;
}

export const FOOTHILL_FORGE_RESOURCES: LevelResourceProfile = {
  levelId: 'level-01-foothill-forge',
  environment: FOOTHILL_ENVIRONMENT_PROFILE,
  heat: DEFAULT_HEAT_CONFIG,
  barometric: DEFAULT_BAROMETRIC_CONFIG,
  waterBudgetDefinition:
    'Initial tube water (3 x 250 mL = 750 mL) is additive to the 3000 mL supply reservoir (total conserved system water = 3750 mL).',
  totalSystemWaterMl:
    DEFAULT_BAROMETRIC_CONFIG.initialReservoirMl +
    BAROMETRIC_TUBE_DESCRIPTORS.length * DEFAULT_BAROMETRIC_CONFIG.initialTubeWaterMl,
  frozenHearthStabilityHoldSeconds: 15,
};

/**
 * High Ridge Hearth (Level 2) independent resource profile:
 * - Charcoal storage: 80 units, player carry capacity: 20 units, furnace hopper: 40 units
 * - Water reservoir: 2400 mL + 3 x 250 mL initial tube water = 3150 mL total conserved system water
 * - Ambient temperature: -10°C, Atmospheric pressure: 70.1 kPa (approx. 90.0°C boiling point)
 * - Insulated heavy iron firebox thermalEfficiency: 1.25 against 1.25x-1.40x alpine heat loss
 */
export const HIGH_RIDGE_HEARTH_RESOURCES: LevelResourceProfile = {
  levelId: 'level-02-high-ridge-hearth',
  environment: HIGH_RIDGE_ENVIRONMENT_PROFILE,
  heat: {
    ...DEFAULT_HEAT_CONFIG,
    charcoalStorageInitial: 80,
    charcoalStorageCapacity: 80,
    playerInventoryInitial: 0,
    playerInventoryCapacity: 20,
    furnaceFuelInitial: 0,
    furnaceFuelCapacity: 40,
    ambientTemperatureC: -10,
    thermalEfficiency: 1.25,
    fuelBurnRatePerSec: 0.24,
  },
  barometric: {
    ...DEFAULT_BAROMETRIC_CONFIG,
    atmosphericPressureKpa: 70.1,
    initialReservoirMl: 2400,
    maxTubeCapacityMl: 500,
    initialTubeWaterMl: 250,
    ambientWaterTempC: 2,
  },
  waterBudgetDefinition:
    'Initial barometric tube water (3 x 250 mL = 750 mL) is additive to the 2400 mL mountain reservoir (total conserved system water = 3150 mL).',
  totalSystemWaterMl: 2400 + BAROMETRIC_TUBE_DESCRIPTORS.length * 250,
  frozenHearthStabilityHoldSeconds: 20,
};

export function getLevelResourceProfile(levelId: string): LevelResourceProfile {
  return levelId === HIGH_RIDGE_HEARTH_RESOURCES.levelId
    ? HIGH_RIDGE_HEARTH_RESOURCES
    : FOOTHILL_FORGE_RESOURCES;
}
