import { clamp } from '../utils/math';
import { AirflowSystemConfig, DEFAULT_AIRFLOW_CONFIG } from './AirflowConfiguration';
import {
  BellowsCyclePhase,
  CoupledGearBellowsAutomationTarget,
} from './AirflowState';

export interface PumpAttemptResult {
  readonly pumped: boolean;
  readonly airflowGainPct: number;
  readonly cooldownRemaining: number;
  readonly reason?: 'cooldown' | 'at_maximum' | 'gear_automated';
}

export interface BellowsStepEvents {
  readonly enteredExpanding: boolean;
  readonly completedCycle: boolean;
}

export class BellowsController {
  private readonly config: AirflowSystemConfig;

  private phase: BellowsCyclePhase = 'idle';
  private phaseTimer = 0;
  private cooldownRemaining = 0;
  private compressionRatio = 0; // 0 = expanded resting, 1 = compressed stroke peak
  private pumpCount = 0;

  constructor(config: AirflowSystemConfig = DEFAULT_AIRFLOW_CONFIG) {
    this.config = config;
  }

  public getPhase(): BellowsCyclePhase {
    return this.phase;
  }

  public getCooldownRemaining(): number {
    return this.cooldownRemaining;
  }

  public getCompressionRatio(): number {
    return this.compressionRatio;
  }

  public getPumpCount(): number {
    return this.pumpCount;
  }

  public canPump(gearAutomated = false): {
    allowed: boolean;
    reason?: 'cooldown' | 'gear_automated';
  } {
    if (gearAutomated) {
      return { allowed: false, reason: 'gear_automated' };
    }
    if (this.cooldownRemaining > 0.001) {
      return { allowed: false, reason: 'cooldown' };
    }
    return { allowed: true };
  }

  public triggerManualPump(
    currentAirflowPct: number,
    gearAutomated = false,
  ): PumpAttemptResult {
    if (gearAutomated) {
      return {
        pumped: false,
        airflowGainPct: 0,
        cooldownRemaining: this.cooldownRemaining,
        reason: 'gear_automated',
      };
    }
    if (this.cooldownRemaining > 0.001) {
      return {
        pumped: false,
        airflowGainPct: 0,
        cooldownRemaining: this.cooldownRemaining,
        reason: 'cooldown',
      };
    }

    const headroom = Math.max(0, this.config.maxAirflowPct - currentAirflowPct);
    const gain = Math.min(this.config.pumpAirflowDeltaPct, headroom);

    this.cooldownRemaining = this.config.pumpCooldownSeconds;
    this.phase = 'compressing';
    this.phaseTimer = this.config.compressionDurationSeconds;
    this.pumpCount += 1;

    return {
      pumped: true,
      airflowGainPct: gain,
      cooldownRemaining: this.cooldownRemaining,
    };
  }

  /**
   * Executes one crank-driven bellows compression stroke when coupled to the
   * Phase 8 gear transmission. Reuses the same bellows cycle and airflow caps.
   */
  public triggerAutomatedPump(
    currentAirflowPct: number,
    targetAirflowPct: number,
  ): PumpAttemptResult {
    const headroom = Math.max(0, this.config.maxAirflowPct - currentAirflowPct);
    const deficit = Math.max(0, targetAirflowPct - currentAirflowPct);
    const desiredBoost = Math.min(
      deficit,
      Math.max(this.config.pumpAirflowDeltaPct, deficit * 0.78),
    );
    const gain = Math.min(headroom, desiredBoost);

    this.cooldownRemaining = this.config.pumpCooldownSeconds;
    this.phase = 'compressing';
    this.phaseTimer = this.config.compressionDurationSeconds;
    this.pumpCount += 1;

    return {
      pumped: true,
      airflowGainPct: gain,
      cooldownRemaining: this.cooldownRemaining,
    };
  }

  public step(dt: number): BellowsStepEvents {
    const safeDt = Math.max(0, dt);
    let enteredExpanding = false;
    let completedCycle = false;

    if (this.cooldownRemaining > 0) {
      this.cooldownRemaining = Math.max(0, this.cooldownRemaining - safeDt);
    }

    if (this.phase === 'compressing') {
      this.phaseTimer = Math.max(0, this.phaseTimer - safeDt);
      const compDur = Math.max(0.01, this.config.compressionDurationSeconds);
      this.compressionRatio = clamp(1 - this.phaseTimer / compDur, 0, 1);

      if (this.phaseTimer <= 0) {
        this.phase = 'expanding';
        this.phaseTimer = this.config.expansionDurationSeconds;
        this.compressionRatio = 1;
        enteredExpanding = true;
      }
    } else if (this.phase === 'expanding') {
      this.phaseTimer = Math.max(0, this.phaseTimer - safeDt);
      const expDur = Math.max(0.01, this.config.expansionDurationSeconds);
      this.compressionRatio = clamp(this.phaseTimer / expDur, 0, 1);

      if (this.phaseTimer <= 0) {
        this.phase = 'idle';
        this.phaseTimer = 0;
        this.compressionRatio = 0;
        completedCycle = true;
      }
    } else {
      this.compressionRatio = 0;
    }

    return { enteredExpanding, completedCycle };
  }

  public getGearAutomationTarget(
    override?: CoupledGearBellowsAutomationTarget,
  ): CoupledGearBellowsAutomationTarget {
    if (override) {
      return override;
    }
    return {
      gearCoupled: false,
      targetCadenceHz: 0,
      torqueRatio: 0,
      automatedAirflowTargetPct: this.config.passiveNaturalDraftPct,
    };
  }

  public reset(): void {
    this.phase = 'idle';
    this.phaseTimer = 0;
    this.cooldownRemaining = 0;
    this.compressionRatio = 0;
    this.pumpCount = 0;
  }

  public restore(params: {
    phase: BellowsCyclePhase;
    cooldownRemaining: number;
    pumpCount: number;
  }): void {
    this.phase = params.phase === 'compressing' || params.phase === 'expanding' ? params.phase : 'idle';
    this.phaseTimer =
      this.phase === 'compressing'
        ? this.config.compressionDurationSeconds * 0.5
        : this.phase === 'expanding'
          ? this.config.expansionDurationSeconds * 0.5
          : 0;
    this.compressionRatio = this.phase === 'idle' ? 0 : 0.5;
    this.cooldownRemaining = Number.isFinite(params.cooldownRemaining)
      ? clamp(params.cooldownRemaining, 0, this.config.pumpCooldownSeconds)
      : 0;
    this.pumpCount = Number.isFinite(params.pumpCount) ? Math.max(0, Math.floor(params.pumpCount)) : 0;
  }
}
