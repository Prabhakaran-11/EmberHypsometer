import { CoupledGearBellowsAutomationTarget } from '../heat/AirflowState';
import { clamp } from '../utils/math';
import {
  DEFAULT_MECHANICAL_CONFIG,
  MechanicalSystemConfig,
} from './MechanicalConfiguration';
import { TransmissionSystem } from './TransmissionSystem';

export interface BellowsAutomationStatus extends CoupledGearBellowsAutomationTarget {
  readonly canAutomate: boolean;
  readonly blockingReason: string | null;
  readonly strokesPerMinute: number;
  readonly outputRpm: number;
  readonly outputTorqueUnits: number;
}

/**
 * Adapts the Coupled Gear Mechanism output shaft to the Bellows & Airflow system.
 */
export class BellowsDriveAdapter {
  private readonly config: MechanicalSystemConfig;

  constructor(config: MechanicalSystemConfig = DEFAULT_MECHANICAL_CONFIG) {
    this.config = config;
  }

  public evaluate(
    transmission: TransmissionSystem,
    conditionJammed = false,
  ): BellowsAutomationStatus {
    const ev = transmission.getEvaluation();
    const failure = transmission.getFailureCode();
    const driveRunning = transmission.drive.isDriveRunning();
    const engaged = transmission.drive.isTransmissionEngaged();

    let blockingReason: string | null = null;
    if (conditionJammed || transmission.isConditionJammedLock()) {
      blockingReason =
        'Transmission jammed — stop drive, inspect & Clear Jam to restore automatic bellows.';
    } else if (failure !== 'none') {
      blockingReason = transmission.getFailureMessage();
    } else if (!driveRunning) {
      blockingReason = 'Input Drive stopped — start crank to power bellows automation.';
    } else if (!engaged) {
      blockingReason = 'Transmission disengaged — click Engage Transmission to drive bellows.';
    }

    const canAutomate =
      failure === 'none' && !conditionJammed && !transmission.isConditionJammedLock();
    const gearCoupled = canAutomate && driveRunning && engaged;

    const outputRpm = ev.isPathConnected ? ev.outputRpmMagnitude : 0;
    const outputTorque = ev.isPathConnected ? ev.outputTorqueUnits : 0;
    const torqueRatio =
      this.config.minRequiredTorqueUnits > 0
        ? outputTorque / this.config.minRequiredTorqueUnits
        : 0;

    const strokesPerMinute = gearCoupled
      ? outputRpm * this.config.strokesPerOutputRevolution
      : 0;
    const targetCadenceHz = strokesPerMinute / 60;

    // Speed-dependent steady airflow ceiling calibrated to 3%/s decay & 60-80% optimal band.
    const automatedAirflowTargetPct = gearCoupled
      ? clamp(
          this.config.baseAutomatedAirflowPct + outputRpm * this.config.airflowPerOutputRpmPct,
          40,
          100,
        )
      : 40;

    return {
      gearCoupled,
      targetCadenceHz,
      torqueRatio,
      automatedAirflowTargetPct,
      canAutomate,
      blockingReason,
      strokesPerMinute: Math.round(strokesPerMinute * 10) / 10,
      outputRpm: Math.round(outputRpm * 10) / 10,
      outputTorqueUnits: Math.round(outputTorque * 10) / 10,
    };
  }
}
