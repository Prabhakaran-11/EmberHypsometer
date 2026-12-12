import { clamp } from '../utils/math';
import { CalibrationModel } from './CalibrationModel';
import {
  DEFAULT_HYPSOMETER_CONFIG,
  HypsometerConfig,
  HypsometerProbeSource,
  ReferenceStandardId,
} from './HypsometerConfiguration';
import {
  CalibrationVerificationStatus,
  ReferenceVerificationRecord,
} from './HypsometerState';
import { ReferenceStandardRegistry } from './ReferenceStandard';

export interface ScrewAdjustmentResult {
  readonly changed: boolean;
  readonly invalidatedRefIds: ReferenceStandardId[];
  readonly calibrationWasConfirmed: boolean;
}

export interface ReferenceVerifyOutcome {
  readonly ok: boolean;
  readonly reason: string | null;
  readonly record: ReferenceVerificationRecord;
}

export interface CalibrationConfirmOutcome {
  readonly ok: boolean;
  readonly reason: string | null;
}

/**
 * Owns the player-adjustable calibration screws (zero-point offset & scale factor),
 * independent verification of Reference A (0°C) and Reference B (100°C),
 * automatic invalidation if a screw change breaks an earlier reference,
 * and final two-point calibration confirmation.
 */
export class CalibrationController {
  private readonly config: HypsometerConfig;
  private readonly model: CalibrationModel;
  public readonly references: ReferenceStandardRegistry;

  private estimatedOffsetC: number;
  private estimatedScaleFactor: number;
  private calibrationConfirmed = false;

  constructor(
    model: CalibrationModel,
    config: HypsometerConfig = DEFAULT_HYPSOMETER_CONFIG,
  ) {
    this.config = config;
    this.model = model;
    this.references = new ReferenceStandardRegistry();
    this.estimatedOffsetC = config.initialEstimatedOffsetC;
    this.estimatedScaleFactor = config.initialEstimatedScaleFactor;
  }

  public getEstimatedOffsetC(): number {
    return this.estimatedOffsetC;
  }

  public getEstimatedScaleFactor(): number {
    return this.estimatedScaleFactor;
  }

  public isCalibrationConfirmed(): boolean {
    return this.calibrationConfirmed && this.references.areBothVerified();
  }

  public getCalibrationStatus(): CalibrationVerificationStatus {
    const records = this.references.getAllRecords();
    const anyInvalidated = records.some((r) => r.invalidated);
    if (anyInvalidated) {
      return 'invalidated';
    }
    const verifiedCount = records.filter((r) => r.verified).length;
    if (verifiedCount === 2) {
      return 'verified';
    }
    if (verifiedCount === 1) {
      return 'partial';
    }
    return 'unverified';
  }

  public canConfirmCalibration(): { ok: boolean; reason: string | null } {
    if (this.calibrationConfirmed && this.references.areBothVerified()) {
      return { ok: false, reason: 'Two-point calibration is already confirmed.' };
    }
    const refA = this.references.isVerified('ref-a');
    const refB = this.references.isVerified('ref-b');
    if (!refA && !refB) {
      return {
        ok: false,
        reason: 'Verify both Reference A (0.0°C) and Reference B (100.0°C) before confirming.',
      };
    }
    if (!refA) {
      return {
        ok: false,
        reason: 'Two-point calibration requires Reference A (0.0°C) to be verified as well.',
      };
    }
    if (!refB) {
      return {
        ok: false,
        reason: 'Two-point calibration requires Reference B (100.0°C) to be verified as well.',
      };
    }
    return { ok: true, reason: null };
  }

  private evaluateInvalidations(): {
    invalidatedRefIds: ReferenceStandardId[];
    calibrationWasConfirmed: boolean;
  } {
    const invalidatedRefIds: ReferenceStandardId[] = [];
    const checkIds: ReferenceStandardId[] = ['ref-a', 'ref-b'];
    for (const id of checkIds) {
      if (!this.references.isVerified(id)) {
        continue;
      }
      const spec = this.references.getSpec(id);
      const expected = this.model.computeExpectedCorrectedTemp(
        spec.certifiedTempC,
        this.estimatedOffsetC,
        this.estimatedScaleFactor,
      );
      if (!this.model.isWithinTolerance(expected, spec.certifiedTempC)) {
        const wasVerified = this.references.invalidate(id);
        if (wasVerified) {
          invalidatedRefIds.push(id);
        }
      }
    }

    const calibrationWasConfirmed = this.calibrationConfirmed;
    if (invalidatedRefIds.length > 0 && this.calibrationConfirmed) {
      this.calibrationConfirmed = false;
    }

    return { invalidatedRefIds, calibrationWasConfirmed };
  }

  public adjustZeroPoint(nextOffsetC: number): ScrewAdjustmentResult {
    const clean =
      Math.round(
        clamp(
          Number.isFinite(nextOffsetC) ? nextOffsetC : this.estimatedOffsetC,
          this.config.minEstimatedOffsetC,
          this.config.maxEstimatedOffsetC,
        ) * 100,
      ) / 100;

    if (Math.abs(clean - this.estimatedOffsetC) < 1e-6) {
      return {
        changed: false,
        invalidatedRefIds: [],
        calibrationWasConfirmed: false,
      };
    }

    this.estimatedOffsetC = clean;
    const { invalidatedRefIds, calibrationWasConfirmed } = this.evaluateInvalidations();
    return {
      changed: true,
      invalidatedRefIds,
      calibrationWasConfirmed,
    };
  }

  public adjustScaleFactor(nextScaleFactor: number): ScrewAdjustmentResult {
    const clean =
      Math.round(
        clamp(
          Number.isFinite(nextScaleFactor) ? nextScaleFactor : this.estimatedScaleFactor,
          this.config.minEstimatedScaleFactor,
          this.config.maxEstimatedScaleFactor,
        ) * 1000,
      ) / 1000;

    if (Math.abs(clean - this.estimatedScaleFactor) < 1e-6) {
      return {
        changed: false,
        invalidatedRefIds: [],
        calibrationWasConfirmed: false,
      };
    }

    this.estimatedScaleFactor = clean;
    const { invalidatedRefIds, calibrationWasConfirmed } = this.evaluateInvalidations();
    return {
      changed: true,
      invalidatedRefIds,
      calibrationWasConfirmed,
    };
  }

  public verifyReference(params: {
    id: ReferenceStandardId;
    activeSource: HypsometerProbeSource;
    isResponseSettled: boolean;
    correctedReadingC: number;
    isThermallyStabilized?: boolean;
  }): ReferenceVerifyOutcome {
    const {
      id,
      activeSource,
      isResponseSettled,
      correctedReadingC,
      isThermallyStabilized = true,
    } = params;
    const spec = this.references.getSpec(id);

    if (!isThermallyStabilized) {
      return {
        ok: false,
        reason: 'Activate Thermal Stabilization first to clear cold-start sensor drift before verifying calibration standards.',
        record: this.references.getRecord(id),
      };
    }

    if (activeSource !== id) {
      return {
        ok: false,
        reason: `Connect probe to ${spec.shortLabel} first before verifying.`,
        record: this.references.getRecord(id),
      };
    }

    if (!isResponseSettled) {
      return {
        ok: false,
        reason: `Wait for the ${this.config.responseTimeSeconds.toFixed(1)}s instrument thermal lag to settle on ${spec.shortLabel}.`,
        record: this.references.getRecord(id),
      };
    }

    const errorC = this.model.computeErrorC(correctedReadingC, spec.certifiedTempC);
    if (!this.model.isWithinTolerance(correctedReadingC, spec.certifiedTempC)) {
      return {
        ok: false,
        reason: `${spec.shortLabel} reading ${correctedReadingC.toFixed(1)}°C is outside ±${this.config.acceptableCalibrationErrorC.toFixed(2)}°C tolerance (error ${errorC >= 0 ? '+' : ''}${errorC.toFixed(2)}°C).`,
        record: this.references.getRecord(id),
      };
    }

    this.references.markVerified(
      id,
      correctedReadingC,
      errorC,
      this.estimatedOffsetC,
      this.estimatedScaleFactor,
    );

    return {
      ok: true,
      reason: null,
      record: this.references.getRecord(id),
    };
  }

  public confirmCalibration(isThermallyStabilized = true): CalibrationConfirmOutcome {
    if (!isThermallyStabilized) {
      return {
        ok: false,
        reason: 'Instrument must finish cold-start thermal stabilization before confirming calibration.',
      };
    }

    const check = this.canConfirmCalibration();
    if (!check.ok) {
      return check;
    }

    // Double-check both theoretical expected corrected values are within tolerance
    const inv = this.evaluateInvalidations();
    if (inv.invalidatedRefIds.length > 0) {
      return {
        ok: false,
        reason: `Calibration screw adjustment drifted a verified standard outside ±${this.config.acceptableCalibrationErrorC.toFixed(2)}°C tolerance.`,
      };
    }

    this.calibrationConfirmed = true;
    return { ok: true, reason: null };
  }

  public restore(params: {
    estimatedOffsetC: number;
    estimatedScaleFactor: number;
    refAVerified: boolean;
    refBVerified: boolean;
    calibrationConfirmed: boolean;
  }): void {
    this.estimatedOffsetC =
      Math.round(
        clamp(
          Number.isFinite(params.estimatedOffsetC)
            ? params.estimatedOffsetC
            : this.config.initialEstimatedOffsetC,
          this.config.minEstimatedOffsetC,
          this.config.maxEstimatedOffsetC,
        ) * 100,
      ) / 100;

    this.estimatedScaleFactor =
      Math.round(
        clamp(
          Number.isFinite(params.estimatedScaleFactor)
            ? params.estimatedScaleFactor
            : this.config.initialEstimatedScaleFactor,
          this.config.minEstimatedScaleFactor,
          this.config.maxEstimatedScaleFactor,
        ) * 1000,
      ) / 1000;

    this.references.restoreState({
      refAVerified: Boolean(params.refAVerified),
      refBVerified: Boolean(params.refBVerified),
      estimatedOffsetC: this.estimatedOffsetC,
      estimatedScaleFactor: this.estimatedScaleFactor,
    });

    // Enforce two-point mathematical validity on restored state
    this.evaluateInvalidations();
    this.calibrationConfirmed =
      Boolean(params.calibrationConfirmed) && this.references.areBothVerified();
  }

  public reset(): void {
    this.estimatedOffsetC = this.config.initialEstimatedOffsetC;
    this.estimatedScaleFactor = this.config.initialEstimatedScaleFactor;
    this.calibrationConfirmed = false;
    this.references.reset();
  }
}
