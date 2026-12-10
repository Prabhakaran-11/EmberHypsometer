import { clamp } from '../utils/math';
import {
  EnvironmentalProfileConfig,
  WindDirection,
} from './EnvironmentConfiguration';

const WIND_DIRECTIONS: readonly WindDirection[] = ['NW', 'W', 'N', 'NE'];

export interface WindStepResult {
  readonly windSpeedMps: number;
  readonly windIntensityPct: number;
  readonly windDirection: WindDirection;
  readonly gustActive: boolean;
  readonly gustStartedNow: boolean;
  readonly gustEndedNow: boolean;
  readonly gustRemainingSeconds: number;
  readonly gustDurationSeconds: number;
  readonly timeUntilNextGustSeconds: number;
  readonly snowfallIntensity: number;
}

/**
 * Deterministic seeded mountain wind generator.
 * Uses a Park-Miller / LCG deterministic sequence so wind fluctuations and gust cycles
 * remain reproducible, bounded, and cleanly pauseable with the authoritative GameLoop.
 */
export class WindSimulation {
  private readonly config: EnvironmentalProfileConfig;
  private rngState: number;
  private elapsedSeconds = 0;
  private baseWindSpeedMps: number;
  private targetBaseWindSpeedMps: number;
  private directionIndex = 0;
  private directionTimerSeconds = 18;
  private baseWindTimerSeconds = 7;

  private gustActive = false;
  private gustRemainingSeconds = 0;
  private gustDurationSeconds = 0;
  private gustBonusMps = 0;
  private timeUntilNextGustSeconds: number;
  private snowfallIntensity: number;

  constructor(config: EnvironmentalProfileConfig) {
    this.config = config;
    this.rngState = Math.max(1, config.windSeed | 0);
    this.baseWindSpeedMps = config.isAlpineExposed
      ? (config.minBaseWindSpeedMps + config.maxBaseWindSpeedMps) * 0.45
      : 0;
    this.targetBaseWindSpeedMps = this.baseWindSpeedMps;
    this.timeUntilNextGustSeconds = config.isAlpineExposed ? 10 : 0;
    this.snowfallIntensity = config.snowfallBaseIntensity;
  }

  private nextRandom(): number {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  private randomRange(min: number, max: number): number {
    return min + (max - min) * this.nextRandom();
  }

  public step(dt: number): WindStepResult {
    const safeDt = Math.max(0, dt);

    if (!this.config.isAlpineExposed) {
      return {
        windSpeedMps: 0,
        windIntensityPct: 0,
        windDirection: 'W',
        gustActive: false,
        gustStartedNow: false,
        gustEndedNow: false,
        gustRemainingSeconds: 0,
        gustDurationSeconds: 0,
        timeUntilNextGustSeconds: 0,
        snowfallIntensity: 0,
      };
    }

    if (safeDt === 0) {
      return this.buildResult(false, false);
    }

    this.elapsedSeconds += safeDt;

    // Periodic deterministic base wind shift
    this.baseWindTimerSeconds -= safeDt;
    if (this.baseWindTimerSeconds <= 0) {
      this.baseWindTimerSeconds = this.randomRange(5.5, 9.5);
      this.targetBaseWindSpeedMps = this.randomRange(
        this.config.minBaseWindSpeedMps,
        this.config.maxBaseWindSpeedMps,
      );
    }

    const blend = clamp(safeDt * 0.45, 0, 1);
    this.baseWindSpeedMps += (this.targetBaseWindSpeedMps - this.baseWindSpeedMps) * blend;

    // Periodic direction shift
    this.directionTimerSeconds -= safeDt;
    if (this.directionTimerSeconds <= 0) {
      this.directionTimerSeconds = this.randomRange(14, 26);
      const stepOffset = this.nextRandom() > 0.5 ? 1 : WIND_DIRECTIONS.length - 1;
      this.directionIndex = (this.directionIndex + stepOffset) % WIND_DIRECTIONS.length;
    }

    let gustStartedNow = false;
    let gustEndedNow = false;

    if (this.gustActive) {
      this.gustRemainingSeconds = Math.max(0, this.gustRemainingSeconds - safeDt);
      if (this.gustRemainingSeconds === 0) {
        this.gustActive = false;
        this.gustBonusMps = 0;
        this.gustDurationSeconds = 0;
        this.timeUntilNextGustSeconds = this.randomRange(
          this.config.gustCooldownMinSeconds,
          this.config.gustCooldownMaxSeconds,
        );
        gustEndedNow = true;
      }
    } else {
      this.timeUntilNextGustSeconds = Math.max(0, this.timeUntilNextGustSeconds - safeDt);
      if (this.timeUntilNextGustSeconds === 0) {
        this.gustActive = true;
        this.gustDurationSeconds = this.randomRange(
          this.config.gustMinDurationSeconds,
          this.config.gustMaxDurationSeconds,
        );
        this.gustRemainingSeconds = this.gustDurationSeconds;
        this.gustBonusMps = this.randomRange(
          this.config.gustMinBonusMps,
          this.config.gustMaxBonusMps,
        );
        gustStartedNow = true;
      }
    }

    const activeGustContribution = this.gustActive ? this.computeGustEnvelope() : 0;
    const totalMaxMps = Math.max(
      0.1,
      this.config.maxBaseWindSpeedMps + this.config.gustMaxBonusMps,
    );
    const currentSpeed = clamp(this.baseWindSpeedMps + activeGustContribution, 0, totalMaxMps);
    const windRatio = clamp(currentSpeed / totalMaxMps, 0, 1);
    const targetSnow =
      this.config.snowfallBaseIntensity +
      (this.config.snowfallMaxIntensity - this.config.snowfallBaseIntensity) *
        (0.35 + windRatio * 0.65);
    this.snowfallIntensity = clamp(
      this.snowfallIntensity + (targetSnow - this.snowfallIntensity) * clamp(safeDt * 0.8, 0, 1),
      0,
      1,
    );

    return this.buildResult(gustStartedNow, gustEndedNow);
  }

  private computeGustEnvelope(): number {
    if (!this.gustActive || this.gustDurationSeconds <= 0) {
      return 0;
    }
    const progress = clamp(
      1 - this.gustRemainingSeconds / this.gustDurationSeconds,
      0,
      1,
    );
    // Smooth rise and decay bell curve
    const shape = Math.sin(progress * Math.PI);
    return this.gustBonusMps * Math.pow(shape, 0.72);
  }

  private buildResult(gustStartedNow: boolean, gustEndedNow: boolean): WindStepResult {
    const totalMaxMps = Math.max(
      0.1,
      this.config.maxBaseWindSpeedMps + this.config.gustMaxBonusMps,
    );
    const gustContribution = this.gustActive ? this.computeGustEnvelope() : 0;
    const wave = Math.sin(this.elapsedSeconds * 0.9) * 0.45;
    const windSpeedMps = this.config.isAlpineExposed
      ? clamp(
          this.baseWindSpeedMps + gustContribution + wave,
          this.config.minBaseWindSpeedMps * 0.8,
          totalMaxMps,
        )
      : 0;
    const windIntensityPct = this.config.isAlpineExposed
      ? clamp((windSpeedMps / totalMaxMps) * 100, 0, 100)
      : 0;

    return {
      windSpeedMps,
      windIntensityPct,
      windDirection: WIND_DIRECTIONS[this.directionIndex] ?? 'NW',
      gustActive: this.gustActive,
      gustStartedNow,
      gustEndedNow,
      gustRemainingSeconds: this.gustRemainingSeconds,
      gustDurationSeconds: this.gustDurationSeconds,
      timeUntilNextGustSeconds: this.timeUntilNextGustSeconds,
      snowfallIntensity: this.snowfallIntensity,
    };
  }

  public getCurrentResult(): WindStepResult {
    return this.buildResult(false, false);
  }

  public getSeedState(): number {
    return this.rngState;
  }

  public getElapsedSeconds(): number {
    return this.elapsedSeconds;
  }

  public getTargetBaseWindSpeedMps(): number {
    return this.targetBaseWindSpeedMps;
  }

  public getGustBonusMps(): number {
    return this.gustBonusMps;
  }

  public reset(): void {
    this.rngState = Math.max(1, this.config.windSeed | 0);
    this.elapsedSeconds = 0;
    this.baseWindSpeedMps = this.config.isAlpineExposed
      ? (this.config.minBaseWindSpeedMps + this.config.maxBaseWindSpeedMps) * 0.45
      : 0;
    this.targetBaseWindSpeedMps = this.baseWindSpeedMps;
    this.directionIndex = 0;
    this.directionTimerSeconds = 18;
    this.baseWindTimerSeconds = 7;
    this.gustActive = false;
    this.gustRemainingSeconds = 0;
    this.gustDurationSeconds = 0;
    this.gustBonusMps = 0;
    this.timeUntilNextGustSeconds = this.config.isAlpineExposed ? 10 : 0;
    this.snowfallIntensity = this.config.snowfallBaseIntensity;
  }

  public restore(params: {
    seedState: number;
    elapsedSeconds: number;
    windSpeedMps: number;
    targetWindSpeedMps: number;
    windDirection: WindDirection;
    gustActive: boolean;
    gustRemainingSeconds: number;
    gustDurationSeconds: number;
    timeUntilNextGustSeconds: number;
    gustBonusMps: number;
    snowfallIntensity: number;
  }): void {
    this.rngState = Math.max(1, Math.floor(params.seedState) >>> 0);
    this.elapsedSeconds = Math.max(0, params.elapsedSeconds);
    const maxTotal = Math.max(0.1, this.config.maxBaseWindSpeedMps + this.config.gustMaxBonusMps);
    this.baseWindSpeedMps = this.config.isAlpineExposed
      ? clamp(params.windSpeedMps, this.config.minBaseWindSpeedMps * 0.8, this.config.maxBaseWindSpeedMps)
      : 0;
    this.targetBaseWindSpeedMps = this.config.isAlpineExposed
      ? clamp(params.targetWindSpeedMps, this.config.minBaseWindSpeedMps, this.config.maxBaseWindSpeedMps)
      : 0;
    const dirIdx = WIND_DIRECTIONS.indexOf(params.windDirection);
    this.directionIndex = dirIdx >= 0 ? dirIdx : 0;
    this.gustActive = this.config.isAlpineExposed && Boolean(params.gustActive);
    this.gustDurationSeconds = this.gustActive
      ? clamp(params.gustDurationSeconds, 0.5, this.config.gustMaxDurationSeconds)
      : 0;
    this.gustRemainingSeconds = this.gustActive
      ? clamp(params.gustRemainingSeconds, 0, this.gustDurationSeconds)
      : 0;
    this.gustBonusMps = this.gustActive
      ? clamp(params.gustBonusMps, 0, Math.max(0, maxTotal - this.config.minBaseWindSpeedMps))
      : 0;
    this.timeUntilNextGustSeconds = !this.gustActive && this.config.isAlpineExposed
      ? clamp(params.timeUntilNextGustSeconds, 0, this.config.gustCooldownMaxSeconds)
      : 0;
    this.snowfallIntensity = this.config.isAlpineExposed
      ? clamp(params.snowfallIntensity, 0, 1)
      : 0;
  }
}
