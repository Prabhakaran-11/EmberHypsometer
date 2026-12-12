import { ElevationCalculationSnapshot } from '../elevation/ElevationState';
import { HypsometerSnapshot } from '../hypsometer/HypsometerState';
import {
  SummitTrialChecklistStatus,
  SummitTrialGateStatus,
  SummitTrialStageStatus,
  SummitTrialState,
} from './LevelResult';

export interface Level2ValidationInput {
  readonly level1Completed: boolean;
  readonly objectives1To50Completed: boolean;
  readonly completedObjectives1To50Count: number;
  readonly frozenHearthSolved: boolean;
  readonly frozenTransmissionSolved: boolean;
  readonly againstMountainWindSolved: boolean;
  readonly mountainBoilingSolved: boolean;
  readonly precisionInTheColdSolved: boolean;
  readonly heightOfMountainSolved: boolean;
  readonly equipmentConditionSafe: boolean;
  readonly automaticBellowsVerified: boolean;
  readonly comparativeAnalysisReviewed: boolean;
  readonly hypsometer: HypsometerSnapshot;
  readonly elevation: ElevationCalculationSnapshot;
  readonly summitTrial: SummitTrialState;
}

export class SummitTrialValidator {
  public evaluate(input: Level2ValidationInput): SummitTrialChecklistStatus {
    const assessment = input.elevation.accuracyAssessment;
    const acceptableMaxM = input.elevation.accuracyThresholds.acceptableMaxErrorM;

    const hasValidScientificExperiment =
      input.elevation.stage === 'submitted' &&
      input.elevation.sourceValidated &&
      input.elevation.sourceCalibrationConfirmed &&
      !input.elevation.sourceInvalidated &&
      input.elevation.meanBoilingTempC !== null &&
      input.elevation.calculatedPressureKpa !== null &&
      input.elevation.estimatedElevationM !== null &&
      input.elevation.uncertainty !== null &&
      assessment !== null &&
      input.elevation.lastSubmittedEntry !== null;

    const liveCalibrationValid =
      input.hypsometer.calibrationConfirmed &&
      input.hypsometer.calibrationStatus === 'verified' &&
      input.hypsometer.refAVerified &&
      input.hypsometer.refBVerified;

    const hasValidCalibration =
      liveCalibrationValid ||
      (hasValidScientificExperiment &&
        input.elevation.sourceCalibrationConfirmed &&
        input.precisionInTheColdSolved);

    const validMeasurementsCount = Math.max(
      input.hypsometer.recordedCount,
      hasValidScientificExperiment ? input.elevation.importedMeasurements.length : 0,
    );
    const hasThreeValidatedObs =
      validMeasurementsCount >= 3 &&
      input.elevation.importedMeasurements.length >= 3 &&
      !input.elevation.sourceInvalidated;

    const withinL2Threshold =
      assessment !== null &&
      assessment.passed &&
      assessment.absoluteErrorM <= acceptableMaxM;

    // 14 authoritative validation gates (validate underlying records, not just flags)
    const gates: SummitTrialGateStatus[] = [
      {
        id: 'level_1_completed',
        label: 'Level 1 (Foothill Forge) legitimately completed',
        passed: input.level1Completed,
        detail: input.level1Completed
          ? 'Validated Foothill Forge completion record present.'
          : 'Complete Level 1 (Foothill Forge) before finishing Level 2.',
      },
      {
        id: 'objectives_1_50',
        label: 'Level 2 Objectives 01–50 completed',
        passed: input.objectives1To50Completed,
        detail: input.objectives1To50Completed
          ? 'All 50 prerequisite alpine objectives verified.'
          : `${input.completedObjectives1To50Count}/50 prerequisite objectives complete.`,
      },
      {
        id: 'frozen_hearth_complete',
        label: 'The Frozen Hearth puzzle completed',
        passed: input.frozenHearthSolved,
        detail: input.frozenHearthSolved
          ? 'High-altitude furnace ignition and thermal stabilization verified.'
          : 'Stabilize the alpine furnace under sub-zero cold (The Frozen Hearth).',
      },
      {
        id: 'frozen_transmission_complete',
        label: 'The Frozen Transmission puzzle completed',
        passed: input.frozenTransmissionSolved && input.equipmentConditionSafe,
        detail:
          input.frozenTransmissionSolved && input.equipmentConditionSafe
            ? 'Compound gear transmission assembled and in safe working condition.'
            : !input.frozenTransmissionSolved
              ? 'Complete the compound gear transmission assembly.'
              : 'Repair or lubricate the jammed/failed transmission before verification.',
      },
      {
        id: 'against_mountain_wind_complete',
        label: 'Against the Mountain Wind completed',
        passed: input.againstMountainWindSolved && input.automaticBellowsVerified,
        detail:
          input.againstMountainWindSolved && input.automaticBellowsVerified
            ? 'Wind-shielded automatic bellows operation sustained under mountain gusts.'
            : 'Complete Against the Mountain Wind with automatic bellows operational.',
      },
      {
        id: 'mountain_boiling_complete',
        label: 'The Mountain Boiling Experiment completed',
        passed: input.mountainBoilingSolved,
        detail: input.mountainBoilingSolved
          ? 'All three high-altitude barometric tubes sustained 20s stable boiling.'
          : 'Maintain stable mountain boiling across all three barometric tubes for 20s.',
      },
      {
        id: 'precision_cold_complete',
        label: 'Precision in the Cold completed',
        passed: input.precisionInTheColdSolved,
        detail: input.precisionInTheColdSolved
          ? 'Cold-start two-point calibration and three alpine readings validated.'
          : 'Complete Precision in the Cold calibration and scientific data analysis.',
      },
      {
        id: 'height_of_mountain_complete',
        label: 'The Height of the Mountain completed',
        passed: input.heightOfMountainSolved,
        detail: input.heightOfMountainSolved
          ? 'Mountain pressure, elevation, and uncertainty analysis completed.'
          : 'Complete The Height of the Mountain elevation calculation puzzle.',
      },
      {
        id: 'valid_scientific_experiment',
        label: 'Valid Level 2 scientific experiment recorded',
        passed: hasValidScientificExperiment,
        detail: hasValidScientificExperiment
          ? `Submitted elevation ${input.elevation.estimatedElevationM!.toFixed(0)} m (${input.elevation.calculatedPressureKpa!.toFixed(2)} kPa).`
          : 'Submit a validated high-altitude elevation experiment at the Workbench.',
      },
      {
        id: 'three_validated_observations',
        label: 'Three validated temperature observations recorded',
        passed: hasThreeValidatedObs,
        detail: hasThreeValidatedObs
          ? '3/3 calibrated tube boiling readings confirmed.'
          : `${validMeasurementsCount}/3 valid calibrated tube observations recorded.`,
      },
      {
        id: 'valid_two_point_calibration',
        label: 'Valid two-point hypsometer calibration used',
        passed: hasValidCalibration,
        detail: hasValidCalibration
          ? `Certified 0°C and 100°C calibration verified (${liveCalibrationValid ? input.hypsometer.calibrationAccuracyLabel : 'confirmed at submission'}).`
          : 'Verify both 0°C and 100°C certified references and confirm calibration.',
      },
      {
        id: 'error_within_l2_threshold',
        label: `Mountain elevation error within ±${acceptableMaxM} m`,
        passed: withinL2Threshold,
        detail: assessment
          ? `Absolute error ±${assessment.absoluteErrorM.toFixed(1)} m (${assessment.label}, threshold ≤ ${acceptableMaxM} m).`
          : `Submit elevation calculation within ±${acceptableMaxM} m of mountain reference.`,
      },
      {
        id: 'comparative_analysis_reviewed',
        label: 'Comparative scientific analysis reviewed',
        passed: input.comparativeAnalysisReviewed,
        detail: input.comparativeAnalysisReviewed
          ? 'Foothill Forge vs. High Ridge Hearth comparative dataset reviewed.'
          : 'Review the Comparative Scientific Analysis between Level 1 and Level 2.',
      },
      {
        id: 'summit_stages_reviewed',
        label: 'Summit Trial stages & efficiency verified',
        passed:
          input.summitTrial.requirementsReviewed &&
          input.summitTrial.mechanicalVerified &&
          input.summitTrial.environmentalVerified &&
          input.summitTrial.scientificVerified &&
          input.summitTrial.elevationVerified &&
          input.summitTrial.efficiencyReviewed &&
          input.summitTrial.reportPrepared,
        detail:
          input.summitTrial.requirementsReviewed &&
          input.summitTrial.mechanicalVerified &&
          input.summitTrial.environmentalVerified &&
          input.summitTrial.scientificVerified &&
          input.summitTrial.elevationVerified &&
          input.summitTrial.efficiencyReviewed &&
          input.summitTrial.reportPrepared
            ? 'All 5 Summit Trial stages verified and final report prepared.'
            : 'Verify Stages 1–4, review resource efficiency, and prepare the Final Report.',
      },
    ];

    // 5 Summit Trial stages (reusing validated records; furnace need not remain lit)
    const stage1Passed =
      input.frozenTransmissionSolved &&
      input.equipmentConditionSafe &&
      input.automaticBellowsVerified &&
      input.againstMountainWindSolved;

    const stage2Passed =
      input.frozenHearthSolved && input.againstMountainWindSolved;

    const stage3Passed =
      input.mountainBoilingSolved &&
      input.precisionInTheColdSolved &&
      hasValidCalibration &&
      hasThreeValidatedObs;

    const stage4Passed =
      input.heightOfMountainSolved &&
      hasValidScientificExperiment &&
      withinL2Threshold;

    const stage5Passed =
      input.level1Completed &&
      input.objectives1To50Completed &&
      input.comparativeAnalysisReviewed &&
      input.summitTrial.efficiencyReviewed &&
      input.summitTrial.reportPrepared;

    const stages: SummitTrialStageStatus[] = [
      {
        id: 'stage_1_mechanical',
        stageNumber: 1,
        title: 'Mechanical Mastery',
        passed: stage1Passed,
        verifiedByPlayer: input.summitTrial.mechanicalVerified,
        detail: stage1Passed
          ? 'Compound gear transmission solved, equipment safe, and automatic bellows verified.'
          : 'Requires The Frozen Transmission solved, safe gear condition, and automatic bellows verified.',
      },
      {
        id: 'stage_2_environmental',
        stageNumber: 2,
        title: 'Environmental Mastery',
        passed: stage2Passed,
        verifiedByPlayer: input.summitTrial.environmentalVerified,
        detail: stage2Passed
          ? 'Alpine hearth stabilized against sub-zero cold and shifting mountain wind.'
          : 'Requires The Frozen Hearth and Against the Mountain Wind completed.',
      },
      {
        id: 'stage_3_scientific',
        stageNumber: 3,
        title: 'Scientific Precision',
        passed: stage3Passed,
        verifiedByPlayer: input.summitTrial.scientificVerified,
        detail: stage3Passed
          ? 'Certified two-point cold calibration, 3 validated boiling observations, and analysis verified.'
          : 'Requires The Mountain Boiling Experiment and Precision in the Cold with valid calibration.',
      },
      {
        id: 'stage_4_elevation',
        stageNumber: 4,
        title: 'Mountain Elevation Verification',
        passed: stage4Passed,
        verifiedByPlayer: input.summitTrial.elevationVerified,
        detail: stage4Passed && assessment
          ? `Antoine pressure (${input.elevation.calculatedPressureKpa!.toFixed(2)} kPa), elevation (${input.elevation.estimatedElevationM!.toFixed(0)} m, ±${assessment.absoluteErrorM.toFixed(1)} m), and uncertainty verified.`
          : 'Requires The Height of the Mountain submitted within the ±250 m Level 2 accuracy threshold.',
      },
      {
        id: 'stage_5_report',
        stageNumber: 5,
        title: 'Final Scientific Report',
        passed: stage5Passed,
        verifiedByPlayer: input.summitTrial.reportPrepared && input.summitTrial.efficiencyReviewed,
        detail: stage5Passed
          ? 'Comparative analysis, resource efficiency, and final report ready for Summit Trial submission.'
          : 'Review comparative analysis, inspect resource/equipment efficiency, and prepare the Final Report.',
      },
    ];

    const coreGates = gates.filter((g) => g.id !== 'summit_stages_reviewed');
    const allCorePrerequisitesMet = coreGates.every((g) => g.passed);
    const readyForSubmission = gates.every((g) => g.passed);
    const blockingReasons = gates.filter((g) => !g.passed).map((g) => g.detail);

    return {
      allCorePrerequisitesMet,
      readyForSubmission,
      stages,
      gates,
      blockingReasons,
    };
  }
}
