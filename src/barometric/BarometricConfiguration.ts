export type TubeId = 'tube-left' | 'tube-center' | 'tube-right';

export type TubeOperatingState =
  | 'cold'
  | 'heating'
  | 'near_boiling'
  | 'boiling'
  | 'cooling'
  | 'low_water'
  | 'empty';

export interface TubeDescriptor {
  readonly id: TubeId;
  readonly shortLabel: string;
  readonly name: string;
  readonly defaultValvePct: number;
}

export const BAROMETRIC_TUBE_DESCRIPTORS: readonly TubeDescriptor[] = [
  {
    id: 'tube-left',
    shortLabel: 'A',
    name: 'Tube A · Port Column',
    defaultValvePct: 50,
  },
  {
    id: 'tube-center',
    shortLabel: 'B',
    name: 'Tube B · Center Column',
    defaultValvePct: 50,
  },
  {
    id: 'tube-right',
    shortLabel: 'C',
    name: 'Tube C · Starboard Column',
    defaultValvePct: 50,
  },
] as const;

export interface BarometricSystemConfig {
  /** Ambient barometric pressure in kPa for Foothill Forge (93.65 kPa ≈ 97.8°C boiling point). */
  readonly atmosphericPressureKpa: number;
  readonly minPressureKpa: number;
  readonly maxPressureKpa: number;

  /** Water resource management (milliliters). */
  readonly initialReservoirMl: number;
  readonly maxTubeCapacityMl: number;
  readonly initialTubeWaterMl: number;
  readonly refillBatchMl: number;
  readonly lowWaterThresholdMl: number;

  /** Thermal transfer & boiling model constants. */
  readonly initialValvePct?: number;
  readonly ambientWaterTempC: number;
  readonly heatTransferEfficiency: number;
  readonly furnaceGainPerDegreeC: number;
  readonly ambientLossPerDegreeC: number;
  readonly emptyCoolingPerDegreeC: number;
  readonly latentEvapMlPerHeatUnit: number;
  readonly minEffectiveFurnaceExcessC: number;

  /** State & measurement tolerances. */
  readonly nearBoilingMarginC: number;
  readonly boilingToleranceC: number;
  readonly measurementToleranceC: number;
  readonly stableBoilingHoldSeconds: number;
}

export const DEFAULT_BAROMETRIC_CONFIG: BarometricSystemConfig = {
  atmosphericPressureKpa: 93.65,
  minPressureKpa: 50,
  maxPressureKpa: 110,

  initialReservoirMl: 3000,
  maxTubeCapacityMl: 500,
  initialTubeWaterMl: 250,
  refillBatchMl: 100,
  lowWaterThresholdMl: 80,

  ambientWaterTempC: 25,
  heatTransferEfficiency: 0.78,
  furnaceGainPerDegreeC: 0.0082,
  ambientLossPerDegreeC: 0.025,
  emptyCoolingPerDegreeC: 0.042,
  latentEvapMlPerHeatUnit: 0.95,
  minEffectiveFurnaceExcessC: 40,

  nearBoilingMarginC: 4.5,
  boilingToleranceC: 1.0,
  measurementToleranceC: 1.0,
  stableBoilingHoldSeconds: 15,
};

export function getTubeStateLabel(state: TubeOperatingState): string {
  switch (state) {
    case 'cold':
      return 'Cold';
    case 'heating':
      return 'Heating';
    case 'near_boiling':
      return 'Near Boiling';
    case 'boiling':
      return 'Boiling';
    case 'cooling':
      return 'Cooling';
    case 'low_water':
      return 'Low Water';
    case 'empty':
      return 'Empty · Isolated';
  }
}

export function isValidTubeId(value: unknown): value is TubeId {
  return value === 'tube-left' || value === 'tube-center' || value === 'tube-right';
}
