import { clamp } from '../utils/math';
import { DEFAULT_HYPSOMETER_CONFIG, HypsometerConfig } from './HypsometerConfiguration';

/**
 * Simplified two-point linear scientific calibration model:
 *
 *   Raw reading       = True temperature * instrumentScaleFactor + instrumentOffsetC + noise
 *   Corrected reading = (Raw reading - estimatedOffsetC) / estimatedScaleFactor
 *
 * Adjusting estimatedOffsetC / estimatedScaleFactor never alters the underlying water
 * temperature or atmospheric pressure; it adjusts only the instrument's calibration transform.
 */
export class CalibrationModel {
  private readonly config: HypsometerConfig;

  constructor(config: HypsometerConfig = DEFAULT_HYPSOMETER_CONFIG) {
    this.config = config;
  }

  public computeRawReading(sensorTrueTempC: number, noiseC: number): number {
    const raw =
      sensorTrueTempC * this.config.instrumentScaleFactor +
      this.config.instrumentOffsetC +
      noiseC;
    return this.quantizeToDisplay(raw);
  }

  public computeUnquantizedRawReading(sensorTrueTempC: number, noiseC: number): number {
    return (
      sensorTrueTempC * this.config.instrumentScaleFactor +
      this.config.instrumentOffsetC +
      noiseC
    );
  }

  public computeCorrectedReading(
    rawReadingC: number,
    estimatedOffsetC: number,
    estimatedScaleFactor: number,
  ): number {
    const safeScale = Math.max(0.5, Number.isFinite(estimatedScaleFactor) ? estimatedScaleFactor : 1);
    const safeOffset = Number.isFinite(estimatedOffsetC) ? estimatedOffsetC : 0;
    const corrected = (rawReadingC - safeOffset) / safeScale;
    return this.quantizeToDisplay(corrected);
  }

  public computeExpectedCorrectedTemp(
    trueTempC: number,
    estimatedOffsetC: number,
    estimatedScaleFactor: number,
  ): number {
    const idealRaw =
      trueTempC * this.config.instrumentScaleFactor + this.config.instrumentOffsetC;
    const safeScale = Math.max(0.5, estimatedScaleFactor);
    return (idealRaw - estimatedOffsetC) / safeScale;
  }

  public computeErrorC(measuredTempC: number, referenceTempC: number): number {
    return Math.round((measuredTempC - referenceTempC) * 100) / 100;
  }

  public isWithinTolerance(measuredTempC: number, referenceTempC: number): boolean {
    return Math.abs(measuredTempC - referenceTempC) <= this.config.acceptableCalibrationErrorC + 1e-6;
  }

  public quantizeToDisplay(valueC: number): number {
    const res = Math.max(0.01, this.config.displayResolutionC);
    const rounded = Math.round(valueC / res) * res;
    return Math.round(clamp(rounded, -50, 250) * 100) / 100;
  }
}
