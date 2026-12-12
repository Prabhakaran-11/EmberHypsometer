import { clamp } from '../utils/math';
import { AtmosphericPressureModel } from './AtmosphericPressureModel';
import {
  BAROMETRIC_TUBE_DESCRIPTORS,
  BarometricSystemConfig,
  DEFAULT_BAROMETRIC_CONFIG,
  isValidTubeId,
  TubeId,
} from './BarometricConfiguration';
import { BarometricTube, BarometricTubeSnapshot } from './BarometricTube';
import { BoilingPointModel } from './BoilingPointModel';
import { FurnaceHeatInput, HeatTransferSystem } from './HeatTransferSystem';
import { MeasurementRecorder, RecordAttemptOutcome } from './MeasurementRecorder';
import { SteamSystem } from './SteamSystem';
import { TubeController } from './TubeController';
import { RefillOutcome, WaterInventory } from './WaterInventory';

export type BarometricWarningCode =
  | 'none'
  | 'insufficient_furnace_heat'
  | 'low_water'
  | 'empty_tube_isolated'
  | 'unstable_boiling'
  | 'experiment_complete';

export interface BarometricSimulationSnapshot {
  readonly atmosphericPressureKpa: number;
  readonly theoreticalBoilingPointC: number;
  readonly reservoirMl: number;
  readonly initialReservoirMl: number;
  readonly refillBatchMl: number;
  readonly maxTubeCapacityMl: number;
  readonly totalEvaporatedMl: number;
  readonly selectedTubeId: TubeId;
  readonly tubes: readonly BarometricTubeSnapshot[];
  readonly allTubesBoiling: boolean;
  readonly boilingTubeCount: number;
  readonly anyLowWater: boolean;
  readonly anyEmpty: boolean;
  readonly anyValveAdjusted: boolean;
  readonly waterPrepared: boolean;
  readonly totalRefillsPerformed: number;
  readonly environmentalHeatLossMultiplier: number;
  readonly stableBoilingHoldSeconds: number;
  readonly stableBoilingHoldDurationSeconds: number;
  readonly holdRequirementMet: boolean;
  readonly validMeasurementsCount: number;
  readonly allMeasurementsRecorded: boolean;
  readonly averageRecordedTempC: number | null;
  readonly panelInspected: boolean;
  readonly experimentCompleted: boolean;
  readonly furnaceHeatSufficient: boolean;
  readonly maxBubbleIntensity: number;
  readonly maxSteamIntensity: number;
  readonly activeStatusNotice: string | null;
}

export interface ReadOnlyHypsometerCalibrationData {
  readonly atmosphericPressureKpa: number;
  readonly theoreticalBoilingPointC: number;
  readonly allMeasurementsValid: boolean;
  readonly averageMeasuredBoilingPointC: number | null;
  readonly stableBoilingVerified: boolean;
  readonly readingsByTube: Record<TubeId, number | null>;
}

export interface BarometricStepEvents {
  readonly enteredBoilingTubes: TubeId[];
  readonly enteredLowWaterTubes: TubeId[];
  readonly becameEmptyTubes: TubeId[];
  readonly allThreeBoilingNow: boolean;
  readonly experimentJustCompleted: boolean;
  readonly totalEvaporatedStepMl: number;
}

export class BarometricSimulation {
  public readonly config: BarometricSystemConfig;
  public readonly pressureModel: AtmosphericPressureModel;
  public readonly boilingModel: BoilingPointModel;
  public readonly inventory: WaterInventory;
  public readonly heatTransfer: HeatTransferSystem;
  public readonly steamSystem: SteamSystem;
  public readonly recorder: MeasurementRecorder;
  public readonly controller: TubeController;

  private readonly tubes: Record<TubeId, BarometricTube>;
  private simTimeSeconds = 0;
  private anyValveAdjusted = false;
  private totalRefillsPerformed = 0;
  private lastEnvironmentalHeatLossMultiplier = 1.0;
  private lastFurnaceHeatSufficient = false;

  constructor(config: BarometricSystemConfig = DEFAULT_BAROMETRIC_CONFIG) {
    this.config = config;
    this.pressureModel = new AtmosphericPressureModel(config);
    this.boilingModel = new BoilingPointModel();
    this.inventory = new WaterInventory(config);
    this.heatTransfer = new HeatTransferSystem(config);
    this.steamSystem = new SteamSystem(config);
    this.recorder = new MeasurementRecorder(config);
    this.controller = new TubeController(config);

    this.tubes = {
      'tube-left': new BarometricTube(BAROMETRIC_TUBE_DESCRIPTORS[0], config),
      'tube-center': new BarometricTube(BAROMETRIC_TUBE_DESCRIPTORS[1], config),
      'tube-right': new BarometricTube(BAROMETRIC_TUBE_DESCRIPTORS[2], config),
    };
  }

  public getTube(tubeId: TubeId): BarometricTube {
    return this.tubes[tubeId];
  }

  public getBoilingPointC(): number {
    return this.boilingModel.calculateBoilingPointC(this.pressureModel.getPressureKpa());
  }

  public setAtmosphericPressureKpa(nextKpa: number): number {
    const clean = this.pressureModel.setPressureKpa(nextKpa);
    const bp = this.getBoilingPointC();
    for (const desc of BAROMETRIC_TUBE_DESCRIPTORS) {
      const tube = this.tubes[desc.id];
      const waterMl = this.inventory.getTubeWaterMl(desc.id);
      if (tube.getTemperatureC() > bp) {
        tube.restore(bp, tube.getValvePct(), waterMl, bp);
      } else {
        tube.refreshStateFlags(waterMl, bp, 0);
      }
    }
    return clean;
  }

  public selectTube(tubeId: TubeId): void {
    this.controller.selectTube(tubeId);
  }

  public markPanelInspected(): void {
    this.controller.markPanelInspected();
  }

  public setTubeValve(tubeId: TubeId, nextPct: number): { changed: boolean; valvePct: number } {
    const res = this.controller.setTubeValve(this.tubes, tubeId, nextPct);
    if (res.changed) {
      this.anyValveAdjusted = true;
    }
    const bp = this.getBoilingPointC();
    this.tubes[tubeId].refreshStateFlags(this.inventory.getTubeWaterMl(tubeId), bp, 0);
    return res;
  }

  public refillTube(tubeId: TubeId): RefillOutcome {
    const outcome = this.controller.refillTube(this.tubes, this.inventory, tubeId);
    if (outcome.ok && outcome.addedMl > 0) {
      this.totalRefillsPerformed += 1;
    }
    const bp = this.getBoilingPointC();
    this.tubes[tubeId].refreshStateFlags(this.inventory.getTubeWaterMl(tubeId), bp, 0);
    return outcome;
  }

  public recordMeasurement(tubeId: TubeId, hideReferenceValues = false): RecordAttemptOutcome {
    return this.controller.recordTubeMeasurement(
      this.tubes,
      this.inventory,
      this.recorder,
      tubeId,
      this.getBoilingPointC(),
      this.simTimeSeconds,
      hideReferenceValues,
    );
  }

  public step(
    dt: number,
    heatInput: FurnaceHeatInput,
    options?: {
      externalHoldGateMet?: boolean;
    },
  ): BarometricStepEvents {
    const safeDt = Math.max(0, dt);
    this.simTimeSeconds += safeDt;

    const boilingPointC = this.getBoilingPointC();
    const envLossMult = clamp(
      Number.isFinite(heatInput.environmentalHeatLossMultiplier)
        ? (heatInput.environmentalHeatLossMultiplier as number)
        : 1.0,
      0.5,
      2.5,
    );
    this.lastEnvironmentalHeatLossMultiplier = envLossMult;
    const enteredBoilingTubes: TubeId[] = [];
    const enteredLowWaterTubes: TubeId[] = [];
    const becameEmptyTubes: TubeId[] = [];

    const prevAllBoiling = BAROMETRIC_TUBE_DESCRIPTORS.every(
      (d) => this.tubes[d.id].getIsStableBoiling(),
    );

    // Check whether furnace could boil water at 85% valve opening
    const testTransfer =
      Math.max(0, heatInput.furnaceTempC - boilingPointC) *
      this.config.furnaceGainPerDegreeC *
      this.config.heatTransferEfficiency *
      clamp(heatInput.thermalEfficiency, 0.25, 1.25) *
      (heatInput.isLit ? 1.0 : 0.3) *
      0.85;
    const steadyAmbientLossAtBp =
      (boilingPointC - this.config.ambientWaterTempC) *
      this.config.ambientLossPerDegreeC *
      envLossMult;
    this.lastFurnaceHeatSufficient = heatInput.isLit && testTransfer > steadyAmbientLossAtBp;

    let totalEvaporatedStepMl = 0;
    for (const desc of BAROMETRIC_TUBE_DESCRIPTORS) {
      const tube = this.tubes[desc.id];
      const prevWater = this.inventory.getTubeWaterMl(desc.id);
      const prevWasLow = prevWater > 0.001 && prevWater <= this.config.lowWaterThresholdMl;
      const prevWasEmpty = prevWater <= 0.001;
      const prevWasBoiling = tube.getIsBoiling();

      const { evaporatedMl } = tube.step({
        dt: safeDt,
        waterMl: prevWater,
        boilingPointC,
        heatInput,
        heatTransfer: this.heatTransfer,
        steamSystem: this.steamSystem,
      });

      if (evaporatedMl > 0) {
        this.inventory.consumeEvaporation(desc.id, evaporatedMl);
        totalEvaporatedStepMl += evaporatedMl;
      }

      const nextWater = this.inventory.getTubeWaterMl(desc.id);
      if (prevWasEmpty === false && nextWater <= 0.001) {
        tube.refreshStateFlags(0, boilingPointC, 0);
        becameEmptyTubes.push(desc.id);
      } else if (!prevWasLow && nextWater > 0.001 && nextWater <= this.config.lowWaterThresholdMl) {
        enteredLowWaterTubes.push(desc.id);
      }

      if (!prevWasBoiling && tube.getIsBoiling()) {
        enteredBoilingTubes.push(desc.id);
      }
    }

    const holdRes = this.controller.stepHoldAndCompletion(
      safeDt,
      this.tubes,
      this.recorder,
      options?.externalHoldGateMet ?? true,
    );

    return {
      enteredBoilingTubes,
      enteredLowWaterTubes,
      becameEmptyTubes,
      allThreeBoilingNow: !prevAllBoiling && holdRes.allThreeBoiling,
      experimentJustCompleted: holdRes.justCompletedExperiment,
      totalEvaporatedStepMl,
    };
  }

  public getReadOnlyHypsometerData(): ReadOnlyHypsometerCalibrationData {
    return {
      atmosphericPressureKpa: Math.round(this.pressureModel.getPressureKpa() * 100) / 100,
      theoreticalBoilingPointC: Math.round(this.getBoilingPointC() * 10) / 10,
      allMeasurementsValid: this.recorder.areAllValid(),
      averageMeasuredBoilingPointC: this.recorder.getAverageRecordedTempC(),
      stableBoilingVerified:
        this.controller.getStableBoilingHoldSeconds() >=
        this.config.stableBoilingHoldSeconds - 1e-4,
      readingsByTube: {
        'tube-left': this.recorder.getRecord('tube-left').temperatureC,
        'tube-center': this.recorder.getRecord('tube-center').temperatureC,
        'tube-right': this.recorder.getRecord('tube-right').temperatureC,
      },
    };
  }

  public getSnapshot(hideReferenceValues = false): BarometricSimulationSnapshot {
    const bp = this.getBoilingPointC();
    const tubeSnaps = BAROMETRIC_TUBE_DESCRIPTORS.map((desc) => {
      const rec = this.recorder.getRecord(desc.id);
      return this.tubes[desc.id].toSnapshot(
        this.inventory.getTubeWaterMl(desc.id),
        bp,
        rec.temperatureC,
        rec.valid,
        rec.recordedAtSeconds,
      );
    });

    const boilingCount = tubeSnaps.filter((t) => t.isStableBoiling).length;
    const allBoiling = boilingCount === tubeSnaps.length;
    const anyLowWater = tubeSnaps.some((t) => t.isLowWater);
    const anyEmpty = tubeSnaps.some((t) => t.isEmpty);
    const maxBubbleIntensity = Math.max(...tubeSnaps.map((t) => t.bubbleIntensity));
    const maxSteamIntensity = Math.max(...tubeSnaps.map((t) => t.steamIntensity));
    const holdSeconds = this.controller.getStableBoilingHoldSeconds();
    const holdRequirementMet = holdSeconds >= this.config.stableBoilingHoldSeconds - 1e-4;
    const validMeasurementsCount = this.recorder.getValidCount();

    let activeStatusNotice: string | null = null;
    if (anyEmpty) {
      activeStatusNotice = 'Empty tube isolated from furnace heat — refill (+100 mL) to resume heating.';
    } else if (anyLowWater) {
      activeStatusNotice = 'Low water warning (≤ 80 mL) — refill column from water reservoir soon.';
    } else if (!this.lastFurnaceHeatSufficient) {
      activeStatusNotice = 'Furnace heat insufficient — fire Cinder Hearth to boil water columns.';
    } else if (this.controller.isExperimentCompleted()) {
      activeStatusNotice = 'Boiling Point Experiment complete — all 3 tube temperatures recorded.';
    } else if (allBoiling && !holdRequirementMet) {
      activeStatusNotice = hideReferenceValues
        ? `All 3 tubes boiling cleanly at local equilibrium — hold stability (${holdSeconds.toFixed(1)}/${this.config.stableBoilingHoldSeconds}s).`
        : `All 3 tubes boiling cleanly at ${bp.toFixed(1)}°C — hold stability (${holdSeconds.toFixed(1)}/${this.config.stableBoilingHoldSeconds}s).`;
    }

    return {
      atmosphericPressureKpa: Math.round(this.pressureModel.getPressureKpa() * 100) / 100,
      theoreticalBoilingPointC: Math.round(bp * 10) / 10,
      reservoirMl: Math.round(this.inventory.getReservoirMl() * 10) / 10,
      initialReservoirMl: this.config.initialReservoirMl,
      refillBatchMl: this.config.refillBatchMl,
      maxTubeCapacityMl: this.config.maxTubeCapacityMl,
      totalEvaporatedMl: Math.round(this.inventory.getTotalEvaporatedMl() * 10) / 10,
      selectedTubeId: this.controller.getSelectedTubeId(),
      tubes: tubeSnaps,
      allTubesBoiling: allBoiling,
      boilingTubeCount: boilingCount,
      anyLowWater,
      anyEmpty,
      anyValveAdjusted: this.anyValveAdjusted,
      waterPrepared:
        this.totalRefillsPerformed > 0 ||
        this.inventory.getReservoirMl() < this.config.initialReservoirMl - 0.5,
      totalRefillsPerformed: this.totalRefillsPerformed,
      environmentalHeatLossMultiplier:
        Math.round(this.lastEnvironmentalHeatLossMultiplier * 100) / 100,
      stableBoilingHoldSeconds: Math.round(holdSeconds * 10) / 10,
      stableBoilingHoldDurationSeconds: this.config.stableBoilingHoldSeconds,
      holdRequirementMet,
      validMeasurementsCount,
      allMeasurementsRecorded: this.recorder.areAllValid(),
      averageRecordedTempC: this.recorder.getAverageRecordedTempC(),
      panelInspected: this.controller.isPanelInspected(),
      experimentCompleted: this.controller.isExperimentCompleted(),
      furnaceHeatSufficient: this.lastFurnaceHeatSufficient,
      maxBubbleIntensity,
      maxSteamIntensity,
      activeStatusNotice,
    };
  }

  public restore(saved: {
    atmosphericPressureKpa: number;
    reservoirMl: number;
    totalEvaporatedMl?: number;
    selectedTubeId: TubeId;
    stableBoilingHoldSeconds: number;
    panelInspected: boolean;
    experimentCompleted: boolean;
    anyValveAdjusted?: boolean;
    totalRefillsPerformed?: number;
    tubes: Array<{
      id: TubeId;
      waterMl: number;
      temperatureC: number;
      valvePct: number;
      recordedTempC: number | null;
      recordedAtSeconds: number | null;
    }>;
  }): void {
    const cleanPressure = this.pressureModel.setPressureKpa(saved.atmosphericPressureKpa);
    const bp = this.boilingModel.calculateBoilingPointC(cleanPressure);

    const waterLevels: Partial<Record<TubeId, number>> = {};
    const recordMap: Partial<
      Record<TubeId, { temperatureC: number | null; recordedAtSeconds: number | null }>
    > = {};

    for (const t of saved.tubes) {
      if (isValidTubeId(t.id)) {
        waterLevels[t.id] = t.waterMl;
        recordMap[t.id] = {
          temperatureC: t.recordedTempC,
          recordedAtSeconds: t.recordedAtSeconds,
        };
      }
    }

    this.inventory.restore(saved.reservoirMl, waterLevels, saved.totalEvaporatedMl);

    for (const desc of BAROMETRIC_TUBE_DESCRIPTORS) {
      const savedTube = saved.tubes.find((t) => t.id === desc.id);
      const cleanWater = this.inventory.getTubeWaterMl(desc.id);
      this.tubes[desc.id].restore(
        savedTube?.temperatureC ?? this.config.ambientWaterTempC,
        savedTube?.valvePct ?? desc.defaultValvePct,
        cleanWater,
        bp,
      );
    }

    this.recorder.restore(recordMap, bp);
    this.controller.restore({
      selectedTubeId: isValidTubeId(saved.selectedTubeId) ? saved.selectedTubeId : 'tube-left',
      stableBoilingHoldSeconds: saved.stableBoilingHoldSeconds,
      panelInspected: saved.panelInspected,
      experimentCompleted: saved.experimentCompleted,
    });
    this.anyValveAdjusted = Boolean(saved.anyValveAdjusted);
    this.totalRefillsPerformed =
      typeof saved.totalRefillsPerformed === 'number' && Number.isFinite(saved.totalRefillsPerformed)
        ? Math.max(0, Math.floor(saved.totalRefillsPerformed))
        : this.inventory.getReservoirMl() < this.config.initialReservoirMl - 0.5
          ? 1
          : 0;
  }

  public reset(): void {
    this.simTimeSeconds = 0;
    this.anyValveAdjusted = false;
    this.totalRefillsPerformed = 0;
    this.lastEnvironmentalHeatLossMultiplier = 1.0;
    this.lastFurnaceHeatSufficient = false;
    this.pressureModel.reset();
    this.inventory.reset();
    this.recorder.reset();
    this.controller.reset();
    for (let i = 0; i < BAROMETRIC_TUBE_DESCRIPTORS.length; i++) {
      const desc = BAROMETRIC_TUBE_DESCRIPTORS[i];
      this.tubes[desc.id].reset(desc);
    }
  }
}
