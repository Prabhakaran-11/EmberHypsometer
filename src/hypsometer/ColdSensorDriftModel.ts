import {
  ColdSensorDriftConfig,
  FOOTHILL_COLD_DRIFT_CONFIG,
} from '../elevation/LevelScientificConfiguration';
import { clamp } from '../utils/math';

export type ColdSensorStatus = 'not_applicable' | 'cold_uninitialized' | 'warming' | 'stabilized';

export interface ColdSensorDriftSnapshot {
  readonly enabled: boolean;
  readonly status: ColdSensorStatus;
  readonly statusLabel: string;
  readonly warmingActive: boolean;
  readonly isStabilized: boolean;
  readonly stabilizationProgress: number;
  readonly elapsedWarmupSeconds: number;
  readonly requiredWarmupSeconds: number;
  readonly remainingWarmupSeconds: number;
  readonly activeDriftC: number;
  readonly initialColdDriftC: number;
}

export interface PersistedColdSensorDriftState {
  readonly warmingActive: boolean;
  readonly elapsedWarmupSeconds: number;
  readonly isStabilized: boolean;
}

/**
 * Deterministic cold-start sensor drift model for high-altitude alpine operation (-10°C).
 * When enabled (Level 2), the brass hypsometer thermometer begins with a cold-start zero
 * drift until the player activates the spirit-lamp thermal stabilizer and lets the probe
 * enclosure equilibrate over the configured warmup interval.
 */
export class ColdSensorDriftModel {
  private readonly config: ColdSensorDriftConfig;
  private warmingActive = false;
  private elapsedWarmupSeconds = 0;
  private stabilized = false;

  constructor(config: ColdSensorDriftConfig = FOOTHILL_COLD_DRIFT_CONFIG) {
    this.config = config;
    this.stabilized = !config.enabled;
  }

  public isEnabled(): boolean {
    return this.config.enabled;
  }

  public isStabilized(): boolean {
    return !this.config.enabled || this.stabilized;
  }

  public isWarmingActive(): boolean {
    return this.config.enabled && this.warmingActive && !this.stabilized;
  }

  public getStabilizationProgress(): number {
    if (!this.config.enabled || this.stabilized) {
      return 1;
    }
    if (this.config.warmupDurationSeconds <= 0.001) {
      return 1;
    }
    return clamp(this.elapsedWarmupSeconds / this.config.warmupDurationSeconds, 0, 1);
  }

  public getActiveDriftC(): number {
    if (!this.config.enabled || this.stabilized) {
      return 0;
    }
    const progress = this.getStabilizationProgress();
    // Smooth quadratic decay so drift vanishes deterministically at progress === 1
    const remainingFactor = Math.pow(1 - progress, 1.6);
    const drift = this.config.initialColdDriftC * remainingFactor;
    return Math.abs(drift) <= this.config.residualDriftToleranceC * 0.5 ? 0 : drift;
  }

  public startStabilization(): { ok: boolean; alreadyStabilized: boolean; message: string } {
    if (!this.config.enabled) {
      return {
        ok: true,
        alreadyStabilized: true,
        message: 'Hypsometer enclosure is already thermally equilibrated at forge temperature.',
      };
    }
    if (this.stabilized) {
      return {
        ok: true,
        alreadyStabilized: true,
        message: 'Hypsometer sensor enclosure is already thermally stabilized.',
      };
    }
    if (this.warmingActive) {
      const rem = Math.max(0, this.config.warmupDurationSeconds - this.elapsedWarmupSeconds);
      return {
        ok: true,
        alreadyStabilized: false,
        message: `Spirit-lamp probe warmup already underway (${rem.toFixed(1)}s remaining).`,
      };
    }
    this.warmingActive = true;
    return {
      ok: true,
      alreadyStabilized: false,
      message: `Spirit-lamp thermal stabilizer engaged — warming probe enclosure (${this.config.warmupDurationSeconds.toFixed(0)}s).`,
    };
  }

  public step(dt: number): { justStabilized: boolean } {
    if (!this.config.enabled || this.stabilized || !this.warmingActive) {
      return { justStabilized: false };
    }
    const safeDt = Math.max(0, Number.isFinite(dt) ? dt : 0);
    this.elapsedWarmupSeconds = clamp(
      this.elapsedWarmupSeconds + safeDt,
      0,
      this.config.warmupDurationSeconds,
    );
    if (this.elapsedWarmupSeconds >= this.config.warmupDurationSeconds - 1e-4) {
      this.elapsedWarmupSeconds = this.config.warmupDurationSeconds;
      this.stabilized = true;
      this.warmingActive = false;
      return { justStabilized: true };
    }
    return { justStabilized: false };
  }

  public getSnapshot(): ColdSensorDriftSnapshot {
    const progress = this.getStabilizationProgress();
    const status: ColdSensorStatus = !this.config.enabled
      ? 'not_applicable'
      : this.stabilized
        ? 'stabilized'
        : this.warmingActive
          ? 'warming'
          : 'cold_uninitialized';

    const statusLabel =
      status === 'not_applicable'
        ? 'Ambient Ready'
        : status === 'stabilized'
          ? 'Thermally Stabilized'
          : status === 'warming'
            ? 'Stabilizing Probe'
            : 'Cold-Start Drift';

    return {
      enabled: this.config.enabled,
      status,
      statusLabel,
      warmingActive: this.isWarmingActive(),
      isStabilized: this.isStabilized(),
      stabilizationProgress: progress,
      elapsedWarmupSeconds: this.elapsedWarmupSeconds,
      requiredWarmupSeconds: this.config.warmupDurationSeconds,
      remainingWarmupSeconds: Math.max(
        0,
        this.config.warmupDurationSeconds - this.elapsedWarmupSeconds,
      ),
      activeDriftC: Math.round(this.getActiveDriftC() * 100) / 100,
      initialColdDriftC: this.config.initialColdDriftC,
    };
  }

  public serialize(): PersistedColdSensorDriftState {
    return {
      warmingActive: this.warmingActive,
      elapsedWarmupSeconds: this.elapsedWarmupSeconds,
      isStabilized: this.stabilized,
    };
  }

  public restore(state?: PersistedColdSensorDriftState): void {
    if (!this.config.enabled) {
      this.warmingActive = false;
      this.elapsedWarmupSeconds = 0;
      this.stabilized = true;
      return;
    }
    if (!state) {
      this.reset();
      return;
    }
    this.elapsedWarmupSeconds = clamp(
      Number.isFinite(state.elapsedWarmupSeconds) ? state.elapsedWarmupSeconds : 0,
      0,
      this.config.warmupDurationSeconds,
    );
    this.stabilized =
      Boolean(state.isStabilized) ||
      this.elapsedWarmupSeconds >= this.config.warmupDurationSeconds - 1e-4;
    this.warmingActive = !this.stabilized && Boolean(state.warmingActive);
  }

  public reset(): void {
    this.warmingActive = false;
    this.elapsedWarmupSeconds = 0;
    this.stabilized = !this.config.enabled;
  }
}
