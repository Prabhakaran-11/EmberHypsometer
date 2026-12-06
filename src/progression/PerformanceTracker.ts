import { clamp } from '../utils/math';
import { PerformanceMetrics } from './LevelResult';

export interface PersistedPerformanceStats {
  readonly activeDurationSeconds: number | null;
  readonly totalCharcoalCollected: number | null;
  readonly totalCharcoalConsumed: number | null;
  readonly totalWaterConsumedMl: number | null;
  readonly furnaceOverheatEvents: number | null;
  readonly gearFailureEvents: number | null;
  readonly invalidMeasurementAttempts: number | null;
  readonly calibrationAttempts: number | null;
  readonly migratedPartialStats: boolean;
}

export interface LivePerformanceContext {
  readonly remainingCharcoal: number;
  readonly remainingWaterMl: number;
  readonly elevationErrorM: number | null;
  readonly hintsUsed: number;
  readonly completedObjectivesCount: number;
  readonly totalObjectivesCount: number;
}

export class PerformanceTracker {
  private activeDurationSeconds: number | null = 0;
  private totalCharcoalCollected: number | null = 0;
  private totalCharcoalConsumed: number | null = 0;
  private totalWaterConsumedMl: number | null = 0;
  private furnaceOverheatEvents: number | null = 0;
  private gearFailureEvents: number | null = 0;
  private invalidMeasurementAttempts: number | null = 0;
  private calibrationAttempts: number | null = 0;
  private migratedPartialStats = false;

  public addActiveTime(dtSeconds: number): void {
    if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) {
      return;
    }
    if (this.activeDurationSeconds === null) {
      return;
    }
    this.activeDurationSeconds = clamp(
      this.activeDurationSeconds + dtSeconds,
      0,
      365 * 24 * 3600,
    );
  }

  public recordCharcoalCollected(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0 || this.totalCharcoalCollected === null) {
      return;
    }
    this.totalCharcoalCollected = clamp(this.totalCharcoalCollected + amount, 0, 10000);
  }

  public recordCharcoalConsumed(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0 || this.totalCharcoalConsumed === null) {
      return;
    }
    this.totalCharcoalConsumed = clamp(this.totalCharcoalConsumed + amount, 0, 10000);
  }

  public recordWaterConsumed(ml: number): void {
    if (!Number.isFinite(ml) || ml <= 0 || this.totalWaterConsumedMl === null) {
      return;
    }
    this.totalWaterConsumedMl = clamp(this.totalWaterConsumedMl + ml, 0, 100000);
  }

  public recordOverheatEvent(): void {
    if (this.furnaceOverheatEvents === null) {
      return;
    }
    this.furnaceOverheatEvents = clamp(this.furnaceOverheatEvents + 1, 0, 1000);
  }

  public recordGearFailureEvent(): void {
    if (this.gearFailureEvents === null) {
      return;
    }
    this.gearFailureEvents = clamp(this.gearFailureEvents + 1, 0, 1000);
  }

  public recordInvalidMeasurementAttempt(): void {
    if (this.invalidMeasurementAttempts === null) {
      return;
    }
    this.invalidMeasurementAttempts = clamp(this.invalidMeasurementAttempts + 1, 0, 1000);
  }

  public recordCalibrationAttempt(): void {
    if (this.calibrationAttempts === null) {
      return;
    }
    this.calibrationAttempts = clamp(this.calibrationAttempts + 1, 0, 1000);
  }

  public getActiveDurationSeconds(): number | null {
    return this.activeDurationSeconds !== null
      ? Math.round(this.activeDurationSeconds * 10) / 10
      : null;
  }

  public buildMetrics(context: LivePerformanceContext): PerformanceMetrics {
    return {
      activeDurationSeconds:
        this.activeDurationSeconds !== null
          ? Math.round(this.activeDurationSeconds * 10) / 10
          : null,
      totalCharcoalCollected:
        this.totalCharcoalCollected !== null
          ? Math.round(this.totalCharcoalCollected * 10) / 10
          : null,
      totalCharcoalConsumed:
        this.totalCharcoalConsumed !== null
          ? Math.round(this.totalCharcoalConsumed * 10) / 10
          : null,
      remainingCharcoal: Math.max(0, Math.round(context.remainingCharcoal * 10) / 10),
      totalWaterConsumedMl:
        this.totalWaterConsumedMl !== null
          ? Math.round(this.totalWaterConsumedMl * 10) / 10
          : null,
      remainingWaterMl: Math.max(0, Math.round(context.remainingWaterMl * 10) / 10),
      furnaceOverheatEvents: this.furnaceOverheatEvents,
      gearFailureEvents: this.gearFailureEvents,
      invalidMeasurementAttempts: this.invalidMeasurementAttempts,
      calibrationAttempts: this.calibrationAttempts,
      elevationErrorM:
        context.elevationErrorM !== null && Number.isFinite(context.elevationErrorM)
          ? Math.round(Math.abs(context.elevationErrorM) * 100) / 100
          : null,
      hintsUsed: Math.max(0, Math.floor(context.hintsUsed)),
      completedObjectivesCount: Math.max(0, Math.floor(context.completedObjectivesCount)),
      totalObjectivesCount: Math.max(1, Math.floor(context.totalObjectivesCount)),
      migratedPartialStats: this.migratedPartialStats,
    };
  }

  public serialize(): PersistedPerformanceStats {
    return {
      activeDurationSeconds:
        this.activeDurationSeconds !== null
          ? Math.round(this.activeDurationSeconds * 100) / 100
          : null,
      totalCharcoalCollected:
        this.totalCharcoalCollected !== null
          ? Math.round(this.totalCharcoalCollected * 100) / 100
          : null,
      totalCharcoalConsumed:
        this.totalCharcoalConsumed !== null
          ? Math.round(this.totalCharcoalConsumed * 100) / 100
          : null,
      totalWaterConsumedMl:
        this.totalWaterConsumedMl !== null
          ? Math.round(this.totalWaterConsumedMl * 100) / 100
          : null,
      furnaceOverheatEvents: this.furnaceOverheatEvents,
      gearFailureEvents: this.gearFailureEvents,
      invalidMeasurementAttempts: this.invalidMeasurementAttempts,
      calibrationAttempts: this.calibrationAttempts,
      migratedPartialStats: this.migratedPartialStats,
    };
  }

  public markMigratedFromLegacySave(derivedWaterEvaporatedMl: number | null): void {
    this.activeDurationSeconds = null;
    this.totalCharcoalCollected = null;
    this.totalCharcoalConsumed = null;
    this.totalWaterConsumedMl =
      typeof derivedWaterEvaporatedMl === 'number' && Number.isFinite(derivedWaterEvaporatedMl)
        ? clamp(derivedWaterEvaporatedMl, 0, 100000)
        : null;
    this.furnaceOverheatEvents = null;
    this.gearFailureEvents = null;
    this.invalidMeasurementAttempts = null;
    this.calibrationAttempts = null;
    this.migratedPartialStats = true;
  }

  public restore(saved: PersistedPerformanceStats | undefined): void {
    if (!saved) {
      this.reset();
      return;
    }
    const cleanNumOrNull = (val: unknown, max: number): number | null =>
      typeof val === 'number' && Number.isFinite(val) ? clamp(val, 0, max) : null;
    const cleanIntOrNull = (val: unknown, max: number): number | null =>
      typeof val === 'number' && Number.isFinite(val) ? clamp(Math.floor(val), 0, max) : null;

    this.activeDurationSeconds = cleanNumOrNull(saved.activeDurationSeconds, 365 * 24 * 3600);
    this.totalCharcoalCollected = cleanNumOrNull(saved.totalCharcoalCollected, 10000);
    this.totalCharcoalConsumed = cleanNumOrNull(saved.totalCharcoalConsumed, 10000);
    this.totalWaterConsumedMl = cleanNumOrNull(saved.totalWaterConsumedMl, 100000);
    this.furnaceOverheatEvents = cleanIntOrNull(saved.furnaceOverheatEvents, 1000);
    this.gearFailureEvents = cleanIntOrNull(saved.gearFailureEvents, 1000);
    this.invalidMeasurementAttempts = cleanIntOrNull(saved.invalidMeasurementAttempts, 1000);
    this.calibrationAttempts = cleanIntOrNull(saved.calibrationAttempts, 1000);
    this.migratedPartialStats = Boolean(saved.migratedPartialStats);
  }

  public reset(): void {
    this.activeDurationSeconds = 0;
    this.totalCharcoalCollected = 0;
    this.totalCharcoalConsumed = 0;
    this.totalWaterConsumedMl = 0;
    this.furnaceOverheatEvents = 0;
    this.gearFailureEvents = 0;
    this.invalidMeasurementAttempts = 0;
    this.calibrationAttempts = 0;
    this.migratedPartialStats = false;
  }
}
