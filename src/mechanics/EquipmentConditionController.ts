import { clamp } from '../utils/math';
import { MechanicalFailureCode } from './TransmissionSystem';

export type EquipmentConditionState =
  | 'Normal'
  | 'Under Load'
  | 'High Stress'
  | 'Critical'
  | 'Jammed';

export interface EquipmentConditionSnapshot {
  readonly condition: EquipmentConditionState;
  readonly isBelowCritical: boolean;
  readonly isJammed: boolean;
  readonly stressPct: number;
  readonly criticalHoldSeconds: number;
  readonly recoverableJamActive: boolean;
  readonly jamCause: string | null;
  readonly diagnosticSummary: string;
}

/**
 * Evaluates Level 2 equipment condition states and recoverable jam trips.
 * Prevents permanent equipment destruction so players can always recover via
 * Stop Transmission -> fix arrangement / maintain -> Clear Jam.
 */
export class EquipmentConditionController {
  private recoverableJamActive = false;
  private jamCause: string | null = null;
  private criticalHoldSeconds = 0;

  public isRecoverableJamActive(): boolean {
    return this.recoverableJamActive;
  }

  public getJamCause(): string | null {
    return this.jamCause;
  }

  public clearRecoverableJam(hasTopologyJam: boolean): {
    cleared: boolean;
    reason: string;
  } {
    if (hasTopologyJam) {
      return {
        cleared: false,
        reason:
          'Overlapping gears or closed-loop mesh conflict still installed — remove or replace the conflicting gear first.',
      };
    }
    if (!this.recoverableJamActive) {
      return {
        cleared: false,
        reason: 'No mechanical jam lock is active.',
      };
    }
    this.recoverableJamActive = false;
    this.jamCause = null;
    this.criticalHoldSeconds = 0;
    return {
      cleared: true,
      reason: 'Recoverable jam cleared — transmission bearings freed and ready for restart.',
    };
  }

  public step(params: {
    dt: number;
    enabled: boolean;
    stressPct: number;
    driveRunning: boolean;
    failureCode: MechanicalFailureCode;
    failureMessage: string | null;
  }): {
    jamJustTriggered: boolean;
    enteredCritical: boolean;
    snapshot: EquipmentConditionSnapshot;
  } {
    const safeDt = Math.max(0, params.dt);

    if (!params.enabled) {
      this.recoverableJamActive = false;
      this.jamCause = null;
      this.criticalHoldSeconds = 0;
      return {
        jamJustTriggered: false,
        enteredCritical: false,
        snapshot: {
          condition: 'Normal',
          isBelowCritical: true,
          isJammed: false,
          stressPct: 0,
          criticalHoldSeconds: 0,
          recoverableJamActive: false,
          jamCause: null,
          diagnosticSummary: 'Mechanical assembly operating nominally.',
        },
      };
    }

    const topologyJam =
      params.failureCode === 'gear_jam' || params.failureCode === 'gear_overlap';
    let jamJustTriggered = false;
    let enteredCritical = false;

    const prevWasCritical = this.criticalHoldSeconds > 0 && !this.recoverableJamActive;

    if (topologyJam) {
      if (!this.recoverableJamActive) {
        jamJustTriggered = true;
      }
      this.recoverableJamActive = true;
      this.jamCause =
        params.failureMessage ??
        'Gear teeth binding from overlap or conflicting rotation constraint.';
    } else if (!this.recoverableJamActive && params.driveRunning) {
      if (params.stressPct >= 95) {
        this.recoverableJamActive = true;
        this.jamCause =
          'Bearing seizure from severe mechanical stress — stop transmission, reduce load/speed or lubricate, and Clear Jam.';
        jamJustTriggered = true;
      } else if (params.stressPct >= 75) {
        if (!prevWasCritical) {
          enteredCritical = true;
        }
        this.criticalHoldSeconds = clamp(this.criticalHoldSeconds + safeDt, 0, 12);
        if (this.criticalHoldSeconds >= 8) {
          this.recoverableJamActive = true;
          this.jamCause =
            'Sustained Critical stress caused a protective shaft jam — stop drive, inspect & Clear Jam.';
          jamJustTriggered = true;
        }
      } else {
        this.criticalHoldSeconds = Math.max(0, this.criticalHoldSeconds - safeDt * 1.5);
      }
    } else if (!params.driveRunning) {
      this.criticalHoldSeconds = Math.max(0, this.criticalHoldSeconds - safeDt * 2);
    }

    const snapshot = this.getSnapshot(params.stressPct, topologyJam);
    return {
      jamJustTriggered,
      enteredCritical,
      snapshot,
    };
  }

  public getSnapshot(stressPct: number, topologyJam = false): EquipmentConditionSnapshot {
    const isJammed = this.recoverableJamActive || topologyJam;
    let condition: EquipmentConditionState;
    if (isJammed) {
      condition = 'Jammed';
    } else if (stressPct >= 75) {
      condition = 'Critical';
    } else if (stressPct >= 50) {
      condition = 'High Stress';
    } else if (stressPct >= 22) {
      condition = 'Under Load';
    } else {
      condition = 'Normal';
    }

    const diagnosticSummary =
      condition === 'Jammed'
        ? this.jamCause ??
          'Transmission jammed — stop drive, correct invalid gear placement, and Clear Jam.'
        : condition === 'Critical'
          ? 'Critical stress! Stop transmission or reduce wind exposure & apply lubricant to prevent seizure.'
          : condition === 'High Stress'
            ? 'Elevated bearing stress from cold start or alpine gusts — apply lubricant or raise Wind Shield.'
            : condition === 'Under Load'
              ? 'Transmission under steady bellows load within safe mechanical margin.'
              : 'Shafts and gears running cool with nominal bearing clearance.';

    return {
      condition,
      isBelowCritical: condition !== 'Critical' && condition !== 'Jammed',
      isJammed,
      stressPct: Math.round(stressPct * 10) / 10,
      criticalHoldSeconds: Math.round(this.criticalHoldSeconds * 10) / 10,
      recoverableJamActive: this.recoverableJamActive,
      jamCause: this.jamCause,
      diagnosticSummary,
    };
  }

  public reset(): void {
    this.recoverableJamActive = false;
    this.jamCause = null;
    this.criticalHoldSeconds = 0;
  }

  public restore(params: {
    recoverableJamActive?: boolean;
    jamCause?: string | null;
    criticalHoldSeconds?: number;
  }): void {
    this.recoverableJamActive = Boolean(params.recoverableJamActive);
    this.jamCause =
      this.recoverableJamActive && typeof params.jamCause === 'string'
        ? params.jamCause
        : null;
    this.criticalHoldSeconds =
      typeof params.criticalHoldSeconds === 'number' &&
      Number.isFinite(params.criticalHoldSeconds)
        ? clamp(params.criticalHoldSeconds, 0, 12)
        : 0;
  }
}
