import { clamp } from '../utils/math';
import { CompoundTransmissionEvaluation } from './CompoundGearTransmission';
import { MechanicalSystemConfig } from './MechanicalConfiguration';

export interface MechanicalLoadContext {
  readonly windIntensityPct: number;
  readonly gustActive: boolean;
  readonly windShieldPositionPct: number;
  readonly ambientTemperatureC: number;
  readonly lubricationReductionRatio: number; // 0 (unlubricated) to 0.45 (fully lubricated)
}

export interface MechanicalLoadEvaluation {
  readonly loadPct: number; // Bounded 0..100
  readonly loadLabel: string;
  readonly coldFrictionPenaltyPct: number;
  readonly windResistancePct: number;
  readonly speedLoadPct: number;
  readonly pumpingLoadPct: number;
  readonly suddenLoadSpike: boolean;
}

/**
 * Deterministic bounded equipment load model for Level 2 alpine operation.
 * Evaluates pumping resistance, alpine wind backpressure, cold-start oil viscosity,
 * and excessive rotational speeds without randomness.
 */
export class MechanicalLoadCalculator {
  private prevEngaged = false;
  private prevGustActive = false;

  public evaluate(
    ev: CompoundTransmissionEvaluation,
    config: MechanicalSystemConfig,
    driveRunning: boolean,
    engaged: boolean,
    coldWarmupProgress: number, // 0 = frozen start, 1 = warmed bearings
    ctx?: MechanicalLoadContext,
  ): MechanicalLoadEvaluation {
    if (!driveRunning || !ev.isPathConnected) {
      this.prevEngaged = engaged;
      this.prevGustActive = Boolean(ctx?.gustActive);
      return {
        loadPct: 0,
        loadLabel: 'No Load (Stopped)',
        coldFrictionPenaltyPct: 0,
        windResistancePct: 0,
        speedLoadPct: 0,
        pumpingLoadPct: 0,
        suddenLoadSpike: false,
      };
    }

    const rpm = ev.outputRpmMagnitude;
    const lubMitigation = clamp(ctx?.lubricationReductionRatio ?? 0, 0, 0.55);

    // Base mechanical train resistance + bellows compression load
    const baseTrainLoad = 12 * (1 - lubMitigation * 0.65);
    const pumpingLoadPct = engaged
      ? clamp(16 + (rpm / Math.max(1, config.targetOutputRpmMax)) * 12, 10, 34)
      : 4;

    // Speed load rises gently in target range, climbs steeply above targetMax
    const overspeedExcess = Math.max(0, rpm - config.targetOutputRpmMax);
    const speedLoadPct = clamp(
      (rpm / Math.max(1, config.targetOutputRpmMax)) * 10 + overspeedExcess * 2.2,
      0,
      46,
    );

    // Sub-zero cold grease stiffness decays as drive warms up, sharply cut by lubricant
    const subZeroDepth = Math.max(0, 10 - (ctx?.ambientTemperatureC ?? config.ambientTemperatureC));
    const rawColdPenalty = (subZeroDepth / 25) * 24 * (1 - clamp(coldWarmupProgress, 0, 1));
    const coldFrictionPenaltyPct = Math.round(rawColdPenalty * (1 - lubMitigation * 0.72) * 10) / 10;

    // Alpine crosswind backpressure on bellows linkage (mitigated by Wind Shield)
    const windPct = clamp(ctx?.windIntensityPct ?? 0, 0, 100);
    const shieldPct = clamp(ctx?.windShieldPositionPct ?? 0, 0, 100);
    const windExposure = 1 - (shieldPct / 100) * 0.85;
    const gustBonus = ctx?.gustActive ? 10 : 0;
    const windResistancePct =
      Math.round((engaged ? 1 : 0.35) * ((windPct * 0.14 + gustBonus) * windExposure) * 10) / 10;

    // Torque branch or high-torque penalty
    const torqueRatioLoad =
      ev.outputTorqueUnits > config.maxSafeTorqueUnits * 0.85
        ? ((ev.outputTorqueUnits - config.maxSafeTorqueUnits * 0.85) / 10) * 16
        : 0;

    const auxLoad = ev.auxBranchCoupled ? 8 : 0;

    const loadPct = clamp(
      Math.round(
        (baseTrainLoad +
          pumpingLoadPct +
          speedLoadPct +
          coldFrictionPenaltyPct +
          windResistancePct +
          torqueRatioLoad +
          auxLoad) *
          10,
      ) / 10,
      0,
      100,
    );

    const suddenLoadSpike =
      (engaged && !this.prevEngaged) || (Boolean(ctx?.gustActive) && !this.prevGustActive && engaged);
    this.prevEngaged = engaged;
    this.prevGustActive = Boolean(ctx?.gustActive);

    const loadLabel =
      loadPct >= 82
        ? 'Severe Load'
        : loadPct >= 62
          ? 'Heavy Load'
          : loadPct >= 35
            ? 'Nominal Load'
            : 'Light Load';

    return {
      loadPct,
      loadLabel,
      coldFrictionPenaltyPct,
      windResistancePct,
      speedLoadPct: Math.round(speedLoadPct * 10) / 10,
      pumpingLoadPct: Math.round(pumpingLoadPct * 10) / 10,
      suddenLoadSpike,
    };
  }

  public reset(): void {
    this.prevEngaged = false;
    this.prevGustActive = false;
  }
}
