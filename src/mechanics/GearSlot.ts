import { RotationDirection } from './MechanicalConfiguration';

export type GearSlotRole = 'input' | 'intermediate' | 'output';

export interface GearSlotState {
  readonly id: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly role: GearSlotRole;
  readonly shaftId: string;
  readonly x: number;
  readonly y: number;
  readonly isFixedShaft: boolean;
  readonly coaxialPartnerSlotId?: string;
  readonly plane: 'front' | 'rear';
  installedGearId: string | null;
  angularVelocityRpm: number;
  direction: RotationDirection;
  torqueUnits: number;
  angleRad: number;
  connectedToInput: boolean;
  hasOverlapError: boolean;
  hasJamError: boolean;
}
