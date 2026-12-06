import { calculateReferenceElevationFromPressure } from './ElevationCalculator';
import {
  DEFAULT_ELEVATION_CONFIG,
  ElevationConfig,
} from './ElevationConfiguration';
import {
  ElevationAccuracyAssessment,
  ElevationAccuracyCategory,
  getElevationAccuracyLabel,
} from './ElevationState';

/**
 * Evaluates a player's submitted elevation estimate against the location's
 * reference elevation derived directly from its configured atmospheric pressure.
 */
export class ElevationAccuracyEvaluator {
  private readonly config: ElevationConfig;

  constructor(config: ElevationConfig = DEFAULT_ELEVATION_CONFIG) {
    this.config = config;
  }

  public evaluate(
    estimatedElevationM: number,
    referenceAtmosphericPressureKpa: number,
  ): ElevationAccuracyAssessment {
    const referenceElevationM = calculateReferenceElevationFromPressure(
      referenceAtmosphericPressureKpa,
      this.config,
    );

    if (!Number.isFinite(estimatedElevationM) || !Number.isFinite(referenceElevationM)) {
      return {
        category: 'recalibration_required',
        label: getElevationAccuracyLabel('recalibration_required'),
        referenceElevationM: Number.isFinite(referenceElevationM) ? referenceElevationM : 0,
        absoluteErrorM: Number.POSITIVE_INFINITY,
        signedErrorM: Number.POSITIVE_INFINITY,
        passed: false,
        feedbackText: 'Invalid or non-finite elevation reading. Re-verify calibration and re-run.',
      };
    }

    const signedErrorM = estimatedElevationM - referenceElevationM;
    const absoluteErrorM = Math.abs(signedErrorM);
    const { excellentMaxErrorM, goodMaxErrorM, acceptableMaxErrorM } =
      this.config.accuracyThresholds;

    let category: ElevationAccuracyCategory;
    let passed = true;
    let feedbackText: string;

    if (absoluteErrorM <= excellentMaxErrorM) {
      category = 'excellent';
      feedbackText = `Outstanding precision! Your estimate (${Math.round(estimatedElevationM)} m) is within ${Math.round(absoluteErrorM)} m of the standard-atmosphere reference (${Math.round(referenceElevationM)} m).`;
    } else if (absoluteErrorM <= goodMaxErrorM) {
      category = 'good';
      feedbackText = `Solid survey result! Your estimate (${Math.round(estimatedElevationM)} m) agrees within ${Math.round(absoluteErrorM)} m of the reference (${Math.round(referenceElevationM)} m).`;
    } else if (absoluteErrorM <= acceptableMaxErrorM) {
      category = 'acceptable';
      feedbackText = `Acceptable survey (${Math.round(absoluteErrorM)} m error vs ${Math.round(referenceElevationM)} m reference). Finer hypsometer calibration can tighten this further.`;
    } else {
      category = 'recalibration_required';
      passed = false;
      feedbackText = `Error of ${Math.round(absoluteErrorM)} m exceeds the ${acceptableMaxErrorM} m threshold (reference ${Math.round(referenceElevationM)} m). Re-check zero/scale screws and boil all three tubes cleanly.`;
    }

    return {
      category,
      label: getElevationAccuracyLabel(category),
      referenceElevationM,
      absoluteErrorM,
      signedErrorM,
      passed,
      feedbackText,
    };
  }
}
