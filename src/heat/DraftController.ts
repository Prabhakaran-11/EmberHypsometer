import { clamp } from '../utils/math';
import { AirflowSystemConfig, DEFAULT_AIRFLOW_CONFIG } from './AirflowConfiguration';

export class DraftController {
  private readonly config: AirflowSystemConfig;
  private draftOpeningPct: number;
  private hasAdjusted = false;

  constructor(config: AirflowSystemConfig = DEFAULT_AIRFLOW_CONFIG) {
    this.config = config;
    this.draftOpeningPct = clamp(
      config.defaultDraftOpeningPct,
      config.minDraftOpeningPct,
      config.maxDraftOpeningPct,
    );
  }

  public getDraftOpeningPct(): number {
    return this.draftOpeningPct;
  }

  public getNormalizedOpening(): number {
    return clamp(this.draftOpeningPct / 100, 0, 1);
  }

  public isClosed(): boolean {
    return this.draftOpeningPct <= 5;
  }

  public hasBeenAdjusted(): boolean {
    return this.hasAdjusted;
  }

  public setDraftOpeningPct(nextPct: number): { changed: boolean; draftOpeningPct: number } {
    if (!Number.isFinite(nextPct)) {
      return { changed: false, draftOpeningPct: this.draftOpeningPct };
    }
    const clamped = Math.round(
      clamp(nextPct, this.config.minDraftOpeningPct, this.config.maxDraftOpeningPct),
    );
    const changed = clamped !== this.draftOpeningPct;
    if (changed) {
      this.draftOpeningPct = clamped;
      this.hasAdjusted = true;
    }
    return { changed, draftOpeningPct: this.draftOpeningPct };
  }

  public computeEffectiveAirflowPct(generatedAirflowPct: number): number {
    const gen = clamp(generatedAirflowPct, this.config.minAirflowPct, this.config.maxAirflowPct);
    return clamp(gen * (this.draftOpeningPct / 100), this.config.minAirflowPct, this.config.maxAirflowPct);
  }

  public reset(): void {
    this.draftOpeningPct = clamp(
      this.config.defaultDraftOpeningPct,
      this.config.minDraftOpeningPct,
      this.config.maxDraftOpeningPct,
    );
    this.hasAdjusted = false;
  }

  public restore(draftOpeningPct: number, hasAdjusted = false): void {
    this.draftOpeningPct = Number.isFinite(draftOpeningPct)
      ? Math.round(clamp(draftOpeningPct, this.config.minDraftOpeningPct, this.config.maxDraftOpeningPct))
      : this.config.defaultDraftOpeningPct;
    this.hasAdjusted = Boolean(hasAdjusted || this.draftOpeningPct !== this.config.defaultDraftOpeningPct);
  }
}
