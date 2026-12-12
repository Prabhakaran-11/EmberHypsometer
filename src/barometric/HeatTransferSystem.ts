import { clamp } from '../utils/math';
import { BarometricSystemConfig, DEFAULT_BAROMETRIC_CONFIG } from './BarometricConfiguration';

export interface FurnaceHeatInput {
  readonly furnaceTempC: number;
  readonly furnaceAmbientC: number;
  readonly isLit: boolean;
  readonly thermalEfficiency: number;
  readonly environmentalHeatLossMultiplier?: number;
}

export interface HeatTransferStepResult {
  readonly nextTemperatureC: number;
  readonly netTempRateCPerSec: number;
  readonly excessBoilPower: number;
  readonly incomingHeatRate: number;
  readonly ambientLossRate: number;
  readonly isHeatIsolated: boolean;
}

/**
 * Computes delta-time furnace-to-water sensible heating, ambient heat loss,
 * empty-tube automatic heat isolation, and latent boiling temperature clamping.
 * Never directly assigns furnace temperature to water temperature.
 */
export class HeatTransferSystem {
  private readonly config: BarometricSystemConfig;

  constructor(config: BarometricSystemConfig = DEFAULT_BAROMETRIC_CONFIG) {
    this.config = config;
  }

  public stepTubeThermal(params: {
    dt: number;
    waterMl: number;
    currentTempC: number;
    valvePct: number;
    boilingPointC: number;
    heatInput: FurnaceHeatInput;
  }): HeatTransferStepResult {
    const { dt, waterMl, currentTempC, valvePct, boilingPointC, heatInput } = params;
    const safeDt = Math.max(0, dt);
    const envLossMultiplier = clamp(
      Number.isFinite(heatInput.environmentalHeatLossMultiplier)
        ? (heatInput.environmentalHeatLossMultiplier as number)
        : 1.0,
      0.5,
      2.5,
    );

    // Automatic heat isolation when a tube is empty
    if (waterMl <= 0.001) {
      const coolDelta = Math.max(0, currentTempC - this.config.ambientWaterTempC);
      const coolRate = -coolDelta * this.config.emptyCoolingPerDegreeC * envLossMultiplier;
      const nextTemp = clamp(
        currentTempC + coolRate * safeDt,
        this.config.ambientWaterTempC,
        boilingPointC,
      );
      return {
        nextTemperatureC: nextTemp,
        netTempRateCPerSec: coolRate,
        excessBoilPower: 0,
        incomingHeatRate: 0,
        ambientLossRate: Math.abs(coolRate),
        isHeatIsolated: true,
      };
    }

    const valveRatio = clamp(valvePct / 100, 0, 1);
    const furnaceExcess = Math.max(0, heatInput.furnaceTempC - currentTempC);
    const combustionActivity = heatInput.isLit ? 1.0 : 0.3;
    const furnaceEfficiency = clamp(heatInput.thermalEfficiency, 0.25, 1.25);

    // Thermal inertia scales modestly with water mass relative to 250 mL baseline
    const massFactor = 0.6 + 0.4 * (waterMl / Math.max(1, this.config.initialTubeWaterMl));

    const hasUsableExcess = furnaceExcess >= this.config.minEffectiveFurnaceExcessC;
    const rawHeatInput = hasUsableExcess
      ? furnaceExcess *
        this.config.furnaceGainPerDegreeC *
        this.config.heatTransferEfficiency *
        furnaceEfficiency *
        combustionActivity *
        valveRatio
      : 0;

    const ambientLoss =
      Math.max(0, currentTempC - this.config.ambientWaterTempC) *
      this.config.ambientLossPerDegreeC *
      envLossMultiplier;

    const netHeatPower = rawHeatInput - ambientLoss;
    const sensibleRateCPerSec = netHeatPower / massFactor;

    let nextTemp = currentTempC + sensibleRateCPerSec * safeDt;
    let excessBoilPower = 0;

    // Under vented boiling, incoming heat beyond ambient loss drives vaporization instead of runaway temperature
    if (nextTemp >= boilingPointC && netHeatPower > 0) {
      nextTemp = boilingPointC;
      excessBoilPower = netHeatPower;
    } else if (
      currentTempC >= boilingPointC - 0.15 &&
      netHeatPower > 0
    ) {
      nextTemp = boilingPointC;
      excessBoilPower = netHeatPower;
    }

    nextTemp = clamp(nextTemp, this.config.ambientWaterTempC, boilingPointC);

    const actualRateCPerSec =
      safeDt > 0.0001
        ? (nextTemp - currentTempC) / safeDt
        : sensibleRateCPerSec;

    return {
      nextTemperatureC: nextTemp,
      netTempRateCPerSec: excessBoilPower > 0 ? 0 : actualRateCPerSec,
      excessBoilPower,
      incomingHeatRate: rawHeatInput,
      ambientLossRate: ambientLoss,
      isHeatIsolated: valveRatio <= 0.001 || !hasUsableExcess,
    };
  }
}
