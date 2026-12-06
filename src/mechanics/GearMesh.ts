export type GearMeshStatus = 'meshed' | 'gap' | 'overlap' | 'coaxial';

export interface GearMesh {
  readonly id: string;
  readonly fromSlotId: string;
  readonly toSlotId: string;
  readonly fromTeeth: number;
  readonly toTeeth: number;
  readonly centerDistancePx: number;
  readonly requiredDistancePx: number;
  readonly clearancePx: number; // positive = gap, negative = overlap, ~0 = meshed
  readonly ratio: number; // driven / driver
  readonly efficiency: number;
  readonly status: GearMeshStatus;
  readonly activeInPowerPath: boolean;
}
