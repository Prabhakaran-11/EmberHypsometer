import { clamp } from '../utils/math';
import {
  BAROMETRIC_TUBE_DESCRIPTORS,
  BarometricSystemConfig,
  DEFAULT_BAROMETRIC_CONFIG,
  TubeId,
} from './BarometricConfiguration';
import { BarometricTube } from './BarometricTube';
import { MeasurementRecorder } from './MeasurementRecorder';
import { RefillOutcome, WaterInventory } from './WaterInventory';

/**
 * Coordinates player interactions with the three barometric tubes and tracks the
 * consecutive stable-boiling stability requirement and Phase 9 experiment completion.
 */
export class TubeController {
  private readonly config: BarometricSystemConfig;
  private selectedTubeId: TubeId = 'tube-left';
  private stableBoilingHoldSeconds = 0;
  private experimentCompleted = false;
  private panelInspected = false;

  constructor(config: BarometricSystemConfig = DEFAULT_BAROMETRIC_CONFIG) {
    this.config = config;
  }

  public getSelectedTubeId(): TubeId {
    return this.selectedTubeId;
  }

  public selectTube(tubeId: TubeId): void {
    this.selectedTubeId = tubeId;
  }

  public getStableBoilingHoldSeconds(): number {
    return this.stableBoilingHoldSeconds;
  }

  public isExperimentCompleted(): boolean {
    return this.experimentCompleted;
  }

  public isPanelInspected(): boolean {
    return this.panelInspected;
  }

  public markPanelInspected(): void {
    this.panelInspected = true;
  }

  public setTubeValve(
    tubes: Record<TubeId, BarometricTube>,
    tubeId: TubeId,
    nextPct: number,
  ): { changed: boolean; valvePct: number } {
    this.selectedTubeId = tubeId;
    this.panelInspected = true;
    return tubes[tubeId].setValvePct(nextPct);
  }

  public refillTube(
    tubes: Record<TubeId, BarometricTube>,
    inventory: WaterInventory,
    tubeId: TubeId,
  ): RefillOutcome {
    this.selectedTubeId = tubeId;
    this.panelInspected = true;
    const prevWater = inventory.getTubeWaterMl(tubeId);
    const outcome = inventory.refillTube(tubeId, this.config.refillBatchMl);
    if (outcome.ok && outcome.addedMl > 0) {
      tubes[tubeId].applyRefillMixing(prevWater, outcome.addedMl);
    }
    return outcome;
  }

  public recordTubeMeasurement(
    tubes: Record<TubeId, BarometricTube>,
    inventory: WaterInventory,
    recorder: MeasurementRecorder,
    tubeId: TubeId,
    boilingPointC: number,
    simTimeSeconds: number,
    hideReferenceValues = false,
  ) {
    this.selectedTubeId = tubeId;
    this.panelInspected = true;
    const tube = tubes[tubeId];
    const outcome = recorder.recordReading({
      tubeId,
      temperatureC: tube.getTemperatureC(),
      boilingPointC,
      waterMl: inventory.getTubeWaterMl(tubeId),
      isBoiling: tube.getIsBoiling(),
      simTimeSeconds,
      hideReferenceValues,
    });
    if (
      outcome.ok &&
      !this.experimentCompleted &&
      this.stableBoilingHoldSeconds >= this.config.stableBoilingHoldSeconds - 1e-4 &&
      recorder.areAllValid()
    ) {
      this.experimentCompleted = true;
    }
    return outcome;
  }

  public stepHoldAndCompletion(
    dt: number,
    tubes: Record<TubeId, BarometricTube>,
    recorder: MeasurementRecorder,
    externalHoldGateMet = true,
  ): { allThreeBoiling: boolean; justCompletedExperiment: boolean } {
    const allThreeBoiling = BAROMETRIC_TUBE_DESCRIPTORS.every(
      (desc) => tubes[desc.id].getIsStableBoiling(),
    );

    if (allThreeBoiling && externalHoldGateMet) {
      this.stableBoilingHoldSeconds = Math.min(
        this.config.stableBoilingHoldSeconds,
        this.stableBoilingHoldSeconds + Math.max(0, dt),
      );
    } else if (this.stableBoilingHoldSeconds < this.config.stableBoilingHoldSeconds) {
      // Strict consecutive stability rule prior to fulfilling the hold window
      this.stableBoilingHoldSeconds = 0;
    }

    const holdMet =
      this.stableBoilingHoldSeconds >= this.config.stableBoilingHoldSeconds - 1e-4;
    const measurementsMet = recorder.areAllValid();

    let justCompletedExperiment = false;
    if (!this.experimentCompleted && holdMet && measurementsMet) {
      this.experimentCompleted = true;
      justCompletedExperiment = true;
    }

    return { allThreeBoiling, justCompletedExperiment };
  }

  public restore(params: {
    selectedTubeId?: TubeId;
    stableBoilingHoldSeconds?: number;
    panelInspected?: boolean;
    experimentCompleted?: boolean;
  }): void {
    this.selectedTubeId = params.selectedTubeId ?? 'tube-left';
    this.stableBoilingHoldSeconds =
      typeof params.stableBoilingHoldSeconds === 'number' &&
      Number.isFinite(params.stableBoilingHoldSeconds)
        ? clamp(params.stableBoilingHoldSeconds, 0, this.config.stableBoilingHoldSeconds)
        : 0;
    this.panelInspected = Boolean(params.panelInspected);
    this.experimentCompleted = Boolean(params.experimentCompleted);
  }

  public reset(): void {
    this.selectedTubeId = 'tube-left';
    this.stableBoilingHoldSeconds = 0;
    this.experimentCompleted = false;
    this.panelInspected = false;
  }
}
