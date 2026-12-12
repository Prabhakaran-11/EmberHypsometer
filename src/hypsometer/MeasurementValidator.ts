import { BAROMETRIC_TUBE_DESCRIPTORS, TubeId } from '../barometric/BarometricConfiguration';
import { BarometricTubeSnapshot } from '../barometric/BarometricTube';
import {
  DEFAULT_HYPSOMETER_CONFIG,
  HypsometerConfig,
  HypsometerProbeSource,
} from './HypsometerConfiguration';
import { RecordedHypsometerMeasurement } from './HypsometerState';

export interface StabilityEvaluation {
  readonly stabilityHoldSeconds: number;
  readonly isStableForMeasurement: boolean;
  readonly blockerReason: string | null;
}

export interface RecordMeasurementOutcome {
  readonly ok: boolean;
  readonly reason: string | null;
  readonly measurement: RecordedHypsometerMeasurement | null;
}

/**
 * Enforces scientific recording requirements on connected barometric tubes:
 * - Validated two-point calibration must be confirmed
 * - Probe must be settled (3.0s lag) on a boiling, non-empty tube (>= 50 mL)
 * - Tube must maintain stable boiling within ±0.3°C for 5.0 consecutive seconds
 * - Timer resets immediately if any condition breaks; duplicate recordings are blocked
 */
export class MeasurementValidator {
  private readonly config: HypsometerConfig;
  private stabilityHoldSeconds = 0;
  private readonly records = new Map<TubeId, RecordedHypsometerMeasurement>();

  constructor(config: HypsometerConfig = DEFAULT_HYPSOMETER_CONFIG) {
    this.config = config;
  }

  public getStabilityHoldSeconds(): number {
    return this.stabilityHoldSeconds;
  }

  public isStableForMeasurement(): boolean {
    return this.stabilityHoldSeconds >= this.config.requiredStabilitySeconds - 1e-4;
  }

  public resetStability(): void {
    this.stabilityHoldSeconds = 0;
  }

  public hasRecordedTube(tubeId: TubeId): boolean {
    return this.records.has(tubeId);
  }

  public getRecordedMeasurements(): RecordedHypsometerMeasurement[] {
    const ordered: RecordedHypsometerMeasurement[] = [];
    for (const desc of BAROMETRIC_TUBE_DESCRIPTORS) {
      const rec = this.records.get(desc.id);
      if (rec) {
        ordered.push(rec);
      }
    }
    return ordered;
  }

  public getRecordMap(): ReadonlyMap<TubeId, RecordedHypsometerMeasurement> {
    return this.records;
  }

  public getRecordedCount(): number {
    return this.records.size;
  }

  public evaluateBlocker(params: {
    calibrationConfirmed: boolean;
    activeSource: HypsometerProbeSource;
    activeTube: BarometricTubeSnapshot | null;
    isResponseSettled: boolean;
    correctedReadingC: number;
    hideReferenceValues?: boolean;
  }): string | null {
    const {
      calibrationConfirmed,
      activeSource,
      activeTube,
      isResponseSettled,
      correctedReadingC,
      hideReferenceValues = false,
    } = params;

    if (!calibrationConfirmed) {
      return 'Complete and confirm two-point calibration (Ref A & Ref B) first.';
    }

    if (!activeTube || activeSource === 'ref-a' || activeSource === 'ref-b') {
      return 'Connect the hypsometer probe to Barometric Tube A, B, or C to take a reading.';
    }

    if (activeTube.isEmpty || activeTube.waterMl < this.config.minTubeWaterMl) {
      return `${activeTube.name} needs at least ${this.config.minTubeWaterMl} mL of water (currently ${activeTube.waterMl.toFixed(0)} mL).`;
    }

    if (!activeTube.isBoiling || !activeTube.isStableBoiling) {
      return hideReferenceValues
        ? `${activeTube.name} (${activeTube.temperatureC.toFixed(1)}°C) has not reached steady local boiling equilibrium.`
        : `${activeTube.name} is not actively boiling (${activeTube.temperatureC.toFixed(1)}°C / ${activeTube.boilingPointC.toFixed(1)}°C).`;
    }

    if (!isResponseSettled) {
      return `Waiting for ${this.config.responseTimeSeconds.toFixed(1)}s instrument thermal response lag to settle on ${activeTube.name}.`;
    }

    const readingDiffFromTrue = Math.abs(correctedReadingC - activeTube.temperatureC);
    if (readingDiffFromTrue > this.config.acceptableCalibrationErrorC + 1e-6) {
      return `Corrected reading (${correctedReadingC.toFixed(1)}°C) differs from water equilibrium (${activeTube.temperatureC.toFixed(1)}°C) by more than ±${this.config.acceptableCalibrationErrorC.toFixed(1)}°C.`;
    }

    const diffFromBoiling = Math.abs(correctedReadingC - activeTube.boilingPointC);
    if (diffFromBoiling > 0.6) {
      return hideReferenceValues
        ? `Reading (${correctedReadingC.toFixed(1)}°C) has not converged near steady local boiling equilibrium.`
        : `Reading (${correctedReadingC.toFixed(1)}°C) has not converged near the ${activeTube.boilingPointC.toFixed(1)}°C boiling point.`;
    }

    return null;
  }

  public stepStabilityWithBlocker(dt: number, blockerReason: string | null): StabilityEvaluation {
    if (blockerReason !== null) {
      this.stabilityHoldSeconds = 0;
      return {
        stabilityHoldSeconds: 0,
        isStableForMeasurement: false,
        blockerReason,
      };
    }

    const safeDt = Math.max(0, dt);
    this.stabilityHoldSeconds = Math.min(
      this.config.requiredStabilitySeconds,
      this.stabilityHoldSeconds + safeDt,
    );

    return {
      stabilityHoldSeconds: this.stabilityHoldSeconds,
      isStableForMeasurement: this.isStableForMeasurement(),
      blockerReason: null,
    };
  }

  public stepStability(params: {
    dt: number;
    calibrationConfirmed: boolean;
    activeSource: HypsometerProbeSource;
    activeTube: BarometricTubeSnapshot | null;
    isResponseSettled: boolean;
    correctedReadingC: number;
    hideReferenceValues?: boolean;
  }): StabilityEvaluation {
    const blockerReason = this.evaluateBlocker(params);
    return this.stepStabilityWithBlocker(params.dt, blockerReason);
  }

  public canRecordActiveTube(params: {
    calibrationConfirmed: boolean;
    activeSource: HypsometerProbeSource;
    activeTube: BarometricTubeSnapshot | null;
    isResponseSettled: boolean;
    correctedReadingC: number;
    hideReferenceValues?: boolean;
    blockerOverride?: string | null;
    useBlockerOverride?: boolean;
  }): { ok: boolean; reason: string | null } {
    const blocker = params.useBlockerOverride
      ? (params.blockerOverride ?? null)
      : this.evaluateBlocker(params);
    if (blocker !== null) {
      return { ok: false, reason: blocker };
    }
    if (!params.activeTube) {
      return { ok: false, reason: 'No barometric tube selected.' };
    }
    if (this.records.has(params.activeTube.id)) {
      return {
        ok: false,
        reason: `${params.activeTube.name} is already recorded (${this.records.get(params.activeTube.id)?.correctedTempC.toFixed(1)}°C).`,
      };
    }
    if (!this.isStableForMeasurement()) {
      return {
        ok: false,
        reason: `Hold steady boiling for ${this.config.requiredStabilitySeconds.toFixed(0)}s (${this.stabilityHoldSeconds.toFixed(1)}/${this.config.requiredStabilitySeconds.toFixed(1)}s).`,
      };
    }
    return { ok: true, reason: null };
  }

  public recordTubeMeasurement(params: {
    calibrationConfirmed: boolean;
    activeSource: HypsometerProbeSource;
    activeTube: BarometricTubeSnapshot | null;
    isResponseSettled: boolean;
    correctedReadingC: number;
    rawReadingC: number;
    estimatedOffsetC: number;
    estimatedScaleFactor: number;
    recordedAtSeconds: number;
    hideReferenceValues?: boolean;
    blockerOverride?: string | null;
    useBlockerOverride?: boolean;
  }): RecordMeasurementOutcome {
    const check = this.canRecordActiveTube(params);
    if (!check.ok || !params.activeTube) {
      return {
        ok: false,
        reason: check.reason ?? 'Measurement conditions are not satisfied.',
        measurement: null,
      };
    }

    const entry: RecordedHypsometerMeasurement = {
      tubeId: params.activeTube.id,
      shortLabel: params.activeTube.shortLabel,
      tubeName: params.activeTube.name,
      correctedTempC: Math.round(params.correctedReadingC * 10) / 10,
      rawTempC: Math.round(params.rawReadingC * 10) / 10,
      stabilityDurationSeconds: Math.round(this.stabilityHoldSeconds * 10) / 10,
      recordedAtSeconds: Math.round(params.recordedAtSeconds * 10) / 10,
      estimatedOffsetC: params.estimatedOffsetC,
      estimatedScaleFactor: params.estimatedScaleFactor,
      waterMlAtRecord: Math.round(params.activeTube.waterMl * 10) / 10,
    };

    this.records.set(params.activeTube.id, entry);
    return {
      ok: true,
      reason: null,
      measurement: entry,
    };
  }

  public restore(entries: readonly RecordedHypsometerMeasurement[]): void {
    this.records.clear();
    this.stabilityHoldSeconds = 0;
    for (const entry of entries) {
      if (!entry || !entry.tubeId || this.records.has(entry.tubeId)) {
        continue;
      }
      if (!Number.isFinite(entry.correctedTempC) || !Number.isFinite(entry.rawTempC)) {
        continue;
      }
      this.records.set(entry.tubeId, {
        tubeId: entry.tubeId,
        shortLabel: entry.shortLabel,
        tubeName: entry.tubeName,
        correctedTempC: Math.round(entry.correctedTempC * 10) / 10,
        rawTempC: Math.round(entry.rawTempC * 10) / 10,
        stabilityDurationSeconds: Math.max(0, entry.stabilityDurationSeconds),
        recordedAtSeconds: Math.max(0, entry.recordedAtSeconds),
        estimatedOffsetC: entry.estimatedOffsetC,
        estimatedScaleFactor: entry.estimatedScaleFactor,
        waterMlAtRecord: Math.max(0, entry.waterMlAtRecord),
      });
    }
  }

  public reset(): void {
    this.stabilityHoldSeconds = 0;
    this.records.clear();
  }
}
