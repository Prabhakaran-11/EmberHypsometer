import { isValidTubeId, TubeId } from '../barometric/BarometricConfiguration';
import { ReadOnlyElevationInputData } from '../hypsometer/HypsometerState';
import { AtmosphericPressureCalculator } from './AtmosphericPressureCalculator';
import { ElevationAccuracyEvaluator } from './ElevationAccuracyEvaluator';
import { ElevationCalculator } from './ElevationCalculator';
import {
  DEFAULT_ELEVATION_CONFIG,
  ELEVATION_PUZZLE_HINTS,
  ElevationConfig,
  HIGH_RIDGE_ELEVATION_HINTS,
} from './ElevationConfiguration';
import { LEVEL_1_ID, LEVEL_2_ID } from '../progression/LevelProgressionManager';
import {
  ElevationAccuracyAssessment,
  ElevationCalculationSnapshot,
  ElevationCalculationStage,
  ElevationUncertaintyResult,
  getElevationStageIndex,
  getElevationStageLabel,
  ImportedTubeReading,
  ScientificJournalEntry,
} from './ElevationState';
import { ScientificObservationJournal } from './ScientificObservationJournal';
import { UncertaintyCalculator } from './UncertaintyCalculator';

export interface ElevationStageActionOutcome {
  readonly ok: boolean;
  readonly stage: ElevationCalculationStage;
  readonly reason: string | null;
  readonly submittedEntry?: ScientificJournalEntry;
}

export interface PersistedElevationState {
  readonly stage: ElevationCalculationStage;
  readonly panelInspected: boolean;
  readonly puzzleSolved: boolean;
  readonly hintLevel: number;
  readonly sourceSignature: string | null;
  readonly importedMeasurements: readonly ImportedTubeReading[];
  readonly uncertaintyC: number | null;
  readonly stdDevC: number | null;
  readonly journalEntries: readonly ScientificJournalEntry[];
}

export interface ElevationControllerOptions {
  readonly levelId?: string;
  readonly chartMaxElevationM?: number;
  readonly rejectInvalidJournalSubmissions?: boolean;
}

export interface SubmitElevationContext {
  readonly charcoalConsumed?: number | null;
  readonly waterConsumedMl?: number | null;
}

const VALID_TUBE_ORDER: readonly TubeId[] = ['tube-left', 'tube-center', 'tube-right'];

/**
 * Coordinates the 6-stage Phase 11 elevation calculation workflow strictly from
 * validated hypsometer boiling-point measurements (never from hidden pressure).
 */
export class ElevationController {
  public readonly config: ElevationConfig;
  public readonly pressureCalculator: AtmosphericPressureCalculator;
  public readonly elevationCalculator: ElevationCalculator;
  public readonly uncertaintyCalculator: UncertaintyCalculator;
  public readonly accuracyEvaluator: ElevationAccuracyEvaluator;
  public readonly journal: ScientificObservationJournal;

  private readonly levelId: string;
  private readonly chartMaxElevationM: number;
  private readonly rejectInvalidJournalSubmissions: boolean;
  private readonly hints: readonly string[];

  private stage: ElevationCalculationStage = 'idle';
  private panelInspected = false;
  private sourceInvalidated = false;
  private puzzleSolved = false;
  private hintLevel = 0;
  private activeStatusNotice: string | null = null;
  private simTimeSeconds = 0;

  private sourceSignature: string | null = null;
  private importedMeasurements: ImportedTubeReading[] = [];
  private fallbackMeanTempC: number | null = null;
  private importedStdDevC: number | null = null;
  private importedUncertaintyC: number | null = null;

  private meanBoilingTempC: number | null = null;
  private stdDevC: number | null = null;
  private uncertaintyC: number | null = null;
  private calculatedPressureMmHg: number | null = null;
  private calculatedPressureKpa: number | null = null;
  private estimatedElevationM: number | null = null;
  private uncertainty: ElevationUncertaintyResult | null = null;
  private accuracyAssessment: ElevationAccuracyAssessment | null = null;

  constructor(
    config: ElevationConfig = DEFAULT_ELEVATION_CONFIG,
    options: ElevationControllerOptions = {},
  ) {
    this.config = config;
    this.levelId = options.levelId ?? LEVEL_1_ID;
    this.chartMaxElevationM =
      options.chartMaxElevationM ?? (this.levelId === LEVEL_2_ID ? 4000 : 2000);
    this.rejectInvalidJournalSubmissions = Boolean(options.rejectInvalidJournalSubmissions);
    this.hints =
      this.levelId === LEVEL_2_ID ? HIGH_RIDGE_ELEVATION_HINTS : ELEVATION_PUZZLE_HINTS;
    this.pressureCalculator = new AtmosphericPressureCalculator(config);
    this.elevationCalculator = new ElevationCalculator(config);
    this.uncertaintyCalculator = new UncertaintyCalculator(config);
    this.accuracyEvaluator = new ElevationAccuracyEvaluator(config);
    this.journal = new ScientificObservationJournal(config);
  }

  public step(dt: number): void {
    if (Number.isFinite(dt) && dt > 0) {
      this.simTimeSeconds += dt;
    }
  }

  public markPanelInspected(): void {
    this.panelInspected = true;
  }

  private extractValidMeasurements(
    inputData: ReadOnlyElevationInputData,
  ): {
    ok: boolean;
    readings: ImportedTubeReading[];
    fallbackMean: number | null;
    stdDevC: number;
    uncertaintyC: number;
    reason: string | null;
  } {
    if (!inputData || !inputData.validated || inputData.calibrationConfirmed === false) {
      return {
        ok: false,
        readings: [],
        fallbackMean: null,
        stdDevC: 0,
        uncertaintyC: 0.1,
        reason:
          'Complete two-point Hypsometer calibration and verify all 3 tube boiling measurements before importing.',
      };
    }

    if (inputData.measurementCount !== 3) {
      return {
        ok: false,
        readings: [],
        fallbackMean: null,
        stdDevC: 0,
        uncertaintyC: 0.1,
        reason: `Exactly 3 validated tube readings are required (found ${inputData.measurementCount}/3).`,
      };
    }

    const rawTubes = inputData.tubeMeasurements ?? [];
    if (rawTubes.length > 0) {
      const byId = new Map<TubeId, ImportedTubeReading>();
      for (const rec of rawTubes) {
        if (!rec || !isValidTubeId(rec.tubeId)) {
          continue;
        }
        if (
          !Number.isFinite(rec.correctedTempC) ||
          rec.correctedTempC < this.config.minValidBoilingTempC ||
          rec.correctedTempC > this.config.maxValidBoilingTempC
        ) {
          return {
            ok: false,
            readings: [],
            fallbackMean: null,
            stdDevC: 0,
            uncertaintyC: 0.1,
            reason: `Tube reading for ${rec.tubeName} is invalid or outside the ${this.config.minValidBoilingTempC}–${this.config.maxValidBoilingTempC}°C range.`,
          };
        }
        byId.set(rec.tubeId, {
          tubeId: rec.tubeId,
          shortLabel: rec.shortLabel,
          tubeName: rec.tubeName,
          correctedTempC: rec.correctedTempC,
        });
      }

      if (byId.size !== 3) {
        return {
          ok: false,
          readings: [],
          fallbackMean: null,
          stdDevC: 0,
          uncertaintyC: 0.1,
          reason: 'Validated readings from all three distinct tubes (A, B, and C) are required.',
        };
      }

      const ordered = VALID_TUBE_ORDER.map((id) => byId.get(id)!);
      const temps = ordered.map((r) => r.correctedTempC);
      const mean = temps.reduce((acc, v) => acc + v, 0) / 3;
      const variance =
        temps.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / 2;
      const computedStdDev = Math.sqrt(variance);
      const stdDevC =
        inputData.stdDevC !== undefined &&
        inputData.stdDevC !== null &&
        Number.isFinite(inputData.stdDevC)
          ? Math.max(0, inputData.stdDevC)
          : computedStdDev;
      const uncertaintyC =
        inputData.uncertaintyC !== null &&
        Number.isFinite(inputData.uncertaintyC) &&
        inputData.uncertaintyC >= 0
          ? inputData.uncertaintyC
          : Math.max(0.1, computedStdDev);

      return {
        ok: true,
        readings: ordered,
        fallbackMean: mean,
        stdDevC,
        uncertaintyC,
        reason: null,
      };
    }

    if (
      inputData.meanBoilingTempC === null ||
      !Number.isFinite(inputData.meanBoilingTempC) ||
      inputData.meanBoilingTempC < this.config.minValidBoilingTempC ||
      inputData.meanBoilingTempC > this.config.maxValidBoilingTempC
    ) {
      return {
        ok: false,
        readings: [],
        fallbackMean: null,
        stdDevC: 0,
        uncertaintyC: 0.1,
        reason: 'Validated mean boiling temperature is missing or out of range.',
      };
    }

    const fallbackUncertainty =
      inputData.uncertaintyC !== null &&
      Number.isFinite(inputData.uncertaintyC) &&
      inputData.uncertaintyC >= 0
        ? inputData.uncertaintyC
        : 0.1;

    return {
      ok: true,
      readings: [],
      fallbackMean: inputData.meanBoilingTempC,
      stdDevC:
        inputData.stdDevC !== undefined &&
        inputData.stdDevC !== null &&
        Number.isFinite(inputData.stdDevC)
          ? Math.max(0, inputData.stdDevC)
          : fallbackUncertainty,
      uncertaintyC: fallbackUncertainty,
      reason: null,
    };
  }

  private computeSourceSignature(inputData: ReadOnlyElevationInputData): string | null {
    const check = this.extractValidMeasurements(inputData);
    if (!check.ok) {
      return null;
    }
    if (check.readings.length === 3) {
      return check.readings
        .map((r) => `${r.tubeId}:${r.correctedTempC.toFixed(4)}`)
        .join('|');
    }
    return `mean:${check.fallbackMean?.toFixed(4) ?? 'none'}|u:${check.uncertaintyC.toFixed(4)}`;
  }

  private clearActiveCalculation(): void {
    this.stage = 'idle';
    this.sourceSignature = null;
    this.importedMeasurements = [];
    this.fallbackMeanTempC = null;
    this.importedStdDevC = null;
    this.importedUncertaintyC = null;
    this.meanBoilingTempC = null;
    this.stdDevC = null;
    this.uncertaintyC = null;
    this.calculatedPressureMmHg = null;
    this.calculatedPressureKpa = null;
    this.estimatedElevationM = null;
    this.uncertainty = null;
    this.accuracyAssessment = null;
  }

  /**
   * Checks whether upstream Hypsometer measurements or calibration became invalid
   * or changed since import/submission. Invalidates dependent elevation results cleanly.
   */
  public invalidateIfSourceChanged(inputData: ReadOnlyElevationInputData): boolean {
    const currentSignature = this.computeSourceSignature(inputData);

    if (currentSignature === null) {
      if (this.stage !== 'idle' || this.puzzleSolved) {
        this.clearActiveCalculation();
        this.puzzleSolved = false;
        this.sourceInvalidated = true;
        this.activeStatusNotice =
          'Source calibration or boiling measurements became invalid — dependent elevation results cleared.';
        return true;
      }
      return false;
    }

    if (
      this.stage !== 'idle' &&
      this.sourceSignature !== null &&
      currentSignature !== this.sourceSignature
    ) {
      this.clearActiveCalculation();
      if (this.puzzleSolved) {
        this.puzzleSolved = false;
      }
      this.sourceInvalidated = true;
      this.activeStatusNotice =
        'Hypsometer measurements updated — re-import readings to compute elevation cleanly.';
      return true;
    }

    return false;
  }

  /** Stage A: Import three validated measurements. */
  public importMeasurements(
    inputData: ReadOnlyElevationInputData,
  ): ElevationStageActionOutcome {
    const check = this.extractValidMeasurements(inputData);
    if (!check.ok) {
      this.activeStatusNotice = check.reason;
      return { ok: false, stage: this.stage, reason: check.reason };
    }

    this.clearActiveCalculation();
    this.sourceInvalidated = false;
    this.sourceSignature = this.computeSourceSignature(inputData);
    this.importedMeasurements = check.readings;
    this.fallbackMeanTempC = check.fallbackMean;
    this.importedStdDevC = check.stdDevC;
    this.importedUncertaintyC = check.uncertaintyC;
    this.stage = 'measurements_imported';
    this.activeStatusNotice =
      'Stage A complete: Imported 3 validated tube readings from Hypsometer.';

    return { ok: true, stage: this.stage, reason: null };
  }

  /** Stage B: Calculate mean boiling temperature & empirical spread. */
  public calculateMeanTemperature(): ElevationStageActionOutcome {
    if (this.stage !== 'measurements_imported') {
      const reason =
        this.stage === 'idle'
          ? 'Import 3 validated measurements first (Stage A).'
          : 'Mean boiling temperature has already been calculated for this run.';
      this.activeStatusNotice = reason;
      return { ok: false, stage: this.stage, reason };
    }

    let rawMean: number | null = null;
    let rawStdDev = this.importedStdDevC ?? 0;

    if (this.importedMeasurements.length === 3) {
      const temps = this.importedMeasurements.map((m) => m.correctedTempC);
      if (temps.some((t) => !Number.isFinite(t))) {
        const reason = 'Imported readings contain non-finite temperatures.';
        this.activeStatusNotice = reason;
        return { ok: false, stage: this.stage, reason };
      }
      rawMean = temps.reduce((acc, v) => acc + v, 0) / 3;
      const sq = temps.reduce((acc, v) => acc + (v - rawMean!) * (v - rawMean!), 0);
      rawStdDev = Math.sqrt(sq / 2);
    } else if (this.fallbackMeanTempC !== null && Number.isFinite(this.fallbackMeanTempC)) {
      rawMean = this.fallbackMeanTempC;
    }

    if (rawMean === null || !Number.isFinite(rawMean)) {
      const reason = 'Unable to calculate a valid finite mean boiling temperature.';
      this.activeStatusNotice = reason;
      return { ok: false, stage: this.stage, reason };
    }

    this.meanBoilingTempC = rawMean;
    this.stdDevC = this.importedStdDevC !== null ? this.importedStdDevC : rawStdDev;
    this.uncertaintyC =
      this.importedUncertaintyC !== null
        ? this.importedUncertaintyC
        : Math.max(0.1, rawStdDev);
    this.stage = 'mean_calculated';
    this.activeStatusNotice = `Stage B complete: Mean boiling temperature = ${rawMean.toFixed(2)}°C (±${this.uncertaintyC.toFixed(2)}°C).`;

    return { ok: true, stage: this.stage, reason: null };
  }

  /** Stage C: Convert mean boiling temperature to atmospheric pressure via Antoine equation. */
  public calculateAtmosphericPressure(): ElevationStageActionOutcome {
    if (this.stage !== 'mean_calculated' || this.meanBoilingTempC === null) {
      const reason =
        getElevationStageIndex(this.stage) < 2
          ? 'Calculate the mean boiling temperature first (Stage B).'
          : 'Atmospheric pressure has already been computed for this run.';
      this.activeStatusNotice = reason;
      return { ok: false, stage: this.stage, reason };
    }

    const res = this.pressureCalculator.calculateFromBoilingTemp(this.meanBoilingTempC);
    if (!res.ok || res.pressureMmHg === null || res.pressureKpa === null) {
      this.activeStatusNotice = res.reason;
      return { ok: false, stage: this.stage, reason: res.reason };
    }

    this.calculatedPressureMmHg = res.pressureMmHg;
    this.calculatedPressureKpa = res.pressureKpa;
    this.stage = 'pressure_calculated';
    this.activeStatusNotice = `Stage C complete: Calculated atmospheric pressure = ${res.pressureKpa.toFixed(2)} kPa (${res.pressureMmHg.toFixed(1)} mmHg).`;

    return { ok: true, stage: this.stage, reason: null };
  }

  /** Stage D: Convert calculated atmospheric pressure to elevation in metres. */
  public calculateElevation(): ElevationStageActionOutcome {
    if (this.stage !== 'pressure_calculated' || this.calculatedPressureKpa === null) {
      const reason =
        getElevationStageIndex(this.stage) < 3
          ? 'Convert boiling temperature to atmospheric pressure first (Stage C).'
          : 'Elevation has already been estimated for this run.';
      this.activeStatusNotice = reason;
      return { ok: false, stage: this.stage, reason };
    }

    const res = this.elevationCalculator.calculateFromPressure(this.calculatedPressureKpa);
    if (!res.ok || res.elevationM === null) {
      this.activeStatusNotice = res.reason;
      return { ok: false, stage: this.stage, reason: res.reason };
    }

    this.estimatedElevationM = res.elevationM;
    this.stage = 'elevation_calculated';
    this.activeStatusNotice = `Stage D complete: Estimated elevation = ${Math.round(res.elevationM)} m above sea level.`;

    return { ok: true, stage: this.stage, reason: null };
  }

  /** Stage E: Propagate measurement uncertainty and sort plausible elevation bounds. */
  public reviewUncertainty(): ElevationStageActionOutcome {
    if (
      this.stage !== 'elevation_calculated' ||
      this.meanBoilingTempC === null ||
      this.uncertaintyC === null ||
      this.estimatedElevationM === null
    ) {
      const reason =
        getElevationStageIndex(this.stage) < 4
          ? 'Compute the estimated elevation first (Stage D).'
          : 'Measurement uncertainty has already been reviewed for this run.';
      this.activeStatusNotice = reason;
      return { ok: false, stage: this.stage, reason };
    }

    const res = this.uncertaintyCalculator.evaluate({
      meanTempC: this.meanBoilingTempC,
      uncertaintyC: this.uncertaintyC,
      estimatedElevationM: this.estimatedElevationM,
    });
    if (!res.ok || !res.result) {
      this.activeStatusNotice = res.reason;
      return { ok: false, stage: this.stage, reason: res.reason };
    }

    this.uncertainty = res.result;
    this.stage = 'uncertainty_reviewed';
    this.activeStatusNotice = `Stage E complete: Plausible range ${Math.round(res.result.minElevationM)}–${Math.round(res.result.maxElevationM)} m (±${Math.round(res.result.approximateUncertaintyM)} m).`;

    return { ok: true, stage: this.stage, reason: null };
  }

  /** Stage F: Submit scientific results, reveal accuracy assessment, and log to journal. */
  public submitResults(
    inputData: ReadOnlyElevationInputData,
    experimentName?: string,
    context?: SubmitElevationContext,
  ): ElevationStageActionOutcome {
    if (this.stage !== 'uncertainty_reviewed') {
      const reason =
        this.stage === 'submitted'
          ? 'This calculation run has already been submitted. Start a new calculation or recalibrate to submit again.'
          : 'Complete Stages A–E (including uncertainty review) before submitting results.';
      this.activeStatusNotice = reason;
      return { ok: false, stage: this.stage, reason };
    }

    const currentSignature = this.computeSourceSignature(inputData);
    if (currentSignature === null || currentSignature !== this.sourceSignature) {
      this.clearActiveCalculation();
      this.sourceInvalidated = true;
      const reason =
        'Hypsometer measurements or calibration changed before submission — re-import validated measurements.';
      this.activeStatusNotice = reason;
      return { ok: false, stage: this.stage, reason };
    }

    if (
      this.meanBoilingTempC === null ||
      this.stdDevC === null ||
      this.uncertaintyC === null ||
      this.calculatedPressureMmHg === null ||
      this.calculatedPressureKpa === null ||
      this.estimatedElevationM === null ||
      this.uncertainty === null
    ) {
      const reason = 'Incomplete calculation data cannot be submitted.';
      this.activeStatusNotice = reason;
      return { ok: false, stage: this.stage, reason };
    }

    const assessment = this.accuracyEvaluator.evaluate(
      this.estimatedElevationM,
      inputData.atmosphericPressureKpa,
    );

    this.accuracyAssessment = assessment;
    this.stage = 'submitted';

    const cleanName =
      typeof experimentName === 'string' && experimentName.trim().length > 0
        ? experimentName.trim().slice(0, 64)
        : this.config.defaultExperimentName;

    let entry: ScientificJournalEntry | undefined;
    const shouldCommitToJournal =
      assessment.passed || !this.rejectInvalidJournalSubmissions;

    if (shouldCommitToJournal) {
      entry = this.journal.addEntry({
        levelId: this.levelId,
        experimentName: cleanName,
        tubeReadings: this.importedMeasurements,
        calibrationStatusLabel: 'Two-Point Verified',
        meanBoilingTempC: this.meanBoilingTempC,
        stdDevC: this.stdDevC,
        uncertaintyC: this.uncertaintyC,
        estimatedPressureKpa: this.calculatedPressureKpa,
        estimatedPressureMmHg: this.calculatedPressureMmHg,
        estimatedElevationM: this.estimatedElevationM,
        minElevationM: this.uncertainty.minElevationM,
        maxElevationM: this.uncertainty.maxElevationM,
        approximateUncertaintyM: this.uncertainty.approximateUncertaintyM,
        referenceElevationM: assessment.referenceElevationM,
        absoluteErrorM: assessment.absoluteErrorM,
        accuracyCategory: assessment.category,
        accuracyLabel: assessment.label,
        charcoalConsumed:
          context?.charcoalConsumed !== undefined ? context.charcoalConsumed : null,
        waterConsumedMl:
          context?.waterConsumedMl !== undefined ? context.waterConsumedMl : null,
        completed: assessment.passed,
        recordedAtSeconds: Math.round(this.simTimeSeconds * 10) / 10,
        recordedAtIso: new Date().toISOString(),
      });
    }

    if (assessment.passed) {
      this.puzzleSolved = true;
      this.activeStatusNotice = `${assessment.label}! Logged ${Math.round(this.estimatedElevationM)} m (${Math.round(assessment.absoluteErrorM)} m error vs ${Math.round(assessment.referenceElevationM)} m reference).`;
    } else {
      this.puzzleSolved = false;
      this.activeStatusNotice = this.rejectInvalidJournalSubmissions
        ? `${assessment.label}: ${Math.round(assessment.absoluteErrorM)} m error exceeds ${this.config.accuracyThresholds.acceptableMaxErrorM} m. Invalid result was not recorded in the permanent ledger — recalibrate the Hypsometer and re-measure.`
        : `${assessment.label}: ${Math.round(assessment.absoluteErrorM)} m error exceeds ${this.config.accuracyThresholds.acceptableMaxErrorM} m. Recalibrate the Hypsometer and try again.`;
    }

    return {
      ok: true,
      stage: this.stage,
      reason: null,
      submittedEntry: entry,
    };
  }

  /**
   * Advances exactly one guided stage (A -> B -> C -> D -> E) for the primary
   * "Calculate" button without allowing any stage to be skipped.
   */
  public calculateNextStage(
    inputData: ReadOnlyElevationInputData,
  ): ElevationStageActionOutcome {
    switch (this.stage) {
      case 'idle':
        return this.importMeasurements(inputData);
      case 'measurements_imported':
        return this.calculateMeanTemperature();
      case 'mean_calculated':
        return this.calculateAtmosphericPressure();
      case 'pressure_calculated':
        return this.calculateElevation();
      case 'elevation_calculated':
        return this.reviewUncertainty();
      case 'uncertainty_reviewed':
        return {
          ok: false,
          stage: this.stage,
          reason: 'All calculation stages are ready — use Submit Results to finalize and record in the ledger.',
        };
      case 'submitted':
        return this.importMeasurements(inputData);
    }
  }

  public resetCurrentCalculation(): void {
    this.clearActiveCalculation();
    this.activeStatusNotice =
      'Calculation worksheet cleared. Import validated readings to begin a fresh run.';
  }

  public requestHint(): { hintLevel: number; hintText: string } {
    this.hintLevel = Math.min(this.hints.length, this.hintLevel + 1);
    const hintText = this.hints[Math.max(0, this.hintLevel - 1)];
    return { hintLevel: this.hintLevel, hintText };
  }

  private getNextActionDescriptor(inputEligible: boolean): {
    nextActionLabel: string;
    canCalculateNext: boolean;
    blockerReason: string | null;
  } {
    switch (this.stage) {
      case 'idle':
        return {
          nextActionLabel: 'Calculate: Import Readings (A)',
          canCalculateNext: inputEligible,
          blockerReason: inputEligible
            ? null
            : 'Verify two-point Hypsometer calibration and complete 3-tube analysis first.',
        };
      case 'measurements_imported':
        return {
          nextActionLabel: 'Calculate: Mean Boiling Temp (B)',
          canCalculateNext: true,
          blockerReason: null,
        };
      case 'mean_calculated':
        return {
          nextActionLabel: 'Calculate: Antoine Pressure (C)',
          canCalculateNext: true,
          blockerReason: null,
        };
      case 'pressure_calculated':
        return {
          nextActionLabel: 'Calculate: Estimate Elevation (D)',
          canCalculateNext: true,
          blockerReason: null,
        };
      case 'elevation_calculated':
        return {
          nextActionLabel: 'Calculate: Uncertainty Range (E)',
          canCalculateNext: true,
          blockerReason: null,
        };
      case 'uncertainty_reviewed':
        return {
          nextActionLabel: 'Ready to Submit (F)',
          canCalculateNext: false,
          blockerReason: null,
        };
      case 'submitted':
        return {
          nextActionLabel: 'Calculate Again (Stage A)',
          canCalculateNext: inputEligible,
          blockerReason: inputEligible
            ? null
            : 'Recalibrate the Hypsometer and re-measure all 3 tubes to run another calculation.',
        };
    }
  }

  public getSnapshot(inputData: ReadOnlyElevationInputData): ElevationCalculationSnapshot {
    const check = this.extractValidMeasurements(inputData);
    const inputEligible = check.ok;
    const nextDesc = this.getNextActionDescriptor(inputEligible);
    const currentHintText =
      this.hintLevel > 0
        ? this.hints[Math.min(this.hintLevel - 1, this.hints.length - 1)]
        : null;

    return {
      levelId: this.levelId,
      chartMaxElevationM: this.chartMaxElevationM,
      defaultExperimentName: this.config.defaultExperimentName,
      accuracyThresholds: { ...this.config.accuracyThresholds },
      stage: this.stage,
      stageIndex: getElevationStageIndex(this.stage),
      stageLabel: getElevationStageLabel(this.stage),
      panelInspected: this.panelInspected,
      sourceValidated: Boolean(inputData?.validated),
      sourceCalibrationConfirmed:
        inputData?.calibrationConfirmed !== false && Boolean(inputData?.validated),
      sourceMeasurementsCount: inputData?.measurementCount ?? 0,
      sourceInvalidated: this.sourceInvalidated,
      importedMeasurements: this.importedMeasurements.map((r) => ({ ...r })),
      meanBoilingTempC: this.meanBoilingTempC,
      stdDevC: this.stdDevC,
      uncertaintyC: this.uncertaintyC,
      calculatedPressureMmHg: this.calculatedPressureMmHg,
      calculatedPressureKpa: this.calculatedPressureKpa,
      estimatedElevationM: this.estimatedElevationM,
      uncertainty: this.uncertainty ? { ...this.uncertainty } : null,
      // Reference elevation & accuracy stay hidden until Stage F submission!
      accuracyAssessment:
        this.stage === 'submitted' && this.accuracyAssessment
          ? { ...this.accuracyAssessment }
          : null,
      canImportMeasurements:
        inputEligible && (this.stage === 'idle' || this.stage === 'submitted'),
      canCalculateMean: this.stage === 'measurements_imported',
      canCalculatePressure: this.stage === 'mean_calculated',
      canCalculateElevation: this.stage === 'pressure_calculated',
      canReviewUncertainty: this.stage === 'elevation_calculated',
      canSubmitResults: this.stage === 'uncertainty_reviewed' && inputEligible,
      canCalculateNext: nextDesc.canCalculateNext,
      nextActionLabel: nextDesc.nextActionLabel,
      blockerReason: nextDesc.blockerReason,
      puzzleSolved: this.puzzleSolved,
      hintLevel: this.hintLevel,
      maxHints: this.hints.length,
      currentHintText,
      activeStatusNotice: this.activeStatusNotice,
      journalEntries: this.journal.getEntries(),
      journalCount: this.journal.getCount(),
      lastSubmittedEntry: this.journal.getLatestEntry(),
    };
  }

  public getPersistedState(): PersistedElevationState {
    return {
      stage: this.stage,
      panelInspected: this.panelInspected,
      puzzleSolved: this.puzzleSolved,
      hintLevel: this.hintLevel,
      sourceSignature: this.sourceSignature,
      importedMeasurements: this.importedMeasurements.map((r) => ({ ...r })),
      uncertaintyC: this.uncertaintyC,
      stdDevC: this.stdDevC,
      journalEntries: this.journal.getEntries(),
    };
  }

  public restore(
    saved: PersistedElevationState | undefined,
    currentInputData: ReadOnlyElevationInputData,
  ): void {
    this.clearActiveCalculation();
    this.sourceInvalidated = false;
    this.activeStatusNotice = null;
    this.journal.reset();

    if (!saved) {
      this.panelInspected = false;
      this.puzzleSolved = false;
      this.hintLevel = 0;
      return;
    }

    this.panelInspected = Boolean(saved.panelInspected);
    this.hintLevel = Math.max(
      0,
      Math.min(this.hints.length, Math.round(saved.hintLevel || 0)),
    );

    if (Array.isArray(saved.journalEntries)) {
      this.journal.restore(saved.journalEntries, {
        rejectInvalidEntries: this.rejectInvalidJournalSubmissions,
        fallbackLevelId: this.levelId,
      });
    }

    const currentSignature = this.computeSourceSignature(currentInputData);
    const targetStageIndex = getElevationStageIndex(saved.stage);

    // Reject fabricated/stale stage progression if upstream measurements aren't valid & matching
    if (
      targetStageIndex === 0 ||
      currentSignature === null ||
      (saved.sourceSignature !== null && saved.sourceSignature !== currentSignature)
    ) {
      this.puzzleSolved = false;
      return;
    }

    // Recompute stages cleanly from validated upstream source data (never trust raw saved derived numbers)
    const stepA = this.importMeasurements(currentInputData);
    if (!stepA.ok) {
      this.puzzleSolved = false;
      return;
    }
    if (targetStageIndex >= 2) {
      this.calculateMeanTemperature();
    }
    if (targetStageIndex >= 3) {
      this.calculateAtmosphericPressure();
    }
    if (targetStageIndex >= 4) {
      this.calculateElevation();
    }
    if (targetStageIndex >= 5) {
      this.reviewUncertainty();
    }
    if (targetStageIndex >= 6 && this.stage === 'uncertainty_reviewed') {
      const assessment = this.accuracyEvaluator.evaluate(
        this.estimatedElevationM!,
        currentInputData.atmosphericPressureKpa,
      );
      this.accuracyAssessment = assessment;
      this.stage = 'submitted';
      this.puzzleSolved = Boolean(saved.puzzleSolved) && assessment.passed;
    } else {
      this.puzzleSolved = false;
    }
    this.activeStatusNotice = null;
  }

  public reset(): void {
    this.clearActiveCalculation();
    this.panelInspected = false;
    this.sourceInvalidated = false;
    this.puzzleSolved = false;
    this.hintLevel = 0;
    this.activeStatusNotice = null;
    this.simTimeSeconds = 0;
    this.journal.reset();
  }
}
