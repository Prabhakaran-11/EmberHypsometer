import {
  AirflowBand,
  AirflowSystemConfig,
  classifyAirflowBand,
  DEFAULT_AIRFLOW_CONFIG,
  interpolateAirflowCurve,
} from './AirflowConfiguration';

export interface CombustionEvaluation {
  readonly effectiveAirflowPct: number;
  readonly band: AirflowBand;
  readonly combustionEfficiency: number;
  readonly fuelConsumptionMultiplier: number;
  readonly flueCoolingMultiplier: number;
  readonly charcoalEfficiencyIndex: number;
}

export class CombustionModel {
  private readonly config: AirflowSystemConfig;

  constructor(config: AirflowSystemConfig = DEFAULT_AIRFLOW_CONFIG) {
    this.config = config;
  }

  public evaluate(effectiveAirflowPct: number): CombustionEvaluation {
    const band = classifyAirflowBand(effectiveAirflowPct, this.config);
    const combustionEfficiency = interpolateAirflowCurve(
      effectiveAirflowPct,
      this.config.combustionCurve,
    );
    const fuelConsumptionMultiplier = interpolateAirflowCurve(
      effectiveAirflowPct,
      this.config.fuelConsumptionCurve,
    );
    const flueCoolingMultiplier = interpolateAirflowCurve(
      effectiveAirflowPct,
      this.config.flueCoolingCurve,
    );
    const charcoalEfficiencyIndex =
      fuelConsumptionMultiplier > 0.0001
        ? combustionEfficiency / fuelConsumptionMultiplier
        : 0;

    return {
      effectiveAirflowPct,
      band,
      combustionEfficiency,
      fuelConsumptionMultiplier,
      flueCoolingMultiplier,
      charcoalEfficiencyIndex,
    };
  }
}
