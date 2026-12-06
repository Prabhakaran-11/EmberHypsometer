export type HeatBand =
  | 'cold'
  | 'low'
  | 'moderate'
  | 'high'
  | 'optimal'
  | 'overheating';

export interface HeatSystemConfig {
  readonly charcoalStorageInitial: number;
  readonly charcoalStorageCapacity: number;
  readonly playerInventoryInitial: number;
  readonly playerInventoryCapacity: number;
  readonly collectBatchSize: number;
  readonly furnaceFuelInitial: number;
  readonly furnaceFuelCapacity: number;
  readonly loadBatchSize: number;
  readonly minIgnitionFuel: number;

  readonly ambientTemperatureC: number;
  readonly maxTemperatureC: number;
  readonly lowHeatMaxC: number;
  readonly moderateHeatMaxC: number;
  readonly highHeatMaxC: number;
  readonly optimalHeatMaxC: number;

  readonly targetTutorialTemperatureC: number;
  readonly targetHoldDurationSeconds: number;

  readonly ignitionDurationSeconds: number;
  readonly ignitionBoostCPerSec: number;
  readonly baseHeatGenerationCPerSec: number;
  readonly activeCoolingCoefficient: number;
  readonly passiveCoolingCoefficient: number;
  readonly minPassiveDropCPerSec: number;
  readonly fuelBurnRatePerSec: number;
  readonly thermalEfficiency: number;
}

export const DEFAULT_HEAT_CONFIG: HeatSystemConfig = {
  charcoalStorageInitial: 100,
  charcoalStorageCapacity: 100,
  playerInventoryInitial: 0,
  playerInventoryCapacity: 20,
  collectBatchSize: 5,
  furnaceFuelInitial: 0,
  furnaceFuelCapacity: 40,
  loadBatchSize: 10,
  minIgnitionFuel: 2,

  ambientTemperatureC: 25,
  maxTemperatureC: 1200,
  lowHeatMaxC: 200,
  moderateHeatMaxC: 500,
  highHeatMaxC: 800,
  optimalHeatMaxC: 1000,

  targetTutorialTemperatureC: 850,
  targetHoldDurationSeconds: 10,

  ignitionDurationSeconds: 1.4,
  ignitionBoostCPerSec: 36,
  baseHeatGenerationCPerSec: 104,
  activeCoolingCoefficient: 0.105,
  passiveCoolingCoefficient: 0.055,
  minPassiveDropCPerSec: 12,
  fuelBurnRatePerSec: 0.38,
  thermalEfficiency: 1.0,
};

export function classifyHeatBand(
  temperatureC: number,
  config: HeatSystemConfig = DEFAULT_HEAT_CONFIG,
): HeatBand {
  if (temperatureC <= config.ambientTemperatureC + 1.5) {
    return 'cold';
  }
  if (temperatureC <= config.lowHeatMaxC) {
    return 'low';
  }
  if (temperatureC <= config.moderateHeatMaxC) {
    return 'moderate';
  }
  if (temperatureC <= config.highHeatMaxC) {
    return 'high';
  }
  if (temperatureC <= config.optimalHeatMaxC) {
    return 'optimal';
  }
  return 'overheating';
}

export function getHeatBandLabel(band: HeatBand): string {
  switch (band) {
    case 'cold':
      return 'Ambient Cold';
    case 'low':
      return 'Low Heat';
    case 'moderate':
      return 'Moderate Heat';
    case 'high':
      return 'High Heat';
    case 'optimal':
      return 'Optimal Forge Heat';
    case 'overheating':
      return 'Overheating';
  }
}
