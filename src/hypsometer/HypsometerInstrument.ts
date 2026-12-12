import {
  BAROMETRIC_TUBE_DESCRIPTORS,
  DEFAULT_BAROMETRIC_CONFIG,
  TubeId,
} from '../barometric/BarometricConfiguration';
import { BarometricSimulationSnapshot } from '../barometric/BarometricSimulation';
import { BarometricTubeSnapshot } from '../barometric/BarometricTube';
import {
  ColdSensorDriftConfig,
  FOOTHILL_COLD_DRIFT_CONFIG,
} from '../elevation/LevelScientificConfiguration';
import { AdvancedMeasurementValidator } from './AdvancedMeasurementValidator';
import {
  CalibrationConfirmOutcome,
  CalibrationController,
  ReferenceVerifyOutcome,
  ScrewAdjustmentResult,
} from './CalibrationController';
import { CalibrationModel } from './CalibrationModel';
import {
  ColdSensorDriftModel,
  PersistedColdSensorDriftState,
} from './ColdSensorDriftModel';
import {
  CERTIFIED_REFERENCE_STANDARDS,
  DEFAULT_HYPSOMETER_CONFIG,
  HIGH_RIDGE_HYPSOMETER_HINTS,
  HYPSOMETER_PUZZLE_HINTS,
  HypsometerConfig,
  HypsometerProbeSource,
  isValidHypsometerProbeSource,
  ReferenceStandardId,
} from './HypsometerConfiguration';
import {
  getCalibrationStatusLabel,
  getHypsometerOperatingStateLabel,
  HypsometerOperatingState,
  HypsometerSnapshot,
  ReadOnlyElevationInputData,
  RecordedHypsometerMeasurement,
} from './HypsometerState';
import { MeasurementAnalyzer } from './MeasurementAnalyzer';
import { MeasurementErrorModel } from './MeasurementErrorModel';
import {
  MeasurementValidator,
  RecordMeasurementOutcome,
} from './MeasurementValidator';

export interface HypsometerStepEvents {
  readonly readingJustSettled: boolean;
  readonly tubeStabilityJustReached: boolean;
  readonly coldStabilizationJustCompleted: boolean;
}

export interface CompleteAnalysisOutcome {
  readonly ok: boolean;
  readonly reason: string | null;
}

export interface HypsometerInstrumentOptions {
  readonly coldDriftConfig?: ColdSensorDriftConfig;
  readonly hideReferenceValues?: boolean;
  readonly isHighAltitude?: boolean;
}

/**
 * Scientific hypsometer instrument coordinating:
 * - Two-point linear calibration (Level 1: +2.5°C / 1.015; Level 2: +3.5°C / 1.025)
 * - Certified 0.0°C (Ref A) and 100.0°C (Ref B) standards
 * - Optional alpine cold-start drift and thermal stabilization (Level 2)
 * - Deterministic bounded noise + configurable probe thermal lag (3.0s / 4.0s)
 * - Consecutive tube stability hold (5.0s / 7.0s), duplicate prevention, and statistical analysis
 * - Invalidation of dependent recordings whenever calibration becomes invalid
 */
export class HypsometerInstrument {
  public readonly config: HypsometerConfig;
  public readonly model: CalibrationModel;
  public readonly errorModel: MeasurementErrorModel;
  public readonly calibration: CalibrationController;
  public readonly validator: MeasurementValidator;
  public readonly advancedValidator: AdvancedMeasurementValidator;
  public readonly coldDrift: ColdSensorDriftModel;
  public readonly analyzer: MeasurementAnalyzer;

  private readonly hints: readonly string[];
  private hideReferenceValues: boolean;
  private activeSource: HypsometerProbeSource = 'ref-a';
  private simTimeSeconds = 0;
  private panelInspected = false;
  private analysisCompleted = false;
  private hintLevel = 0;
  private activeStatusNotice: string | null = null;
  private lastAtmosphericPressureKpa = DEFAULT_BAROMETRIC_CONFIG.atmosphericPressureKpa;
  private lastKnownBarometricSnapshot: BarometricSimulationSnapshot | null = null;

  constructor(
    config: HypsometerConfig = DEFAULT_HYPSOMETER_CONFIG,
    options: HypsometerInstrumentOptions = {},
  ) {
    this.config = config;
    const coldDriftConfig = options.coldDriftConfig ?? FOOTHILL_COLD_DRIFT_CONFIG;
    this.hideReferenceValues = Boolean(options.hideReferenceValues);
    this.hints = options.isHighAltitude
      ? HIGH_RIDGE_HYPSOMETER_HINTS
      : HYPSOMETER_PUZZLE_HINTS;

    this.model = new CalibrationModel(config);
    this.errorModel = new MeasurementErrorModel(config);
    this.calibration = new CalibrationController(this.model, config);
    this.validator = new MeasurementValidator(config);
    this.advancedValidator = new AdvancedMeasurementValidator(config);
    this.coldDrift = new ColdSensorDriftModel(coldDriftConfig);
    this.analyzer = new MeasurementAnalyzer(config);
    this.errorModel.reset(this.getSourceTrueTempC('ref-a', null));
  }

  public setHideReferenceValues(hide: boolean): void {
    this.hideReferenceValues = hide;
  }

  private getSourceTrueTempC(
    source: HypsometerProbeSource,
    barometric: BarometricSimulationSnapshot | null,
  ): number {
    if (source === 'ref-a') {
      return CERTIFIED_REFERENCE_STANDARDS[0].certifiedTempC;
    }
    if (source === 'ref-b') {
      return CERTIFIED_REFERENCE_STANDARDS[1].certifiedTempC;
    }
    if (barometric) {
      const tube = barometric.tubes.find((t) => t.id === source);
      if (tube) {
        return tube.temperatureC;
      }
    }
    return DEFAULT_BAROMETRIC_CONFIG.ambientWaterTempC;
  }

  private getActiveTubeSnapshot(
    barometric: BarometricSimulationSnapshot | null,
  ): BarometricTubeSnapshot | null {
    if (!barometric || this.activeSource === 'ref-a' || this.activeSource === 'ref-b') {
      return null;
    }
    return barometric.tubes.find((t) => t.id === this.activeSource) ?? null;
  }

  private getCurrentTargetTrueTempC(): number {
    return this.getSourceTrueTempC(this.activeSource, this.lastKnownBarometricSnapshot);
  }

  private getCurrentReadings(): {
    rawReadingC: number;
    correctedReadingC: number;
    isResponseSettled: boolean;
    targetTrueTempC: number;
    sensorTrueTempC: number;
  } {
    const targetTrueTempC = this.getCurrentTargetTrueTempC();
    const sensorTrueTempC = this.errorModel.getSensorTrueTempC();
    const noise = this.errorModel.getCurrentNoiseC();
    const coldDriftC = this.coldDrift.getActiveDriftC();
    const rawReadingC = this.model.computeRawReading(sensorTrueTempC + coldDriftC, noise);
    const correctedReadingC = this.model.computeCorrectedReading(
      rawReadingC,
      this.calibration.getEstimatedOffsetC(),
      this.calibration.getEstimatedScaleFactor(),
    );
    const isResponseSettled = this.errorModel.isResponseSettled(targetTrueTempC);
    return {
      rawReadingC,
      correctedReadingC,
      isResponseSettled,
      targetTrueTempC,
      sensorTrueTempC,
    };
  }

  private evaluateTubeBlocker(
    activeTube: BarometricTubeSnapshot | null,
    isResponseSettled: boolean,
    correctedReadingC: number,
    sensorTrueTempC: number,
  ): string | null {
    const calibrationConfirmed = this.calibration.isCalibrationConfirmed();
    if (this.coldDrift.isEnabled()) {
      return this.advancedValidator.evaluateBlocker({
        activeSource: this.activeSource,
        activeTube,
        calibrationConfirmed,
        coldDrift: this.coldDrift.getSnapshot(),
        correctedReadingC,
        sensorTrueTempC,
        isResponseSettled,
        stabilityHoldSeconds: this.validator.getStabilityHoldSeconds(),
        recordedMeasurements: this.validator.getRecordMap(),
        hideReferenceValues: this.hideReferenceValues,
      });
    }
    return this.validator.evaluateBlocker({
      calibrationConfirmed,
      activeSource: this.activeSource,
      activeTube,
      isResponseSettled,
      correctedReadingC,
      hideReferenceValues: this.hideReferenceValues,
    });
  }

  public markPanelInspected(): void {
    this.panelInspected = true;
  }

  public startStabilization(): { ok: boolean; alreadyStabilized: boolean; message: string } {
    this.panelInspected = true;
    const outcome = this.coldDrift.startStabilization();
    this.activeStatusNotice = outcome.message;
    return outcome;
  }

  public selectSource(nextSource: HypsometerProbeSource): boolean {
    if (!isValidHypsometerProbeSource(nextSource) || nextSource === this.activeSource) {
      return false;
    }
    this.activeSource = nextSource;
    this.errorModel.onProbeSourceSwitched();
    this.validator.resetStability();
    this.activeStatusNotice = `Probe connected to ${this.getSourceLabel(nextSource)} — settling thermal response (${this.config.responseTimeSeconds.toFixed(1)}s).`;
    return true;
  }

  public adjustZeroPoint(nextOffsetC: number): ScrewAdjustmentResult {
    const res = this.calibration.adjustZeroPoint(nextOffsetC);
    if (!res.changed) {
      return res;
    }
    this.validator.resetStability();
    if (res.invalidatedRefIds.length > 0) {
      const names = res.invalidatedRefIds
        .map((id) => (id === 'ref-a' ? 'Ref A (0°C)' : 'Ref B (100°C)'))
        .join(' & ');
      if (res.calibrationWasConfirmed && (this.validator.getRecordedCount() > 0 || this.analysisCompleted)) {
        this.validator.reset();
        this.analysisCompleted = false;
        this.activeStatusNotice = `Zero-point shift invalidated ${names} and cleared dependent tube recordings — re-verify calibration.`;
      } else {
        this.activeStatusNotice = `Zero-point adjustment shifted ${names} outside ±${this.config.acceptableCalibrationErrorC.toFixed(2)}°C — re-verify calibration.`;
      }
    } else {
      this.activeStatusNotice = null;
    }
    return res;
  }

  public adjustScaleFactor(nextScaleFactor: number): ScrewAdjustmentResult {
    const res = this.calibration.adjustScaleFactor(nextScaleFactor);
    if (!res.changed) {
      return res;
    }
    this.validator.resetStability();
    if (res.invalidatedRefIds.length > 0) {
      const names = res.invalidatedRefIds
        .map((id) => (id === 'ref-a' ? 'Ref A (0°C)' : 'Ref B (100°C)'))
        .join(' & ');
      if (res.calibrationWasConfirmed && (this.validator.getRecordedCount() > 0 || this.analysisCompleted)) {
        this.validator.reset();
        this.analysisCompleted = false;
        this.activeStatusNotice = `Scale shift invalidated ${names} and cleared dependent tube recordings — re-verify calibration.`;
      } else {
        this.activeStatusNotice = `Scale adjustment shifted ${names} outside ±${this.config.acceptableCalibrationErrorC.toFixed(2)}°C — re-verify calibration.`;
      }
    } else {
      this.activeStatusNotice = null;
    }
    return res;
  }

  public verifyReference(id: ReferenceStandardId): ReferenceVerifyOutcome {
    const { correctedReadingC, isResponseSettled } = this.getCurrentReadings();
    const outcome = this.calibration.verifyReference({
      id,
      activeSource: this.activeSource,
      isResponseSettled,
      correctedReadingC,
      isThermallyStabilized: this.coldDrift.isStabilized(),
    });
    if (outcome.ok) {
      this.activeStatusNotice = `${outcome.record.shortLabel} verified (${correctedReadingC.toFixed(1)}°C).`;
    } else {
      this.activeStatusNotice = outcome.reason;
    }
    return outcome;
  }

  public confirmCalibration(): CalibrationConfirmOutcome {
    const outcome = this.calibration.confirmCalibration(this.coldDrift.isStabilized());
    if (outcome.ok) {
      this.activeStatusNotice =
        'Two-point calibration confirmed. Connect probe to Tubes A, B, and C to measure.';
    } else {
      this.activeStatusNotice = outcome.reason;
    }
    return outcome;
  }

  public recordMeasurement(): RecordMeasurementOutcome {
    const { rawReadingC, correctedReadingC, isResponseSettled, sensorTrueTempC } =
      this.getCurrentReadings();
    const activeTube = this.getActiveTubeSnapshot(this.lastKnownBarometricSnapshot);
    const useAdvanced = this.coldDrift.isEnabled();
    const blockerOverride = useAdvanced
      ? this.evaluateTubeBlocker(activeTube, isResponseSettled, correctedReadingC, sensorTrueTempC)
      : null;

    const outcome = this.validator.recordTubeMeasurement({
      calibrationConfirmed: this.calibration.isCalibrationConfirmed(),
      activeSource: this.activeSource,
      activeTube,
      isResponseSettled,
      correctedReadingC,
      rawReadingC,
      estimatedOffsetC: this.calibration.getEstimatedOffsetC(),
      estimatedScaleFactor: this.calibration.getEstimatedScaleFactor(),
      recordedAtSeconds: this.simTimeSeconds,
      hideReferenceValues: this.hideReferenceValues,
      blockerOverride,
      useBlockerOverride: useAdvanced,
    });

    if (outcome.ok && outcome.measurement) {
      this.activeStatusNotice = `Recorded ${outcome.measurement.tubeName}: ${outcome.measurement.correctedTempC.toFixed(1)}°C.`;
    } else {
      this.activeStatusNotice = outcome.reason;
    }
    return outcome;
  }

  public completeAnalysis(): CompleteAnalysisOutcome {
    if (!this.calibration.isCalibrationConfirmed()) {
      const msg = 'Two-point calibration must remain confirmed before completing dataset analysis.';
      this.activeStatusNotice = msg;
      return { ok: false, reason: msg };
    }
    const records = this.validator.getRecordedMeasurements();
    const analysis = this.analyzer.analyze(records);
    if (records.length < 3) {
      const msg = `Record all 3 barometric tubes before completing analysis (${records.length}/3 recorded).`;
      this.activeStatusNotice = msg;
      return { ok: false, reason: msg };
    }
    if (!analysis.consistent) {
      const msg = analysis.summaryText;
      this.activeStatusNotice = msg;
      return { ok: false, reason: msg };
    }
    this.analysisCompleted = true;
    this.activeStatusNotice = `Scientific analysis verified: mean boiling point ${analysis.meanTempC?.toFixed(2)}°C ${analysis.uncertaintyLabel}.`;
    return { ok: true, reason: null };
  }

  public resetCalibration(): void {
    this.calibration.reset();
    this.validator.reset();
    this.analysisCompleted = false;
    this.activeSource = 'ref-a';
    this.errorModel.onProbeSourceSwitched();
    this.activeStatusNotice =
      'Calibration screws, reference verifications, and measurements reset.';
  }

  public requestHint(): { hintLevel: number; hintText: string } {
    this.hintLevel = Math.min(this.hints.length, this.hintLevel + 1);
    const hintText = this.hints[Math.max(0, this.hintLevel - 1)];
    return { hintLevel: this.hintLevel, hintText };
  }

  public step(dt: number, barometric: BarometricSimulationSnapshot): HypsometerStepEvents {
    const safeDt = Math.max(0, dt);
    this.simTimeSeconds += safeDt;
    this.lastKnownBarometricSnapshot = barometric;
    this.lastAtmosphericPressureKpa = barometric.atmosphericPressureKpa;

    const coldStep = this.coldDrift.step(safeDt);
    if (coldStep.justStabilized) {
      this.activeStatusNotice =
        'Hypsometer thermally stabilized — alpine cold-start drift cleared. Ready for 0°C & 100°C calibration.';
    }

    const prevTarget = this.getSourceTrueTempC(this.activeSource, barometric);
    const prevSettled = this.errorModel.isResponseSettled(prevTarget);
    const prevStable = this.validator.isStableForMeasurement();

    this.errorModel.step(safeDt, prevTarget);

    const { correctedReadingC, isResponseSettled, sensorTrueTempC } = this.getCurrentReadings();
    const activeTube = this.getActiveTubeSnapshot(barometric);

    if (
      this.coldDrift.isStabilized() &&
      this.calibration.isCalibrationConfirmed() &&
      activeTube !== null
    ) {
      const blocker = this.evaluateTubeBlocker(
        activeTube,
        isResponseSettled,
        correctedReadingC,
        sensorTrueTempC,
      );
      this.validator.stepStabilityWithBlocker(safeDt, blocker);
    } else {
      this.validator.resetStability();
    }

    return {
      readingJustSettled: !prevSettled && isResponseSettled,
      tubeStabilityJustReached: !prevStable && this.validator.isStableForMeasurement(),
      coldStabilizationJustCompleted: coldStep.justStabilized,
    };
  }

  private getSourceLabel(source: HypsometerProbeSource): string {
    if (source === 'ref-a') return CERTIFIED_REFERENCE_STANDARDS[0].shortLabel;
    if (source === 'ref-b') return CERTIFIED_REFERENCE_STANDARDS[1].shortLabel;
    const desc = BAROMETRIC_TUBE_DESCRIPTORS.find((d) => d.id === source);
    return desc ? desc.name : source;
  }

  private deriveOperatingState(): HypsometerOperatingState {
    if (this.analysisCompleted) {
      return 'puzzle_complete';
    }
    const confirmed = this.calibration.isCalibrationConfirmed();
    if (confirmed) {
      const isTubeSource = this.activeSource !== 'ref-a' && this.activeSource !== 'ref-b';
      if (isTubeSource || this.validator.getRecordedCount() > 0) {
        return 'measuring';
      }
      return 'calibrated';
    }
    const hasAdjusted =
      Math.abs(this.calibration.getEstimatedOffsetC() - this.config.initialEstimatedOffsetC) >
        1e-4 ||
      Math.abs(
        this.calibration.getEstimatedScaleFactor() - this.config.initialEstimatedScaleFactor,
      ) > 1e-4;
    if (
      this.panelInspected ||
      hasAdjusted ||
      this.coldDrift.isWarmingActive() ||
      this.calibration.references.isVerified('ref-a') ||
      this.calibration.references.isVerified('ref-b')
    ) {
      return 'calibrating';
    }
    return 'uncalibrated';
  }

  public getReadOnlyElevationInputData(): ReadOnlyElevationInputData {
    const records = this.validator.getRecordedMeasurements();
    const analysis = this.analyzer.analyze(records);
    return this.analyzer.buildElevationInputData(
      analysis,
      this.lastAtmosphericPressureKpa,
      this.analysisCompleted,
      records,
      this.calibration.isCalibrationConfirmed() && this.coldDrift.isStabilized(),
    );
  }

  public getSnapshot(): HypsometerSnapshot {
    const { rawReadingC, correctedReadingC, isResponseSettled, sensorTrueTempC } =
      this.getCurrentReadings();
    const activeTube = this.getActiveTubeSnapshot(this.lastKnownBarometricSnapshot);
    const activeSourceIsReference =
      this.activeSource === 'ref-a' || this.activeSource === 'ref-b';

    const referenceCertifiedTempC = activeSourceIsReference
      ? this.calibration.references.getSpec(this.activeSource as ReferenceStandardId).certifiedTempC
      : null;

    const calibrationErrorOnActiveRefC =
      referenceCertifiedTempC !== null
        ? this.model.computeErrorC(correctedReadingC, referenceCertifiedTempC)
        : null;

    const activeSourceWithinCalibrationTolerance =
      referenceCertifiedTempC !== null
        ? this.model.isWithinTolerance(correctedReadingC, referenceCertifiedTempC)
        : null;

    const coldDriftSnap = this.coldDrift.getSnapshot();
    const calibrationStatus = this.calibration.getCalibrationStatus();
    const calibrationConfirmed =
      this.calibration.isCalibrationConfirmed() && coldDriftSnap.isStabilized;
    const rawConfirmCheck = this.calibration.canConfirmCalibration();
    const confirmCheck = coldDriftSnap.isStabilized
      ? rawConfirmCheck
      : {
          ok: false,
          reason: 'Stabilize the instrument against alpine cold-start drift before confirming calibration.',
        };

    const useAdvanced = coldDriftSnap.enabled;
    const tubeBlocker = this.evaluateTubeBlocker(
      activeTube,
      isResponseSettled,
      correctedReadingC,
      sensorTrueTempC,
    );
    const stabilityBlockerReason = calibrationConfirmed ? tubeBlocker : null;

    const recordCheck = this.validator.canRecordActiveTube({
      calibrationConfirmed,
      activeSource: this.activeSource,
      activeTube,
      isResponseSettled,
      correctedReadingC,
      hideReferenceValues: this.hideReferenceValues,
      blockerOverride: tubeBlocker,
      useBlockerOverride: useAdvanced,
    });

    const recordedMeasurements = this.validator.getRecordedMeasurements();
    const analysis = this.analyzer.analyze(recordedMeasurements);
    const canCompleteAnalysis =
      !this.analysisCompleted &&
      calibrationConfirmed &&
      recordedMeasurements.length === 3 &&
      analysis.consistent;

    const operatingState = this.deriveOperatingState();

    let calibrationAccuracyLabel: string;
    if (!coldDriftSnap.isStabilized) {
      calibrationAccuracyLabel = coldDriftSnap.warmingActive
        ? `Warming (${coldDriftSnap.remainingWarmupSeconds.toFixed(1)}s)`
        : `Cold Drift (${coldDriftSnap.activeDriftC.toFixed(1)}°C)`;
    } else if (calibrationConfirmed) {
      calibrationAccuracyLabel = `Calibrated (±${this.config.acceptableCalibrationErrorC.toFixed(2)}°C verified)`;
    } else if (activeSourceIsReference && referenceCertifiedTempC !== null) {
      const errAbs = Math.abs(calibrationErrorOnActiveRefC ?? 0);
      calibrationAccuracyLabel =
        errAbs <= this.config.acceptableCalibrationErrorC
          ? `On Target (${calibrationErrorOnActiveRefC! >= 0 ? '+' : ''}${calibrationErrorOnActiveRefC!.toFixed(2)}°C)`
          : `Error ${calibrationErrorOnActiveRefC! >= 0 ? '+' : ''}${calibrationErrorOnActiveRefC!.toFixed(2)}°C`;
    } else {
      calibrationAccuracyLabel = getCalibrationStatusLabel(calibrationStatus);
    }

    const currentHintText =
      this.hintLevel > 0
        ? this.hints[Math.min(this.hintLevel - 1, this.hints.length - 1)]
        : null;

    return {
      operatingState,
      operatingStateLabel: getHypsometerOperatingStateLabel(operatingState),
      calibrationStatus,
      calibrationStatusLabel: getCalibrationStatusLabel(calibrationStatus),
      activeSource: this.activeSource,
      activeSourceLabel: this.getSourceLabel(this.activeSource),
      activeSourceIsReference,
      referenceCertifiedTempC,
      estimatedOffsetC: this.calibration.getEstimatedOffsetC(),
      estimatedScaleFactor: this.calibration.getEstimatedScaleFactor(),
      rawReadingC,
      correctedReadingC,
      calibrationErrorOnActiveRefC,
      activeSourceWithinCalibrationTolerance,
      currentNoiseC: this.errorModel.getCurrentNoiseC(),
      responseElapsedSeconds: Math.round(this.errorModel.getResponseElapsedSeconds() * 10) / 10,
      responseDurationSeconds: this.config.responseTimeSeconds,
      isResponseSettled,
      stabilityHoldSeconds: Math.round(this.validator.getStabilityHoldSeconds() * 10) / 10,
      requiredStabilitySeconds: this.config.requiredStabilitySeconds,
      isStableForMeasurement: this.validator.isStableForMeasurement(),
      stabilityBlockerReason,
      calibrationAccuracyLabel,
      references: this.calibration.references.getAllRecords(),
      refAVerified: this.calibration.references.isVerified('ref-a'),
      refBVerified: this.calibration.references.isVerified('ref-b'),
      calibrationConfirmed,
      canConfirmCalibration: confirmCheck.ok,
      confirmCalibrationReason: confirmCheck.reason,
      recordedMeasurements,
      recordedCount: recordedMeasurements.length,
      allThreeTubesRecorded: recordedMeasurements.length === 3,
      canRecordActiveTube: recordCheck.ok,
      recordBlockerReason: recordCheck.reason,
      analysis,
      analysisCompleted: this.analysisCompleted,
      canCompleteAnalysis,
      panelInspected: this.panelInspected,
      puzzleSolved: this.analysisCompleted,
      hintLevel: this.hintLevel,
      maxHints: this.hints.length,
      currentHintText,
      coldDrift: coldDriftSnap,
      hideReferenceValues: this.hideReferenceValues,
      acceptableCalibrationErrorC: this.config.acceptableCalibrationErrorC,
      measurementNoiseAmplitudeC: this.config.measurementNoiseAmplitudeC,
      activeStatusNotice: this.activeStatusNotice,
      elevationInputReady: this.analyzer.buildElevationInputData(
        analysis,
        this.lastAtmosphericPressureKpa,
        this.analysisCompleted,
        recordedMeasurements,
        calibrationConfirmed,
      ),
    };
  }

  public serializeColdDrift(): PersistedColdSensorDriftState {
    return this.coldDrift.serialize();
  }

  public restore(
    saved: {
      activeSource: HypsometerProbeSource;
      estimatedOffsetC: number;
      estimatedScaleFactor: number;
      refAVerified: boolean;
      refBVerified: boolean;
      calibrationConfirmed: boolean;
      panelInspected: boolean;
      analysisCompleted: boolean;
      hintLevel: number;
      recordedMeasurements: readonly RecordedHypsometerMeasurement[];
      coldDrift?: PersistedColdSensorDriftState;
    },
    barometric: BarometricSimulationSnapshot | null = null,
  ): void {
    this.lastKnownBarometricSnapshot = barometric;
    if (barometric) {
      this.lastAtmosphericPressureKpa = barometric.atmosphericPressureKpa;
    }

    this.coldDrift.restore(saved.coldDrift);

    this.activeSource = isValidHypsometerProbeSource(saved.activeSource)
      ? saved.activeSource
      : 'ref-a';

    const allowConfirmed = this.coldDrift.isStabilized();
    this.calibration.restore({
      estimatedOffsetC: saved.estimatedOffsetC,
      estimatedScaleFactor: saved.estimatedScaleFactor,
      refAVerified: allowConfirmed && saved.refAVerified,
      refBVerified: allowConfirmed && saved.refBVerified,
      calibrationConfirmed: allowConfirmed && saved.calibrationConfirmed,
    });

    const sanitizedRecords: RecordedHypsometerMeasurement[] = [];
    if (
      allowConfirmed &&
      this.calibration.isCalibrationConfirmed() &&
      Array.isArray(saved.recordedMeasurements)
    ) {
      const seen = new Set<TubeId>();
      for (const rec of saved.recordedMeasurements) {
        if (!rec || !rec.tubeId || seen.has(rec.tubeId)) continue;
        seen.add(rec.tubeId);
        sanitizedRecords.push(rec);
      }
    }
    this.validator.restore(sanitizedRecords);

    const analysis = this.analyzer.analyze(this.validator.getRecordedMeasurements());
    this.analysisCompleted =
      allowConfirmed &&
      Boolean(saved.analysisCompleted) &&
      this.calibration.isCalibrationConfirmed() &&
      sanitizedRecords.length === 3 &&
      analysis.consistent;

    this.panelInspected = Boolean(saved.panelInspected);
    this.hintLevel = Math.max(
      0,
      Math.min(this.hints.length, Math.round(saved.hintLevel || 0)),
    );
    this.activeStatusNotice = null;

    // Safely reset transient response & stability timers on load
    const targetTemp = this.getSourceTrueTempC(this.activeSource, barometric);
    this.errorModel.syncImmediateForRestore(targetTemp);
    this.validator.resetStability();
  }

  public reset(): void {
    this.activeSource = 'ref-a';
    this.simTimeSeconds = 0;
    this.panelInspected = false;
    this.analysisCompleted = false;
    this.hintLevel = 0;
    this.activeStatusNotice = null;
    this.lastAtmosphericPressureKpa = DEFAULT_BAROMETRIC_CONFIG.atmosphericPressureKpa;
    this.lastKnownBarometricSnapshot = null;
    this.coldDrift.reset();
    this.calibration.reset();
    this.validator.reset();
    this.errorModel.reset(this.getSourceTrueTempC('ref-a', null));
  }
}
