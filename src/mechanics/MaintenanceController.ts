import { clamp } from '../utils/math';
import {
  EquipmentConditionController,
  EquipmentConditionSnapshot,
} from './EquipmentConditionController';
import { INITIAL_LUBRICANT_CHARGES } from './MechanicalConfiguration';
import { MechanicalStressModel } from './MechanicalStressModel';
import { TransmissionSystem } from './TransmissionSystem';

export interface MaintenanceSnapshot {
  readonly lubricantRemaining: number;
  readonly lubricantCapacity: number;
  readonly applicationsUsed: number;
  readonly lubricationQualityPct: number; // 0..100
  readonly frictionReductionRatio: number; // 0..0.50
  readonly conditionInspected: boolean;
  readonly jamsClearedCount: number;
  readonly canApplyLubricant: boolean;
  readonly applyLubricantDisabledReason: string | null;
  readonly canClearJam: boolean;
  readonly clearJamDisabledReason: string | null;
}

export interface MaintenanceActionResult {
  readonly ok: boolean;
  readonly message: string;
}

/**
 * Discrete equipment lubrication & jam-clearing maintenance system.
 * Uses bounded discrete lubricant charges (never consumed continuously,
 * never negative) and preserves recoverability even at 0 remaining charges.
 */
export class MaintenanceController {
  public readonly capacity: number = INITIAL_LUBRICANT_CHARGES;

  private lubricantRemaining: number = INITIAL_LUBRICANT_CHARGES;
  private applicationsUsed = 0;
  private lubricationQuality = 0; // 0..1
  private conditionInspected = false;
  private jamsClearedCount = 0;

  public getFrictionReductionRatio(): number {
    // Up to 50% friction/cold-start reduction at full lubrication
    return clamp(this.lubricationQuality * 0.5, 0, 0.5);
  }

  public isConditionInspected(): boolean {
    return this.conditionInspected;
  }

  public getLubricantRemaining(): number {
    return this.lubricantRemaining;
  }

  public getApplicationsUsed(): number {
    return this.applicationsUsed;
  }

  public inspectCondition(
    conditionSnap: EquipmentConditionSnapshot,
    stressPct: number,
  ): MaintenanceActionResult {
    this.conditionInspected = true;
    return {
      ok: true,
      message: `Inspection: ${conditionSnap.condition} (${Math.round(stressPct)}% stress, ${Math.round(this.lubricationQuality * 100)}% lubricated). ${conditionSnap.diagnosticSummary}`,
    };
  }

  public applyLubricant(stressModel: MechanicalStressModel): MaintenanceActionResult {
    this.conditionInspected = true;
    if (this.lubricantRemaining <= 0) {
      this.lubricantRemaining = 0;
      return {
        ok: false,
        message:
          'No lubricant charges remaining (0/5) — stop transmission briefly to cool bearings cleanly.',
      };
    }

    this.lubricantRemaining = Math.max(0, this.lubricantRemaining - 1);
    this.applicationsUsed += 1;
    this.lubricationQuality = clamp(this.lubricationQuality + 0.55, 0, 1);
    stressModel.applyLubricationRelief(22);

    return {
      ok: true,
      message: `Lubricant applied (${this.lubricantRemaining}/${this.capacity} left) — cold friction reduced and bearing stress eased.`,
    };
  }

  public clearJam(
    transmission: TransmissionSystem,
    conditionController: EquipmentConditionController,
    stressModel: MechanicalStressModel,
  ): MaintenanceActionResult {
    this.conditionInspected = true;
    if (transmission.drive.isDriveRunning()) {
      return {
        ok: false,
        message: 'Stop Transmission before attempting to clear a mechanical jam.',
      };
    }

    const ev = transmission.getEvaluation();
    const hasTopologyJam = ev.hasAnyOverlap || ev.hasContradictoryConstraint;
    const wasLocked =
      conditionController.isRecoverableJamActive() || transmission.isConditionJammedLock();

    if (hasTopologyJam) {
      return {
        ok: false,
        message:
          transmission.getFailureMessage() ??
          'Resolve overlapping gears or conflicting mesh loop before clearing the jam.',
      };
    }

    if (!wasLocked) {
      return {
        ok: false,
        message: 'No mechanical jam is present — transmission shaft rotates freely.',
      };
    }

    conditionController.clearRecoverableJam(false);
    transmission.setConditionJammedLock(false);
    stressModel.applyLubricationRelief(18);
    this.jamsClearedCount += 1;

    return {
      ok: true,
      message:
        'Mechanical jam cleared — shafts realigned and safe operating margin restored.',
    };
  }

  public step(dt: number, driveRunning: boolean): void {
    const safeDt = Math.max(0, dt);
    if (driveRunning && safeDt > 0 && this.lubricationQuality > 0) {
      // Very slow oil film wear during active spinning (~180s to decay from 100% -> 0%)
      this.lubricationQuality = Math.max(0, this.lubricationQuality - safeDt / 180);
    }
  }

  public getSnapshot(
    transmission: TransmissionSystem,
    conditionSnap: EquipmentConditionSnapshot,
  ): MaintenanceSnapshot {
    const driveRunning = transmission.drive.isDriveRunning();
    const canApplyLubricant = this.lubricantRemaining > 0;
    const applyLubricantDisabledReason =
      this.lubricantRemaining <= 0 ? 'All 5 lubricant charges used.' : null;

    const canClearJam = conditionSnap.isJammed && !driveRunning;
    let clearJamDisabledReason: string | null = null;
    if (!conditionSnap.isJammed) {
      clearJamDisabledReason = 'No jam active.';
    } else if (driveRunning) {
      clearJamDisabledReason = 'Stop Transmission first to clear jam safely.';
    }

    return {
      lubricantRemaining: this.lubricantRemaining,
      lubricantCapacity: this.capacity,
      applicationsUsed: this.applicationsUsed,
      lubricationQualityPct: Math.round(this.lubricationQuality * 100),
      frictionReductionRatio: Math.round(this.getFrictionReductionRatio() * 1000) / 1000,
      conditionInspected: this.conditionInspected,
      jamsClearedCount: this.jamsClearedCount,
      canApplyLubricant,
      applyLubricantDisabledReason,
      canClearJam,
      clearJamDisabledReason,
    };
  }

  public reset(): void {
    this.lubricantRemaining = this.capacity;
    this.applicationsUsed = 0;
    this.lubricationQuality = 0;
    this.conditionInspected = false;
    this.jamsClearedCount = 0;
  }

  public restore(params: {
    lubricantRemaining?: number;
    applicationsUsed?: number;
    lubricationQualityPct?: number;
    conditionInspected?: boolean;
    jamsClearedCount?: number;
  }): void {
    const rem =
      typeof params.lubricantRemaining === 'number' &&
      Number.isFinite(params.lubricantRemaining)
        ? clamp(Math.floor(params.lubricantRemaining), 0, this.capacity)
        : this.capacity;
    const used =
      typeof params.applicationsUsed === 'number' && Number.isFinite(params.applicationsUsed)
        ? clamp(Math.floor(params.applicationsUsed), 0, this.capacity)
        : Math.max(0, this.capacity - rem);

    // Enforce conservation: used + remaining === capacity
    this.lubricantRemaining = clamp(this.capacity - used, 0, this.capacity);
    this.applicationsUsed = this.capacity - this.lubricantRemaining;
    this.lubricationQuality =
      typeof params.lubricationQualityPct === 'number' &&
      Number.isFinite(params.lubricationQualityPct)
        ? clamp(params.lubricationQualityPct / 100, 0, 1)
        : 0;
    this.conditionInspected = Boolean(params.conditionInspected);
    this.jamsClearedCount =
      typeof params.jamsClearedCount === 'number' && Number.isFinite(params.jamsClearedCount)
        ? Math.max(0, Math.floor(params.jamsClearedCount))
        : 0;
  }
}
