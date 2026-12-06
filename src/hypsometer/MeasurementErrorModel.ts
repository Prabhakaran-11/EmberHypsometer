import { clamp } from '../utils/math';
import { DEFAULT_HYPSOMETER_CONFIG, HypsometerConfig } from './HypsometerConfiguration';

/**
 * Deterministic bounded measurement noise and sensor response lag model.
 * Uses a reproducible integer LCG sequence so automated verification and gameplay
 * behave deterministically while simulating realistic ±0.15°C jitter.
 */
export class MeasurementErrorModel {
  private readonly config: HypsometerConfig;
  private rngState: number;
  private currentNoiseC = 0;
  private sampleAccumSeconds = 0;
  private sensorTrueTempC = 25;
  private responseElapsedSeconds = 0;

  constructor(config: HypsometerConfig = DEFAULT_HYPSOMETER_CONFIG) {
    this.config = config;
    this.rngState = config.noiseSeed >>> 0;
    this.currentNoiseC = this.nextDeterministicNoise();
  }

  private nextDeterministicNoise(): number {
    // Numerical Recipes 32-bit LCG for repeatable bounded noise in [-amp, +amp]
    this.rngState = (Math.imul(1664525, this.rngState) + 1013904223) >>> 0;
    const unit = this.rngState / 0xffffffff; // [0, 1]
    const amp = this.config.measurementNoiseAmplitudeC;
    const raw = (unit * 2 - 1) * amp;
    return Math.round(clamp(raw, -amp, amp) * 1000) / 1000;
  }

  public getCurrentNoiseC(): number {
    return this.currentNoiseC;
  }

  public getSensorTrueTempC(): number {
    return this.sensorTrueTempC;
  }

  public getResponseElapsedSeconds(): number {
    return this.responseElapsedSeconds;
  }

  public isResponseSettled(targetTrueTempC: number): boolean {
    const lagRemaining = Math.abs(this.sensorTrueTempC - targetTrueTempC);
    return (
      this.responseElapsedSeconds >= this.config.responseTimeSeconds - 1e-4 &&
      lagRemaining <= 0.15
    );
  }

  public onProbeSourceSwitched(): void {
    this.responseElapsedSeconds = 0;
  }

  public step(dt: number, targetTrueTempC: number): void {
    const safeDt = Math.max(0, dt);
    const cleanTarget = Number.isFinite(targetTrueTempC) ? targetTrueTempC : 25;

    this.responseElapsedSeconds = Math.min(
      this.config.responseTimeSeconds,
      this.responseElapsedSeconds + safeDt,
    );

    // Exponential sensor approach with tau calibrated so 3.0s settles within <0.08°C of a 100°C step
    const tau = Math.max(0.1, this.config.responseTimeSeconds / 7.5);
    const alpha = 1 - Math.exp(-safeDt / tau);
    this.sensorTrueTempC += (cleanTarget - this.sensorTrueTempC) * alpha;

    // Sample deterministic noise cleanly every 0.25s of active runtime
    this.sampleAccumSeconds += safeDt;
    if (this.sampleAccumSeconds >= 0.25) {
      this.sampleAccumSeconds = this.sampleAccumSeconds % 0.25;
      this.currentNoiseC = this.nextDeterministicNoise();
    }
  }

  public syncImmediateForRestore(targetTrueTempC: number): void {
    this.sensorTrueTempC = Number.isFinite(targetTrueTempC) ? targetTrueTempC : 25;
    // Safely reset transient response/stability readiness on restore
    this.responseElapsedSeconds = 0;
    this.sampleAccumSeconds = 0;
    this.rngState = this.config.noiseSeed >>> 0;
    this.currentNoiseC = this.nextDeterministicNoise();
  }

  public reset(initialTargetTempC = 0): void {
    this.rngState = this.config.noiseSeed >>> 0;
    this.currentNoiseC = this.nextDeterministicNoise();
    this.sampleAccumSeconds = 0;
    this.sensorTrueTempC = initialTargetTempC;
    this.responseElapsedSeconds = 0;
  }
}
