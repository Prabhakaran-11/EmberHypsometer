import { MountainBoilingExperimentSnapshot } from '../barometric/MountainExperimentValidator';
import { HypsometerSnapshot } from '../hypsometer/HypsometerState';
import { ComparativeAnalysisSnapshot } from './ComparativeExperimentAnalyzer';
import { ElevationCalculationSnapshot } from './ElevationState';

export interface HighAltitudeExperimentSnapshot {
  readonly applicable: boolean;
  readonly mountainBoilingCompleted: boolean;
  readonly precisionInTheColdCompleted: boolean;
  readonly heightOfTheMountainCompleted: boolean;
  readonly level2CompletedFlag: false;
  readonly boilingSummary: MountainBoilingExperimentSnapshot;
  readonly comparisonSummary: ComparativeAnalysisSnapshot;
}

/**
 * Coordinates the three Phase 15 Level 2 scientific puzzles:
 *  1. The Mountain Boiling Experiment
 *  2. Precision in the Cold
 *  3. The Height of the Mountain
 *
 * Explicitly preserves Level 2 as NOT completed (reserved for a later phase).
 */
export class HighAltitudeExperimentController {
  public evaluate(params: {
    applicable: boolean;
    boiling: MountainBoilingExperimentSnapshot;
    hypsometer: HypsometerSnapshot;
    elevation: ElevationCalculationSnapshot;
    comparison: ComparativeAnalysisSnapshot;
  }): HighAltitudeExperimentSnapshot {
    const { applicable, boiling, hypsometer, elevation, comparison } = params;

    if (!applicable) {
      return {
        applicable: false,
        mountainBoilingCompleted: false,
        precisionInTheColdCompleted: false,
        heightOfTheMountainCompleted: false,
        level2CompletedFlag: false,
        boilingSummary: boiling,
        comparisonSummary: comparison,
      };
    }

    const mountainBoilingCompleted = boiling.experimentCompleted;
    const precisionInTheColdCompleted =
      hypsometer.coldDrift.isStabilized &&
      hypsometer.calibrationConfirmed &&
      hypsometer.allThreeTubesRecorded &&
      hypsometer.analysisCompleted;
    const heightOfTheMountainCompleted =
      mountainBoilingCompleted &&
      precisionInTheColdCompleted &&
      elevation.puzzleSolved &&
      comparison.comparisonReviewed;

    return {
      applicable: true,
      mountainBoilingCompleted,
      precisionInTheColdCompleted,
      heightOfTheMountainCompleted,
      level2CompletedFlag: false,
      boilingSummary: boiling,
      comparisonSummary: comparison,
    };
  }
}
