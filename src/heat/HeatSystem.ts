import {
  BAROMETRIC_TUBE_DESCRIPTORS,
  BarometricSystemConfig,
  DEFAULT_BAROMETRIC_CONFIG,
  TubeId,
} from '../barometric/BarometricConfiguration';
import {
  BarometricSimulation,
  BarometricSimulationSnapshot,
  ReadOnlyHypsometerCalibrationData,
} from '../barometric/BarometricSimulation';
import {
  MountainBoilingExperimentSnapshot,
  MountainExperimentValidator,
} from '../barometric/MountainExperimentValidator';
import {
  DEFAULT_HYPSOMETER_CONFIG,
  HypsometerConfig,
  HypsometerProbeSource,
  ReferenceStandardId,
} from '../hypsometer/HypsometerConfiguration';
import { PersistedColdSensorDriftState } from '../hypsometer/ColdSensorDriftModel';
import { HypsometerInstrument } from '../hypsometer/HypsometerInstrument';
import {
  HypsometerSnapshot,
  ReadOnlyElevationInputData,
  RecordedHypsometerMeasurement,
} from '../hypsometer/HypsometerState';
import {
  DEFAULT_ELEVATION_CONFIG,
  ElevationConfig,
} from '../elevation/ElevationConfiguration';
import {
  ElevationController,
  PersistedElevationState,
} from '../elevation/ElevationController';
import {
  ElevationCalculationSnapshot,
  ScientificJournalEntry,
} from '../elevation/ElevationState';
import {
  ComparativeAnalysisSnapshot,
} from '../elevation/ComparativeExperimentAnalyzer';
import {
  HighAltitudeExperimentController,
  HighAltitudeExperimentSnapshot,
} from '../elevation/HighAltitudeExperimentController';
import {
  FOOTHILL_SCIENTIFIC_PROFILE,
  getScientificProfileForLevel,
  LevelScientificProfile,
} from '../elevation/LevelScientificConfiguration';
import {
  PersistedComparisonState,
  ScientificComparisonController,
} from '../elevation/ScientificComparisonController';
import {
  MechanicalFailureCode,
  MechanicalSimulation,
  ReadOnlyMechanicalTelemetry,
} from '../mechanics/MechanicalSimulation';
import {
  DEFAULT_MECHANICAL_CONFIG,
  FROZEN_TRANSMISSION_CONFIG,
  MechanicalSystemConfig,
} from '../mechanics/MechanicalConfiguration';
import { MaintenanceActionResult } from '../mechanics/MaintenanceController';
import {
  LEVEL_1_ID,
  LEVEL_2_ID,
  LevelProgressionManager,
  PersistedProgressionState,
  PersistedTrialState,
} from '../progression/LevelProgressionManager';
import {
  FinalScientificReportData,
  FinalScientificReportGenerator,
} from '../progression/FinalScientificReportGenerator';
import { PersistedSummitTrialState } from '../progression/Level2CompletionController';
import {
  AchievementId,
  LevelCompletionResult,
  LevelCompletionSnapshot,
} from '../progression/LevelResult';
import { PersistedPerformanceStats } from '../progression/PerformanceTracker';
import { Level2ValidationInput } from '../progression/SummitTrialValidator';
import { clamp } from '../utils/math';
import {
  AirflowBand,
  AirflowSystemConfig,
  DEFAULT_AIRFLOW_CONFIG,
  getAirflowBandLabel,
} from './AirflowConfiguration';
import {
  BellowsCyclePhase,
  getBellowsPhaseLabel,
  ReadOnlyAirflowTelemetry,
} from './AirflowState';
import {
  BarometricHeatTransferTarget,
  FurnaceOperatingState,
  getFurnaceStateLabel,
  ReadOnlyThermalTelemetry,
} from './FurnaceState';
import {
  DEFAULT_HEAT_CONFIG,
  getHeatBandLabel,
  HeatBand,
  HeatSystemConfig,
} from './HeatConfiguration';
import {
  EnvironmentController,
} from '../environment/EnvironmentController';
import {
  EnvironmentStateSnapshot,
  PersistedEnvironmentState,
} from '../environment/EnvironmentState';
import {
  FOOTHILL_TUTORIAL_OBJECTIVES,
  getObjectivesForLevel,
  HIGH_RIDGE_OBJECTIVES,
  HighRidgeObjectiveId,
  TutorialObjectiveId,
  TutorialObjectiveSpec,
} from '../levels/LevelObjectiveRegistry';
import {
  getLevelResourceProfile,
  HIGH_RIDGE_HEARTH_RESOURCES,
} from '../levels/LevelResourceConfiguration';
import { ResourceManager } from './ResourceManager';

export { FOOTHILL_TUTORIAL_OBJECTIVES };
export type { HighRidgeObjectiveId, TutorialObjectiveId, TutorialObjectiveSpec };


export type HeatWarningSeverity = 'info' | 'warning' | 'critical' | 'success';

export interface HeatNotification {
  code: string;
  severity: HeatWarningSeverity;
  message: string;
}

export interface HeatSystemSnapshot {
  activeLevelId: string;
  temperatureC: number;
  ambientTemperatureC: number;
  maxTemperatureC: number;
  targetTemperatureC: number;
  normalizedHeat: number;
  heatBand: HeatBand;
  heatBandLabel: string;
  operatingState: FurnaceOperatingState;
  operatingStateLabel: string;
  isLit: boolean;
  isOverheating: boolean;
  furnaceFuel: number;
  furnaceFuelCapacity: number;
  playerCharcoal: number;
  playerCharcoalCapacity: number;
  storageCharcoal: number;
  storageCharcoalCapacity: number;
  thermalEfficiency: number;
  netHeatRateCPerSec: number;
  fuelConsumptionRatePerSec: number;

  // Phase 7 Airflow & Bellows Telemetry
  generatedAirflowPct: number;
  draftOpeningPct: number;
  effectiveAirflowPct: number;
  airflowBand: AirflowBand;
  airflowBandLabel: string;
  normalizedAirPressure: number;
  combustionEfficiency: number;
  fuelConsumptionMultiplier: number;
  charcoalEfficiencyIndex: number;
  bellowsPhase: BellowsCyclePhase;
  bellowsPhaseLabel: string;
  bellowsCompressionRatio: number;
  pumpCooldownRemaining: number;
  pumpCooldownDuration: number;
  canPumpBellows: boolean;
  bellowsAutomated: boolean;
  pumpCount: number;
  ductPulse: number;

  // Furnace button guards
  canLoadCharcoal: boolean;
  loadDisabledReason: string | null;
  canIgnite: boolean;
  igniteDisabledReason: string | null;
  canExtinguish: boolean;
  extinguishDisabledReason: string | null;
  essentialResourcesExhausted: boolean;

  // Phase 13 Alpine Environment Telemetry
  environment: EnvironmentStateSnapshot;
  frozenHearthHoldSeconds: number;
  frozenHearthHoldDurationSeconds: number;

  // Tutorial progression
  objectiveIndex: number;
  totalObjectives: number;
  currentObjectiveId: TutorialObjectiveId;
  currentObjectiveTitle: string;
  currentObjectiveHint: string;
  targetHoldSeconds: number;
  targetHoldDurationSeconds: number;
  optimalAirflowHoldSeconds: number;
  optimalAirflowHoldDurationSeconds: number;
  equilibriumHoldSeconds: number;
  equilibriumHoldDurationSeconds: number;
  automatedAirflowHoldSeconds: number;
  automatedAirflowHoldDurationSeconds: number;
  automatedEquilibriumHoldSeconds: number;
  automatedEquilibriumHoldDurationSeconds: number;
  gearPanelInspected: boolean;
  tutorialCompleted: boolean;
  completedObjectiveIds: string[];
  activeWarning: HeatNotification | null;
}

export interface HeatStepEvents {
  fuelDepletedNow: boolean;
  enteredOverheating: boolean;
  enteredExcessiveAirflow: boolean;
  enteredExpanding: boolean;
  automatedPulseTriggered: boolean;
  mechanicalPuzzleSolved: boolean;
  mountainChallengeJustCompleted: boolean;
  mechanicalFailureTriggered: MechanicalFailureCode | null;
  jamJustTriggered: boolean;
  enteredCriticalStress: boolean;
  barometricAllBoilingNow: boolean;
  barometricLowWaterTriggered: boolean;
  barometricEmptyTriggered: boolean;
  barometricExperimentCompleted: boolean;
  hypsometerColdStabilizedNow: boolean;
  hypsometerStabilityReached: boolean;
  hypsometerPuzzleCompleted: boolean;
  elevationInvalidated: boolean;
  elevationPuzzleCompleted: boolean;
  gustStartedNow: boolean;
  gustEndedNow: boolean;
  environmentWarningLevelChanged: boolean;
  frozenHearthStabilityHoldSeconds: number;
  objectiveCompleted: TutorialObjectiveSpec | null;
  tutorialJustCompleted: boolean;
  level1JustCompleted: boolean;
  level2JustCompleted: boolean;
  gameJustCompleted: boolean;
  warning: HeatNotification | null;
}

export class HeatSystem {
  public activeLevelId: string = LEVEL_1_ID;
  public scientificProfile: LevelScientificProfile = FOOTHILL_SCIENTIFIC_PROFILE;
  public config: HeatSystemConfig;
  public readonly airflowConfig: AirflowSystemConfig;
  public readonly mechanicalConfig: MechanicalSystemConfig;
  public barometricConfig: BarometricSystemConfig;
  public hypsometerConfig: HypsometerConfig;
  public elevationConfig: ElevationConfig;
  public resources: ResourceManager;
  public mechanics: MechanicalSimulation;
  public barometric: BarometricSimulation;
  public hypsometer: HypsometerInstrument;
  public elevation: ElevationController;
  public readonly environment: EnvironmentController;
  public readonly progression: LevelProgressionManager;
  public readonly mountainValidator: MountainExperimentValidator;
  public readonly comparison: ScientificComparisonController;
  public readonly highAltitudeController: HighAltitudeExperimentController;
  public readonly reportGenerator: FinalScientificReportGenerator;

  private currentObjectiveIndex = 0;
  private completedObjectiveIds: Set<string> = new Set();
  private targetHoldSeconds = 0;
  private optimalAirflowHoldSeconds = 0;
  private equilibriumHoldSeconds = 0;
  private automatedAirflowHoldSeconds = 0;
  private automatedEquilibriumHoldSeconds = 0;
  private frozenHearthHoldSeconds = 0;
  private bellowsOperated = false;
  private gearPanelInspected = false;
  private tutorialCompleted = false;

  private belowTargetWarned = false;
  private reachedTargetWarned = false;
  private activeWarning: HeatNotification | null = null;
  private warningTimer = 0;
  private lastWarningCode: string | null = null;
  private warningCooldown = 0;

  // Threshold hysteresis flags to prevent repetitive warning spam
  private closedDraftLatched = false;
  private insufficientAirflowLatched = false;
  private excessiveAirflowLatched = false;
  private poorCombustionLatched = false;
  private optimalAirflowLatched = false;
  private stableEquilibriumLatched = false;
  private windGustWarnedLatched = false;
  private stressEventLatched = false;
  private mechanicalFaultLatchedCode: MechanicalFailureCode | null = null;

  constructor(
    config: HeatSystemConfig = DEFAULT_HEAT_CONFIG,
    airflowConfig: AirflowSystemConfig = DEFAULT_AIRFLOW_CONFIG,
    mechanicalConfig: MechanicalSystemConfig = DEFAULT_MECHANICAL_CONFIG,
    barometricConfig: BarometricSystemConfig = DEFAULT_BAROMETRIC_CONFIG,
    hypsometerConfig: HypsometerConfig = DEFAULT_HYPSOMETER_CONFIG,
    elevationConfig: ElevationConfig = DEFAULT_ELEVATION_CONFIG,
  ) {
    this.config = config;
    this.airflowConfig = airflowConfig;
    this.mechanicalConfig = mechanicalConfig;
    this.barometricConfig = barometricConfig;
    this.hypsometerConfig = hypsometerConfig;
    this.elevationConfig = elevationConfig;
    this.resources = new ResourceManager(config, airflowConfig);
    this.mechanics = new MechanicalSimulation(mechanicalConfig);
    this.barometric = new BarometricSimulation(barometricConfig);
    this.hypsometer = new HypsometerInstrument(hypsometerConfig, {
      coldDriftConfig: FOOTHILL_SCIENTIFIC_PROFILE.coldSensorDrift,
      hideReferenceValues: false,
      isHighAltitude: false,
    });
    this.elevation = new ElevationController(elevationConfig, {
      levelId: LEVEL_1_ID,
      chartMaxElevationM: FOOTHILL_SCIENTIFIC_PROFILE.chartMaxElevationM,
      rejectInvalidJournalSubmissions: false,
    });
    this.environment = new EnvironmentController(getLevelResourceProfile(LEVEL_1_ID).environment);
    this.progression = new LevelProgressionManager();
    this.mountainValidator = new MountainExperimentValidator();
    this.comparison = new ScientificComparisonController();
    this.highAltitudeController = new HighAltitudeExperimentController();
    this.reportGenerator = new FinalScientificReportGenerator();
  }

  public setActiveLevel(levelId: string, resetProgressionRun = true): void {
    const profile = getLevelResourceProfile(levelId);
    const sciProfile = getScientificProfileForLevel(profile.levelId);
    this.activeLevelId = profile.levelId;
    this.scientificProfile = sciProfile;
    this.config = profile.heat;
    this.barometricConfig = sciProfile.barometricConfig;
    this.hypsometerConfig = sciProfile.hypsometerConfig;
    this.elevationConfig = sciProfile.elevationConfig;
    this.resources = new ResourceManager(profile.heat, this.airflowConfig);
    this.mechanics = new MechanicalSimulation(
      profile.levelId === LEVEL_2_ID
        ? FROZEN_TRANSMISSION_CONFIG
        : this.mechanicalConfig,
    );
    this.barometric = new BarometricSimulation(sciProfile.barometricConfig);
    this.hypsometer = new HypsometerInstrument(sciProfile.hypsometerConfig, {
      coldDriftConfig: sciProfile.coldSensorDrift,
      hideReferenceValues: sciProfile.hideReferenceValuesUntilSubmission,
      isHighAltitude: sciProfile.isHighAltitude,
    });
    this.elevation = new ElevationController(sciProfile.elevationConfig, {
      levelId: sciProfile.levelId,
      chartMaxElevationM: sciProfile.chartMaxElevationM,
      rejectInvalidJournalSubmissions: sciProfile.rejectInvalidJournalSubmissions,
    });
    this.environment.setProfile(profile.environment);
    this.resetForgeSimulation();
    if (resetProgressionRun) {
      this.progression.resetForReplay(profile.levelId);
      if (profile.levelId === LEVEL_2_ID) {
        this.progression.achievements.unlock(
          'mountain-explorer',
          this.progression.tracker.getActiveDurationSeconds(),
        );
      }
    }
  }

  public isEssentialResourcesExhausted(): boolean {
    if (this.resources.furnace.isActive()) return false;
    const totalCharcoal =
      this.resources.fuelSystem.getStorageSupply() +
      this.resources.inventory.getAmount() +
      this.resources.fuelSystem.getFurnaceFuel();
    return totalCharcoal < this.config.minIgnitionFuel;
  }

  public getSnapshot(): HeatSystemSnapshot {
    const temp = Math.round(this.resources.thermal.getTemperatureC() * 10) / 10;
    const band = this.resources.thermal.getHeatBand();
    const state = this.resources.furnace.getOperatingState();
    const loadCheck = this.resources.furnace.canLoadCharcoal(this.resources.inventory);
    const igniteCheck = this.resources.furnace.canIgnite();
    const extinguishCheck = this.resources.furnace.canExtinguish();
    const airEval = this.resources.airflow.getEvaluation();
    const bellowsPhase = this.resources.airflow.bellows.getPhase();
    const pumpCooldown = this.resources.airflow.bellows.getCooldownRemaining();
    const fuelRate = this.resources.furnace.getCurrentFuelRatePerSec(
      airEval.fuelConsumptionMultiplier,
    );

    const objectives = getObjectivesForLevel(this.activeLevelId);
    const currentSpec =
      objectives[Math.min(this.currentObjectiveIndex, objectives.length - 1)];

    const automationStatus = this.mechanics.bellowsAdapter.evaluate(this.mechanics.transmission);
    const envSnapshot = this.environment.getSnapshot();
    const isLevel2 = this.activeLevelId === LEVEL_2_ID;

    return {
      activeLevelId: this.activeLevelId,
      temperatureC: temp,
      ambientTemperatureC: this.config.ambientTemperatureC,
      maxTemperatureC: this.config.maxTemperatureC,
      targetTemperatureC: this.config.targetTutorialTemperatureC,
      normalizedHeat: this.resources.thermal.getNormalizedHeat(),
      heatBand: band,
      heatBandLabel: getHeatBandLabel(band),
      operatingState: state,
      operatingStateLabel: getFurnaceStateLabel(state),
      isLit: this.resources.furnace.isActive(),
      isOverheating: this.resources.furnace.isOverheating(),
      furnaceFuel: Math.round(this.resources.fuelSystem.getFurnaceFuel() * 10) / 10,
      furnaceFuelCapacity: this.config.furnaceFuelCapacity,
      playerCharcoal: Math.floor(this.resources.inventory.getAmount()),
      playerCharcoalCapacity: this.config.playerInventoryCapacity,
      storageCharcoal: Math.floor(this.resources.fuelSystem.getStorageSupply()),
      storageCharcoalCapacity: this.config.charcoalStorageCapacity,
      thermalEfficiency: this.resources.thermal.getThermalEfficiency(),
      netHeatRateCPerSec: Math.round(this.resources.thermal.getLastNetRateCPerSec() * 10) / 10,
      fuelConsumptionRatePerSec: Math.round(fuelRate * 100) / 100,

      generatedAirflowPct: Math.round(this.resources.airflow.getGeneratedAirflowPct() * 10) / 10,
      draftOpeningPct: this.resources.airflow.getDraftOpeningPct(),
      effectiveAirflowPct: Math.round(airEval.effectiveAirflowPct * 10) / 10,
      airflowBand: airEval.band,
      airflowBandLabel: getAirflowBandLabel(airEval.band),
      normalizedAirPressure:
        Math.round(this.resources.airflow.pressure.getNormalizedPressure() * 1000) / 1000,
      combustionEfficiency: Math.round(airEval.combustionEfficiency * 100) / 100,
      fuelConsumptionMultiplier: Math.round(airEval.fuelConsumptionMultiplier * 100) / 100,
      charcoalEfficiencyIndex: Math.round(airEval.charcoalEfficiencyIndex * 100) / 100,
      bellowsPhase,
      bellowsPhaseLabel: getBellowsPhaseLabel(bellowsPhase),
      bellowsCompressionRatio: this.resources.airflow.bellows.getCompressionRatio(),
      pumpCooldownRemaining: Math.round(pumpCooldown * 100) / 100,
      pumpCooldownDuration: this.airflowConfig.pumpCooldownSeconds,
      canPumpBellows: this.resources.airflow.bellows.canPump(automationStatus.gearCoupled).allowed,
      bellowsAutomated: automationStatus.gearCoupled,
      pumpCount: this.resources.airflow.bellows.getPumpCount(),
      ductPulse: this.resources.airflow.getDuctPulse(),

      canLoadCharcoal: loadCheck.allowed,
      loadDisabledReason: loadCheck.reason ?? null,
      canIgnite: igniteCheck.allowed,
      igniteDisabledReason: igniteCheck.reason ?? null,
      canExtinguish: extinguishCheck.allowed,
      extinguishDisabledReason: extinguishCheck.reason ?? null,
      essentialResourcesExhausted: this.isEssentialResourcesExhausted(),

      environment: envSnapshot,
      frozenHearthHoldSeconds: Math.round(this.frozenHearthHoldSeconds * 10) / 10,
      frozenHearthHoldDurationSeconds: HIGH_RIDGE_HEARTH_RESOURCES.frozenHearthStabilityHoldSeconds,

      objectiveIndex: this.currentObjectiveIndex,
      totalObjectives: objectives.length,
      currentObjectiveId: currentSpec.id,
      currentObjectiveTitle: this.tutorialCompleted
        ? isLevel2
          ? 'High Ridge Hearth Complete'
          : 'Foothill Forge Complete'
        : currentSpec.title,
      currentObjectiveHint: this.tutorialCompleted
        ? isLevel2
          ? 'The Summit Master’s Trial completed! Ember Hypsometer journey complete.'
          : 'The Forge Master’s Trial completed! High Ridge Hearth is unlocked in Level Selection.'
        : currentSpec.hint,
      targetHoldSeconds: Math.round(this.targetHoldSeconds * 10) / 10,
      targetHoldDurationSeconds: this.config.targetHoldDurationSeconds,
      optimalAirflowHoldSeconds: Math.round(this.optimalAirflowHoldSeconds * 10) / 10,
      optimalAirflowHoldDurationSeconds: this.airflowConfig.optimalAirflowHoldSeconds,
      equilibriumHoldSeconds: Math.round(this.equilibriumHoldSeconds * 10) / 10,
      equilibriumHoldDurationSeconds: this.airflowConfig.equilibriumHoldSeconds,
      automatedAirflowHoldSeconds: Math.round(this.automatedAirflowHoldSeconds * 10) / 10,
      automatedAirflowHoldDurationSeconds: this.mechanicalConfig.automatedAirflowHoldSeconds,
      automatedEquilibriumHoldSeconds: Math.round(this.automatedEquilibriumHoldSeconds * 10) / 10,
      automatedEquilibriumHoldDurationSeconds:
        this.mechanicalConfig.automatedEquilibriumHoldSeconds,
      gearPanelInspected: this.gearPanelInspected,
      tutorialCompleted: this.tutorialCompleted,
      completedObjectiveIds: Array.from(this.completedObjectiveIds),
      activeWarning: this.activeWarning ? { ...this.activeWarning } : null,
    };
  }

  public getReadOnlyTelemetry(): ReadOnlyThermalTelemetry {
    return {
      temperatureC: this.resources.thermal.getTemperatureC(),
      ambientTemperatureC: this.config.ambientTemperatureC,
      maxTemperatureC: this.config.maxTemperatureC,
      normalizedHeat: this.resources.thermal.getNormalizedHeat(),
      heatBand: this.resources.thermal.getHeatBand(),
      operatingState: this.resources.furnace.getOperatingState(),
      isLit: this.resources.furnace.isActive(),
      isOverheating: this.resources.furnace.isOverheating(),
      furnaceFuel: this.resources.fuelSystem.getFurnaceFuel(),
      furnaceFuelCapacity: this.config.furnaceFuelCapacity,
      playerCharcoal: this.resources.inventory.getAmount(),
      playerCharcoalCapacity: this.config.playerInventoryCapacity,
      storageCharcoal: this.resources.fuelSystem.getStorageSupply(),
      storageCharcoalCapacity: this.config.charcoalStorageCapacity,
      thermalEfficiency: this.resources.thermal.getThermalEfficiency(),
      netHeatRateCPerSec: this.resources.thermal.getLastNetRateCPerSec(),
    };
  }

  public getReadOnlyAirflowTelemetry(): ReadOnlyAirflowTelemetry {
    return this.resources.airflow.getReadOnlyTelemetry();
  }

  public getReadOnlyMechanicalTelemetry(): ReadOnlyMechanicalTelemetry {
    return this.mechanics.getReadOnlyTelemetry();
  }

  public getReadOnlyHypsometerCalibrationData(): ReadOnlyHypsometerCalibrationData {
    return this.barometric.getReadOnlyHypsometerData();
  }

  public getReadOnlyElevationInputData(): ReadOnlyElevationInputData {
    return this.hypsometer.getReadOnlyElevationInputData();
  }

  public getElevationSnapshot(): ElevationCalculationSnapshot {
    return this.elevation.getSnapshot(this.getReadOnlyElevationInputData());
  }

  public shouldHideReferenceValues(): boolean {
    return (
      this.scientificProfile.hideReferenceValuesUntilSubmission &&
      !this.getElevationSnapshot().puzzleSolved
    );
  }

  public getBarometricSnapshot(): BarometricSimulationSnapshot {
    return this.barometric.getSnapshot(this.shouldHideReferenceValues());
  }

  public getHypsometerSnapshot(): HypsometerSnapshot {
    this.hypsometer.setHideReferenceValues(this.shouldHideReferenceValues());
    return this.hypsometer.getSnapshot();
  }

  public getMountainExperimentSnapshot(): MountainBoilingExperimentSnapshot {
    const isLevel2 = this.activeLevelId === LEVEL_2_ID;
    const airEval = this.resources.airflow.getEvaluation();
    const automation = this.mechanics.bellowsAdapter.evaluate(this.mechanics.transmission);
    const envSnap = this.environment.getSnapshot();
    return this.mountainValidator.evaluate({
      applicable: isLevel2,
      furnaceTempC: this.resources.thermal.getTemperatureC(),
      furnaceIsLit: this.resources.furnace.isActive(),
      furnaceOverheating: this.resources.furnace.isOverheating(),
      effectiveAirflowPct: airEval.effectiveAirflowPct,
      airflowBand: airEval.band,
      gearCoupled: automation.gearCoupled,
      driveRunning: this.mechanics.transmission.drive.isDriveRunning(),
      gearJammed: this.mechanics.conditionController.isRecoverableJamActive(),
      windShieldPositionPct: envSnap.windShieldPositionPct,
      barometric: this.getBarometricSnapshot(),
    });
  }

  public getComparisonSnapshot(): ComparativeAnalysisSnapshot {
    return this.comparison.getSnapshot();
  }

  public getHighAltitudeExperimentSnapshot(): HighAltitudeExperimentSnapshot {
    const isLevel2 = this.activeLevelId === LEVEL_2_ID;
    const boiling = this.getMountainExperimentSnapshot();
    const hypsometer = this.getHypsometerSnapshot();
    const elevation = this.getElevationSnapshot();
    const comparison = this.getComparisonSnapshot();
    return this.highAltitudeController.evaluate({
      applicable: isLevel2,
      boiling,
      hypsometer,
      elevation,
      comparison,
    });
  }

  public syncFoothillSummaryFromJournal(
    entries: readonly ScientificJournalEntry[],
    fallbackLevelId: string = LEVEL_1_ID,
  ): void {
    this.comparison.syncFromJournalEntries(entries, fallbackLevelId);
  }

  private buildProgressionInputs() {
    const mechSnap = this.mechanics.getSnapshot();
    const hypsoSnap = this.hypsometer.getSnapshot();
    const elevSnap = this.getElevationSnapshot();
    const baroSnap = this.barometric.getSnapshot();

    const remainingCharcoal =
      this.resources.fuelSystem.getStorageSupply() +
      this.resources.inventory.getAmount() +
      this.resources.fuelSystem.getFurnaceFuel();

    const remainingWaterMl =
      this.barometric.inventory.getReservoirMl() +
      BAROMETRIC_TUBE_DESCRIPTORS.reduce(
        (sum, desc) => sum + this.barometric.inventory.getTubeWaterMl(desc.id),
        0,
      );

    const hintsUsed =
      mechSnap.hintLevel + hypsoSnap.hintLevel + elevSnap.hintLevel;

    const prerequisiteObjectiveIds = FOOTHILL_TUTORIAL_OBJECTIVES.slice(0, 44).map(
      (o) => o.id,
    );

    const l2PrereqSpecs = HIGH_RIDGE_OBJECTIVES.slice(0, 50);
    const l2CompletedPrereqs = l2PrereqSpecs.filter((o) =>
      this.completedObjectiveIds.has(o.id),
    ).length;
    const objectives1To50Completed = l2CompletedPrereqs >= 50;

    const mountainSnap = this.getMountainExperimentSnapshot();
    const mechFailure = this.mechanics.transmission.getFailureCode();
    const equipmentConditionSafe =
      !this.mechanics.conditionController.isRecoverableJamActive() &&
      mechFailure !== 'gear_jam' &&
      mechFailure !== 'gear_overlap';
    const automaticBellowsVerified =
      this.mechanics.mountainValidator.isCompleted() ||
      this.mechanics.bellowsAdapter.evaluate(this.mechanics.transmission).gearCoupled ||
      this.completedObjectiveIds.has('l2-engage-auto-bellows-level2');

    const level2ValidationInput: Omit<Level2ValidationInput, 'summitTrial'> = {
      level1Completed: this.progression.isLevelCompleted(LEVEL_1_ID),
      objectives1To50Completed,
      completedObjectives1To50Count: l2CompletedPrereqs,
      frozenHearthSolved:
        this.completedObjectiveIds.has('l2-complete-frozen-hearth') ||
        this.frozenHearthHoldSeconds >=
          HIGH_RIDGE_HEARTH_RESOURCES.frozenHearthStabilityHoldSeconds - 1e-4,
      frozenTransmissionSolved: this.mechanics.advancedPuzzle.isSolved(),
      againstMountainWindSolved: this.mechanics.mountainValidator.isCompleted(),
      mountainBoilingSolved: mountainSnap.experimentCompleted,
      precisionInTheColdSolved:
        hypsoSnap.analysisCompleted && hypsoSnap.calibrationConfirmed,
      heightOfMountainSolved:
        elevSnap.puzzleSolved && this.comparison.isComparisonReviewed(),
      equipmentConditionSafe,
      automaticBellowsVerified,
      comparativeAnalysisReviewed: this.comparison.isComparisonReviewed(),
      hypsometer: hypsoSnap,
      elevation: elevSnap,
    };

    const activeObjectives = getObjectivesForLevel(this.activeLevelId);

    return {
      validationInput: {
        prerequisiteObjectiveIds,
        completedObjectiveIds: this.completedObjectiveIds,
        mechanics: mechSnap,
        hypsometer: hypsoSnap,
        elevation: elevSnap,
      },
      level2ValidationInput,
      performanceContext: {
        remainingCharcoal,
        remainingWaterMl,
        elevationErrorM:
          elevSnap.accuracyAssessment && elevSnap.accuracyAssessment.passed
            ? elevSnap.accuracyAssessment.absoluteErrorM
            : null,
        hintsUsed,
        completedObjectivesCount: this.completedObjectiveIds.size,
        totalObjectivesCount: activeObjectives.length,
      },
      baroSnap,
    };
  }

  public getLevelCompletionSnapshot(): LevelCompletionSnapshot {
    const { validationInput, level2ValidationInput, performanceContext } =
      this.buildProgressionInputs();
    return this.progression.getSnapshot({
      validationInput,
      level2ValidationInput,
      performanceContext,
    });
  }

  public getFinalScientificReportData(
    extraJournalEntries: readonly ScientificJournalEntry[] = [],
  ): FinalScientificReportData {
    const activeEntries = this.getElevationSnapshot().journalEntries;
    const combinedEntries = [...extraJournalEntries, ...activeEntries];
    const findLatestForLevel = (levelId: string): ScientificJournalEntry | null => {
      let best: ScientificJournalEntry | null = null;
      for (const entry of combinedEntries) {
        if (!entry.completed) continue;
        const entryLvl = entry.levelId || LEVEL_1_ID;
        if (entryLvl === levelId) {
          if (!best || entry.entryNumber >= best.entryNumber) {
            best = entry;
          }
        }
      }
      return best;
    };

    return this.reportGenerator.generate({
      comparative: this.getComparisonSnapshot(),
      level1Best: this.progression.getBestResult(LEVEL_1_ID),
      level2Best: this.progression.getBestResult(LEVEL_2_ID),
      latestLevel1Result: this.progression.getLatestLevel1Result(),
      latestLevel2Result: this.progression.getLatestLevel2Result(),
      level1JournalEntry: findLatestForLevel(LEVEL_1_ID),
      level2JournalEntry: findLatestForLevel(LEVEL_2_ID),
      gameCompletion: this.progression.getGameCompletionSnapshot(),
    });
  }

  /**
   * Read-only thermal transfer estimation feeding the Phase 9 barometric
   * water columns from the Cinder Hearth.
   */
  public computeBarometricHeatTransfer(
    manifoldConduitEfficiency = 0.72,
  ): BarometricHeatTransferTarget {
    const temp = this.resources.thermal.getTemperatureC();
    const deltaAboveAmbient = Math.max(0, temp - this.config.ambientTemperatureC);
    const eff = clamp(manifoldConduitEfficiency, 0, 1);
    const receivedThermalWatts =
      deltaAboveAmbient * eff * this.resources.thermal.getThermalEfficiency();
    return {
      manifoldConduitEfficiency: eff,
      ambientLossC: deltaAboveAmbient * (1 - eff),
      receivedThermalWatts: Math.round(receivedThermalWatts * 10) / 10,
      equilibriumReady:
        this.resources.furnace.isActive() &&
        temp >= this.config.highHeatMaxC &&
        !this.resources.furnace.isOverheating(),
    };
  }

  private emitWarning(
    code: string,
    severity: HeatWarningSeverity,
    message: string,
    duration = 3.8,
  ): HeatNotification | null {
    if (this.lastWarningCode === code && this.warningCooldown > 0) {
      return null;
    }
    const note: HeatNotification = { code, severity, message };
    this.activeWarning = note;
    this.warningTimer = duration;
    this.lastWarningCode = code;
    this.warningCooldown = 3.0;
    return note;
  }

  public collectCharcoal(): {
    collected: number;
    message: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const outcome = this.resources.collectCharcoal();
    let warning: HeatNotification | null = null;

    if (outcome.transfer.transferred > 0) {
      this.progression.tracker.recordCharcoalCollected(outcome.transfer.transferred);
    }
    if (outcome.transfer.reason === 'storage_empty') {
      warning = this.emitWarning('storage_empty', 'warning', outcome.message);
    } else if (outcome.transfer.reason === 'inventory_full') {
      warning = this.emitWarning('inventory_full', 'warning', outcome.message);
    }

    const obj = this.evaluateObjectives([]);
    return {
      collected: outcome.transfer.transferred,
      message: outcome.message,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public loadCharcoal(): {
    loaded: number;
    message: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const outcome = this.resources.loadFurnaceFromInventory();
    let warning: HeatNotification | null = null;

    if (outcome.transfer.reason === 'inventory_empty') {
      warning = this.emitWarning('insufficient_charcoal', 'warning', outcome.message);
    } else if (outcome.transfer.reason === 'furnace_full') {
      warning = this.emitWarning('furnace_full', 'warning', outcome.message);
    }

    const obj = this.evaluateObjectives([]);
    return {
      loaded: outcome.transfer.transferred,
      message: outcome.message,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public igniteFurnace(): {
    ok: boolean;
    message: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const res = this.resources.igniteFurnace();
    let warning: HeatNotification | null = null;
    if (!res.ok) {
      warning = this.emitWarning(
        'insufficient_fuel',
        'warning',
        res.reason ?? 'Insufficient fuel to ignite Cinder Hearth.',
      );
      return {
        ok: false,
        message: res.reason ?? 'Unable to ignite Cinder Hearth.',
        warning,
        objectiveCompleted: null,
      };
    }

    this.progression.achievements.unlock(
      'first-flame',
      this.progression.tracker.getActiveDurationSeconds(),
    );
    const obj = this.evaluateObjectives([]);
    return {
      ok: true,
      message: 'Cinder Hearth ignited — embers building heat.',
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public extinguishFurnace(): {
    ok: boolean;
    message: string;
  } {
    const res = this.resources.extinguishFurnace();
    if (!res.ok) {
      return { ok: false, message: res.reason ?? 'Furnace is not lit.' };
    }
    return { ok: true, message: 'Cinder Hearth extinguished — chamber cooling gradually.' };
  }

  public markBellowsOperated(): void {
    this.bellowsOperated = true;
  }

  public markGearPanelInspected(): TutorialObjectiveSpec | null {
    this.gearPanelInspected = true;
    return this.evaluateObjectives([]).objectiveCompleted;
  }

  public markWeatherStationInspected(): {
    changed: boolean;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const changed = this.environment.markWeatherStationInspected();
    const obj = this.evaluateObjectives([]);
    return {
      changed,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public markWindShieldInspected(): {
    changed: boolean;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const changed = this.environment.markWindShieldInspected();
    const obj = this.evaluateObjectives([]);
    return {
      changed,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public setWindShieldPositionPct(nextPct: number): {
    changed: boolean;
    positionPct: number;
    effectiveExposurePct: number;
    environmentalHeatLossMultiplier: number;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const res = this.environment.setWindShieldPositionPct(nextPct);
    const envSnap = this.environment.getSnapshot();
    let warning: HeatNotification | null = null;
    if (res.changed && res.positionPct >= 75) {
      warning = this.emitWarning(
        'wind_shield_raised',
        'success',
        `Wind Shield set to ${res.positionPct}% — crosswind exposure lowered to ${envSnap.effectiveWindExposurePct}%.`,
        3.2,
      );
    } else if (res.changed && res.positionPct <= 20) {
      warning = this.emitWarning(
        'wind_shield_low',
        'warning',
        `Wind Shield open (${res.positionPct}%) — freezing ridge gusts increase hearth heat loss.`,
        3.6,
      );
    }
    const obj = this.evaluateObjectives([]);
    return {
      changed: res.changed,
      positionPct: res.positionPct,
      effectiveExposurePct: envSnap.effectiveWindExposurePct,
      environmentalHeatLossMultiplier: envSnap.environmentalHeatLossMultiplier,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public pumpBellows(): {
    pumped: boolean;
    effectiveAirflowPct: number;
    cooldownRemaining: number;
    message: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const automation = this.mechanics.bellowsAdapter.evaluate(this.mechanics.transmission);
    if (automation.gearCoupled) {
      const evalNow = this.resources.airflow.getEvaluation();
      const warning = this.emitWarning(
        'bellows_gear_automated',
        'info',
        'Bellows is driven automatically by the Coupled Gear Mechanism — disengage transmission for manual pumping.',
        3.4,
      );
      return {
        pumped: false,
        effectiveAirflowPct: Math.round(evalNow.effectiveAirflowPct * 10) / 10,
        cooldownRemaining: Math.round(this.resources.airflow.bellows.getCooldownRemaining() * 100) / 100,
        message: 'Bellows is gear-driven — disengage transmission for manual pumping.',
        warning,
        objectiveCompleted: null,
      };
    }

    this.bellowsOperated = true;
    const res = this.resources.airflow.pump(false);
    const evalNow = this.resources.airflow.getEvaluation();

    if (!res.pumped) {
      return {
        pumped: false,
        effectiveAirflowPct: Math.round(evalNow.effectiveAirflowPct * 10) / 10,
        cooldownRemaining: Math.round(res.cooldownRemaining * 100) / 100,
        message: `Bellows resetting — wait ${res.cooldownRemaining.toFixed(1)}s before next pump.`,
        warning: null,
        objectiveCompleted: null,
      };
    }

    let warning: HeatNotification | null = null;
    if (
      evalNow.effectiveAirflowPct > this.airflowConfig.excessiveAirflowMinPct &&
      !this.excessiveAirflowLatched
    ) {
      this.excessiveAirflowLatched = true;
      warning = this.emitWarning(
        'excessive_airflow',
        'critical',
        'Excessive airflow (>80%) — rapid charcoal consumption and overheating risk.',
        4.6,
      );
    }

    const obj = this.evaluateObjectives([]);
    return {
      pumped: true,
      effectiveAirflowPct: Math.round(evalNow.effectiveAirflowPct * 10) / 10,
      cooldownRemaining: res.cooldownRemaining,
      message: `Bellows pumped — effective airflow ${Math.round(evalNow.effectiveAirflowPct)}% (${getAirflowBandLabel(evalNow.band)}).`,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public setDraftOpeningPct(nextPct: number): {
    changed: boolean;
    draftOpeningPct: number;
    effectiveAirflowPct: number;
    message: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.bellowsOperated = true;
    const res = this.resources.airflow.setDraftOpeningPct(nextPct);
    const evalNow = this.resources.airflow.getEvaluation();

    let warning: HeatNotification | null = null;
    if (res.changed && res.draftOpeningPct <= 5 && !this.closedDraftLatched) {
      this.closedDraftLatched = true;
      warning = this.emitWarning(
        'closed_draft',
        'warning',
        'Draft vent closed — hearth oxygen cut off, combustion slowed.',
        4.2,
      );
    }

    const obj = this.evaluateObjectives([]);
    return {
      changed: res.changed,
      draftOpeningPct: res.draftOpeningPct,
      effectiveAirflowPct: Math.round(evalNow.effectiveAirflowPct * 10) / 10,
      message: `Draft vent set to ${res.draftOpeningPct}% — effective airflow ${Math.round(evalNow.effectiveAirflowPct)}%.`,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public placeGear(slotId: string, gearId: string): {
    ok: boolean;
    failureCode?: MechanicalFailureCode;
    reason?: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.gearPanelInspected = true;
    const res = this.mechanics.placeGear(slotId, gearId);
    const warning = this.maybeEmitMechanicalWarning();
    const obj = this.evaluateObjectives([]);
    return {
      ...res,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public removeGear(slotId: string): {
    ok: boolean;
    failureCode?: MechanicalFailureCode;
    reason?: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.gearPanelInspected = true;
    const res = this.mechanics.removeGear(slotId);
    const warning = this.maybeEmitMechanicalWarning();
    const obj = this.evaluateObjectives([]);
    return {
      ...res,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public resetGearPuzzle(): {
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.gearPanelInspected = true;
    this.mechanics.resetPuzzle();
    this.mechanicalFaultLatchedCode = null;
    const obj = this.evaluateObjectives([]);
    return {
      warning: null,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public startMechanicalDrive(): {
    ok: boolean;
    failureCode?: MechanicalFailureCode;
    reason?: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.gearPanelInspected = true;
    const res = this.mechanics.startDrive();
    const warning = !res.ok
      ? this.emitWarning(
          `mech_${res.failureCode ?? 'fault'}`,
          res.failureCode === 'gear_jam' ||
          res.failureCode === 'gear_overlap' ||
          res.failureCode === 'mechanical_overload'
            ? 'critical'
            : 'warning',
          res.reason ?? 'Unable to start mechanical drive.',
          4.4,
        )
      : this.maybeEmitMechanicalWarning();
    const obj = this.evaluateObjectives([]);
    return {
      ...res,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public stopMechanicalDrive(): {
    ok: boolean;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.gearPanelInspected = true;
    const res = this.mechanics.stopDrive();
    const obj = this.evaluateObjectives([]);
    return {
      ok: res.ok,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public engageGearTransmission(): {
    ok: boolean;
    failureCode?: MechanicalFailureCode;
    reason?: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.gearPanelInspected = true;
    const res = this.mechanics.engageTransmission();
    const warning = !res.ok
      ? this.emitWarning(
          `mech_${res.failureCode ?? 'engage_blocked'}`,
          res.failureCode === 'gear_jam' ||
          res.failureCode === 'gear_overlap' ||
          res.failureCode === 'mechanical_overload'
            ? 'critical'
            : 'warning',
          res.reason ?? 'Cannot engage transmission.',
          4.2,
        )
      : this.emitWarning(
          'mech_bellows_engaged',
          'success',
          'Bellows coupled to gear output — automatic airflow pulsing active.',
          3.8,
        );
    const obj = this.evaluateObjectives([]);
    return {
      ...res,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public disengageGearTransmission(): {
    ok: boolean;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.gearPanelInspected = true;
    const res = this.mechanics.disengageTransmission();
    const obj = this.evaluateObjectives([]);
    return {
      ok: res.ok,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public testGearTransmission(): {
    ok: boolean;
    failureCode?: MechanicalFailureCode;
    reason?: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.gearPanelInspected = true;
    const res = this.mechanics.testTransmission();
    const warning = !res.ok
      ? this.emitWarning(
          `mech_${res.failureCode ?? 'test_fault'}`,
          res.failureCode === 'gear_jam' ||
          res.failureCode === 'gear_overlap' ||
          res.failureCode === 'mechanical_overload'
            ? 'critical'
            : 'warning',
          res.reason ?? 'Transmission diagnostic detected a fault.',
          4.4,
        )
      : this.emitWarning(
          'mech_test_ok',
          'success',
          res.reason ?? 'Transmission test successful.',
          3.6,
        );
    const obj = this.evaluateObjectives([]);
    return {
      ...res,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public inspectGearCondition(): MaintenanceActionResult & {
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.gearPanelInspected = true;
    const res = this.mechanics.inspectEquipmentCondition();
    const obj = this.evaluateObjectives([]);
    return {
      ...res,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public applyGearLubricant(): MaintenanceActionResult & {
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.gearPanelInspected = true;
    const res = this.mechanics.applyLubricant();
    if (res.ok) {
      this.progression.tracker.recordMaintenanceApplication();
    }
    const warning = res.ok
      ? this.emitWarning('mech_lubricated', 'success', res.message, 3.6)
      : this.emitWarning('mech_lubricant_empty', 'warning', res.message, 3.8);
    const obj = this.evaluateObjectives([]);
    return {
      ...res,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public clearGearJam(): MaintenanceActionResult & {
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.gearPanelInspected = true;
    const res = this.mechanics.clearMechanicalJam();
    if (res.ok) {
      this.mechanicalFaultLatchedCode = null;
    }
    const warning = res.ok
      ? this.emitWarning('mech_jam_cleared', 'success', res.message, 3.8)
      : this.emitWarning('mech_jam_blocked', 'warning', res.message, 4.0);
    const obj = this.evaluateObjectives([]);
    return {
      ...res,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  private maybeEmitMechanicalWarning(): HeatNotification | null {
    const code = this.mechanics.transmission.getFailureCode();
    const msg = this.mechanics.transmission.getFailureMessage();
    if (code === 'none') {
      this.mechanicalFaultLatchedCode = null;
      return null;
    }
    if (
      code === 'gear_jam' ||
      code === 'gear_overlap' ||
      code === 'mechanical_overload' ||
      code === 'excessive_speed' ||
      code === 'insufficient_torque' ||
      code === 'incorrect_direction'
    ) {
      if (this.mechanicalFaultLatchedCode === code) {
        return null;
      }
      this.mechanicalFaultLatchedCode = code;
      const severity: HeatWarningSeverity =
        code === 'gear_jam' || code === 'gear_overlap' || code === 'mechanical_overload'
          ? 'critical'
          : 'warning';
      return this.emitWarning(`mech_${code}`, severity, msg ?? 'Mechanical fault detected.', 4.4);
    }
    return null;
  }

  public markBarometricPanelInspected(): TutorialObjectiveSpec | null {
    this.barometric.markPanelInspected();
    return this.evaluateObjectives([]).objectiveCompleted;
  }

  public selectBarometricTube(tubeId: TubeId): void {
    this.barometric.selectTube(tubeId);
  }

  public setBarometricValve(
    tubeId: TubeId,
    nextPct: number,
  ): {
    changed: boolean;
    valvePct: number;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const res = this.barometric.setTubeValve(tubeId, nextPct);
    const obj = this.evaluateObjectives([]);
    return {
      ...res,
      warning: null,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public refillBarometricTube(tubeId: TubeId): {
    ok: boolean;
    addedMl: number;
    reason: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const res = this.barometric.refillTube(tubeId);
    const warning = !res.ok
      ? this.emitWarning('barometric_refill_blocked', 'warning', res.reason, 3.6)
      : null;
    const obj = this.evaluateObjectives([]);
    return {
      ...res,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public recordBarometricMeasurement(tubeId: TubeId): {
    ok: boolean;
    valid: boolean;
    temperatureC: number;
    reason: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const res = this.barometric.recordMeasurement(
      tubeId,
      this.shouldHideReferenceValues(),
    );
    let warning: HeatNotification | null = null;
    if (!res.ok) {
      this.progression.tracker.recordInvalidMeasurementAttempt();
      warning = this.emitWarning('barometric_unstable_reading', 'warning', res.reason, 3.8);
    } else {
      if (this.barometric.controller.isExperimentCompleted()) {
        if (this.activeLevelId === LEVEL_1_ID) {
          this.progression.achievements.unlock(
            'steam-scholar',
            this.progression.tracker.getActiveDurationSeconds(),
          );
        } else if (this.activeLevelId === LEVEL_2_ID) {
          this.progression.achievements.unlock(
            'steam-pioneer',
            this.progression.tracker.getActiveDurationSeconds(),
          );
        }
      }
      if (this.barometric.recorder.areAllValid()) {
        warning = this.emitWarning(
          'barometric_all_recorded',
          'success',
          this.activeLevelId === LEVEL_2_ID
            ? 'All 3 high-altitude barometric boiling observations recorded!'
            : 'All 3 barometric tube boiling measurements recorded cleanly!',
          4.4,
        );
      }
    }
    const obj = this.evaluateObjectives([]);
    return {
      ...res,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  private clearElevationProgressObjectives(): void {
    if (this.activeLevelId === LEVEL_2_ID) {
      const l2ElevationIds: TutorialObjectiveId[] = [
        'l2-import-mountain-dataset',
        'l2-calculate-mountain-pressure',
        'l2-calculate-mountain-elevation',
        'l2-submit-mountain-results',
        'l2-review-comparative-analysis',
        'l2-complete-height-of-mountain',
        'l2-approach-workbench-summit',
        'l2-review-summit-trial-reqs',
        'l2-verify-mechanical-mastery',
        'l2-verify-environmental-mastery',
        'l2-verify-scientific-precision',
        'l2-verify-mountain-elevation',
        'l2-review-l2-resource-efficiency',
        'l2-prepare-final-scientific-report',
        'l2-submit-summit-masters-trial',
        'l2-complete-ember-hypsometer',
      ];
      for (const id of l2ElevationIds) {
        this.completedObjectiveIds.delete(id);
      }
      this.comparison.invalidateHighRidgeComparison();
      this.progression.invalidateTrialReviewsIfIncomplete();
      if (this.currentObjectiveIndex >= 44) {
        this.tutorialCompleted = false;
        this.currentObjectiveIndex = 44;
      }
      return;
    }

    const elevationIds: TutorialObjectiveId[] = [
      'import-hypsometer-measurements',
      'calculate-mean-boiling-temp',
      'convert-temp-to-pressure',
      'convert-pressure-to-elevation',
      'review-elevation-uncertainty',
      'submit-elevation-results',
      'review-observation-journal',
      'verify-trial-readiness',
      'review-resource-efficiency',
      'submit-forge-masters-trial',
      'receive-performance-evaluation',
      'complete-foothill-forge',
    ];
    for (const id of elevationIds) {
      this.completedObjectiveIds.delete(id);
    }
    if (this.currentObjectiveIndex >= 38) {
      this.tutorialCompleted = false;
      this.currentObjectiveIndex = 38;
    }
    this.progression.invalidateTrialReviewsIfIncomplete();
  }

  private handleCalibrationInvalidated(invalidatedIds: ReferenceStandardId[]): void {
    const snap = this.hypsometer.getSnapshot();
    if (this.activeLevelId === LEVEL_2_ID) {
      if (!snap.refAVerified) {
        this.completedObjectiveIds.delete('l2-calibrate-lower-reference');
      }
      if (!snap.refBVerified) {
        this.completedObjectiveIds.delete('l2-calibrate-upper-reference');
      }
      const dependentL2Ids: TutorialObjectiveId[] = [
        'l2-verify-cold-calibration',
        'l2-measure-mountain-tube-a',
        'l2-measure-mountain-tube-b',
        'l2-measure-mountain-tube-c',
        'l2-validate-cold-dataset',
      ];
      for (const id of dependentL2Ids) {
        this.completedObjectiveIds.delete(id);
      }
      if (this.elevation.invalidateIfSourceChanged(this.getReadOnlyElevationInputData())) {
        this.clearElevationProgressObjectives();
      }
      if (this.currentObjectiveIndex >= 36) {
        this.tutorialCompleted = false;
        if (!snap.refAVerified && invalidatedIds.includes('ref-a')) {
          this.currentObjectiveIndex = Math.min(this.currentObjectiveIndex, 36);
        } else if (!snap.refBVerified && invalidatedIds.includes('ref-b')) {
          this.currentObjectiveIndex = Math.min(this.currentObjectiveIndex, 37);
        } else {
          this.currentObjectiveIndex = Math.min(this.currentObjectiveIndex, 38);
        }
      }
      return;
    }

    if (!snap.refAVerified) {
      this.completedObjectiveIds.delete('calibrate-zero-reference');
    }
    if (!snap.refBVerified) {
      this.completedObjectiveIds.delete('calibrate-upper-reference');
    }
    this.completedObjectiveIds.delete('verify-calibration-standards');
    if (this.elevation.invalidateIfSourceChanged(this.getReadOnlyElevationInputData())) {
      this.clearElevationProgressObjectives();
    }
    if (this.currentObjectiveIndex >= 29) {
      this.tutorialCompleted = false;
      if (!snap.refAVerified && invalidatedIds.includes('ref-a')) {
        this.currentObjectiveIndex = Math.min(this.currentObjectiveIndex, 29);
      } else if (!snap.refBVerified && invalidatedIds.includes('ref-b')) {
        this.currentObjectiveIndex = Math.min(this.currentObjectiveIndex, 30);
      } else {
        this.currentObjectiveIndex = Math.min(this.currentObjectiveIndex, 31);
      }
    }
  }

  public markHypsometerPanelInspected(): TutorialObjectiveSpec | null {
    this.hypsometer.markPanelInspected();
    return this.evaluateObjectives([]).objectiveCompleted;
  }

  public stabilizeHypsometer(): {
    ok: boolean;
    started: boolean;
    alreadyStabilized: boolean;
    reason: string;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.hypsometer.markPanelInspected();
    const res = this.hypsometer.startStabilization();
    const started = res.ok && !res.alreadyStabilized;
    const warning = started
      ? this.emitWarning('hypsometer_warmup_started', 'info', res.message, 3.8)
      : res.alreadyStabilized
        ? this.emitWarning('hypsometer_already_warm', 'success', res.message, 3.0)
        : this.emitWarning('hypsometer_warmup_info', 'info', res.message, 3.0);
    const obj = this.evaluateObjectives([]);
    return {
      ok: res.ok,
      started,
      alreadyStabilized: res.alreadyStabilized,
      reason: res.message,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public selectHypsometerSource(source: HypsometerProbeSource): boolean {
    return this.hypsometer.selectSource(source);
  }

  public adjustHypsometerOffset(nextOffsetC: number): {
    changed: boolean;
    invalidated: boolean;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.hypsometer.markPanelInspected();
    const res = this.hypsometer.adjustZeroPoint(nextOffsetC);
    let warning: HeatNotification | null = null;
    const invalidated = res.invalidatedRefIds.length > 0;
    if (invalidated) {
      this.handleCalibrationInvalidated(res.invalidatedRefIds);
      warning = this.emitWarning(
        'hypsometer_cal_invalidated',
        'warning',
        'Calibration screw change shifted a verified reference outside ±0.3°C — re-verify standards.',
        4.2,
      );
    }
    const obj = this.evaluateObjectives([]);
    return {
      changed: res.changed,
      invalidated,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public adjustHypsometerScale(nextScaleFactor: number): {
    changed: boolean;
    invalidated: boolean;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.hypsometer.markPanelInspected();
    const res = this.hypsometer.adjustScaleFactor(nextScaleFactor);
    let warning: HeatNotification | null = null;
    const invalidated = res.invalidatedRefIds.length > 0;
    if (invalidated) {
      this.handleCalibrationInvalidated(res.invalidatedRefIds);
      warning = this.emitWarning(
        'hypsometer_cal_invalidated',
        'warning',
        'Scale screw change shifted a verified reference outside ±0.3°C — re-verify standards.',
        4.2,
      );
    }
    const obj = this.evaluateObjectives([]);
    return {
      changed: res.changed,
      invalidated,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public verifyHypsometerReference(id: ReferenceStandardId): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.hypsometer.markPanelInspected();
    this.progression.tracker.recordCalibrationAttempt();
    const res = this.hypsometer.verifyReference(id);
    const warning = res.ok
      ? this.emitWarning(
          `hypsometer_verified_${id}`,
          'success',
          `${res.record.shortLabel} verified within ±0.3°C.`,
          3.4,
        )
      : this.emitWarning(
          'hypsometer_verify_blocked',
          'warning',
          res.reason ?? 'Reference outside calibration tolerance.',
          3.8,
        );
    const obj = this.evaluateObjectives([]);
    return {
      ok: res.ok,
      reason: res.reason,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public confirmHypsometerCalibration(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.hypsometer.markPanelInspected();
    const res = this.hypsometer.confirmCalibration();
    if (!res.ok) {
      this.progression.tracker.recordCalibrationAttempt();
    } else if (this.activeLevelId === LEVEL_1_ID) {
      this.progression.achievements.unlock(
        'precision-scientist',
        this.progression.tracker.getActiveDurationSeconds(),
      );
    } else if (this.activeLevelId === LEVEL_2_ID) {
      this.progression.achievements.unlock(
        'cold-precision',
        this.progression.tracker.getActiveDurationSeconds(),
      );
    }
    const warning = res.ok
      ? this.emitWarning(
          'hypsometer_cal_confirmed',
          'success',
          'Two-point calibration confirmed! Measure boiling Tubes A, B, and C.',
          4.2,
        )
      : this.emitWarning(
          'hypsometer_confirm_blocked',
          'warning',
          res.reason ?? 'Both Reference A and Reference B must be verified first.',
          4.0,
        );
    const obj = this.evaluateObjectives([]);
    return {
      ok: res.ok,
      reason: res.reason,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public recordHypsometerMeasurement(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const res = this.hypsometer.recordMeasurement();
    if (!res.ok) {
      this.progression.tracker.recordInvalidMeasurementAttempt();
    }
    const warning = res.ok && res.measurement
      ? this.emitWarning(
          `hypsometer_recorded_${res.measurement.tubeId}`,
          'success',
          `Recorded ${res.measurement.tubeName}: ${res.measurement.correctedTempC.toFixed(1)}°C.`,
          3.8,
        )
      : this.emitWarning(
          'hypsometer_record_blocked',
          'warning',
          res.reason ?? 'Measurement conditions are not ready.',
          3.8,
        );
    const obj = this.evaluateObjectives([]);
    return {
      ok: res.ok,
      reason: res.reason,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public completeHypsometerAnalysis(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
    tutorialJustCompleted: boolean;
  } {
    const res = this.hypsometer.completeAnalysis();
    const warning = res.ok
      ? this.emitWarning(
          'hypsometer_analysis_complete',
          'success',
          this.activeLevelId === LEVEL_2_ID
            ? 'Precision in the Cold solved — high-altitude boiling dataset validated!'
            : 'The Miscalibrated Instrument solved — boiling temperature scientifically verified!',
          5.0,
        )
      : this.emitWarning(
          'hypsometer_analysis_blocked',
          'warning',
          res.reason ?? 'Record all 3 consistent tube measurements first.',
          4.0,
        );
    const obj = this.evaluateObjectives([]);
    return {
      ok: res.ok,
      reason: res.reason,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
      tutorialJustCompleted: obj.tutorialJustCompleted,
    };
  }

  public resetHypsometerCalibration(): {
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.hypsometer.resetCalibration();
    this.elevation.invalidateIfSourceChanged(this.getReadOnlyElevationInputData());
    if (this.activeLevelId === LEVEL_2_ID) {
      const resetL2Ids: TutorialObjectiveId[] = [
        'l2-calibrate-lower-reference',
        'l2-calibrate-upper-reference',
        'l2-verify-cold-calibration',
        'l2-measure-mountain-tube-a',
        'l2-measure-mountain-tube-b',
        'l2-measure-mountain-tube-c',
        'l2-validate-cold-dataset',
        'l2-import-mountain-dataset',
        'l2-calculate-mountain-pressure',
        'l2-calculate-mountain-elevation',
        'l2-submit-mountain-results',
        'l2-review-comparative-analysis',
        'l2-complete-height-of-mountain',
        'l2-approach-workbench-summit',
        'l2-review-summit-trial-reqs',
        'l2-verify-mechanical-mastery',
        'l2-verify-environmental-mastery',
        'l2-verify-scientific-precision',
        'l2-verify-mountain-elevation',
        'l2-review-l2-resource-efficiency',
        'l2-prepare-final-scientific-report',
        'l2-submit-summit-masters-trial',
        'l2-complete-ember-hypsometer',
      ];
      for (const id of resetL2Ids) {
        this.completedObjectiveIds.delete(id);
      }
      this.comparison.invalidateHighRidgeComparison();
      this.progression.invalidateTrialReviewsIfIncomplete();
      if (this.currentObjectiveIndex >= 36) {
        this.tutorialCompleted = false;
        this.currentObjectiveIndex = 36;
      }
    } else {
      const resetIds: TutorialObjectiveId[] = [
        'calibrate-zero-reference',
        'calibrate-upper-reference',
        'verify-calibration-standards',
        'measure-barometric-tube-a',
        'measure-barometric-tube-b',
        'measure-barometric-tube-c',
        'complete-hypsometer-analysis',
        'import-hypsometer-measurements',
        'calculate-mean-boiling-temp',
        'convert-temp-to-pressure',
        'convert-pressure-to-elevation',
        'review-elevation-uncertainty',
        'submit-elevation-results',
        'review-observation-journal',
        'verify-trial-readiness',
        'review-resource-efficiency',
        'submit-forge-masters-trial',
        'receive-performance-evaluation',
        'complete-foothill-forge',
      ];
      for (const id of resetIds) {
        this.completedObjectiveIds.delete(id);
      }
      this.progression.invalidateTrialReviewsIfIncomplete();
      if (this.currentObjectiveIndex >= 29) {
        this.tutorialCompleted = false;
        this.currentObjectiveIndex = 29;
      }
    }
    const warning = this.emitWarning(
      'hypsometer_reset',
      'info',
      'Hypsometer calibration, measurement records, and dependent elevation calculations reset.',
      3.4,
    );
    const obj = this.evaluateObjectives([]);
    return {
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public requestHypsometerHint(): { hintLevel: number; hintText: string } {
    return this.hypsometer.requestHint();
  }

  public markElevationPanelInspected(): TutorialObjectiveSpec | null {
    this.elevation.markPanelInspected();
    return this.evaluateObjectives([]).objectiveCompleted;
  }

  public importElevationMeasurements(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.elevation.markPanelInspected();
    const res = this.elevation.importMeasurements(this.getReadOnlyElevationInputData());
    const warning = res.ok
      ? this.emitWarning(
          'elevation_stage_a',
          'info',
          'Imported 3 validated tube readings — ready to calculate mean boiling point.',
          3.2,
        )
      : this.emitWarning(
          'elevation_import_blocked',
          'warning',
          res.reason ?? 'Validated Hypsometer readings required.',
          3.8,
        );
    const obj = this.evaluateObjectives([]);
    return {
      ok: res.ok,
      reason: res.reason,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public calculateElevationMean(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const res = this.elevation.calculateMeanTemperature();
    const warning = !res.ok
      ? this.emitWarning('elevation_stage_b_blocked', 'warning', res.reason ?? 'Complete Stage A first.', 3.6)
      : null;
    const obj = this.evaluateObjectives([]);
    return {
      ok: res.ok,
      reason: res.reason,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public calculateElevationPressure(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const res = this.elevation.calculateAtmosphericPressure();
    const warning = !res.ok
      ? this.emitWarning('elevation_stage_c_blocked', 'warning', res.reason ?? 'Complete Stage B first.', 3.6)
      : null;
    const obj = this.evaluateObjectives([]);
    return {
      ok: res.ok,
      reason: res.reason,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public calculateElevationEstimate(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const res = this.elevation.calculateElevation();
    const warning = !res.ok
      ? this.emitWarning('elevation_stage_d_blocked', 'warning', res.reason ?? 'Complete Stage C first.', 3.6)
      : null;
    const obj = this.evaluateObjectives([]);
    return {
      ok: res.ok,
      reason: res.reason,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public reviewElevationUncertainty(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const res = this.elevation.reviewUncertainty();
    const warning = !res.ok
      ? this.emitWarning('elevation_stage_e_blocked', 'warning', res.reason ?? 'Complete Stage D first.', 3.6)
      : null;
    const obj = this.evaluateObjectives([]);
    return {
      ok: res.ok,
      reason: res.reason,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public calculateNextElevationStage(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    this.elevation.markPanelInspected();
    const res = this.elevation.calculateNextStage(this.getReadOnlyElevationInputData());
    const warning = !res.ok
      ? this.emitWarning(
          'elevation_next_blocked',
          'warning',
          res.reason ?? 'Unable to advance elevation calculation stage.',
          3.6,
        )
      : null;
    const obj = this.evaluateObjectives([]);
    return {
      ok: res.ok,
      reason: res.reason,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public submitElevationResults(experimentName?: string): {
    ok: boolean;
    passed: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
    tutorialJustCompleted: boolean;
  } {
    const trackerStats = this.progression.tracker.serialize();
    const charcoalConsumed = trackerStats.totalCharcoalConsumed;
    const waterConsumedMl =
      trackerStats.totalWaterConsumedMl ?? this.barometric.inventory.getTotalEvaporatedMl();

    const res = this.elevation.submitResults(
      this.getReadOnlyElevationInputData(),
      experimentName,
      {
        charcoalConsumed,
        waterConsumedMl,
      },
    );
    const snap = this.getElevationSnapshot();
    const passed = Boolean(res.ok && snap.puzzleSolved);
    let warning: HeatNotification | null = null;
    if (!res.ok) {
      warning = this.emitWarning(
        'elevation_submit_blocked',
        'warning',
        res.reason ?? 'Complete Stages A–E before submitting.',
        3.8,
      );
    } else if (passed) {
      this.comparison.syncFromJournalEntries(snap.journalEntries, this.activeLevelId);
      if (res.submittedEntry) {
        this.progression.recordElevationExperiment({
          levelId: this.activeLevelId,
          entry: res.submittedEntry,
          passed: true,
        });
      }
      if (this.activeLevelId === LEVEL_1_ID) {
        this.progression.achievements.unlock(
          'height-seeker',
          this.progression.tracker.getActiveDurationSeconds(),
        );
        warning = this.emitWarning(
          'elevation_puzzle_complete',
          'success',
          `The Height of the Forge solved — ${Math.round(snap.estimatedElevationM ?? 0)} m logged (${snap.accuracyAssessment?.label ?? 'Verified'})! Proceed to The Forge Master’s Trial.`,
          5.2,
        );
      } else {
        this.hypsometer.setHideReferenceValues(false);
        this.progression.achievements.unlock(
          'summit-scientist',
          this.progression.tracker.getActiveDurationSeconds(),
        );
        warning = this.emitWarning(
          'elevation_mountain_complete',
          'success',
          `High Ridge Hearth survey verified — ${Math.round(snap.estimatedElevationM ?? 0)} m (${snap.accuracyAssessment?.label ?? 'Verified'})! Review Comparative Scientific Analysis.`,
          5.2,
        );
      }
    } else {
      if (res.submittedEntry) {
        this.progression.recordElevationExperiment({
          levelId: this.activeLevelId,
          entry: res.submittedEntry,
          passed: false,
        });
      } else {
        this.progression.recordRejectedElevationAttempt(this.activeLevelId);
      }
      const maxErr = this.elevationConfig.accuracyThresholds.acceptableMaxErrorM;
      warning = this.emitWarning(
        'elevation_recalibration_needed',
        'critical',
        snap.accuracyAssessment?.feedbackText ??
          `Error exceeds ${maxErr} m — recalibrate the Hypsometer and repeat.`,
        5.0,
      );
    }
    const obj = this.evaluateObjectives([]);
    return {
      ok: res.ok,
      passed,
      reason: res.reason,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
      tutorialJustCompleted: obj.tutorialJustCompleted,
    };
  }

  public reviewComparativeAnalysis(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
    tutorialJustCompleted: boolean;
  } {
    const elev = this.getElevationSnapshot();
    if (this.activeLevelId === LEVEL_2_ID && elev.puzzleSolved) {
      this.comparison.syncFromJournalEntries(elev.journalEntries, LEVEL_2_ID);
    }
    const res = this.comparison.markComparisonReviewed();
    if (!res.ok) {
      const reason =
        res.reason ??
        'Submit a valid High Ridge Hearth elevation survey before reviewing comparative analysis.';
      return {
        ok: false,
        reason,
        warning: this.emitWarning('comparison_review_blocked', 'warning', reason, 3.8),
        objectiveCompleted: null,
        tutorialJustCompleted: false,
      };
    }
    const obj = this.evaluateObjectives([]);
    return {
      ok: true,
      reason: null,
      warning: this.emitWarning(
        'comparison_reviewed',
        'success',
        'Comparative Scientific Analysis verified — The Height of the Mountain complete!',
        5.0,
      ),
      objectiveCompleted: obj.objectiveCompleted,
      tutorialJustCompleted: obj.tutorialJustCompleted,
    };
  }

  public resetElevationCalculation(): void {
    this.elevation.resetCurrentCalculation();
  }

  public requestElevationHint(): { hintLevel: number; hintText: string } {
    return this.elevation.requestHint();
  }

  public reviewTrialJournal(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const elev = this.getElevationSnapshot();
    if (!elev.puzzleSolved || elev.journalEntries.length === 0) {
      const reason = 'Submit a valid elevation survey into the Observation Journal first.';
      return {
        ok: false,
        reason,
        warning: this.emitWarning('trial_journal_blocked', 'warning', reason, 3.6),
        objectiveCompleted: null,
      };
    }
    this.progression.markJournalReviewed();
    const obj = this.evaluateObjectives([]);
    return {
      ok: true,
      reason: null,
      warning: this.emitWarning(
        'trial_journal_reviewed',
        'info',
        'Scientific Observation Journal verified for The Forge Master’s Trial.',
        3.2,
      ),
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public verifyTrialReadiness(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const { validationInput } = this.buildProgressionInputs();
    const checklist = this.progression.evaluateChecklist(validationInput);
    if (!checklist.allCorePrerequisitesMet) {
      const reason =
        checklist.blockingReasons[0] ??
        'Complete all foundational forge & experiment requirements before verifying readiness.';
      return {
        ok: false,
        reason,
        warning: this.emitWarning('trial_readiness_blocked', 'warning', reason, 4.0),
        objectiveCompleted: null,
      };
    }
    this.progression.markEquipmentVerified();
    const obj = this.evaluateObjectives([]);
    return {
      ok: true,
      reason: null,
      warning: this.emitWarning(
        'trial_readiness_verified',
        'success',
        'All experiment and coupled equipment readiness checks passed.',
        3.4,
      ),
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public reviewTrialEfficiency(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const { validationInput } = this.buildProgressionInputs();
    const checklist = this.progression.evaluateChecklist(validationInput);
    if (!checklist.allCorePrerequisitesMet) {
      const reason = 'Verify experiment and equipment readiness before confirming the efficiency review.';
      return {
        ok: false,
        reason,
        warning: this.emitWarning('trial_efficiency_blocked', 'warning', reason, 3.6),
        objectiveCompleted: null,
      };
    }
    this.progression.markEfficiencyReviewed();
    const obj = this.evaluateObjectives([]);
    return {
      ok: true,
      reason: null,
      warning: this.emitWarning(
        'trial_efficiency_reviewed',
        'info',
        'Resource consumption & operational efficiency audit confirmed.',
        3.2,
      ),
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public submitForgeMastersTrial(): {
    ok: boolean;
    reason: string | null;
    result: LevelCompletionResult | null;
    newlyUnlockedAchievements: readonly AchievementId[];
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
    tutorialJustCompleted: boolean;
  } {
    if (this.activeLevelId !== LEVEL_1_ID) {
      return {
        ok: false,
        reason: 'The Forge Master’s Trial applies only to Foothill Forge (Level 1).',
        result: null,
        newlyUnlockedAchievements: [],
        warning: null,
        objectiveCompleted: null,
        tutorialJustCompleted: false,
      };
    }

    const { validationInput, performanceContext } = this.buildProgressionInputs();
    const outcome = this.progression.submitLevel1Trial({
      validationInput,
      performanceContext,
    });
    if (!outcome.ok || !outcome.result) {
      const msg =
        outcome.reason ??
        'Complete all Forge Master’s Trial prerequisites before submitting.';
      return {
        ok: false,
        reason: msg,
        result: null,
        newlyUnlockedAchievements: [],
        warning: this.emitWarning('trial_submit_blocked', 'warning', msg, 4.2),
        objectiveCompleted: null,
        tutorialJustCompleted: false,
      };
    }

    const obj = this.evaluateObjectives([]);
    const warning = this.emitWarning(
      'level_1_complete',
      'success',
      `Foothill Forge complete (${outcome.result.scoreBreakdown.normalizedScore}/100 · ${outcome.result.stars}★ ${outcome.result.rankTitle})! High Ridge Hearth unlocked!`,
      5.6,
    );
    return {
      ok: true,
      reason: null,
      result: outcome.result,
      newlyUnlockedAchievements: outcome.newlyUnlockedAchievements,
      warning,
      objectiveCompleted: obj.objectiveCompleted,
      tutorialJustCompleted: obj.tutorialJustCompleted,
    };
  }

  public reviewSummitTrialRequirements(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    if (this.activeLevelId !== LEVEL_2_ID) {
      return {
        ok: false,
        reason: "The Summit Master's Trial applies only to High Ridge Hearth (Level 2).",
        warning: null,
        objectiveCompleted: null,
      };
    }
    if (!this.completedObjectiveIds.has('l2-complete-height-of-mountain')) {
      const reason =
        'Complete The Height of the Mountain (Objectives 01–50) before opening The Summit Master’s Trial.';
      return {
        ok: false,
        reason,
        warning: this.emitWarning('summit_reqs_blocked', 'warning', reason, 3.8),
        objectiveCompleted: null,
      };
    }
    this.elevation.markPanelInspected();
    this.progression.level2Controller.markRequirementsReviewed();
    const obj = this.evaluateObjectives([]);
    return {
      ok: true,
      reason: null,
      warning: this.emitWarning(
        'summit_reqs_reviewed',
        'info',
        "The Summit Master's Trial convened — verify Stages 1 through 5 below.",
        3.6,
      ),
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public verifySummitMechanicalMastery(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const { level2ValidationInput } = this.buildProgressionInputs();
    const checklist = this.progression.evaluateSummitChecklist(level2ValidationInput);
    const stage = checklist.stages.find((s) => s.id === 'stage_1_mechanical');
    if (!stage?.passed) {
      const reason =
        stage?.detail ??
        'Complete The Frozen Transmission, safe equipment condition, and automatic bellows first.';
      return {
        ok: false,
        reason,
        warning: this.emitWarning('summit_stage1_blocked', 'warning', reason, 4.0),
        objectiveCompleted: null,
      };
    }
    this.progression.level2Controller.markRequirementsReviewed();
    this.progression.level2Controller.markMechanicalVerified();
    const obj = this.evaluateObjectives([]);
    return {
      ok: true,
      reason: null,
      warning: this.emitWarning(
        'summit_stage1_verified',
        'success',
        'Stage 1 Verified — Mechanical Mastery confirmed from compound transmission & bellows records.',
        3.4,
      ),
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public verifySummitEnvironmentalMastery(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const { level2ValidationInput } = this.buildProgressionInputs();
    const checklist = this.progression.evaluateSummitChecklist(level2ValidationInput);
    const stage = checklist.stages.find((s) => s.id === 'stage_2_environmental');
    if (!stage?.passed) {
      const reason =
        stage?.detail ??
        'Complete The Frozen Hearth and Against the Mountain Wind stabilization first.';
      return {
        ok: false,
        reason,
        warning: this.emitWarning('summit_stage2_blocked', 'warning', reason, 4.0),
        objectiveCompleted: null,
      };
    }
    this.progression.level2Controller.markEnvironmentalVerified();
    const obj = this.evaluateObjectives([]);
    return {
      ok: true,
      reason: null,
      warning: this.emitWarning(
        'summit_stage2_verified',
        'success',
        'Stage 2 Verified — Environmental Mastery confirmed under alpine wind conditions.',
        3.4,
      ),
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public verifySummitScientificPrecision(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const { level2ValidationInput } = this.buildProgressionInputs();
    const checklist = this.progression.evaluateSummitChecklist(level2ValidationInput);
    const stage = checklist.stages.find((s) => s.id === 'stage_3_scientific');
    if (!stage?.passed) {
      const reason =
        stage?.detail ??
        'Complete The Mountain Boiling Experiment and Precision in the Cold with valid calibration.';
      return {
        ok: false,
        reason,
        warning: this.emitWarning('summit_stage3_blocked', 'warning', reason, 4.0),
        objectiveCompleted: null,
      };
    }
    this.progression.level2Controller.markScientificVerified();
    const obj = this.evaluateObjectives([]);
    return {
      ok: true,
      reason: null,
      warning: this.emitWarning(
        'summit_stage3_verified',
        'success',
        'Stage 3 Verified — Two-point cold calibration & 3 mountain boiling observations confirmed.',
        3.4,
      ),
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public verifySummitElevationResults(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const { level2ValidationInput } = this.buildProgressionInputs();
    const checklist = this.progression.evaluateSummitChecklist(level2ValidationInput);
    const stage = checklist.stages.find((s) => s.id === 'stage_4_elevation');
    if (!stage?.passed) {
      const reason =
        stage?.detail ??
        'Submit a valid mountain elevation survey within the ±250 m threshold first.';
      return {
        ok: false,
        reason,
        warning: this.emitWarning('summit_stage4_blocked', 'warning', reason, 4.0),
        objectiveCompleted: null,
      };
    }
    this.progression.level2Controller.markElevationVerified();
    const obj = this.evaluateObjectives([]);
    return {
      ok: true,
      reason: null,
      warning: this.emitWarning(
        'summit_stage4_verified',
        'success',
        'Stage 4 Verified — Antoine pressure, mountain elevation, and uncertainty bounds confirmed.',
        3.4,
      ),
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public reviewSummitEfficiency(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const { level2ValidationInput } = this.buildProgressionInputs();
    const checklist = this.progression.evaluateSummitChecklist(level2ValidationInput);
    if (!checklist.allCorePrerequisitesMet) {
      const reason =
        checklist.blockingReasons[0] ??
        'Satisfy all prerequisite mountain records before confirming resource & equipment efficiency.';
      return {
        ok: false,
        reason,
        warning: this.emitWarning('summit_efficiency_blocked', 'warning', reason, 4.0),
        objectiveCompleted: null,
      };
    }
    this.progression.level2Controller.markEfficiencyReviewed();
    const obj = this.evaluateObjectives([]);
    return {
      ok: true,
      reason: null,
      warning: this.emitWarning(
        'summit_efficiency_reviewed',
        'info',
        'High Ridge resource consumption & equipment efficiency ledger confirmed.',
        3.4,
      ),
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public prepareFinalScientificReport(): {
    ok: boolean;
    reason: string | null;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
  } {
    const { level2ValidationInput } = this.buildProgressionInputs();
    const checklist = this.progression.evaluateSummitChecklist(level2ValidationInput);
    if (!checklist.allCorePrerequisitesMet) {
      const reason =
        checklist.blockingReasons[0] ??
        'Complete all core mountain prerequisites and comparative analysis before preparing the report.';
      return {
        ok: false,
        reason,
        warning: this.emitWarning('summit_report_blocked', 'warning', reason, 4.0),
        objectiveCompleted: null,
      };
    }
    this.progression.level2Controller.markReportPrepared();
    const obj = this.evaluateObjectives([]);
    return {
      ok: true,
      reason: null,
      warning: this.emitWarning(
        'summit_report_prepared',
        'success',
        'Stage 5 Ready — Final Comparative Scientific Report prepared for Summit Trial submission!',
        3.8,
      ),
      objectiveCompleted: obj.objectiveCompleted,
    };
  }

  public submitSummitMastersTrial(): {
    ok: boolean;
    reason: string | null;
    result: LevelCompletionResult | null;
    newlyUnlockedAchievements: readonly AchievementId[];
    gameJustCompleted: boolean;
    shouldAutoPlayEnding: boolean;
    warning: HeatNotification | null;
    objectiveCompleted: TutorialObjectiveSpec | null;
    tutorialJustCompleted: boolean;
  } {
    if (this.activeLevelId !== LEVEL_2_ID) {
      return {
        ok: false,
        reason: "The Summit Master's Trial applies only to High Ridge Hearth (Level 2).",
        result: null,
        newlyUnlockedAchievements: [],
        gameJustCompleted: false,
        shouldAutoPlayEnding: false,
        warning: null,
        objectiveCompleted: null,
        tutorialJustCompleted: false,
      };
    }

    const { level2ValidationInput, performanceContext } = this.buildProgressionInputs();
    const outcome = this.progression.submitLevel2Trial({
      validationInput: level2ValidationInput,
      performanceContext,
    });

    if (!outcome.ok || !outcome.result) {
      const msg =
        outcome.reason ??
        "Complete and verify all five stages of The Summit Master's Trial before submitting.";
      return {
        ok: false,
        reason: msg,
        result: null,
        newlyUnlockedAchievements: [],
        gameJustCompleted: false,
        shouldAutoPlayEnding: false,
        warning: this.emitWarning('summit_submit_blocked', 'warning', msg, 4.2),
        objectiveCompleted: null,
        tutorialJustCompleted: false,
      };
    }

    const obj = this.evaluateObjectives([]);
    const warning = this.emitWarning(
      'level_2_complete',
      'success',
      `High Ridge Hearth complete (${outcome.result.scoreBreakdown.normalizedScore}/100 · ${outcome.result.stars}★ ${outcome.result.rankTitle})! Ember Hypsometer mastered!`,
      5.8,
    );

    return {
      ok: true,
      reason: null,
      result: outcome.result,
      newlyUnlockedAchievements: outcome.newlyUnlockedAchievements,
      gameJustCompleted: Boolean(outcome.gameJustCompleted),
      shouldAutoPlayEnding: Boolean(outcome.shouldAutoPlayEnding),
      warning,
      objectiveCompleted: obj.objectiveCompleted,
      tutorialJustCompleted: obj.tutorialJustCompleted,
    };
  }

  public markEndingWatched(): void {
    this.progression.markEndingWatched();
  }

  public step(dt: number, nearbyStationIds: readonly string[] = []): HeatStepEvents {
    const safeDt = Math.max(0, dt);

    if (!this.tutorialCompleted) {
      this.progression.tracker.addActiveTime(safeDt);
    }

    if (this.warningTimer > 0) {
      this.warningTimer = Math.max(0, this.warningTimer - safeDt);
      if (this.warningTimer === 0) {
        this.activeWarning = null;
      }
    }
    if (this.warningCooldown > 0) {
      this.warningCooldown = Math.max(0, this.warningCooldown - safeDt);
    }

    const envEvents = this.environment.step(safeDt);
    const envSnap = envEvents.snapshot;

    const prevAirEval = this.resources.airflow.getEvaluation();
    const mechEvents = this.mechanics.step(safeDt, {
      windIntensityPct: envSnap.windIntensityPct,
      gustActive: envSnap.gustActive,
      windShieldPositionPct: envSnap.windShieldPositionPct,
      ambientTemperatureC: this.config.ambientTemperatureC,
      furnaceTempC: this.resources.thermal.getTemperatureC(),
      furnaceLit: this.resources.furnace.isActive(),
      furnaceOverheating: this.resources.furnace.isOverheating(),
      effectiveAirflowPct: prevAirEval.effectiveAirflowPct,
      trackMountainWindChallenge:
        this.activeLevelId === LEVEL_2_ID &&
        !this.tutorialCompleted &&
        (this.currentObjectiveIndex >= 19 ||
          this.completedObjectiveIds.has('l2-engage-auto-bellows-level2')),
    });
    if (mechEvents.failureTriggered) {
      this.progression.tracker.recordGearFailureEvent();
      this.progression.invalidateTrialReviewsIfIncomplete();
    }
    if (this.activeLevelId === LEVEL_2_ID) {
      const stressSnap = this.mechanics.conditionController.getSnapshot(
        this.mechanics.stressModel.getStressPct(),
      );
      const isHighStressNow =
        stressSnap.condition === 'High Stress' ||
        stressSnap.condition === 'Critical' ||
        stressSnap.condition === 'Jammed';
      if (isHighStressNow && !this.stressEventLatched) {
        this.stressEventLatched = true;
        this.progression.tracker.recordEquipmentStressEvent();
      } else if (!isHighStressNow && stressSnap.condition === 'Normal') {
        this.stressEventLatched = false;
      }
    }
    if (mechEvents.puzzleJustSolved) {
      if (this.activeLevelId === LEVEL_1_ID) {
        this.progression.achievements.unlock(
          'mechanical-mind',
          this.progression.tracker.getActiveDurationSeconds(),
        );
      } else if (this.activeLevelId === LEVEL_2_ID) {
        this.progression.achievements.unlock(
          'gear-architect',
          this.progression.tracker.getActiveDurationSeconds(),
        );
      }
    }
    if (mechEvents.mountainChallengeJustCompleted && this.activeLevelId === LEVEL_2_ID) {
      this.progression.achievements.unlock(
        'wind-conqueror',
        this.progression.tracker.getActiveDurationSeconds(),
      );
    }

    const airStep = this.resources.airflow.step(
      safeDt,
      mechEvents.automation,
      envSnap.windDraftPerturbationPct,
    );
    const airEval = airStep.evaluation;

    const furnaceEvents = this.resources.furnace.step(safeDt, {
      combustionEfficiency: airEval.combustionEfficiency,
      fuelConsumptionMultiplier: airEval.fuelConsumptionMultiplier,
      flueCoolingMultiplier: airEval.flueCoolingMultiplier,
      environmentalHeatLossMultiplier: envSnap.environmentalHeatLossMultiplier,
    });
    if (furnaceEvents.fuelConsumed > 0) {
      this.progression.tracker.recordCharcoalConsumed(furnaceEvents.fuelConsumed);
    }
    if (furnaceEvents.enteredOverheating) {
      this.progression.tracker.recordOverheatEvent();
    }
    if (
      this.activeLevelId === LEVEL_2_ID &&
      !this.tutorialCompleted &&
      this.resources.furnace.isActive()
    ) {
      const envStable =
        envSnap.windShieldPositionPct >= 50 &&
        !this.resources.furnace.isOverheating();
      this.progression.tracker.recordEnvironmentalStep(safeDt, envStable);
    }

    const temp = this.resources.thermal.getTemperatureC();
    const isLit = this.resources.furnace.isActive();
    const effAir = airEval.effectiveAirflowPct;
    const draftPct = this.resources.airflow.getDraftOpeningPct();
    let warning: HeatNotification | null = null;

    const enteredExcessiveAirflow =
      prevAirEval.band !== 'excessive' && airEval.band === 'excessive';

    if (!envSnap.gustActive) {
      this.windGustWarnedLatched = false;
    }

    // Threshold hysteresis & prioritized warning emission
    if (furnaceEvents.fuelDepletedNow) {
      warning = this.emitWarning(
        'fuel_depleted',
        'critical',
        'Furnace fuel depleted — load more charcoal from storage and re-ignite.',
        5.0,
      );
    } else if (furnaceEvents.enteredOverheating) {
      warning = this.emitWarning(
        'overheating',
        'critical',
        `Furnace overheating (> ${this.config.optimalHeatMaxC}°C) — close draft or extinguish.`,
        5.0,
      );
    } else if (
      this.activeLevelId === LEVEL_2_ID &&
      this.isEssentialResourcesExhausted()
    ) {
      warning = this.emitWarning(
        'essential_resources_exhausted',
        'critical',
        'Essential charcoal reserves exhausted — restart High Ridge Hearth from the pause or level menu.',
        5.5,
      );
    } else if (isLit) {
      // Hysteresis resets
      if (draftPct > 12) this.closedDraftLatched = false;
      if (effAir >= 24) this.insufficientAirflowLatched = false;
      if (effAir <= 76) this.excessiveAirflowLatched = false;
      if (airEval.combustionEfficiency >= 0.85) this.poorCombustionLatched = false;
      if (effAir < 56 || effAir > 84) this.optimalAirflowLatched = false;
      if (
        temp < 835 ||
        temp > 965 ||
        effAir < this.airflowConfig.optimalAirflowMinPct ||
        effAir > this.airflowConfig.optimalAirflowMaxPct
      ) {
        this.stableEquilibriumLatched = false;
      }

      if (draftPct <= 5 && !this.closedDraftLatched) {
        this.closedDraftLatched = true;
        warning = this.emitWarning(
          'closed_draft',
          'warning',
          'Draft vent closed — hearth oxygen restricted and heat generation reduced.',
          4.2,
        );
      } else if (effAir > this.airflowConfig.excessiveAirflowMinPct && !this.excessiveAirflowLatched) {
        this.excessiveAirflowLatched = true;
        warning = this.emitWarning(
          'excessive_airflow',
          'critical',
          `Excessive airflow (${Math.round(effAir)}%) — rapid charcoal consumption (${airEval.fuelConsumptionMultiplier.toFixed(2)}×) and overheating risk.`,
          4.6,
        );
      } else if (effAir < this.airflowConfig.insufficientAirflowMaxPct && !this.insufficientAirflowLatched) {
        this.insufficientAirflowLatched = true;
        warning = this.emitWarning(
          'insufficient_airflow',
          'warning',
          'Insufficient airflow (<20%) — open draft or pump bellows for stronger combustion.',
          4.2,
        );
      } else if (
        airEval.combustionEfficiency < 0.75 &&
        !this.poorCombustionLatched &&
        !this.closedDraftLatched &&
        !this.insufficientAirflowLatched
      ) {
        this.poorCombustionLatched = true;
        warning = this.emitWarning(
          'poor_combustion',
          'warning',
          `Poor combustion efficiency (${airEval.combustionEfficiency.toFixed(2)}×) — increase airflow.`,
          4.0,
        );
      } else if (
        this.activeLevelId === LEVEL_2_ID &&
        envEvents.gustStartedNow &&
        envSnap.effectiveWindExposureRatio >= 0.45 &&
        !this.windGustWarnedLatched
      ) {
        this.windGustWarnedLatched = true;
        warning = this.emitWarning(
          'ridge_gust_exposed',
          'warning',
          `Mountain wind gust (${envSnap.windSpeedMps.toFixed(1)} m/s) draining unshielded heat — raise Furnace Wind Shield!`,
          4.2,
        );
      }
    }

    const inOptimalAirflow =
      effAir >= this.airflowConfig.optimalAirflowMinPct &&
      effAir <= this.airflowConfig.optimalAirflowMaxPct;
    const inEquilibriumTemp =
      temp >= this.airflowConfig.targetHoldTemperatureMinC &&
      temp <= this.airflowConfig.targetHoldTemperatureMaxC;

    if (this.activeLevelId === LEVEL_1_ID) {
      // Phase 6 target hold timer (Objectives 6-7)
      const isPhase6TargetStep =
        !this.tutorialCompleted &&
        (this.currentObjectiveIndex === 5 || this.currentObjectiveIndex === 6);

      if (temp >= this.config.targetTutorialTemperatureC) {
        if (!this.reachedTargetWarned && isPhase6TargetStep) {
          this.reachedTargetWarned = true;
          this.belowTargetWarned = false;
          warning =
            warning ??
            this.emitWarning(
              'target_reached',
              'success',
              `Target ${this.config.targetTutorialTemperatureC}°C reached — hold temperature for ${this.config.targetHoldDurationSeconds}s.`,
              4.0,
            );
        }
        if (this.currentObjectiveIndex === 6 && !this.tutorialCompleted) {
          this.targetHoldSeconds = Math.min(
            this.config.targetHoldDurationSeconds,
            this.targetHoldSeconds + safeDt,
          );
        }
      } else if (this.currentObjectiveIndex === 6 && !this.tutorialCompleted) {
        if (this.targetHoldSeconds > 0) {
          this.targetHoldSeconds = Math.max(0, this.targetHoldSeconds - safeDt * 0.4);
          if (!this.belowTargetWarned) {
            this.belowTargetWarned = true;
            this.reachedTargetWarned = false;
            warning =
              warning ??
              this.emitWarning(
                'below_target',
                'warning',
                `Temperature dropped below ${this.config.targetTutorialTemperatureC}°C — stoke charcoal or boost airflow.`,
                4.2,
              );
          }
        }
      }

      if (inOptimalAirflow && this.currentObjectiveIndex >= 7 && !this.optimalAirflowLatched) {
        this.optimalAirflowLatched = true;
        warning =
          warning ??
          this.emitWarning(
            'optimal_airflow',
            'success',
            'Optimal airflow achieved (60–80%) — peak charcoal-to-heat efficiency.',
            3.6,
          );
      }

      if (
        inOptimalAirflow &&
        inEquilibriumTemp &&
        isLit &&
        this.currentObjectiveIndex >= 11 &&
        !this.stableEquilibriumLatched
      ) {
        this.stableEquilibriumLatched = true;
        warning =
          warning ??
          this.emitWarning(
            'stable_temperature',
            'success',
            'Stable temperature (850–950°C) with Optimal airflow — hold steady.',
            3.8,
          );
      }

      if (this.currentObjectiveIndex === 11 && !this.tutorialCompleted) {
        if (inOptimalAirflow) {
          this.optimalAirflowHoldSeconds = Math.min(
            this.airflowConfig.optimalAirflowHoldSeconds,
            this.optimalAirflowHoldSeconds + safeDt,
          );
        } else {
          this.optimalAirflowHoldSeconds = 0;
        }
      }

      if (this.currentObjectiveIndex === 12 && !this.tutorialCompleted) {
        if (inOptimalAirflow && inEquilibriumTemp) {
          this.equilibriumHoldSeconds = Math.min(
            this.airflowConfig.equilibriumHoldSeconds,
            this.equilibriumHoldSeconds + safeDt,
          );
        } else {
          this.equilibriumHoldSeconds = 0;
        }
      }
    } else if (this.activeLevelId === LEVEL_2_ID) {
      // Phase 13 High Ridge Hearth: Objective 10 (index 9) consecutive 20s stability hold
      if (inOptimalAirflow && this.currentObjectiveIndex >= 7 && !this.optimalAirflowLatched) {
        this.optimalAirflowLatched = true;
        warning =
          warning ??
          this.emitWarning(
            'l2_optimal_airflow',
            'success',
            'Optimal airflow achieved (60–80%) against alpine crosswinds.',
            3.4,
          );
      }
      if (this.currentObjectiveIndex === 9 && !this.tutorialCompleted) {
        if (
          isLit &&
          !this.resources.furnace.isOverheating() &&
          inEquilibriumTemp &&
          inOptimalAirflow
        ) {
          this.frozenHearthHoldSeconds = Math.min(
            HIGH_RIDGE_HEARTH_RESOURCES.frozenHearthStabilityHoldSeconds,
            this.frozenHearthHoldSeconds + safeDt,
          );
        } else {
          this.frozenHearthHoldSeconds = 0;
        }
      }
    }

    // Mechanical Puzzle solved banner & Automated Airflow / Equilibrium Timers
    if (mechEvents.puzzleJustSolved) {
      warning =
        warning ??
        this.emitWarning(
          'mech_puzzle_solved',
          'success',
          this.activeLevelId === LEVEL_2_ID
            ? 'The Frozen Transmission restored — compound gear drive verified for 15s!'
            : 'Broken Transmission restored — coupled gear train verified under continuous drive!',
          4.6,
        );
    }

    if (mechEvents.mountainChallengeJustCompleted) {
      warning =
        warning ??
        this.emitWarning(
          'mountain_wind_challenge_complete',
          'success',
          'Against the Mountain Wind mastered — 30s automated high-altitude stability verified!',
          5.0,
        );
    }

    if (mechEvents.jamJustTriggered && !warning) {
      warning = this.emitWarning(
        'mech_jam_tripped',
        'critical',
        'Mechanical jam tripped — Stop Transmission, fix layout or lubricate, and Clear Jam.',
        4.6,
      );
    } else if (mechEvents.enteredCriticalStress && !warning) {
      warning = this.emitWarning(
        'mech_critical_stress',
        'warning',
        'Gear stress Critical! Raise Wind Shield, lubricate bearings, or ease mechanical load.',
        4.4,
      );
    }

    if (mechEvents.failureTriggered && !warning) {
      warning = this.maybeEmitMechanicalWarning();
    }

    const gearCoupled = mechEvents.automation.gearCoupled;
    if (this.activeLevelId === LEVEL_1_ID && this.currentObjectiveIndex === 19 && !this.tutorialCompleted) {
      if (gearCoupled && inOptimalAirflow) {
        this.automatedAirflowHoldSeconds = Math.min(
          this.mechanicalConfig.automatedAirflowHoldSeconds,
          this.automatedAirflowHoldSeconds + safeDt,
        );
      } else {
        this.automatedAirflowHoldSeconds = 0;
      }
    }

    if (this.activeLevelId === LEVEL_1_ID && this.currentObjectiveIndex === 20 && !this.tutorialCompleted) {
      if (gearCoupled && inOptimalAirflow && inEquilibriumTemp && isLit) {
        this.automatedEquilibriumHoldSeconds = Math.min(
          this.mechanicalConfig.automatedEquilibriumHoldSeconds,
          this.automatedEquilibriumHoldSeconds + safeDt,
        );
      } else {
        this.automatedEquilibriumHoldSeconds = 0;
      }
    }

    const isLevel2 = this.activeLevelId === LEVEL_2_ID;
    const mountainHoldGateMet = !isLevel2
      ? true
      : isLit &&
        !this.resources.furnace.isOverheating() &&
        temp >= 800 &&
        temp <= 965 &&
        (airEval.band === 'optimal' || (effAir >= 58 && effAir <= 82)) &&
        gearCoupled &&
        this.mechanics.transmission.drive.isDriveRunning() &&
        !this.mechanics.conditionController.isRecoverableJamActive() &&
        envSnap.windShieldPositionPct >= 75;

    const barometricEvents = this.barometric.step(
      safeDt,
      {
        furnaceTempC: temp,
        furnaceAmbientC: this.config.ambientTemperatureC,
        isLit,
        thermalEfficiency: this.resources.thermal.getThermalEfficiency(),
        environmentalHeatLossMultiplier: isLevel2
          ? envSnap.environmentalHeatLossMultiplier
          : 1.0,
      },
      {
        externalHoldGateMet: mountainHoldGateMet,
      },
    );
    if (barometricEvents.totalEvaporatedStepMl > 0) {
      this.progression.tracker.recordWaterConsumed(barometricEvents.totalEvaporatedStepMl);
    }
    if (barometricEvents.experimentJustCompleted) {
      if (this.activeLevelId === LEVEL_1_ID) {
        this.progression.achievements.unlock(
          'steam-scholar',
          this.progression.tracker.getActiveDurationSeconds(),
        );
      } else if (this.activeLevelId === LEVEL_2_ID) {
        this.progression.achievements.unlock(
          'steam-pioneer',
          this.progression.tracker.getActiveDurationSeconds(),
        );
      }
    }

    if (barometricEvents.becameEmptyTubes.length > 0 && !warning) {
      const firstId = barometricEvents.becameEmptyTubes[0];
      const label = this.barometric.getTube(firstId).shortLabel;
      warning = this.emitWarning(
        `tube_empty_${firstId}`,
        'critical',
        `Tube ${label} ran dry — heat isolated automatically. Refill (+100 mL) from reservoir.`,
        4.6,
      );
    } else if (barometricEvents.enteredLowWaterTubes.length > 0 && !warning) {
      const firstId = barometricEvents.enteredLowWaterTubes[0];
      const label = this.barometric.getTube(firstId).shortLabel;
      warning = this.emitWarning(
        `tube_low_${firstId}`,
        'warning',
        `Tube ${label} low water (≤ ${this.barometricConfig.lowWaterThresholdMl} mL) — refill soon.`,
        4.0,
      );
    } else if (barometricEvents.experimentJustCompleted && !warning) {
      warning = this.emitWarning(
        'barometric_experiment_complete',
        'success',
        isLevel2
          ? 'The Mountain Boiling Experiment verified across all 3 high-altitude Barometric Tubes!'
          : 'Boiling Point Experiment verified across all 3 Barometric Tubes!',
        4.8,
      );
    } else if (barometricEvents.allThreeBoilingNow && !warning) {
      const hideRefs = this.shouldHideReferenceValues();
      const bp = this.barometric.getBoilingPointC();
      warning = this.emitWarning(
        'barometric_all_boiling',
        'success',
        hideRefs
          ? `All 3 tubes boiling steadily — maintain stability for ${this.barometricConfig.stableBoilingHoldSeconds}s.`
          : `All 3 tubes boiling at ${bp.toFixed(1)}°C — hold stability for ${this.barometricConfig.stableBoilingHoldSeconds}s.`,
        4.2,
      );
    }

    const hideRefsNow = this.shouldHideReferenceValues();
    this.hypsometer.setHideReferenceValues(hideRefsNow);
    const hypsometerEvents = this.hypsometer.step(
      safeDt,
      this.barometric.getSnapshot(hideRefsNow),
    );
    if (hypsometerEvents.coldStabilizationJustCompleted && !warning) {
      warning = this.emitWarning(
        'hypsometer_cold_stabilized',
        'success',
        'Hypsometer thermally stabilized — ready for certified 0.0°C and 100.0°C calibration.',
        4.0,
      );
    } else if (hypsometerEvents.tubeStabilityJustReached && !warning) {
      warning = this.emitWarning(
        'hypsometer_tube_stable',
        'success',
        `${this.hypsometerConfig.requiredStabilitySeconds.toFixed(1)}s steady boiling reached — ready to record calibrated measurement.`,
        3.4,
      );
    }

    this.elevation.step(safeDt);
    const elevationInvalidated = this.elevation.invalidateIfSourceChanged(
      this.getReadOnlyElevationInputData(),
    );
    if (elevationInvalidated) {
      this.clearElevationProgressObjectives();
      if (!warning) {
        warning = this.emitWarning(
          'elevation_invalidated',
          'warning',
          'Source measurements or calibration changed — dependent elevation results invalidated.',
          4.2,
        );
      }
    }

    const objResult = this.evaluateObjectives(nearbyStationIds);
    if (
      this.activeLevelId === LEVEL_2_ID &&
      this.completedObjectiveIds.has('l2-complete-frozen-hearth')
    ) {
      this.progression.achievements.unlock(
        'winter-flame',
        this.progression.tracker.getActiveDurationSeconds(),
      );
    }
    const level2JustCompleted =
      this.activeLevelId === LEVEL_2_ID &&
      objResult.objectiveCompleted?.id === 'l2-complete-ember-hypsometer';

    return {
      fuelDepletedNow: furnaceEvents.fuelDepletedNow,
      enteredOverheating: furnaceEvents.enteredOverheating,
      enteredExcessiveAirflow,
      enteredExpanding: airStep.enteredExpanding,
      automatedPulseTriggered: airStep.automatedPulseTriggered,
      mechanicalPuzzleSolved: mechEvents.puzzleJustSolved,
      mountainChallengeJustCompleted: mechEvents.mountainChallengeJustCompleted,
      mechanicalFailureTriggered: mechEvents.failureTriggered,
      jamJustTriggered: mechEvents.jamJustTriggered,
      enteredCriticalStress: mechEvents.enteredCriticalStress,
      barometricAllBoilingNow: barometricEvents.allThreeBoilingNow,
      barometricLowWaterTriggered: barometricEvents.enteredLowWaterTubes.length > 0,
      barometricEmptyTriggered: barometricEvents.becameEmptyTubes.length > 0,
      barometricExperimentCompleted: barometricEvents.experimentJustCompleted,
      hypsometerColdStabilizedNow: hypsometerEvents.coldStabilizationJustCompleted,
      hypsometerStabilityReached: hypsometerEvents.tubeStabilityJustReached,
      hypsometerPuzzleCompleted:
        objResult.objectiveCompleted?.id === 'complete-hypsometer-analysis' ||
        objResult.objectiveCompleted?.id === 'l2-validate-cold-dataset',
      elevationInvalidated,
      elevationPuzzleCompleted:
        objResult.objectiveCompleted?.id === 'submit-elevation-results' ||
        objResult.objectiveCompleted?.id === 'l2-submit-mountain-results',
      gustStartedNow: envEvents.gustStartedNow,
      gustEndedNow: envEvents.gustEndedNow,
      environmentWarningLevelChanged: envEvents.warningLevelChanged,
      frozenHearthStabilityHoldSeconds: this.frozenHearthHoldSeconds,
      objectiveCompleted: objResult.objectiveCompleted,
      tutorialJustCompleted: objResult.tutorialJustCompleted,
      level1JustCompleted:
        this.activeLevelId === LEVEL_1_ID &&
        objResult.objectiveCompleted?.id === 'complete-foothill-forge',
      level2JustCompleted,
      gameJustCompleted: level2JustCompleted && this.progression.isGameCompleted(),
      warning,
    };
  }

  public evaluateObjectives(nearbyStationIds: readonly string[]): {
    objectiveCompleted: TutorialObjectiveSpec | null;
    tutorialJustCompleted: boolean;
  } {
    if (this.tutorialCompleted) {
      return { objectiveCompleted: null, tutorialJustCompleted: false };
    }

    const objectives = getObjectivesForLevel(this.activeLevelId);
    let lastCompleted: TutorialObjectiveSpec | null = null;
    let guard = 0;

    while (!this.tutorialCompleted && guard < objectives.length) {
      guard++;
      const current = objectives[this.currentObjectiveIndex];
      if (!current) break;

      if (!this.isObjectiveConditionMet(current.id, nearbyStationIds)) {
        break;
      }

      this.completedObjectiveIds.add(current.id);
      lastCompleted = current;

      if (this.currentObjectiveIndex < objectives.length - 1) {
        this.currentObjectiveIndex += 1;
      } else {
        this.tutorialCompleted = true;
        return {
          objectiveCompleted: lastCompleted,
          tutorialJustCompleted: true,
        };
      }
    }

    return {
      objectiveCompleted: lastCompleted,
      tutorialJustCompleted: false,
    };
  }

  private isObjectiveConditionMet(
    id: TutorialObjectiveId,
    nearbyStationIds: readonly string[],
  ): boolean {
    const inv = this.resources.inventory.getAmount();
    const fuel = this.resources.fuelSystem.getFurnaceFuel();
    const temp = this.resources.thermal.getTemperatureC();
    const isLit = this.resources.furnace.isActive();
    const effAir = this.resources.airflow.getEffectiveAirflowPct();
    const mechEval = this.mechanics.transmission.getEvaluation();
    const mechFailure = this.mechanics.transmission.getFailureCode();
    const mechAutomation = this.mechanics.bellowsAdapter.evaluate(this.mechanics.transmission);
    const hasIntermediateGear = Boolean(mechEval.slots['mid-primary']?.installedGearId);
    const envSnap = this.environment.getSnapshot();

    switch (id) {
      // Level 2: High Ridge Hearth (The Frozen Hearth)
      case 'l2-explore-frozen-forge':
        return (
          nearbyStationIds.length > 0 ||
          envSnap.weatherStationInspected ||
          envSnap.windShieldInspected ||
          inv > 0 ||
          fuel > 0 ||
          isLit
        );
      case 'l2-inspect-weather-station':
        return envSnap.weatherStationInspected;
      case 'l2-collect-charcoal':
        return inv > 0 || fuel > 0 || isLit;
      case 'l2-load-cinder-hearth':
        return fuel > 0 || isLit;
      case 'l2-ignite-cinder-hearth':
        return isLit;
      case 'l2-inspect-wind-protection':
        return envSnap.windShieldInspected || envSnap.windShieldAdjusted;
      case 'l2-adjust-wind-shield':
        return envSnap.windShieldAdjusted && envSnap.windShieldPositionPct >= 50;
      case 'l2-operate-bellows':
        return (
          this.bellowsOperated &&
          (this.resources.airflow.bellows.getPumpCount() > 0 ||
            this.resources.airflow.draft.hasBeenAdjusted())
        );
      case 'l2-reach-stable-operating-temp':
        return (
          isLit &&
          !this.resources.furnace.isOverheating() &&
          temp >= this.airflowConfig.targetHoldTemperatureMinC &&
          temp <= this.airflowConfig.targetHoldTemperatureMaxC &&
          effAir >= this.airflowConfig.optimalAirflowMinPct &&
          effAir <= this.airflowConfig.optimalAirflowMaxPct
        );
      case 'l2-maintain-stability-20s':
        return (
          this.frozenHearthHoldSeconds >=
          HIGH_RIDGE_HEARTH_RESOURCES.frozenHearthStabilityHoldSeconds - 1e-4
        );
      case 'l2-complete-frozen-hearth':
        return this.completedObjectiveIds.has('l2-maintain-stability-20s');
      case 'l2-approach-advanced-gears':
        return nearbyStationIds.includes('coupled-gear-mechanism') || this.gearPanelInspected;
      case 'l2-inspect-frozen-transmission':
        return this.gearPanelInspected;
      case 'l2-assemble-compound-gears':
        return (
          this.gearPanelInspected &&
          mechEval.inputHasGear &&
          mechEval.outputHasGear &&
          Boolean(mechEval.slots['l2-compound-front']?.installedGearId) &&
          Boolean(mechEval.slots['l2-compound-rear']?.installedGearId) &&
          !mechEval.hasAnyOverlap &&
          !mechEval.hasContradictoryConstraint &&
          !this.mechanics.conditionController.isRecoverableJamActive()
        );
      case 'l2-establish-cw-compound-path':
        return (
          mechEval.isPathConnected &&
          mechEval.disconnectedInstalledSlotIds.length === 0 &&
          mechEval.functionalCompoundShaftIds.length >= 1 &&
          mechEval.meshCountInPath >= this.mechanics.config.minRequiredMeshes &&
          mechEval.outputDirection === this.mechanics.config.requiredOutputDirection
        );
      case 'l2-achieve-frozen-speed-torque':
        return (
          mechFailure === 'none' &&
          !this.mechanics.conditionController.isRecoverableJamActive()
        );
      case 'l2-operate-frozen-transmission-15s':
        return this.mechanics.advancedPuzzle.isSolved();
      case 'l2-inspect-equipment-condition':
        return this.mechanics.maintenance.isConditionInspected();
      case 'l2-apply-gear-lubrication':
        return this.mechanics.maintenance.getApplicationsUsed() > 0;
      case 'l2-engage-auto-bellows-level2':
        return mechAutomation.gearCoupled;
      case 'l2-balance-wind-shield-and-bellows':
        return (
          envSnap.windShieldPositionPct >= 50 &&
          mechAutomation.gearCoupled &&
          this.mechanics.conditionController.getSnapshot(
            this.mechanics.stressModel.getStressPct(),
          ).isBelowCritical
        );
      case 'l2-maintain-optimal-airflow-wind':
        return (
          mechAutomation.gearCoupled &&
          effAir >= this.airflowConfig.optimalAirflowMinPct &&
          effAir <= this.airflowConfig.optimalAirflowMaxPct
        );
      case 'l2-stabilize-hearth-temp-wind':
        return (
          isLit &&
          !this.resources.furnace.isOverheating() &&
          temp >= this.airflowConfig.targetHoldTemperatureMinC &&
          temp <= this.airflowConfig.targetHoldTemperatureMaxC &&
          effAir >= this.airflowConfig.optimalAirflowMinPct &&
          effAir <= this.airflowConfig.optimalAirflowMaxPct &&
          mechAutomation.gearCoupled
        );
      case 'l2-keep-stress-below-critical':
        return (
          mechAutomation.gearCoupled &&
          this.mechanics.conditionController.getSnapshot(
            this.mechanics.stressModel.getStressPct(),
          ).isBelowCritical &&
          isLit &&
          !this.resources.furnace.isOverheating() &&
          temp >= this.airflowConfig.targetHoldTemperatureMinC &&
          temp <= this.airflowConfig.targetHoldTemperatureMaxC &&
          effAir >= this.airflowConfig.optimalAirflowMinPct &&
          effAir <= this.airflowConfig.optimalAirflowMaxPct
        );
      case 'l2-complete-mountain-wind-30s':
        return this.mechanics.mountainValidator.isCompleted();
      case 'l2-complete-against-mountain-wind':
        return this.completedObjectiveIds.has('l2-complete-mountain-wind-30s');
      // Phase 15 Level 2: The Mountain Boiling Experiment (Objectives 27-33)
      case 'l2-approach-barometric-tubes':
        return (
          nearbyStationIds.includes('barometric-tubes') ||
          this.barometric.controller.isPanelInspected()
        );
      case 'l2-inspect-barometric-tubes':
        return this.barometric.controller.isPanelInspected();
      case 'l2-prepare-barometric-water': {
        const snap = this.getBarometricSnapshot();
        return (
          this.barometric.controller.isPanelInspected() &&
          (snap.waterPrepared || snap.tubes.every((t) => !t.isEmpty && t.waterMl >= 25))
        );
      }
      case 'l2-adjust-heat-valves': {
        const snap = this.getBarometricSnapshot();
        return (
          snap.anyValveAdjusted ||
          snap.allTubesBoiling ||
          snap.holdRequirementMet ||
          snap.experimentCompleted
        );
      }
      case 'l2-boil-all-mountain-tubes': {
        const mtn = this.getMountainExperimentSnapshot();
        return mtn.allTubesBoiling || mtn.holdCompleted || mtn.experimentCompleted;
      }
      case 'l2-maintain-mountain-boiling-20s': {
        const mtn = this.getMountainExperimentSnapshot();
        return mtn.holdCompleted || mtn.experimentCompleted;
      }
      case 'l2-record-mountain-boiling-obs': {
        const mtn = this.getMountainExperimentSnapshot();
        return mtn.experimentCompleted;
      }
      // Phase 15 Level 2: Precision in the Cold (Objectives 34-43)
      case 'l2-approach-hypsometer':
        return (
          nearbyStationIds.includes('hypsometer-instrument') ||
          this.hypsometer.getSnapshot().panelInspected
        );
      case 'l2-inspect-cold-hypsometer':
        return this.hypsometer.getSnapshot().panelInspected;
      case 'l2-stabilize-cold-hypsometer':
        return this.hypsometer.getSnapshot().coldDrift.isStabilized;
      case 'l2-calibrate-lower-reference':
        return this.hypsometer.getSnapshot().refAVerified;
      case 'l2-calibrate-upper-reference':
        return this.hypsometer.getSnapshot().refBVerified;
      case 'l2-verify-cold-calibration':
        return this.hypsometer.getSnapshot().calibrationConfirmed;
      case 'l2-measure-mountain-tube-a':
        return this.hypsometer.validator.hasRecordedTube('tube-left');
      case 'l2-measure-mountain-tube-b':
        return this.hypsometer.validator.hasRecordedTube('tube-center');
      case 'l2-measure-mountain-tube-c':
        return this.hypsometer.validator.hasRecordedTube('tube-right');
      case 'l2-validate-cold-dataset':
        return this.hypsometer.getSnapshot().analysisCompleted;
      // Phase 15 Level 2: The Height of the Mountain (Objectives 44-50)
      case 'l2-inspect-elevation-station':
        return this.getElevationSnapshot().panelInspected;
      case 'l2-import-mountain-dataset': {
        const elev = this.getElevationSnapshot();
        return elev.sourceValidated && elev.stageIndex >= 1;
      }
      case 'l2-calculate-mountain-pressure': {
        const elev = this.getElevationSnapshot();
        return (
          elev.sourceValidated &&
          elev.stageIndex >= 3 &&
          elev.meanBoilingTempC !== null &&
          elev.calculatedPressureKpa !== null
        );
      }
      case 'l2-calculate-mountain-elevation': {
        const elev = this.getElevationSnapshot();
        return (
          elev.sourceValidated &&
          elev.stageIndex >= 5 &&
          elev.estimatedElevationM !== null &&
          elev.uncertainty !== null
        );
      }
      case 'l2-submit-mountain-results': {
        const elev = this.getElevationSnapshot();
        return elev.sourceValidated && elev.puzzleSolved;
      }
      case 'l2-review-comparative-analysis': {
        const elev = this.getElevationSnapshot();
        return elev.puzzleSolved && this.comparison.isComparisonReviewed();
      }
      case 'l2-complete-height-of-mountain': {
        const highAlt = this.getHighAltitudeExperimentSnapshot();
        return highAlt.heightOfTheMountainCompleted;
      }
      // Phase 16 Level 2: The Summit Master's Trial (Objectives 51-60)
      case 'l2-approach-workbench-summit': {
        const elev = this.getElevationSnapshot();
        const summit = this.progression.getSummitTrialState();
        return (
          nearbyStationIds.includes('blacksmith-workbench') ||
          elev.panelInspected ||
          summit.requirementsReviewed
        );
      }
      case 'l2-review-summit-trial-reqs':
        return this.progression.getSummitTrialState().requirementsReviewed;
      case 'l2-verify-mechanical-mastery': {
        const { level2ValidationInput } = this.buildProgressionInputs();
        const checklist = this.progression.evaluateSummitChecklist(level2ValidationInput);
        const stage = checklist.stages.find((s) => s.id === 'stage_1_mechanical');
        return Boolean(stage?.passed && this.progression.getSummitTrialState().mechanicalVerified);
      }
      case 'l2-verify-environmental-mastery': {
        const { level2ValidationInput } = this.buildProgressionInputs();
        const checklist = this.progression.evaluateSummitChecklist(level2ValidationInput);
        const stage = checklist.stages.find((s) => s.id === 'stage_2_environmental');
        return Boolean(
          stage?.passed && this.progression.getSummitTrialState().environmentalVerified,
        );
      }
      case 'l2-verify-scientific-precision': {
        const { level2ValidationInput } = this.buildProgressionInputs();
        const checklist = this.progression.evaluateSummitChecklist(level2ValidationInput);
        const stage = checklist.stages.find((s) => s.id === 'stage_3_scientific');
        return Boolean(stage?.passed && this.progression.getSummitTrialState().scientificVerified);
      }
      case 'l2-verify-mountain-elevation': {
        const { level2ValidationInput } = this.buildProgressionInputs();
        const checklist = this.progression.evaluateSummitChecklist(level2ValidationInput);
        const stage = checklist.stages.find((s) => s.id === 'stage_4_elevation');
        return Boolean(stage?.passed && this.progression.getSummitTrialState().elevationVerified);
      }
      case 'l2-review-l2-resource-efficiency':
        return this.progression.getSummitTrialState().efficiencyReviewed;
      case 'l2-prepare-final-scientific-report':
        return this.progression.getSummitTrialState().reportPrepared;
      case 'l2-submit-summit-masters-trial':
        return (
          this.progression.getSummitTrialState().trialSubmitted &&
          this.progression.isLevelCompleted(LEVEL_2_ID)
        );
      case 'l2-complete-ember-hypsometer':
        return (
          this.progression.isLevelCompleted(LEVEL_2_ID) &&
          this.progression.isGameCompleted()
        );

      // Level 1: Foothill Forge
      case 'approach-charcoal-storage':
        return nearbyStationIds.includes('charcoal-storage') || inv > 0 || fuel > 0;
      case 'collect-charcoal':
        return inv > 0 || fuel > 0;
      case 'approach-cinder-hearth':
        return nearbyStationIds.includes('cinder-hearth') || fuel > 0 || isLit;
      case 'load-charcoal':
        return fuel > 0 || isLit;
      case 'ignite-furnace':
        return isLit;
      case 'reach-target-temperature':
        return temp >= this.config.targetTutorialTemperatureC;
      case 'maintain-target-temperature':
        return this.targetHoldSeconds >= this.config.targetHoldDurationSeconds - 1e-4;
      case 'approach-bellows-assembly':
        return nearbyStationIds.includes('bellows-assembly') || this.bellowsOperated;
      case 'operate-bellows':
        return (
          this.bellowsOperated &&
          (this.resources.airflow.bellows.getPumpCount() > 0 ||
            this.resources.airflow.draft.hasBeenAdjusted())
        );
      case 'reach-optimal-airflow':
        return (
          effAir >= this.airflowConfig.optimalAirflowMinPct &&
          effAir <= this.airflowConfig.optimalAirflowMaxPct
        );
      case 'adjust-draft-vent':
        return this.resources.airflow.draft.hasBeenAdjusted();
      case 'maintain-optimal-airflow':
        return (
          this.optimalAirflowHoldSeconds >=
          this.airflowConfig.optimalAirflowHoldSeconds - 1e-4
        );
      case 'maintain-optimal-hearth-equilibrium':
        return (
          this.equilibriumHoldSeconds >=
          this.airflowConfig.equilibriumHoldSeconds - 1e-4
        );
      case 'approach-gear-mechanism':
        return nearbyStationIds.includes('coupled-gear-mechanism') || this.gearPanelInspected;
      case 'inspect-mechanical-transmission':
        return this.gearPanelInspected;
      case 'install-valid-gear-configuration':
        return (
          this.gearPanelInspected &&
          mechEval.inputHasGear &&
          mechEval.outputHasGear &&
          hasIntermediateGear &&
          !mechEval.hasAnyOverlap &&
          !mechEval.hasContradictoryConstraint
        );
      case 'establish-transmission-path':
        return (
          mechEval.isPathConnected &&
          mechEval.outputDirection === this.mechanicalConfig.requiredOutputDirection
        );
      case 'achieve-output-speed-torque':
        return mechFailure === 'none';
      case 'engage-automatic-bellows':
        return mechAutomation.gearCoupled;
      case 'maintain-automated-airflow':
        return (
          this.automatedAirflowHoldSeconds >=
          this.mechanicalConfig.automatedAirflowHoldSeconds - 1e-4
        );
      case 'maintain-automated-hearth-equilibrium':
        return (
          this.automatedEquilibriumHoldSeconds >=
          this.mechanicalConfig.automatedEquilibriumHoldSeconds - 1e-4
        );
      case 'approach-barometric-tubes':
        return (
          nearbyStationIds.includes('barometric-tubes') ||
          this.barometric.controller.isPanelInspected()
        );
      case 'inspect-barometric-tubes':
        return this.barometric.controller.isPanelInspected();
      case 'adjust-barometric-valves': {
        const snap = this.barometric.getSnapshot();
        return (
          snap.anyValveAdjusted ||
          snap.allTubesBoiling ||
          snap.holdRequirementMet ||
          snap.experimentCompleted
        );
      }
      case 'boil-all-barometric-tubes': {
        const snap = this.barometric.getSnapshot();
        return snap.allTubesBoiling || snap.holdRequirementMet || snap.experimentCompleted;
      }
      case 'maintain-stable-boiling': {
        const snap = this.barometric.getSnapshot();
        return snap.holdRequirementMet || snap.experimentCompleted;
      }
      case 'record-tube-measurements':
        return this.barometric.recorder.areAllValid();
      case 'approach-hypsometer-instrument':
        return (
          nearbyStationIds.includes('hypsometer-instrument') ||
          this.hypsometer.getSnapshot().panelInspected
        );
      case 'inspect-hypsometer-instrument':
        return this.hypsometer.getSnapshot().panelInspected;
      case 'calibrate-zero-reference':
        return this.hypsometer.getSnapshot().refAVerified;
      case 'calibrate-upper-reference':
        return this.hypsometer.getSnapshot().refBVerified;
      case 'verify-calibration-standards':
        return this.hypsometer.getSnapshot().calibrationConfirmed;
      case 'measure-barometric-tube-a':
        return this.hypsometer.validator.hasRecordedTube('tube-left');
      case 'measure-barometric-tube-b':
        return this.hypsometer.validator.hasRecordedTube('tube-center');
      case 'measure-barometric-tube-c':
        return this.hypsometer.validator.hasRecordedTube('tube-right');
      case 'complete-hypsometer-analysis':
        return this.hypsometer.getSnapshot().analysisCompleted;
      case 'approach-elevation-workbench': {
        const elev = this.getElevationSnapshot();
        return nearbyStationIds.includes('blacksmith-workbench') || elev.panelInspected;
      }
      case 'inspect-elevation-station':
        return this.getElevationSnapshot().panelInspected;
      case 'import-hypsometer-measurements': {
        const elev = this.getElevationSnapshot();
        return elev.sourceValidated && elev.stageIndex >= 1;
      }
      case 'calculate-mean-boiling-temp': {
        const elev = this.getElevationSnapshot();
        return elev.sourceValidated && elev.stageIndex >= 2 && elev.meanBoilingTempC !== null;
      }
      case 'convert-temp-to-pressure': {
        const elev = this.getElevationSnapshot();
        return (
          elev.sourceValidated &&
          elev.stageIndex >= 3 &&
          elev.calculatedPressureKpa !== null
        );
      }
      case 'convert-pressure-to-elevation': {
        const elev = this.getElevationSnapshot();
        return elev.sourceValidated && elev.stageIndex >= 4 && elev.estimatedElevationM !== null;
      }
      case 'review-elevation-uncertainty': {
        const elev = this.getElevationSnapshot();
        return elev.sourceValidated && elev.stageIndex >= 5 && elev.uncertainty !== null;
      }
      case 'submit-elevation-results': {
        const elev = this.getElevationSnapshot();
        return elev.sourceValidated && elev.puzzleSolved;
      }
      case 'review-observation-journal': {
        const elev = this.getElevationSnapshot();
        return (
          elev.sourceValidated &&
          elev.puzzleSolved &&
          this.progression.getTrialState().journalReviewed
        );
      }
      case 'verify-trial-readiness': {
        const { validationInput } = this.buildProgressionInputs();
        const checklist = this.progression.evaluateChecklist(validationInput);
        return (
          checklist.allCorePrerequisitesMet &&
          this.progression.getTrialState().equipmentVerified
        );
      }
      case 'review-resource-efficiency': {
        return this.progression.getTrialState().efficiencyReviewed;
      }
      case 'submit-forge-masters-trial': {
        return (
          this.progression.getTrialState().trialSubmitted &&
          this.progression.isLevelCompleted(LEVEL_1_ID)
        );
      }
      case 'receive-performance-evaluation': {
        return (
          this.progression.getTrialState().evaluationAcknowledged &&
          this.progression.getLatestLevel1Result() !== null
        );
      }
      case 'complete-foothill-forge': {
        return (
          this.progression.isLevelCompleted(LEVEL_1_ID) &&
          this.progression.isLevelUnlocked(LEVEL_2_ID)
        );
      }
    }
  }

  private resetForgeSimulation(): void {
    this.resources.reset();
    this.mechanics.reset();
    this.barometric.reset();
    this.hypsometer.reset();
    this.elevation.reset();
    this.environment.reset();
    if (this.activeLevelId === LEVEL_2_ID) {
      this.comparison.resetHighRidgeOnly();
    }
    this.currentObjectiveIndex = 0;
    this.completedObjectiveIds.clear();
    this.targetHoldSeconds = 0;
    this.optimalAirflowHoldSeconds = 0;
    this.equilibriumHoldSeconds = 0;
    this.automatedAirflowHoldSeconds = 0;
    this.automatedEquilibriumHoldSeconds = 0;
    this.frozenHearthHoldSeconds = 0;
    this.bellowsOperated = false;
    this.gearPanelInspected = false;
    this.tutorialCompleted = false;
    this.belowTargetWarned = false;
    this.reachedTargetWarned = false;
    this.activeWarning = null;
    this.warningTimer = 0;
    this.lastWarningCode = null;
    this.warningCooldown = 0;
    this.closedDraftLatched = false;
    this.insufficientAirflowLatched = false;
    this.excessiveAirflowLatched = false;
    this.poorCombustionLatched = false;
    this.optimalAirflowLatched = false;
    this.stableEquilibriumLatched = false;
    this.windGustWarnedLatched = false;
    this.stressEventLatched = false;
    this.mechanicalFaultLatchedCode = null;
  }

  public reset(): void {
    this.resetForgeSimulation();
    this.progression.resetAll();
  }

  public resetForReplay(): void {
    this.resetForgeSimulation();
    this.progression.resetForReplay();
  }

  public restore(saved: {
    activeLevelId?: string;
    playerCharcoal: number;
    storageCharcoal: number;
    furnaceFuel: number;
    furnaceTemperatureC: number;
    isLit: boolean;
    operatingState: FurnaceOperatingState;
    currentObjectiveIndex: number;
    completedObjectiveIds: string[];
    targetHoldSeconds: number;
    tutorialCompleted: boolean;
    frozenHearthHoldSeconds?: number;
    environmentState?: PersistedEnvironmentState;
    airflowState?: {
      generatedAirflowPct: number;
      draftOpeningPct: number;
      normalizedPressure: number;
      bellowsPhase: BellowsCyclePhase;
      pumpCooldownRemaining: number;
      pumpCount: number;
      draftAdjusted?: boolean;
      optimalAirflowHoldSeconds?: number;
      equilibriumHoldSeconds?: number;
      bellowsOperated?: boolean;
    };
    mechanicalState?: {
      assignments: Record<string, string | null>;
      driveRunning: boolean;
      transmissionEngaged: boolean;
      puzzleHoldSeconds: number;
      puzzleSolved: boolean;
      hintLevel?: number;
      gearPanelInspected?: boolean;
      automatedAirflowHoldSeconds?: number;
      automatedEquilibriumHoldSeconds?: number;
      stressPct?: number;
      coldWarmupProgress?: number;
      peakStressPct?: number;
      recoverableJamActive?: boolean;
      jamCause?: string | null;
      criticalHoldSeconds?: number;
      lubricantRemaining?: number;
      applicationsUsed?: number;
      lubricationQualityPct?: number;
      conditionInspected?: boolean;
      jamsClearedCount?: number;
      mountainWindHoldSeconds?: number;
      mountainWindChallengeCompleted?: boolean;
    };
    barometricState?: {
      atmosphericPressureKpa: number;
      reservoirMl: number;
      totalEvaporatedMl?: number;
      totalRefillsPerformed?: number;
      selectedTubeId: TubeId;
      stableBoilingHoldSeconds: number;
      panelInspected: boolean;
      experimentCompleted: boolean;
      anyValveAdjusted?: boolean;
      tubes: Array<{
        id: TubeId;
        waterMl: number;
        temperatureC: number;
        valvePct: number;
        recordedTempC: number | null;
        recordedAtSeconds: number | null;
      }>;
    };
    hypsometerState?: {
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
    };
    elevationState?: PersistedElevationState;
    comparisonState?: PersistedComparisonState;
    performanceState?: PersistedPerformanceStats;
    trialState?: PersistedTrialState;
    summitTrialState?: PersistedSummitTrialState;
    progressionState?: PersistedProgressionState;
    completedLevelIdsFromRoot?: readonly string[];
  }): void {
    const targetLevelId = saved.activeLevelId === LEVEL_2_ID ? LEVEL_2_ID : LEVEL_1_ID;
    this.setActiveLevel(targetLevelId, false);

    this.resources.restore(saved);
    if (saved.environmentState) {
      this.environment.restore(saved.environmentState);
    } else {
      this.environment.reset();
    }

    if (saved.mechanicalState) {
      this.mechanics.restore({
        assignments: saved.mechanicalState.assignments,
        driveRunning: saved.mechanicalState.driveRunning,
        transmissionEngaged: saved.mechanicalState.transmissionEngaged,
        holdSeconds: saved.mechanicalState.puzzleHoldSeconds,
        puzzleSolved: saved.mechanicalState.puzzleSolved,
        hintLevel: saved.mechanicalState.hintLevel,
        stressPct: saved.mechanicalState.stressPct,
        coldWarmupProgress: saved.mechanicalState.coldWarmupProgress,
        peakStressPct: saved.mechanicalState.peakStressPct,
        recoverableJamActive: saved.mechanicalState.recoverableJamActive,
        jamCause: saved.mechanicalState.jamCause,
        criticalHoldSeconds: saved.mechanicalState.criticalHoldSeconds,
        lubricantRemaining: saved.mechanicalState.lubricantRemaining,
        applicationsUsed: saved.mechanicalState.applicationsUsed,
        lubricationQualityPct: saved.mechanicalState.lubricationQualityPct,
        conditionInspected: saved.mechanicalState.conditionInspected,
        jamsClearedCount: saved.mechanicalState.jamsClearedCount,
        mountainWindHoldSeconds: saved.mechanicalState.mountainWindHoldSeconds,
        mountainWindChallengeCompleted:
          saved.mechanicalState.mountainWindChallengeCompleted,
      });
    } else {
      this.mechanics.reset();
    }
    if (saved.barometricState) {
      this.barometric.restore(saved.barometricState);
    } else {
      this.barometric.reset();
    }
    if (saved.hypsometerState) {
      this.hypsometer.restore(saved.hypsometerState, this.barometric.getSnapshot(false));
    } else {
      this.hypsometer.reset();
    }
    this.elevation.restore(saved.elevationState, this.getReadOnlyElevationInputData());
    if (saved.comparisonState) {
      this.comparison.restore(saved.comparisonState);
    }
    const restoredElev = this.getElevationSnapshot();
    this.comparison.syncFromJournalEntries(restoredElev.journalEntries, this.activeLevelId);
    this.hypsometer.setHideReferenceValues(this.shouldHideReferenceValues());

    const activeObjectives = getObjectivesForLevel(this.activeLevelId);
    this.completedObjectiveIds = new Set(
      saved.completedObjectiveIds.filter((id) =>
        activeObjectives.some((spec) => spec.id === id),
      ),
    );

    // Restore performance counters or mark historical stats unavailable for pre-v0.12.0 saves
    if (saved.performanceState) {
      this.progression.tracker.restore(saved.performanceState);
    } else if (
      this.activeLevelId === LEVEL_1_ID &&
      (this.completedObjectiveIds.size > 0 || saved.tutorialCompleted)
    ) {
      this.progression.tracker.markMigratedFromLegacySave(
        saved.barometricState?.totalEvaporatedMl ?? null,
      );
    } else {
      this.progression.tracker.reset();
    }

    // Restore progression, trials, and achievements cleanly
    this.progression.restore({
      trial: saved.trialState,
      summitTrial: saved.summitTrialState,
      progression: saved.progressionState,
      completedLevelIdsFromRoot: saved.completedLevelIdsFromRoot,
      journalEntries: restoredElev.journalEntries,
    });

    if (this.activeLevelId === LEVEL_1_ID) {
      // Silently backfill prior milestone achievements on migrated saves without toast spam
      if (!saved.progressionState) {
        if (this.completedObjectiveIds.has('ignite-furnace')) {
          this.progression.achievements.unlock('first-flame', null);
        }
        if (this.mechanics.puzzle.isSolved()) {
          this.progression.achievements.unlock('mechanical-mind', null);
        }
        if (this.barometric.controller.isExperimentCompleted()) {
          this.progression.achievements.unlock('steam-scholar', null);
        }
        if (this.hypsometer.calibration.isCalibrationConfirmed()) {
          this.progression.achievements.unlock('precision-scientist', null);
        }
        if (this.getElevationSnapshot().puzzleSolved) {
          this.progression.achievements.unlock('height-seeker', null);
        }
        this.progression.achievements.clearPendingNotifications();
      }

      // Anti-tamper validation: revoke elevation & trial objectives whose prerequisites are unmet
      const elevSnap = this.getElevationSnapshot();
      const { validationInput } = this.buildProgressionInputs();
      const checklist = this.progression.evaluateChecklist(validationInput);
      const trialState = this.progression.getTrialState();

      const validStageGateChecks: Array<[TutorialObjectiveId, boolean]> = [
        ['import-hypsometer-measurements', elevSnap.sourceValidated && elevSnap.stageIndex >= 1],
        [
          'calculate-mean-boiling-temp',
          elevSnap.sourceValidated && elevSnap.stageIndex >= 2 && elevSnap.meanBoilingTempC !== null,
        ],
        [
          'convert-temp-to-pressure',
          elevSnap.sourceValidated && elevSnap.stageIndex >= 3 && elevSnap.calculatedPressureKpa !== null,
        ],
        [
          'convert-pressure-to-elevation',
          elevSnap.sourceValidated && elevSnap.stageIndex >= 4 && elevSnap.estimatedElevationM !== null,
        ],
        [
          'review-elevation-uncertainty',
          elevSnap.sourceValidated && elevSnap.stageIndex >= 5 && elevSnap.uncertainty !== null,
        ],
        ['submit-elevation-results', elevSnap.sourceValidated && elevSnap.puzzleSolved],
        ['review-observation-journal', elevSnap.puzzleSolved && trialState.journalReviewed],
        ['verify-trial-readiness', checklist.allCorePrerequisitesMet && trialState.equipmentVerified],
        ['review-resource-efficiency', trialState.efficiencyReviewed],
        [
          'submit-forge-masters-trial',
          trialState.trialSubmitted && this.progression.isLevelCompleted(LEVEL_1_ID),
        ],
        [
          'receive-performance-evaluation',
          trialState.evaluationAcknowledged && this.progression.getLatestLevel1Result() !== null,
        ],
        [
          'complete-foothill-forge',
          this.progression.isLevelCompleted(LEVEL_1_ID) &&
            this.progression.isLevelUnlocked(LEVEL_2_ID),
        ],
      ];
      let elevationTampered = false;
      for (const [objId, condMet] of validStageGateChecks) {
        if (this.completedObjectiveIds.has(objId) && !condMet) {
          this.completedObjectiveIds.delete(objId);
          elevationTampered = true;
        }
      }

      const hasAirflowObjectivesDone =
        this.completedObjectiveIds.has('maintain-optimal-hearth-equilibrium');
      const hasMechanicalObjectivesDone =
        this.completedObjectiveIds.has('maintain-automated-hearth-equilibrium');
      const hasBarometricObjectivesDone =
        this.completedObjectiveIds.has('record-tube-measurements');
      const hasHypsometerObjectivesDone =
        this.completedObjectiveIds.has('complete-hypsometer-analysis');
      const hasElevationObjectivesDone =
        this.completedObjectiveIds.has('submit-elevation-results');
      const hasTrialObjectivesDone =
        this.completedObjectiveIds.has('complete-foothill-forge');

      // Preserve Phase 6 (Obj 8), Phase 7 (Obj 14), Phase 8 (Obj 22), Phase 9 (Obj 28), Phase 10 (Obj 37), and Phase 11 (Obj 45) saves
      const wasPhase6CompletedSave =
        saved.tutorialCompleted &&
        !hasAirflowObjectivesDone &&
        saved.airflowState === undefined;
      const wasPhase7CompletedSave =
        saved.tutorialCompleted &&
        !hasMechanicalObjectivesDone &&
        saved.mechanicalState === undefined;
      const wasPhase8CompletedSave =
        saved.tutorialCompleted &&
        !hasBarometricObjectivesDone &&
        saved.barometricState === undefined;
      const wasPhase9CompletedSave =
        saved.tutorialCompleted &&
        !hasHypsometerObjectivesDone &&
        saved.hypsometerState === undefined;
      const wasPhase10CompletedSave =
        saved.tutorialCompleted &&
        !hasElevationObjectivesDone &&
        saved.elevationState === undefined;
      const wasPhase11CompletedSave =
        saved.tutorialCompleted &&
        hasElevationObjectivesDone &&
        !hasTrialObjectivesDone &&
        saved.trialState === undefined;

      if (wasPhase6CompletedSave) {
        this.tutorialCompleted = false;
        this.currentObjectiveIndex = 7;
      } else if (wasPhase7CompletedSave) {
        this.tutorialCompleted = false;
        this.currentObjectiveIndex = 13;
      } else if (wasPhase8CompletedSave) {
        this.tutorialCompleted = false;
        this.currentObjectiveIndex = 21;
      } else if (wasPhase9CompletedSave) {
        this.tutorialCompleted = false;
        this.currentObjectiveIndex = 27;
      } else if (wasPhase10CompletedSave) {
        this.tutorialCompleted = false;
        this.currentObjectiveIndex = 36;
      } else if (wasPhase11CompletedSave) {
        this.tutorialCompleted = false;
        this.currentObjectiveIndex = 44;
      } else if (
        elevationTampered ||
        (saved.tutorialCompleted && !hasTrialObjectivesDone)
      ) {
        this.tutorialCompleted = false;
        const firstIncompleteIdx = FOOTHILL_TUTORIAL_OBJECTIVES.findIndex(
          (spec) => !this.completedObjectiveIds.has(spec.id),
        );
        this.currentObjectiveIndex =
          firstIncompleteIdx >= 0
            ? firstIncompleteIdx
            : Math.min(44, FOOTHILL_TUTORIAL_OBJECTIVES.length - 1);
      } else {
        this.tutorialCompleted = Boolean(saved.tutorialCompleted);
        this.currentObjectiveIndex = this.tutorialCompleted
          ? FOOTHILL_TUTORIAL_OBJECTIVES.length - 1
          : clamp(
              Math.floor(saved.currentObjectiveIndex),
              0,
              FOOTHILL_TUTORIAL_OBJECTIVES.length - 1,
            );
      }
      this.frozenHearthHoldSeconds = 0;
    } else {
      // Level 2 (High Ridge Hearth) restoration + Phase 13 -> 14 -> 15 -> 16 save migration
      // Silently backfill Level 2 milestone achievements on migrated saves without toast spam
      const unlockL2Silent = (id: AchievementId) => {
        this.progression.achievements.unlock(id, null);
      };
      unlockL2Silent('mountain-explorer');
      if (this.completedObjectiveIds.has('l2-complete-frozen-hearth')) {
        unlockL2Silent('winter-flame');
      }
      if (this.mechanics.advancedPuzzle.isSolved()) {
        unlockL2Silent('gear-architect');
      }
      if (this.mechanics.mountainValidator.isCompleted()) {
        unlockL2Silent('wind-conqueror');
      }
      if (this.barometric.controller.isExperimentCompleted()) {
        unlockL2Silent('steam-pioneer');
      }
      if (this.hypsometer.calibration.isCalibrationConfirmed()) {
        unlockL2Silent('cold-precision');
      }
      if (this.getElevationSnapshot().puzzleSolved) {
        unlockL2Silent('summit-scientist');
      }
      this.progression.achievements.clearPendingNotifications();

      const elevSnapL2 = this.getElevationSnapshot();
      const summitState = this.progression.getSummitTrialState();
      const { level2ValidationInput } = this.buildProgressionInputs();
      const summitChecklist = this.progression.evaluateSummitChecklist(level2ValidationInput);
      const stagePassed = (id: string) =>
        Boolean(summitChecklist.stages.find((s) => s.id === id)?.passed);

      const l2StageGateChecks: Array<[TutorialObjectiveId, boolean]> = [
        ['l2-import-mountain-dataset', elevSnapL2.sourceValidated && elevSnapL2.stageIndex >= 1],
        [
          'l2-calculate-mountain-pressure',
          elevSnapL2.sourceValidated &&
            elevSnapL2.stageIndex >= 3 &&
            elevSnapL2.calculatedPressureKpa !== null,
        ],
        [
          'l2-calculate-mountain-elevation',
          elevSnapL2.sourceValidated &&
            elevSnapL2.stageIndex >= 5 &&
            elevSnapL2.estimatedElevationM !== null,
        ],
        ['l2-submit-mountain-results', elevSnapL2.sourceValidated && elevSnapL2.puzzleSolved],
        [
          'l2-review-comparative-analysis',
          elevSnapL2.puzzleSolved && this.comparison.isComparisonReviewed(),
        ],
        [
          'l2-complete-height-of-mountain',
          elevSnapL2.puzzleSolved && this.comparison.isComparisonReviewed(),
        ],
        ['l2-review-summit-trial-reqs', summitState.requirementsReviewed],
        [
          'l2-verify-mechanical-mastery',
          stagePassed('stage_1_mechanical') && summitState.mechanicalVerified,
        ],
        [
          'l2-verify-environmental-mastery',
          stagePassed('stage_2_environmental') && summitState.environmentalVerified,
        ],
        [
          'l2-verify-scientific-precision',
          stagePassed('stage_3_scientific') && summitState.scientificVerified,
        ],
        [
          'l2-verify-mountain-elevation',
          stagePassed('stage_4_elevation') && summitState.elevationVerified,
        ],
        ['l2-review-l2-resource-efficiency', summitState.efficiencyReviewed],
        ['l2-prepare-final-scientific-report', summitState.reportPrepared],
        [
          'l2-submit-summit-masters-trial',
          summitState.trialSubmitted && this.progression.isLevelCompleted(LEVEL_2_ID),
        ],
        [
          'l2-complete-ember-hypsometer',
          this.progression.isLevelCompleted(LEVEL_2_ID) && this.progression.isGameCompleted(),
        ],
      ];
      let l2ElevationTampered = false;
      for (const [objId, condMet] of l2StageGateChecks) {
        if (this.completedObjectiveIds.has(objId) && !condMet) {
          this.completedObjectiveIds.delete(objId);
          l2ElevationTampered = true;
        }
      }

      const hasPhase14Done = this.completedObjectiveIds.has(
        'l2-complete-against-mountain-wind',
      );
      const hasPhase15Done = this.completedObjectiveIds.has(
        'l2-complete-height-of-mountain',
      );
      const hasPhase16Done = this.completedObjectiveIds.has(
        'l2-complete-ember-hypsometer',
      );
      const wasPhase13CompletedSave =
        Boolean(saved.tutorialCompleted) &&
        this.completedObjectiveIds.has('l2-complete-frozen-hearth') &&
        !hasPhase14Done;
      const wasPhase14CompletedSave =
        Boolean(saved.tutorialCompleted) &&
        hasPhase14Done &&
        !hasPhase15Done;
      const wasPhase15CompletedSave =
        Boolean(saved.tutorialCompleted) &&
        hasPhase15Done &&
        !hasPhase16Done &&
        saved.summitTrialState === undefined;

      if (wasPhase13CompletedSave) {
        this.tutorialCompleted = false;
        this.currentObjectiveIndex = 11; // Resume cleanly at Objective 12 (Approach Advanced Gear Mechanism)
      } else if (wasPhase14CompletedSave) {
        this.tutorialCompleted = false;
        this.currentObjectiveIndex = 26; // Resume cleanly at Objective 27 (Approach High-Altitude Barometric Tubes)
      } else if (wasPhase15CompletedSave) {
        this.tutorialCompleted = false;
        this.currentObjectiveIndex = 50; // Resume cleanly at Objective 51 (Approach the Scientific Workbench)
      } else if (l2ElevationTampered || (Boolean(saved.tutorialCompleted) && !hasPhase16Done)) {
        this.tutorialCompleted = false;
        const firstIncompleteIdx = activeObjectives.findIndex(
          (spec) => !this.completedObjectiveIds.has(spec.id),
        );
        this.currentObjectiveIndex =
          firstIncompleteIdx >= 0 ? firstIncompleteIdx : Math.min(50, activeObjectives.length - 1);
      } else {
        this.tutorialCompleted = Boolean(saved.tutorialCompleted) && hasPhase16Done;
        this.currentObjectiveIndex = this.tutorialCompleted
          ? activeObjectives.length - 1
          : clamp(Math.floor(saved.currentObjectiveIndex), 0, activeObjectives.length - 1);
      }

      const temp = this.resources.thermal.getTemperatureC();
      const effAir = this.resources.airflow.getEffectiveAirflowPct();
      const withinStabilityWindow =
        this.resources.furnace.isActive() &&
        !this.resources.furnace.isOverheating() &&
        temp >= this.airflowConfig.targetHoldTemperatureMinC &&
        temp <= this.airflowConfig.targetHoldTemperatureMaxC &&
        effAir >= this.airflowConfig.optimalAirflowMinPct &&
        effAir <= this.airflowConfig.optimalAirflowMaxPct;

      this.frozenHearthHoldSeconds =
        withinStabilityWindow &&
        saved.frozenHearthHoldSeconds !== undefined &&
        Number.isFinite(saved.frozenHearthHoldSeconds)
          ? clamp(
              saved.frozenHearthHoldSeconds,
              0,
              HIGH_RIDGE_HEARTH_RESOURCES.frozenHearthStabilityHoldSeconds,
            )
          : 0;
    }

    this.targetHoldSeconds = Number.isFinite(saved.targetHoldSeconds)
      ? clamp(saved.targetHoldSeconds, 0, this.config.targetHoldDurationSeconds)
      : 0;
    this.optimalAirflowHoldSeconds =
      saved.airflowState?.optimalAirflowHoldSeconds !== undefined &&
      Number.isFinite(saved.airflowState.optimalAirflowHoldSeconds)
        ? clamp(
            saved.airflowState.optimalAirflowHoldSeconds,
            0,
            this.airflowConfig.optimalAirflowHoldSeconds,
          )
        : 0;
    this.equilibriumHoldSeconds =
      saved.airflowState?.equilibriumHoldSeconds !== undefined &&
      Number.isFinite(saved.airflowState.equilibriumHoldSeconds)
        ? clamp(
            saved.airflowState.equilibriumHoldSeconds,
            0,
            this.airflowConfig.equilibriumHoldSeconds,
          )
        : 0;
    this.automatedAirflowHoldSeconds =
      saved.mechanicalState?.automatedAirflowHoldSeconds !== undefined &&
      Number.isFinite(saved.mechanicalState.automatedAirflowHoldSeconds)
        ? clamp(
            saved.mechanicalState.automatedAirflowHoldSeconds,
            0,
            this.mechanicalConfig.automatedAirflowHoldSeconds,
          )
        : 0;
    this.automatedEquilibriumHoldSeconds =
      saved.mechanicalState?.automatedEquilibriumHoldSeconds !== undefined &&
      Number.isFinite(saved.mechanicalState.automatedEquilibriumHoldSeconds)
        ? clamp(
            saved.mechanicalState.automatedEquilibriumHoldSeconds,
            0,
            this.mechanicalConfig.automatedEquilibriumHoldSeconds,
          )
        : 0;
    this.bellowsOperated = Boolean(
      saved.airflowState?.bellowsOperated ||
        (saved.airflowState?.pumpCount ?? 0) > 0 ||
        (this.activeLevelId === LEVEL_1_ID && this.currentObjectiveIndex > 8) ||
        (this.activeLevelId === LEVEL_2_ID && this.currentObjectiveIndex > 7),
    );
    this.gearPanelInspected = Boolean(
      saved.mechanicalState?.gearPanelInspected ||
        (this.activeLevelId === LEVEL_1_ID && this.currentObjectiveIndex > 14) ||
        (this.activeLevelId === LEVEL_2_ID && this.currentObjectiveIndex > 12),
    );

    this.belowTargetWarned = false;
    this.reachedTargetWarned =
      this.resources.thermal.getTemperatureC() >= this.config.targetTutorialTemperatureC;
    this.activeWarning = null;
    this.warningTimer = 0;
    this.lastWarningCode = null;
    this.warningCooldown = 0;
    this.closedDraftLatched = false;
    this.insufficientAirflowLatched = false;
    this.excessiveAirflowLatched = false;
    this.poorCombustionLatched = false;
    this.optimalAirflowLatched = false;
    this.stableEquilibriumLatched = false;
    this.windGustWarnedLatched = false;
    this.mechanicalFaultLatchedCode = null;
  }
}
