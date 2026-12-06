import { AirflowBand } from './AirflowConfiguration';

export type BellowsCyclePhase = 'idle' | 'compressing' | 'expanding';

export const VALID_BELLOWS_CYCLE_PHASES: readonly BellowsCyclePhase[] = [
  'idle',
  'compressing',
  'expanding',
];

export function isValidBellowsCyclePhase(value: unknown): value is BellowsCyclePhase {
  return (
    typeof value === 'string' &&
    VALID_BELLOWS_CYCLE_PHASES.includes(value as BellowsCyclePhase)
  );
}

export function getBellowsPhaseLabel(phase: BellowsCyclePhase): string {
  switch (phase) {
    case 'idle':
      return 'Resting';
    case 'compressing':
      return 'Compressing';
    case 'expanding':
      return 'Expanding';
  }
}

export interface ReadOnlyAirflowTelemetry {
  readonly generatedAirflowPct: number;
  readonly draftOpeningPct: number;
  readonly effectiveAirflowPct: number;
  readonly airflowBand: AirflowBand;
  readonly normalizedPressure: number;
  readonly combustionEfficiency: number;
  readonly fuelConsumptionMultiplier: number;
  readonly charcoalEfficiencyIndex: number;
  readonly pumpCooldownRemaining: number;
  readonly bellowsPhase: BellowsCyclePhase;
}

/**
 * Interface reserved for Phase 8+ coupled bronze gear automation
 * driving the bellows crank mechanically (inactive during Phase 7).
 */
export interface CoupledGearBellowsAutomationTarget {
  readonly gearCoupled: boolean;
  readonly targetCadenceHz: number;
  readonly torqueRatio: number;
  readonly automatedAirflowTargetPct: number;
}
