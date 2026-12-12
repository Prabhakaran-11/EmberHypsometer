import { BarometricSimulationSnapshot } from './BarometricSimulation';

export interface MountainBoilingCondition {
  readonly id: string;
  readonly label: string;
  readonly met: boolean;
  readonly detail: string;
}

export interface MountainBoilingExperimentSnapshot {
  readonly applicable: boolean;
  readonly furnaceStable: boolean;
  readonly airflowSuitable: boolean;
  readonly transmissionOperational: boolean;
  readonly windProtectionActive: boolean;
  readonly allTubesFilled: boolean;
  readonly allTubesBoiling: boolean;
  readonly allPreconditionsMet: boolean;
  readonly holdSeconds: number;
  readonly requiredHoldSeconds: number;
  readonly holdCompleted: boolean;
  readonly recordedCount: number;
  readonly allThreeObservationsRecorded: boolean;
  readonly experimentCompleted: boolean;
  readonly conditions: readonly MountainBoilingCondition[];
  readonly blockingReason: string | null;
}

export interface MountainBoilingEvaluationInput {
  readonly applicable: boolean;
  readonly furnaceTempC: number;
  readonly furnaceIsLit: boolean;
  readonly furnaceOverheating: boolean;
  readonly effectiveAirflowPct: number;
  readonly airflowBand: string;
  readonly gearCoupled: boolean;
  readonly driveRunning: boolean;
  readonly gearJammed: boolean;
  readonly windShieldPositionPct: number;
  readonly barometric: BarometricSimulationSnapshot;
}

/**
 * Evaluates Puzzle 1 of Phase 15 — "The Mountain Boiling Experiment":
 * Requires stable furnace operation, suitable airflow, active advanced mechanical
 * transmission, wind protection, filled barometric tubes, 20 consecutive seconds
 * of stable boiling across all 3 tubes, and 3 valid observations.
 */
export class MountainExperimentValidator {
  public evaluate(input: MountainBoilingEvaluationInput): MountainBoilingExperimentSnapshot {
    if (!input.applicable) {
      return {
        applicable: false,
        furnaceStable: false,
        airflowSuitable: false,
        transmissionOperational: false,
        windProtectionActive: false,
        allTubesFilled: false,
        allTubesBoiling: false,
        allPreconditionsMet: false,
        holdSeconds: 0,
        requiredHoldSeconds: 20,
        holdCompleted: false,
        recordedCount: 0,
        allThreeObservationsRecorded: false,
        experimentCompleted: false,
        conditions: [],
        blockingReason: null,
      };
    }

    const furnaceStable =
      input.furnaceIsLit &&
      !input.furnaceOverheating &&
      input.furnaceTempC >= 800 &&
      input.furnaceTempC <= 965;
    const airflowSuitable =
      input.airflowBand === 'optimal' ||
      (input.effectiveAirflowPct >= 58 && input.effectiveAirflowPct <= 82);
    const transmissionOperational =
      input.gearCoupled && input.driveRunning && !input.gearJammed;
    const windProtectionActive = input.windShieldPositionPct >= 75;
    const allTubesFilled = input.barometric.tubes.every(
      (t) => !t.isEmpty && t.waterMl >= 25,
    );
    const allTubesBoiling = input.barometric.allTubesBoiling && allTubesFilled;

    const allPreconditionsMet =
      furnaceStable &&
      airflowSuitable &&
      transmissionOperational &&
      windProtectionActive &&
      allTubesBoiling;

    const holdSeconds = input.barometric.stableBoilingHoldSeconds;
    const requiredHoldSeconds = input.barometric.stableBoilingHoldDurationSeconds;
    const holdCompleted = input.barometric.holdRequirementMet;
    const recordedCount = input.barometric.validMeasurementsCount;
    const allThreeObservationsRecorded = input.barometric.allMeasurementsRecorded;
    const experimentCompleted = holdCompleted && allThreeObservationsRecorded;

    const conditions: MountainBoilingCondition[] = [
      {
        id: 'furnace-stable',
        label: 'Stable Hearth (800–965°C)',
        met: furnaceStable,
        detail: `${Math.round(input.furnaceTempC)}°C${input.furnaceOverheating ? ' · Overheating' : ''}`,
      },
      {
        id: 'airflow-suitable',
        label: 'Suitable Airflow (60–80%)',
        met: airflowSuitable,
        detail: `${Math.round(input.effectiveAirflowPct)}%`,
      },
      {
        id: 'transmission-active',
        label: 'Compound Transmission Engaged',
        met: transmissionOperational,
        detail: input.gearJammed
          ? 'Jammed'
          : transmissionOperational
            ? 'Coupled'
            : 'Inactive',
      },
      {
        id: 'wind-shield',
        label: 'Wind Shield Protected (≥75%)',
        met: windProtectionActive,
        detail: `${Math.round(input.windShieldPositionPct)}% closed`,
      },
      {
        id: 'all-tubes-boiling',
        label: 'All 3 Tubes Boiling Stably',
        met: allTubesBoiling,
        detail: `${input.barometric.boilingTubeCount}/3 boiling`,
      },
      {
        id: 'hold-20s',
        label: `Steady Boiling Hold (${requiredHoldSeconds.toFixed(0)}s)`,
        met: holdCompleted,
        detail: holdCompleted
          ? 'Complete'
          : `${holdSeconds.toFixed(1)}/${requiredHoldSeconds.toFixed(0)}s`,
      },
      {
        id: 'three-observations',
        label: 'Three Valid Observations',
        met: allThreeObservationsRecorded,
        detail: `${recordedCount}/3 recorded`,
      },
    ];

    let blockingReason: string | null = null;
    if (!furnaceStable) {
      blockingReason = 'Maintain stable furnace heat between 800°C and 965°C.';
    } else if (!airflowSuitable) {
      blockingReason = 'Keep furnace airflow inside the 60–80% optimal band.';
    } else if (!transmissionOperational) {
      blockingReason = 'Keep the compound gear transmission lubricated, running, and coupled to the bellows.';
    } else if (!windProtectionActive) {
      blockingReason = 'Close the alpine wind shield to at least 75% to suppress gust heat loss.';
    } else if (!allTubesFilled) {
      blockingReason = 'Ensure all three barometric tubes have sufficient water (≥25 mL).';
    } else if (!allTubesBoiling) {
      blockingReason = 'Open heat transfer valves until all three tubes reach local boiling equilibrium.';
    } else if (!holdCompleted) {
      blockingReason = `Hold stable boiling across all 3 tubes for ${(requiredHoldSeconds - holdSeconds).toFixed(1)}s more.`;
    } else if (!allThreeObservationsRecorded) {
      blockingReason = `Record valid boiling observations for all three tubes (${recordedCount}/3 recorded).`;
    }

    return {
      applicable: true,
      furnaceStable,
      airflowSuitable,
      transmissionOperational,
      windProtectionActive,
      allTubesFilled,
      allTubesBoiling,
      allPreconditionsMet,
      holdSeconds,
      requiredHoldSeconds,
      holdCompleted,
      recordedCount,
      allThreeObservationsRecorded,
      experimentCompleted,
      conditions,
      blockingReason,
    };
  }
}
