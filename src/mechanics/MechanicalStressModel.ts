import { clamp } from '../utils/math';
import { MechanicalSystemConfig } from './MechanicalConfiguration';
import { MechanicalLoadEvaluation } from './MechanicalLoadCalculator';
import { MechanicalFailureCode } from './TransmissionSystem';

export interface MechanicalStressSnapshot {
  readonly stressPct: number; // Bounded 0..100
  readonly coldWarmupProgress: number; // 0..1
  readonly coldStartPenaltyActive: boolean;
  readonly overspeedStressActive: boolean;
  readonly overloadStressActive: boolean;
  readonly peakStressPct: number;
}

/**
 * Bounded deterministic mechanical stress model (0-100).
 * Responds to excessive RPM, high equipment load, invalid transmission faults,
 * sudden load transitions, and cold-start resistance; cools safely when halted.
 */
export class MechanicalStressModel {
  private stressPct = 0;
  private peakStressPct = 0;
  private coldWarmupProgress = 0;

  public getStressPct(): number {
    return this.stressPct;
  }

  public getColdWarmupProgress(): number {
    return this.coldWarmupProgress;
  }

  public addShockStress(delta: number): void {
    if (!Number.isFinite(delta) || delta <= 0) return;
    this.stressPct = clamp(this.stressPct + delta, 0, 100);
    if (this.stressPct > this.peakStressPct) {
      this.peakStressPct = this.stressPct;
    }
  }

  public applyLubricationRelief(stressReliefAmount: number): void {
    if (!Number.isFinite(stressReliefAmount) || stressReliefAmount <= 0) return;
    this.stressPct = clamp(this.stressPct - stressReliefAmount, 0, 100);
    this.coldWarmupProgress = clamp(this.coldWarmupProgress + 0.45, 0, 1);
  }

  public step(params: {
    dt: number;
    config: MechanicalSystemConfig;
    driveRunning: boolean;
    engaged: boolean;
    failureCode: MechanicalFailureCode;
    outputRpm: number;
    outputTorqueUnits: number;
    load: MechanicalLoadEvaluation;
    lubricationReductionRatio: number;
    jammed: boolean;
  }): MechanicalStressSnapshot {
    const safeDt = Math.max(0, params.dt);
    const lub = clamp(params.lubricationReductionRatio, 0, 0.55);

    if (params.config.mode !== 'frozen-transmission') {
      this.stressPct = 0;
      this.coldWarmupProgress = 1;
      return this.getSnapshot(params.config, params.outputRpm, params.load.loadPct);
    }

    if (safeDt > 0) {
      if (params.driveRunning && !params.jammed) {
        // Bearings warm up gradually over ~18s of running
        this.coldWarmupProgress = clamp(this.coldWarmupProgress + safeDt / 18, 0, 1);
      } else {
        // Gradually cools back toward mountain ambient after extended shutdown
        this.coldWarmupProgress = clamp(this.coldWarmupProgress - safeDt / 90, 0, 1);
      }
    }

    const overspeed = Math.max(0, params.outputRpm - params.config.targetOutputRpmMax);
    const overtorque = Math.max(0, params.outputTorqueUnits - params.config.maxSafeTorqueUnits);
    const invalidFaultActive =
      params.driveRunning &&
      (params.failureCode === 'gear_overlap' ||
        params.failureCode === 'gear_jam' ||
        params.failureCode === 'mechanical_overload' ||
        params.failureCode === 'excessive_speed');

    if (params.jammed) {
      // Stopped & jammed: hold elevated stress until cleared or stopped long enough to ease slightly
      const targetJammed = 82;
      if (safeDt > 0 && this.stressPct > targetJammed) {
        this.stressPct = Math.max(targetJammed, this.stressPct - safeDt * 3.5);
      }
      return this.getSnapshot(params.config, params.outputRpm, params.load.loadPct);
    }

    if (!params.driveRunning) {
      // Safe cooldown when transmission is halted (faster with lubrication)
      const cooldownRate = 12 + lub * 10;
      this.stressPct = clamp(this.stressPct - cooldownRate * safeDt, 0, 100);
      return this.getSnapshot(params.config, params.outputRpm, params.load.loadPct);
    }

    // Target steady-state stress equilibrium under active operation
    const loadContribution = params.load.loadPct * 0.52;
    const coldContribution =
      params.config.coldStartStressPenalty *
      (1 - this.coldWarmupProgress) *
      (1 - lub * 0.72);
    const speedContribution = overspeed * 2.6;
    const torqueContribution = overtorque * 2.2;
    const invalidContribution = invalidFaultActive ? 38 : params.failureCode !== 'none' ? 14 : 0;
    const lubRelief = lub * 22;

    const targetStress = clamp(
      loadContribution +
        coldContribution +
        speedContribution +
        torqueContribution +
        invalidContribution -
        lubRelief,
      6,
      100,
    );

    if (params.load.suddenLoadSpike) {
      this.addShockStress(7 * (1 - lub * 0.6));
    }

    const rate = targetStress > this.stressPct ? 5.5 : 4.2;
    if (safeDt > 0) {
      const diff = targetStress - this.stressPct;
      const stepDelta = Math.sign(diff) * Math.min(Math.abs(diff), rate * safeDt);
      this.stressPct = clamp(this.stressPct + stepDelta, 0, 100);
    }

    if (this.stressPct > this.peakStressPct) {
      this.peakStressPct = this.stressPct;
    }

    return this.getSnapshot(params.config, params.outputRpm, params.load.loadPct);
  }

  public getSnapshot(
    config?: MechanicalSystemConfig,
    outputRpm = 0,
    loadPct = 0,
  ): MechanicalStressSnapshot {
    const overspeedThreshold = config?.targetOutputRpmMax ?? 25;
    return {
      stressPct: Math.round(this.stressPct * 10) / 10,
      coldWarmupProgress: Math.round(this.coldWarmupProgress * 100) / 100,
      coldStartPenaltyActive: this.coldWarmupProgress < 0.75,
      overspeedStressActive: outputRpm > overspeedThreshold,
      overloadStressActive: loadPct >= 75,
      peakStressPct: Math.round(this.peakStressPct * 10) / 10,
    };
  }

  public reset(): void {
    this.stressPct = 0;
    this.peakStressPct = 0;
    this.coldWarmupProgress = 0;
  }

  public restore(params: {
    stressPct?: number;
    coldWarmupProgress?: number;
    peakStressPct?: number;
  }): void {
    this.stressPct =
      typeof params.stressPct === 'number' && Number.isFinite(params.stressPct)
        ? clamp(params.stressPct, 0, 100)
        : 0;
    this.coldWarmupProgress =
      typeof params.coldWarmupProgress === 'number' && Number.isFinite(params.coldWarmupProgress)
        ? clamp(params.coldWarmupProgress, 0, 1)
        : 0;
    this.peakStressPct =
      typeof params.peakStressPct === 'number' && Number.isFinite(params.peakStressPct)
        ? clamp(params.peakStressPct, this.stressPct, 100)
        : this.stressPct;
  }
}
