import { clamp } from '../utils/math';
import {
  BarometricSystemConfig,
  DEFAULT_BAROMETRIC_CONFIG,
  getTubeStateLabel,
  TubeDescriptor,
  TubeId,
  TubeOperatingState,
} from './BarometricConfiguration';
import { FurnaceHeatInput, HeatTransferSystem } from './HeatTransferSystem';
import { SteamSystem } from './SteamSystem';

export interface BarometricTubeSnapshot {
  readonly id: TubeId;
  readonly shortLabel: string;
  readonly name: string;
  readonly waterMl: number;
  readonly maxCapacityMl: number;
  readonly fillRatio: number;
  readonly temperatureC: number;
  readonly boilingPointC: number;
  readonly valvePct: number;
  readonly operatingState: TubeOperatingState;
  readonly operatingStateLabel: string;
  readonly isLowWater: boolean;
  readonly isEmpty: boolean;
  readonly isHeatIsolated: boolean;
  readonly isBoiling: boolean;
  readonly isStableBoiling: boolean;
  readonly bubbleIntensity: number;
  readonly steamIntensity: number;
  readonly evaporationRateMlPerSec: number;
  readonly netTempRateCPerSec: number;
  readonly incomingHeatRate: number;
  readonly recordedTempC: number | null;
  readonly recordedValid: boolean;
  readonly recordedAtSeconds: number | null;
}

export class BarometricTube {
  public readonly id: TubeId;
  public readonly shortLabel: string;
  public readonly name: string;

  private readonly config: BarometricSystemConfig;
  private temperatureC: number;
  private valvePct: number;
  private operatingState: TubeOperatingState = 'cold';
  private isHeatIsolated = false;
  private isBoiling = false;
  private isStableBoiling = false;
  private bubbleIntensity = 0;
  private steamIntensity = 0;
  private evaporationRateMlPerSec = 0;
  private netTempRateCPerSec = 0;
  private incomingHeatRate = 0;

  constructor(
    descriptor: TubeDescriptor,
    config: BarometricSystemConfig = DEFAULT_BAROMETRIC_CONFIG,
  ) {
    this.id = descriptor.id;
    this.shortLabel = descriptor.shortLabel;
    this.name = descriptor.name;
    this.config = config;
    this.temperatureC = config.ambientWaterTempC;
    this.valvePct = clamp(config.initialValvePct ?? descriptor.defaultValvePct, 0, 100);
  }

  public getTemperatureC(): number {
    return this.temperatureC;
  }

  public getValvePct(): number {
    return this.valvePct;
  }

  public getOperatingState(): TubeOperatingState {
    return this.operatingState;
  }

  public getIsBoiling(): boolean {
    return this.isBoiling;
  }

  public getIsStableBoiling(): boolean {
    return this.isStableBoiling;
  }

  public getIsHeatIsolated(): boolean {
    return this.isHeatIsolated;
  }

  public getBubbleIntensity(): number {
    return this.bubbleIntensity;
  }

  public getSteamIntensity(): number {
    return this.steamIntensity;
  }

  public setValvePct(nextPct: number): { changed: boolean; valvePct: number } {
    const clean = Math.round(clamp(Number.isFinite(nextPct) ? nextPct : this.valvePct, 0, 100));
    const changed = clean !== this.valvePct;
    this.valvePct = clean;
    return { changed, valvePct: this.valvePct };
  }

  /**
   * Accounts for thermal mixing when cool reservoir water (ambientWaterTempC)
   * is poured into a warm or empty tube.
   */
  public applyRefillMixing(previousWaterMl: number, addedMl: number): void {
    if (addedMl <= 0) return;
    const prevWater = Math.max(0, previousWaterMl);
    const total = prevWater + addedMl;
    if (total <= 0) return;
    if (prevWater <= 0.001) {
      this.temperatureC = this.config.ambientWaterTempC;
      this.isHeatIsolated = false;
    } else {
      this.temperatureC =
        (prevWater * this.temperatureC + addedMl * this.config.ambientWaterTempC) / total;
    }
  }

  public step(params: {
    dt: number;
    waterMl: number;
    boilingPointC: number;
    heatInput: FurnaceHeatInput;
    heatTransfer: HeatTransferSystem;
    steamSystem: SteamSystem;
  }): { evaporatedMl: number } {
    const { dt, waterMl, boilingPointC, heatInput, heatTransfer, steamSystem } = params;

    const thermalRes = heatTransfer.stepTubeThermal({
      dt,
      waterMl,
      currentTempC: this.temperatureC,
      valvePct: this.valvePct,
      boilingPointC,
      heatInput,
    });

    this.temperatureC = thermalRes.nextTemperatureC;
    this.netTempRateCPerSec = thermalRes.netTempRateCPerSec;
    this.incomingHeatRate = thermalRes.incomingHeatRate;
    this.isHeatIsolated = thermalRes.isHeatIsolated;

    const steamRes = steamSystem.evaluate({
      waterMl,
      temperatureC: this.temperatureC,
      boilingPointC,
      excessBoilPower: thermalRes.excessBoilPower,
      isHeatIsolated: thermalRes.isHeatIsolated && waterMl <= 0.001,
    });

    this.bubbleIntensity = steamRes.bubbleIntensity;
    this.steamIntensity = steamRes.steamIntensity;
    this.evaporationRateMlPerSec = steamRes.evaporationRateMlPerSec;

    const evaporatedMl = steamRes.evaporationRateMlPerSec * Math.max(0, dt);
    const postEvapWaterMl = Math.max(0, waterMl - evaporatedMl);

    this.refreshStateFlags(postEvapWaterMl, boilingPointC, thermalRes.excessBoilPower);

    return { evaporatedMl };
  }

  public refreshStateFlags(
    waterMl: number,
    boilingPointC: number,
    excessBoilPower = 0,
  ): void {
    const isEmpty = waterMl <= 0.001;
    const isLowWater = !isEmpty && waterMl <= this.config.lowWaterThresholdMl;
    const withinBoilingWindow =
      Math.abs(this.temperatureC - boilingPointC) <= this.config.boilingToleranceC;

    if (isEmpty) {
      this.isHeatIsolated = true;
      this.isBoiling = false;
      this.isStableBoiling = false;
      this.bubbleIntensity = 0;
      this.steamIntensity = 0;
      this.evaporationRateMlPerSec = 0;
      this.operatingState = 'empty';
      return;
    }

    this.isBoiling =
      withinBoilingWindow &&
      (excessBoilPower > 0 || this.temperatureC >= boilingPointC - 0.35);
    this.isStableBoiling =
      withinBoilingWindow &&
      !isEmpty &&
      (excessBoilPower > 0 || this.incomingHeatRate >= 0.9);

    if (isLowWater) {
      this.operatingState = 'low_water';
    } else if (this.isBoiling) {
      this.operatingState = 'boiling';
    } else if (
      this.temperatureC >= boilingPointC - this.config.nearBoilingMarginC &&
      this.netTempRateCPerSec >= -0.25
    ) {
      this.operatingState = 'near_boiling';
    } else if (
      this.netTempRateCPerSec < -0.15 &&
      this.temperatureC > this.config.ambientWaterTempC + 1.5
    ) {
      this.operatingState = 'cooling';
    } else if (this.netTempRateCPerSec > 0.15) {
      this.operatingState = 'heating';
    } else if (this.temperatureC <= this.config.ambientWaterTempC + 3.5) {
      this.operatingState = 'cold';
    } else if (this.incomingHeatRate > 0.25) {
      this.operatingState = 'heating';
    } else {
      this.operatingState = 'cooling';
    }
  }

  public restore(temperatureC: number, valvePct: number, waterMl: number, boilingPointC: number): void {
    this.temperatureC = clamp(
      Number.isFinite(temperatureC) ? temperatureC : this.config.ambientWaterTempC,
      this.config.ambientWaterTempC,
      boilingPointC,
    );
    this.valvePct = Math.round(clamp(Number.isFinite(valvePct) ? valvePct : 50, 0, 100));
    this.netTempRateCPerSec = 0;
    this.incomingHeatRate = 0;
    this.bubbleIntensity = 0;
    this.steamIntensity = 0;
    this.evaporationRateMlPerSec = 0;
    this.isHeatIsolated = waterMl <= 0.001;
    this.refreshStateFlags(waterMl, boilingPointC, 0);
  }

  public reset(descriptor: TubeDescriptor): void {
    this.temperatureC = this.config.ambientWaterTempC;
    this.valvePct = clamp(this.config.initialValvePct ?? descriptor.defaultValvePct, 0, 100);
    this.operatingState = 'cold';
    this.isHeatIsolated = false;
    this.isBoiling = false;
    this.isStableBoiling = false;
    this.bubbleIntensity = 0;
    this.steamIntensity = 0;
    this.evaporationRateMlPerSec = 0;
    this.netTempRateCPerSec = 0;
    this.incomingHeatRate = 0;
  }

  public toSnapshot(
    waterMl: number,
    boilingPointC: number,
    recordedTempC: number | null,
    recordedValid: boolean,
    recordedAtSeconds: number | null,
  ): BarometricTubeSnapshot {
    const isEmpty = waterMl <= 0.001;
    const isLowWater = !isEmpty && waterMl <= this.config.lowWaterThresholdMl;
    return {
      id: this.id,
      shortLabel: this.shortLabel,
      name: this.name,
      waterMl: Math.round(waterMl * 10) / 10,
      maxCapacityMl: this.config.maxTubeCapacityMl,
      fillRatio: clamp(waterMl / Math.max(1, this.config.maxTubeCapacityMl), 0, 1),
      temperatureC: Math.round(this.temperatureC * 10) / 10,
      boilingPointC: Math.round(boilingPointC * 10) / 10,
      valvePct: this.valvePct,
      operatingState: this.operatingState,
      operatingStateLabel: getTubeStateLabel(this.operatingState),
      isLowWater,
      isEmpty,
      isHeatIsolated: this.isHeatIsolated,
      isBoiling: this.isBoiling,
      isStableBoiling: this.isStableBoiling,
      bubbleIntensity: Math.round(this.bubbleIntensity * 100) / 100,
      steamIntensity: Math.round(this.steamIntensity * 100) / 100,
      evaporationRateMlPerSec: Math.round(this.evaporationRateMlPerSec * 100) / 100,
      netTempRateCPerSec: Math.round(this.netTempRateCPerSec * 10) / 10,
      incomingHeatRate: Math.round(this.incomingHeatRate * 100) / 100,
      recordedTempC: recordedTempC !== null ? Math.round(recordedTempC * 10) / 10 : null,
      recordedValid,
      recordedAtSeconds: recordedAtSeconds !== null ? Math.round(recordedAtSeconds * 10) / 10 : null,
    };
  }
}
