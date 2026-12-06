import { HeatBand } from './HeatConfiguration';

export type FurnaceOperatingState =
  | 'cold'
  | 'igniting'
  | 'heating'
  | 'stable'
  | 'overheating'
  | 'cooling'
  | 'fuel_depleted';

export const VALID_FURNACE_OPERATING_STATES: readonly FurnaceOperatingState[] = [
  'cold',
  'igniting',
  'heating',
  'stable',
  'overheating',
  'cooling',
  'fuel_depleted',
];

export function isValidFurnaceOperatingState(value: unknown): value is FurnaceOperatingState {
  return (
    typeof value === 'string' &&
    VALID_FURNACE_OPERATING_STATES.includes(value as FurnaceOperatingState)
  );
}

export function getFurnaceStateLabel(state: FurnaceOperatingState): string {
  switch (state) {
    case 'cold':
      return 'Cold';
    case 'igniting':
      return 'Igniting';
    case 'heating':
      return 'Heating';
    case 'stable':
      return 'Stable';
    case 'overheating':
      return 'Overheating';
    case 'cooling':
      return 'Cooling';
    case 'fuel_depleted':
      return 'Fuel Depleted';
  }
}

export interface ReadOnlyThermalTelemetry {
  readonly temperatureC: number;
  readonly ambientTemperatureC: number;
  readonly maxTemperatureC: number;
  readonly normalizedHeat: number;
  readonly heatBand: HeatBand;
  readonly operatingState: FurnaceOperatingState;
  readonly isLit: boolean;
  readonly isOverheating: boolean;
  readonly furnaceFuel: number;
  readonly furnaceFuelCapacity: number;
  readonly playerCharcoal: number;
  readonly playerCharcoalCapacity: number;
  readonly storageCharcoal: number;
  readonly storageCharcoalCapacity: number;
  readonly thermalEfficiency: number;
  readonly netHeatRateCPerSec: number;
}

/**
 * Configurable heat-transfer interface reserved for future Phase 7+ barometric
 * tube heating and boiling equilibrium calculations (not active in Phase 6).
 */
export interface BarometricHeatTransferTarget {
  readonly manifoldConduitEfficiency: number;
  readonly ambientLossC: number;
  readonly receivedThermalWatts: number;
  readonly equilibriumReady: boolean;
}
