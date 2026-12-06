import { clamp } from '../utils/math';
import {
  AirflowBand,
  AirflowSystemConfig,
  DEFAULT_AIRFLOW_CONFIG,
  getAirflowBandLabel,
} from './AirflowConfiguration';
import { BellowsCyclePhase, ReadOnlyAirflowTelemetry } from './AirflowState';
import { AirPressureSimulation } from './AirPressureSimulation';
import { BellowsController, PumpAttemptResult } from './BellowsController';
import { CombustionEvaluation, CombustionModel } from './CombustionModel';
import { DraftController } from './DraftController';

export interface AirflowStepEvents {
  readonly enteredExpanding: boolean;
  readonly completedCycle: boolean;
  readonly evaluation: CombustionEvaluation;
}

export class AirflowSystem {
  public readonly config: AirflowSystemConfig;
  public readonly bellows: BellowsController;
  public readonly draft: DraftController;
  public readonly pressure: AirPressureSimulation;
  public readonly combustion: CombustionModel;

  private generatedAirflowPct: number;
  private ductPulse = 0;

  constructor(config: AirflowSystemConfig = DEFAULT_AIRFLOW_CONFIG) {
    this.config = config;
    this.bellows = new BellowsController(config);
    this.draft = new DraftController(config);
    this.pressure = new AirPressureSimulation();
    this.combustion = new CombustionModel(config);
    this.generatedAirflowPct = config.passiveNaturalDraftPct;
    this.pressure.reset(this.generatedAirflowPct, this.draft.getDraftOpeningPct());
  }

  public getGeneratedAirflowPct(): number {
    return this.generatedAirflowPct;
  }

  public getDraftOpeningPct(): number {
    return this.draft.getDraftOpeningPct();
  }

  public getEffectiveAirflowPct(): number {
    return this.draft.computeEffectiveAirflowPct(this.generatedAirflowPct);
  }

  public getDuctPulse(): number {
    return this.ductPulse;
  }

  public getEvaluation(): CombustionEvaluation {
    return this.combustion.evaluate(this.getEffectiveAirflowPct());
  }

  public pump(): PumpAttemptResult {
    const res = this.bellows.triggerManualPump(this.generatedAirflowPct);
    if (!res.pumped) {
      return res;
    }

    this.generatedAirflowPct = clamp(
      this.generatedAirflowPct + this.config.pumpAirflowDeltaPct,
      this.config.minAirflowPct,
      this.config.maxAirflowPct,
    );
    this.pressure.injectPumpPulse(0.32);
    this.ductPulse = 1;
    return res;
  }

  public setDraftOpeningPct(nextPct: number): { changed: boolean; draftOpeningPct: number } {
    return this.draft.setDraftOpeningPct(nextPct);
  }

  public step(dt: number): AirflowStepEvents {
    const safeDt = Math.max(0, dt);
    const bellowsEvents = this.bellows.step(safeDt);

    if (safeDt > 0) {
      const target = this.config.passiveNaturalDraftPct;
      if (this.generatedAirflowPct > target) {
        this.generatedAirflowPct = Math.max(
          target,
          this.generatedAirflowPct - this.config.airflowDecayPerSecPct * safeDt,
        );
      } else if (this.generatedAirflowPct < target) {
        this.generatedAirflowPct = Math.min(
          target,
          this.generatedAirflowPct + this.config.airflowDecayPerSecPct * safeDt,
        );
      }

      this.ductPulse = Math.max(0, this.ductPulse - safeDt * 1.8);
    }

    this.pressure.step(safeDt, this.generatedAirflowPct, this.draft.getDraftOpeningPct());
    const evaluation = this.getEvaluation();

    return {
      enteredExpanding: bellowsEvents.enteredExpanding,
      completedCycle: bellowsEvents.completedCycle,
      evaluation,
    };
  }

  public getBand(): AirflowBand {
    return this.getEvaluation().band;
  }

  public getBandLabel(): string {
    return getAirflowBandLabel(this.getBand());
  }

  public getReadOnlyTelemetry(): ReadOnlyAirflowTelemetry {
    const evalNow = this.getEvaluation();
    return {
      generatedAirflowPct: Math.round(this.generatedAirflowPct * 10) / 10,
      draftOpeningPct: this.draft.getDraftOpeningPct(),
      effectiveAirflowPct: Math.round(evalNow.effectiveAirflowPct * 10) / 10,
      airflowBand: evalNow.band,
      normalizedPressure: Math.round(this.pressure.getNormalizedPressure() * 1000) / 1000,
      combustionEfficiency: Math.round(evalNow.combustionEfficiency * 100) / 100,
      fuelConsumptionMultiplier: Math.round(evalNow.fuelConsumptionMultiplier * 100) / 100,
      charcoalEfficiencyIndex: Math.round(evalNow.charcoalEfficiencyIndex * 100) / 100,
      pumpCooldownRemaining: Math.round(this.bellows.getCooldownRemaining() * 100) / 100,
      bellowsPhase: this.bellows.getPhase(),
    };
  }

  public reset(): void {
    this.generatedAirflowPct = this.config.passiveNaturalDraftPct;
    this.ductPulse = 0;
    this.bellows.reset();
    this.draft.reset();
    this.pressure.reset(this.generatedAirflowPct, this.draft.getDraftOpeningPct());
  }

  public restore(params: {
    generatedAirflowPct: number;
    draftOpeningPct: number;
    normalizedPressure: number;
    bellowsPhase: BellowsCyclePhase;
    pumpCooldownRemaining: number;
    pumpCount: number;
    draftAdjusted?: boolean;
  }): void {
    this.generatedAirflowPct = Number.isFinite(params.generatedAirflowPct)
      ? clamp(
          params.generatedAirflowPct,
          this.config.minAirflowPct,
          this.config.maxAirflowPct,
        )
      : this.config.passiveNaturalDraftPct;
    this.ductPulse = 0;
    this.draft.restore(params.draftOpeningPct, params.draftAdjusted);
    this.bellows.restore({
      phase: params.bellowsPhase,
      cooldownRemaining: params.pumpCooldownRemaining,
      pumpCount: params.pumpCount,
    });
    this.pressure.restore(params.normalizedPressure);
  }
}
