import { clamp } from '../utils/math';

export type AirflowBand =
  | 'insufficient'
  | 'low'
  | 'moderate'
  | 'optimal'
  | 'excessive';

export interface AirflowCurvePoint {
  readonly airflowPct: number;
  readonly value: number;
}

export interface AirflowSystemConfig {
  readonly minAirflowPct: number;
  readonly maxAirflowPct: number;
  /**
   * Natural chimney draft when draft vent is 100% open and bellows are idle.
   * Rebalanced to 40% (Moderate) so Phase 6 objectives (reach/hold 850C before
   * touching the bellows) remain achievable, while partially closing the draft
   * vent exposes Low (20-40%) and Insufficient (0-20%) bands.
   */
  readonly passiveNaturalDraftPct: number;
  readonly pumpAirflowDeltaPct: number;
  readonly airflowDecayPerSecPct: number;
  readonly pumpCooldownSeconds: number;
  readonly defaultDraftOpeningPct: number;
  readonly minDraftOpeningPct: number;
  readonly maxDraftOpeningPct: number;
  readonly optimalAirflowMinPct: number;
  readonly optimalAirflowMaxPct: number;
  readonly excessiveAirflowMinPct: number;
  readonly insufficientAirflowMaxPct: number;
  readonly targetHoldTemperatureMinC: number;
  readonly targetHoldTemperatureMaxC: number;
  readonly optimalAirflowHoldSeconds: number;
  readonly equilibriumHoldSeconds: number;
  readonly compressionDurationSeconds: number;
  readonly expansionDurationSeconds: number;
  readonly combustionCurve: readonly AirflowCurvePoint[];
  readonly fuelConsumptionCurve: readonly AirflowCurvePoint[];
  readonly flueCoolingCurve: readonly AirflowCurvePoint[];
}

export const DEFAULT_AIRFLOW_CONFIG: AirflowSystemConfig = {
  minAirflowPct: 0,
  maxAirflowPct: 100,
  passiveNaturalDraftPct: 40,
  pumpAirflowDeltaPct: 12,
  airflowDecayPerSecPct: 3,
  pumpCooldownSeconds: 0.6,
  defaultDraftOpeningPct: 100,
  minDraftOpeningPct: 0,
  maxDraftOpeningPct: 100,
  optimalAirflowMinPct: 60,
  optimalAirflowMaxPct: 80,
  excessiveAirflowMinPct: 80,
  insufficientAirflowMaxPct: 20,
  targetHoldTemperatureMinC: 850,
  targetHoldTemperatureMaxC: 950,
  optimalAirflowHoldSeconds: 10,
  equilibriumHoldSeconds: 15,
  compressionDurationSeconds: 0.18,
  expansionDurationSeconds: 0.42,
  combustionCurve: [
    { airflowPct: 0, value: 0.4 },
    { airflowPct: 20, value: 0.7 },
    { airflowPct: 40, value: 1.0 },
    { airflowPct: 60, value: 1.18 },
    { airflowPct: 70, value: 1.25 },
    { airflowPct: 80, value: 1.28 },
    { airflowPct: 90, value: 1.5 },
    { airflowPct: 100, value: 1.56 },
  ],
  fuelConsumptionCurve: [
    { airflowPct: 0, value: 0.6 },
    { airflowPct: 20, value: 0.8 },
    { airflowPct: 40, value: 1.0 },
    { airflowPct: 60, value: 1.1 },
    { airflowPct: 70, value: 1.15 },
    { airflowPct: 80, value: 1.22 },
    { airflowPct: 90, value: 1.72 },
    { airflowPct: 100, value: 1.85 },
  ],
  flueCoolingCurve: [
    { airflowPct: 0, value: 0.9 },
    { airflowPct: 20, value: 0.93 },
    { airflowPct: 40, value: 1.0 },
    { airflowPct: 60, value: 1.2 },
    { airflowPct: 70, value: 1.29 },
    { airflowPct: 80, value: 1.32 },
    { airflowPct: 90, value: 1.33 },
    { airflowPct: 100, value: 1.34 },
  ],
};

export function interpolateAirflowCurve(
  airflowPct: number,
  points: readonly AirflowCurvePoint[],
): number {
  if (points.length === 0) return 1;
  const x = clamp(airflowPct, 0, 100);
  if (x <= points[0].airflowPct) {
    return points[0].value;
  }
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (x <= b.airflowPct) {
      const span = Math.max(0.0001, b.airflowPct - a.airflowPct);
      const t = clamp((x - a.airflowPct) / span, 0, 1);
      return a.value + (b.value - a.value) * t;
    }
  }
  return points[points.length - 1].value;
}

export function classifyAirflowBand(
  effectiveAirflowPct: number,
  config: AirflowSystemConfig = DEFAULT_AIRFLOW_CONFIG,
): AirflowBand {
  const clamped = clamp(effectiveAirflowPct, config.minAirflowPct, config.maxAirflowPct);
  if (clamped < config.insufficientAirflowMaxPct) {
    return 'insufficient';
  }
  if (clamped < 40) {
    return 'low';
  }
  if (clamped < config.optimalAirflowMinPct) {
    return 'moderate';
  }
  if (clamped <= config.optimalAirflowMaxPct) {
    return 'optimal';
  }
  return 'excessive';
}

export function getAirflowBandLabel(band: AirflowBand): string {
  switch (band) {
    case 'insufficient':
      return 'Insufficient Airflow';
    case 'low':
      return 'Low Airflow';
    case 'moderate':
      return 'Moderate Airflow';
    case 'optimal':
      return 'Optimal Airflow';
    case 'excessive':
      return 'Excessive Airflow';
  }
}
