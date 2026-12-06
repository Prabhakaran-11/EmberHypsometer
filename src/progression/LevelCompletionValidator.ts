import { DEFAULT_ELEVATION_CONFIG } from '../elevation/ElevationConfiguration';
import { ElevationCalculationSnapshot } from '../elevation/ElevationState';
import { HypsometerSnapshot } from '../hypsometer/HypsometerState';
import { MechanicalSimulationSnapshot } from '../mechanics/MechanicalSimulation';
import { TrialChecklistStatus, TrialGateStatus, TrialState } from './LevelResult';

export interface Level1ValidationInput {
  readonly prerequisiteObjectiveIds: readonly string[];
  readonly completedObjectiveIds: ReadonlySet<string>;
  readonly mechanics: MechanicalSimulationSnapshot;
  readonly hypsometer: HypsometerSnapshot;
  readonly elevation: ElevationCalculationSnapshot;
  readonly trial: TrialState;
}

export class LevelCompletionValidator {
  public evaluate(input: Level1ValidationInput): TrialChecklistStatus {
    const missingPrereqs = input.prerequisiteObjectiveIds.filter(
      (id) => !input.completedObjectiveIds.has(id),
    );
    const obj1to44Passed = missingPrereqs.length === 0;

    const gearSolved = input.mechanics.puzzleRequirements.puzzleSolved;
    const gearCoupled = input.mechanics.bellowsAutomation.gearCoupled;
    const gearNoFault = input.mechanics.failureCode === 'none';
    const gearOperational = gearSolved && gearCoupled && gearNoFault;

    const hypsometerCalibrated =
      input.hypsometer.calibrationConfirmed &&
      input.hypsometer.refAVerified &&
      input.hypsometer.refBVerified;

    const threeMeasurements =
      input.hypsometer.allThreeTubesRecorded &&
      input.hypsometer.analysis.consistent &&
      input.hypsometer.analysisCompleted;

    const elevationStagesComplete =
      input.elevation.stage === 'submitted' && input.elevation.puzzleSolved;

    const experimentSubmitted =
      input.elevation.accuracyAssessment !== null &&
      input.elevation.accuracyAssessment.passed &&
      input.elevation.journalEntries.some((entry) => entry.completed);

    const errM = input.elevation.accuracyAssessment?.absoluteErrorM ?? null;
    const maxAcceptableErrorM = DEFAULT_ELEVATION_CONFIG.accuracyThresholds.acceptableMaxErrorM;
    const errorWithinTolerance =
      errM !== null &&
      Number.isFinite(errM) &&
      errM <= maxAcceptableErrorM;

    const trialReviewsComplete =
      input.trial.journalReviewed &&
      input.trial.equipmentVerified &&
      input.trial.efficiencyReviewed;

    const gates: TrialGateStatus[] = [
      {
        id: 'objectives_1_44',
        label: 'Objectives 1–44 & Subsystem Dependencies',
        passed: obj1to44Passed,
        detail: obj1to44Passed
          ? 'All 44 foundational forge & science objectives verified.'
          : `${missingPrereqs.length} foundational objective(s) incomplete.`,
      },
      {
        id: 'gear_operational',
        label: 'Coupled Gear Mechanism Operational',
        passed: gearOperational,
        detail: gearOperational
          ? 'Drive running and engaged cleanly with automatic bellows active.'
          : !gearSolved
            ? 'Gear transmission puzzle is not yet solved.'
            : !gearNoFault
              ? `Mechanical fault detected: ${input.mechanics.failureMessage ?? input.mechanics.failureCode}.`
              : 'Start Drive and Engage Transmission on the Coupled Gear Mechanism.',
      },
      {
        id: 'hypsometer_calibrated',
        label: 'Two-Point Hypsometer Calibration Valid',
        passed: hypsometerCalibrated,
        detail: hypsometerCalibrated
          ? 'Ref A (0.0°C) & Ref B (100.0°C) verified and confirmed.'
          : 'Confirm valid two-point calibration on the Hypsometer Instrument.',
      },
      {
        id: 'three_measurements',
        label: 'Three Validated Boiling-Point Measurements',
        passed: threeMeasurements,
        detail: threeMeasurements
          ? 'Tube A, B, and C boiling readings verified and analyzed.'
          : 'Record and analyze consistent boiling temperatures from Tubes A, B, and C.',
      },
      {
        id: 'elevation_stages_complete',
        label: 'Six Elevation Calculation Stages Complete',
        passed: elevationStagesComplete,
        detail: elevationStagesComplete
          ? 'Stages A–F completed on the Blacksmith Workbench.'
          : 'Complete all six elevation calculation stages (A–F).',
      },
      {
        id: 'experiment_submitted',
        label: 'Scientific Experiment Logged in Journal',
        passed: experimentSubmitted,
        detail: experimentSubmitted
          ? 'Official Foothill Forge elevation survey logged.'
          : 'Submit a passing scientific survey into the Observation Journal.',
      },
      {
        id: 'error_within_tolerance',
        label: `Elevation Error Within ±${maxAcceptableErrorM} m`,
        passed: errorWithinTolerance,
        detail:
          errM !== null
            ? errorWithinTolerance
              ? `Measured error ${errM.toFixed(1)} m (${input.elevation.accuracyAssessment?.label}).`
              : `Error ${errM.toFixed(1)} m exceeds ±${maxAcceptableErrorM} m tolerance.`
            : 'Elevation estimate not yet submitted.',
      },
      {
        id: 'trial_reviews_complete',
        label: 'Trial Journal, Readiness & Efficiency Reviewed',
        passed: trialReviewsComplete,
        detail: trialReviewsComplete
          ? 'Observation journal, readiness check, and resource audit confirmed.'
          : 'Complete Objectives 45–47 review steps in The Forge Master’s Trial panel.',
      },
    ];

    const blockingReasons = gates.filter((g) => !g.passed).map((g) => g.detail);
    const coreGates = gates.filter((g) => g.id !== 'trial_reviews_complete');
    const allCorePrerequisitesMet = coreGates.every((g) => g.passed);
    const readyForTrialSubmission = gates.every((g) => g.passed);

    return {
      allCorePrerequisitesMet,
      readyForTrialSubmission,
      gates,
      blockingReasons,
    };
  }
}
