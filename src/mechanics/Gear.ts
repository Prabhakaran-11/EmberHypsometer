import {
  GEAR_SPECS,
  GearSpec,
  GearType,
  PITCH_MODULE_PX,
  RotationDirection,
} from './MechanicalConfiguration';

export interface GearInstance {
  readonly id: string;
  readonly type: GearType;
  readonly name: string;
  readonly shortLabel: string;
  readonly teeth: number;
  readonly pitchRadiusPx: number;
  readonly outerRadiusPx: number;
  readonly relativeInertia: number;
  readonly recommendedRole: string;
  readonly description: string;
  readonly rimColor: string;
  readonly spokeColor: string;
}

export interface GearRuntimeState {
  readonly slotId: string;
  readonly gear: GearInstance;
  readonly angularVelocityRpm: number; // Signed: + CW, - CCW
  readonly direction: RotationDirection;
  readonly torqueUnits: number;
  readonly angleRad: number;
  readonly connectedToInput: boolean;
}

export function createGearInstance(id: string, type: GearType): GearInstance {
  const spec: GearSpec = GEAR_SPECS[type];
  return {
    id,
    type,
    name: spec.name,
    shortLabel: spec.shortLabel,
    teeth: spec.teeth,
    pitchRadiusPx: spec.pitchRadiusPx,
    outerRadiusPx: spec.outerRadiusPx,
    relativeInertia: spec.relativeInertia,
    recommendedRole: spec.recommendedRole,
    description: spec.description,
    rimColor: spec.rimColor,
    spokeColor: spec.spokeColor,
  };
}

export function computePitchRadius(teeth: number, modulePx = PITCH_MODULE_PX): number {
  if (!Number.isFinite(teeth) || teeth <= 0 || !Number.isFinite(modulePx) || modulePx <= 0) {
    return 0;
  }
  return (teeth * modulePx) / 2;
}

/**
 * Computes simplified gameplay power index (angular speed * torque).
 * Used to verify energy conservation: output power <= input power.
 */
export function computeSimulatedPowerIndex(rpmMagnitude: number, torqueUnits: number): number {
  if (!Number.isFinite(rpmMagnitude) || !Number.isFinite(torqueUnits)) {
    return 0;
  }
  const radPerSec = (Math.abs(rpmMagnitude) * Math.PI * 2) / 60;
  return radPerSec * Math.max(0, torqueUnits);
}

export function getDirectionFromSignedRpm(rpm: number): RotationDirection {
  if (!Number.isFinite(rpm) || Math.abs(rpm) < 0.001) return 'none';
  return rpm > 0 ? 'cw' : 'ccw';
}

export function formatDirectionLabel(dir: RotationDirection): string {
  if (dir === 'cw') return 'CW';
  if (dir === 'ccw') return 'CCW';
  return 'Idle';
}
