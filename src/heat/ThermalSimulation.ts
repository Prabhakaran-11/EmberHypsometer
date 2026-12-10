import { clamp } from '../utils/math';
import {
  classifyHeatBand,
  DEFAULT_HEAT_CONFIG,
  HeatBand,
  HeatSystemConfig,
} from './HeatConfiguration';

export interface ThermalStepInput {
  dt: number;
  isBurning: boolean;
  isIgniting: boolean;
  fuelRatio: number;
  combustionEfficiency?: number;
  flueCoolingMultiplier?: number;
  environmentalHeatLossMultiplier?: number;
}

export interface ThermalStepOutput {
  temperatureC: number;
  netRateCPerSec: number;
  heatBand: HeatBand;
  isOverheating: boolean;
}

export class ThermalSimulation {
  private readonly config: HeatSystemConfig;
  private temperatureC: number;
  private thermalEfficiency: number;
  private lastNetRateCPerSec = 0;

  constructor(config: HeatSystemConfig = DEFAULT_HEAT_CONFIG) {
    this.config = config;
    this.temperatureC = config.ambientTemperatureC;
    this.thermalEfficiency = config.thermalEfficiency;
  }

  public getTemperatureC(): number {
    return this.temperatureC;
  }

  public getAmbientTemperatureC(): number {
    return this.config.ambientTemperatureC;
  }

  public getMaxTemperatureC(): number {
    return this.config.maxTemperatureC;
  }

  public getThermalEfficiency(): number {
    return this.thermalEfficiency;
  }

  public setThermalEfficiency(efficiency: number): void {
    this.thermalEfficiency = Number.isFinite(efficiency) ? clamp(efficiency, 0.2, 2.0) : 1.0;
  }

  public getLastNetRateCPerSec(): number {
    return this.lastNetRateCPerSec;
  }

  public getHeatBand(): HeatBand {
    return classifyHeatBand(this.temperatureC, this.config);
  }

  public isOverheating(): boolean {
    return this.temperatureC > this.config.optimalHeatMaxC;
  }

  public getNormalizedHeat(): number {
    const span = this.config.maxTemperatureC - this.config.ambientTemperatureC;
    if (span <= 0) return 0;
    return clamp((this.temperatureC - this.config.ambientTemperatureC) / span, 0, 1);
  }

  public step(input: ThermalStepInput): ThermalStepOutput {
    const dt = Math.max(0, input.dt);
    if (dt === 0) {
      return {
        temperatureC: this.temperatureC,
        netRateCPerSec: this.lastNetRateCPerSec,
        heatBand: this.getHeatBand(),
        isOverheating: this.isOverheating(),
      };
    }

    const prevTemp = this.temperatureC;
    const excessAboveAmbient = Math.max(0, prevTemp - this.config.ambientTemperatureC);
    const envLossMult = Number.isFinite(input.environmentalHeatLossMultiplier)
      ? clamp(input.environmentalHeatLossMultiplier as number, 0.5, 2.0)
      : 1.0;

    if (input.isBurning && input.fuelRatio > 0) {
      // Fuel-dependent heat generation scaled by thermal & airflow combustion efficiency
      const fuelFactor = 0.84 + 0.28 * clamp(input.fuelRatio, 0, 1);
      const combustionMult = Number.isFinite(input.combustionEfficiency)
        ? clamp(input.combustionEfficiency as number, 0.2, 2.0)
        : 1.0;
      const flueCoolingMult = Number.isFinite(input.flueCoolingMultiplier)
        ? clamp(input.flueCoolingMultiplier as number, 0.5, 1.8)
        : 1.0;
      const ignitionBoost = input.isIgniting ? this.config.ignitionBoostCPerSec : 0;
      const heatGain =
        (this.config.baseHeatGenerationCPerSec * fuelFactor * combustionMult + ignitionBoost) *
        this.thermalEfficiency;
      const heatLoss =
        excessAboveAmbient * this.config.activeCoolingCoefficient * flueCoolingMult * envLossMult;

      const dT = heatGain - heatLoss;
      this.temperatureC = clamp(
        prevTemp + dT * dt,
        this.config.ambientTemperatureC,
        this.config.maxTemperatureC,
      );
      this.lastNetRateCPerSec = (this.temperatureC - prevTemp) / dt;
    } else {
      // Gradual passive cooling back toward ambient temperature
      if (excessAboveAmbient <= 0.05) {
        this.temperatureC = this.config.ambientTemperatureC;
        this.lastNetRateCPerSec = 0;
      } else {
        const coolingRate =
          Math.max(
            this.config.minPassiveDropCPerSec,
            excessAboveAmbient * this.config.passiveCoolingCoefficient,
          ) * envLossMult;
        const drop = Math.min(excessAboveAmbient, coolingRate * dt);
        this.temperatureC = clamp(
          prevTemp - drop,
          this.config.ambientTemperatureC,
          this.config.maxTemperatureC,
        );
        if (this.temperatureC - this.config.ambientTemperatureC < 0.05) {
          this.temperatureC = this.config.ambientTemperatureC;
        }
        this.lastNetRateCPerSec = (this.temperatureC - prevTemp) / dt;
      }
    }

    return {
      temperatureC: this.temperatureC,
      netRateCPerSec: this.lastNetRateCPerSec,
      heatBand: this.getHeatBand(),
      isOverheating: this.isOverheating(),
    };
  }

  public reset(): void {
    this.temperatureC = this.config.ambientTemperatureC;
    this.thermalEfficiency = this.config.thermalEfficiency;
    this.lastNetRateCPerSec = 0;
  }

  public restore(temperatureC: number): void {
    this.temperatureC = Number.isFinite(temperatureC)
      ? clamp(temperatureC, this.config.ambientTemperatureC, this.config.maxTemperatureC)
      : this.config.ambientTemperatureC;
    this.lastNetRateCPerSec = 0;
  }
}
