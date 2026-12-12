import { clamp } from '../utils/math';
import {
  BAROMETRIC_TUBE_DESCRIPTORS,
  BarometricSystemConfig,
  DEFAULT_BAROMETRIC_CONFIG,
  TubeId,
} from './BarometricConfiguration';

export interface TubeMeasurementRecord {
  readonly tubeId: TubeId;
  readonly temperatureC: number | null;
  readonly valid: boolean;
  readonly recordedAtSeconds: number | null;
}

export interface RecordAttemptOutcome {
  readonly ok: boolean;
  readonly valid: boolean;
  readonly temperatureC: number;
  readonly reason: string;
}

/**
 * Records validated boiling temperature measurements per tube and prepares
 * read-only calibration values for Phase 10+ Hypsometer Calibration.
 */
export class MeasurementRecorder {
  private readonly config: BarometricSystemConfig;
  private readonly records: Record<TubeId, TubeMeasurementRecord>;

  constructor(config: BarometricSystemConfig = DEFAULT_BAROMETRIC_CONFIG) {
    this.config = config;
    this.records = {
      'tube-left': { tubeId: 'tube-left', temperatureC: null, valid: false, recordedAtSeconds: null },
      'tube-center': { tubeId: 'tube-center', temperatureC: null, valid: false, recordedAtSeconds: null },
      'tube-right': { tubeId: 'tube-right', temperatureC: null, valid: false, recordedAtSeconds: null },
    };
  }

  public isTemperatureValidBoiling(
    measuredTempC: number,
    boilingPointC: number,
    waterMl: number,
    isBoiling: boolean,
  ): boolean {
    if (waterMl <= 0.001 || !isBoiling) {
      return false;
    }
    return Math.abs(measuredTempC - boilingPointC) <= this.config.measurementToleranceC;
  }

  public recordReading(params: {
    tubeId: TubeId;
    temperatureC: number;
    boilingPointC: number;
    waterMl: number;
    isBoiling: boolean;
    simTimeSeconds: number;
    hideReferenceValues?: boolean;
  }): RecordAttemptOutcome {
    const {
      tubeId,
      temperatureC,
      boilingPointC,
      waterMl,
      isBoiling,
      simTimeSeconds,
      hideReferenceValues = false,
    } = params;

    if (waterMl <= 0.001) {
      return {
        ok: false,
        valid: false,
        temperatureC,
        reason: 'Tube is empty and heat-isolated — refill with water before recording.',
      };
    }

    const valid = this.isTemperatureValidBoiling(temperatureC, boilingPointC, waterMl, isBoiling);
    if (!valid) {
      return {
        ok: false,
        valid: false,
        temperatureC,
        reason: hideReferenceValues
          ? `Unstable reading (${temperatureC.toFixed(1)}°C) — bring water column to steady local boiling equilibrium first.`
          : `Unstable reading (${temperatureC.toFixed(1)}°C) — bring water to boiling (${boilingPointC.toFixed(1)}°C ±${this.config.measurementToleranceC.toFixed(1)}°C) first.`,
      };
    }

    const roundedTemp = Math.round(temperatureC * 10) / 10;
    this.records[tubeId] = {
      tubeId,
      temperatureC: roundedTemp,
      valid: true,
      recordedAtSeconds: Math.round(simTimeSeconds * 10) / 10,
    };

    return {
      ok: true,
      valid: true,
      temperatureC: roundedTemp,
      reason: `Recorded ${roundedTemp.toFixed(1)}°C stable boiling reading.`,
    };
  }

  public clearReading(tubeId: TubeId): void {
    this.records[tubeId] = {
      tubeId,
      temperatureC: null,
      valid: false,
      recordedAtSeconds: null,
    };
  }

  public getRecord(tubeId: TubeId): TubeMeasurementRecord {
    return this.records[tubeId];
  }

  public getValidCount(): number {
    let count = 0;
    for (const desc of BAROMETRIC_TUBE_DESCRIPTORS) {
      if (this.records[desc.id].valid) {
        count++;
      }
    }
    return count;
  }

  public areAllValid(): boolean {
    return this.getValidCount() === BAROMETRIC_TUBE_DESCRIPTORS.length;
  }

  public getAverageRecordedTempC(): number | null {
    const temps: number[] = [];
    for (const desc of BAROMETRIC_TUBE_DESCRIPTORS) {
      const rec = this.records[desc.id];
      if (rec.valid && rec.temperatureC !== null) {
        temps.push(rec.temperatureC);
      }
    }
    if (temps.length === 0) return null;
    const sum = temps.reduce((acc, v) => acc + v, 0);
    return Math.round((sum / temps.length) * 10) / 10;
  }

  public restore(
    saved: Partial<Record<TubeId, { temperatureC: number | null; recordedAtSeconds: number | null }>>,
    boilingPointC: number,
  ): void {
    for (const desc of BAROMETRIC_TUBE_DESCRIPTORS) {
      const entry = saved[desc.id];
      if (entry && typeof entry.temperatureC === 'number' && Number.isFinite(entry.temperatureC)) {
        const cleanTemp = clamp(Math.round(entry.temperatureC * 10) / 10, 0, 125);
        const valid = Math.abs(cleanTemp - boilingPointC) <= this.config.measurementToleranceC;
        this.records[desc.id] = {
          tubeId: desc.id,
          temperatureC: cleanTemp,
          valid,
          recordedAtSeconds:
            typeof entry.recordedAtSeconds === 'number' && Number.isFinite(entry.recordedAtSeconds)
              ? Math.max(0, entry.recordedAtSeconds)
              : null,
        };
      } else {
        this.clearReading(desc.id);
      }
    }
  }

  public reset(): void {
    for (const desc of BAROMETRIC_TUBE_DESCRIPTORS) {
      this.clearReading(desc.id);
    }
  }
}
