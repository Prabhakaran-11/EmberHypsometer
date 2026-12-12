import { DEFAULT_HYPSOMETER_CONFIG, HypsometerConfig } from './HypsometerConfiguration';
import {
  MeasurementAnalysisResult,
  ReadOnlyElevationInputData,
  RecordedHypsometerMeasurement,
} from './HypsometerState';

/**
 * Computes statistical consistency and uncertainty metrics strictly from
 * calibrated & validated hypsometer recordings (never from raw uncalibrated tubes).
 * Exposes read-only validated boiling data for future phases without computing elevation.
 */
export class MeasurementAnalyzer {
  private readonly config: HypsometerConfig;

  constructor(config: HypsometerConfig = DEFAULT_HYPSOMETER_CONFIG) {
    this.config = config;
  }

  private static readonly UNCERTAINTY_VS_CONFIDENCE_NOTE =
    'Measurement uncertainty (±°C) combines instrument resolution and empirical spread across tubes to bound this apparatus reading. Unlike a statistical confidence interval (which estimates population mean bounds from large random samples), uncertainty here directly reflects physical sensor repeatability and calibration precision.';

  private static readonly REPEATED_OBSERVATIONS_NOTE =
    'Repeating boiling measurements across three independent barometric tubes averages out bounded random fluctuations, exposes single-tube anomalies or cooling drift, and quantifies experimental spread before converting temperature to pressure and altitude.';

  public analyze(measurements: readonly RecordedHypsometerMeasurement[]): MeasurementAnalysisResult {
    const validMeasurements = measurements.filter(
      (m) => m && Number.isFinite(m.correctedTempC) && m.correctedTempC > 0 && m.correctedTempC < 130,
    );
    const count = validMeasurements.length;
    if (count === 0) {
      return {
        count: 0,
        meanTempC: null,
        minTempC: null,
        maxTempC: null,
        rangeC: null,
        stdDevC: null,
        uncertaintyC: null,
        consistent: false,
        consistencyRating: 'incomplete',
        consistencyLabel: 'Incomplete (0/3)',
        uncertaintyLabel: '—',
        summaryText: 'Record valid boiling measurements from Tubes A, B, and C after calibration.',
        uncertaintyVsConfidenceNote: MeasurementAnalyzer.UNCERTAINTY_VS_CONFIDENCE_NOTE,
        repeatedObservationsNote: MeasurementAnalyzer.REPEATED_OBSERVATIONS_NOTE,
      };
    }

    const temps = validMeasurements.map((m) => m.correctedTempC);
    const sum = temps.reduce((acc, v) => acc + v, 0);
    const rawMean = sum / count;
    const meanTempC = Math.round(rawMean * 100) / 100;
    const minTempC = Math.round(Math.min(...temps) * 10) / 10;
    const maxTempC = Math.round(Math.max(...temps) * 10) / 10;
    const rangeC = Math.round((maxTempC - minTempC) * 100) / 100;

    let stdDevC = 0;
    if (count >= 2) {
      const sqSum = temps.reduce((acc, v) => acc + (v - rawMean) * (v - rawMean), 0);
      stdDevC = Math.round(Math.sqrt(sqSum / (count - 1)) * 100) / 100;
    }

    // Combined instrument resolution + empirical spread uncertainty
    const uncertaintyC =
      Math.round(Math.max(this.config.displayResolutionC, stdDevC) * 100) / 100;
    const consistent = count === 3 && rangeC <= this.config.maxConsistentRangeC + 1e-6;
    const uncertaintyLabel = `±${uncertaintyC.toFixed(2)}°C`;

    let consistencyRating: MeasurementAnalysisResult['consistencyRating'];
    let consistencyLabel: string;
    if (count < 3) {
      consistencyRating = 'incomplete';
      consistencyLabel = `Incomplete (${count}/3)`;
    } else if (!consistent) {
      consistencyRating = 'inconsistent';
      consistencyLabel = 'Inconsistent Spread';
    } else if (rangeC <= 0.25) {
      consistencyRating = 'excellent';
      consistencyLabel = 'High Consistency';
    } else if (rangeC <= 0.5) {
      consistencyRating = 'good';
      consistencyLabel = 'Good Consistency';
    } else {
      consistencyRating = 'fair';
      consistencyLabel = 'Acceptable Consistency';
    }

    let summaryText: string;
    if (count < 3) {
      summaryText = `Recorded ${count}/3 tube readings (mean ${meanTempC.toFixed(2)}°C ${uncertaintyLabel}). Collect all 3 tubes to finalize.`;
    } else if (!consistent) {
      summaryText = `Spread ${rangeC.toFixed(2)}°C exceeds ±${this.config.maxConsistentRangeC.toFixed(1)}°C consistency limit — reset and re-verify calibration.`;
    } else {
      summaryText = `Consistent 3-tube mean: ${meanTempC.toFixed(2)}°C ${uncertaintyLabel} (range ${rangeC.toFixed(2)}°C, s = ${stdDevC.toFixed(2)}°C).`;
    }

    return {
      count,
      meanTempC,
      minTempC,
      maxTempC,
      rangeC,
      stdDevC,
      uncertaintyC,
      consistent,
      consistencyRating,
      consistencyLabel,
      uncertaintyLabel,
      summaryText,
      uncertaintyVsConfidenceNote: MeasurementAnalyzer.UNCERTAINTY_VS_CONFIDENCE_NOTE,
      repeatedObservationsNote: MeasurementAnalyzer.REPEATED_OBSERVATIONS_NOTE,
    };
  }

  public buildElevationInputData(
    analysis: MeasurementAnalysisResult,
    atmosphericPressureKpa: number,
    analysisCompleted: boolean,
    tubeMeasurements: readonly RecordedHypsometerMeasurement[] = [],
    calibrationConfirmed = true,
  ): ReadOnlyElevationInputData {
    const validated =
      analysisCompleted &&
      calibrationConfirmed &&
      analysis.count === 3 &&
      analysis.consistent &&
      analysis.meanTempC !== null;

    const fullPrecisionMean =
      validated && tubeMeasurements.length === 3
        ? tubeMeasurements.reduce((acc, m) => acc + m.correctedTempC, 0) / 3
        : analysis.meanTempC;

    return {
      validated,
      meanBoilingTempC: validated ? fullPrecisionMean : null,
      measurementCount: analysis.count,
      atmosphericPressureKpa,
      uncertaintyC: validated ? analysis.uncertaintyC : null,
      stdDevC: validated ? analysis.stdDevC : null,
      tubeMeasurements: tubeMeasurements.map((m) => ({ ...m })),
      calibrationConfirmed,
    };
  }
}
