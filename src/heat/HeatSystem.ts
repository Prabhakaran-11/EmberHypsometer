import {
  BAROMETRIC_TUBE_DESCRIPTORS,
  BarometricSystemConfig,
  DEFAULT_BAROMETRIC_CONFIG,
  TubeId,
} from '../barometric/BarometricConfiguration';
import {
  BarometricSimulation,
  ReadOnlyHypsometerCalibrationData,
} from '../barometric/BarometricSimulation';
import {
  DEFAULT_HYPSOMETER_CONFIG,
  HypsometerConfig,
  HypsometerProbeSource,
  ReferenceStandardId,
} from '../hypsometer/HypsometerConfiguration';
import { HypsometerInstrument } from '../hypsometer/HypsometerInstrument';
import {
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
import { ElevationCalculationSnapshot } from '../elevation/ElevationState';
import {
  MechanicalFailureCode,
  MechanicalSimulation,
  ReadOnlyMechanicalTelemetry,
} from '../mechanics/MechanicalSimulation';
import {
  DEFAULT_MECHANICAL_CONFIG,
  MechanicalSystemConfig,
} from '../mechanics/MechanicalConfiguration';
import {
  LEVEL_1_ID,
  LEVEL_2_ID,
  LevelProgressionManager,
  PersistedProgressionState,
  PersistedTrialState,
} from '../progression/LevelProgressionManager';
import {
  AchievementId,
  LevelCompletionResult,
  LevelCompletionSnapshot,
} from '../progression/LevelResult';
import { PersistedPerformanceStats } from '../progression/PerformanceTracker';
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
import { ResourceManager } from './ResourceManager';

export type TutorialObjectiveId =
  | 'approach-charcoal-storage'
  | 'collect-charcoal'
  | 'approach-cinder-hearth'
  | 'load-charcoal'
  | 'ignite-furnace'
  | 'reach-target-temperature'
  | 'maintain-target-temperature'
  | 'approach-bellows-assembly'
  | 'operate-bellows'
  | 'reach-optimal-airflow'
  | 'adjust-draft-vent'
  | 'maintain-optimal-airflow'
  | 'maintain-optimal-hearth-equilibrium'
  | 'approach-gear-mechanism'
  | 'inspect-mechanical-transmission'
  | 'install-valid-gear-configuration'
  | 'establish-transmission-path'
  | 'achieve-output-speed-torque'
  | 'engage-automatic-bellows'
  | 'maintain-automated-airflow'
  | 'maintain-automated-hearth-equilibrium'
  | 'approach-barometric-tubes'
  | 'inspect-barometric-tubes'
  | 'adjust-barometric-valves'
  | 'boil-all-barometric-tubes'
  | 'maintain-stable-boiling'
  | 'record-tube-measurements'
  | 'approach-hypsometer-instrument'
  | 'inspect-hypsometer-instrument'
  | 'calibrate-zero-reference'
  | 'calibrate-upper-reference'
  | 'verify-calibration-standards'
  | 'measure-barometric-tube-a'
  | 'measure-barometric-tube-b'
  | 'measure-barometric-tube-c'
  | 'complete-hypsometer-analysis'
  | 'approach-elevation-workbench'
  | 'inspect-elevation-station'
  | 'import-hypsometer-measurements'
  | 'calculate-mean-boiling-temp'
  | 'convert-temp-to-pressure'
  | 'convert-pressure-to-elevation'
  | 'review-elevation-uncertainty'
  | 'submit-elevation-results'
  | 'review-observation-journal'
  | 'verify-trial-readiness'
  | 'review-resource-efficiency'
  | 'submit-forge-masters-trial'
  | 'receive-performance-evaluation'
  | 'complete-foothill-forge';

export interface TutorialObjectiveSpec {
  readonly id: TutorialObjectiveId;
  readonly order: number;
  readonly title: string;
  readonly hint: string;
}

export const FOOTHILL_TUTORIAL_OBJECTIVES: readonly TutorialObjectiveSpec[] = [
  {
    id: 'approach-charcoal-storage',
    order: 1,
    title: 'Approach the Charcoal Storage',
    hint: 'Walk to the oak Charcoal Storage bunker beside the hearth.',
  },
  {
    id: 'collect-charcoal',
    order: 2,
    title: 'Collect charcoal',
    hint: 'Press E at Charcoal Storage to gather charcoal charges.',
  },
  {
    id: 'approach-cinder-hearth',
    order: 3,
    title: 'Approach the Cinder Hearth',
    hint: 'Step up to the stone Cinder Hearth furnace on the left.',
  },
  {
    id: 'load-charcoal',
    order: 4,
    title: 'Load charcoal into the furnace',
    hint: 'Press E to open Furnace Controls and click Load Charcoal.',
  },
  {
    id: 'ignite-furnace',
    order: 5,
    title: 'Ignite the furnace',
    hint: 'Click Ignite Furnace to start hearth combustion.',
  },
  {
    id: 'reach-target-temperature',
    order: 6,
    title: 'Reach 850°C furnace temperature',
    hint: 'Feed sufficient charcoal until hearth heat reaches 850°C.',
  },
  {
    id: 'maintain-target-temperature',
    order: 7,
    title: 'Maintain 850°C for 10 seconds',
    hint: 'Keep hearth temperature at or above 850°C for 10.0 seconds.',
  },
  {
    id: 'approach-bellows-assembly',
    order: 8,
    title: 'Approach the Bellows Assembly',
    hint: 'Jump onto the Charcoal Storage bunker beneath the overhead bellows.',
  },
  {
    id: 'operate-bellows',
    order: 9,
    title: 'Operate the bellows',
    hint: 'Press E to open Bellows Controls, then Space (or Pump) to pump air.',
  },
  {
    id: 'reach-optimal-airflow',
    order: 10,
    title: 'Increase effective airflow to Optimal (60–80%)',
    hint: 'Pump steadily until effective furnace airflow reaches 60–80%.',
  },
  {
    id: 'adjust-draft-vent',
    order: 11,
    title: 'Adjust the furnace draft vent',
    hint: 'Use the Draft Vent control in Bellows Controls to regulate airflow.',
  },
  {
    id: 'maintain-optimal-airflow',
    order: 12,
    title: 'Maintain 60–80% airflow for 10 seconds',
    hint: 'Pump periodically to hold effective airflow between 60% and 80%.',
  },
  {
    id: 'maintain-optimal-hearth-equilibrium',
    order: 13,
    title: 'Hold 850–950°C with Optimal airflow for 15 seconds',
    hint: 'Keep hearth between 850–950°C while maintaining 60–80% effective airflow.',
  },
  {
    id: 'approach-gear-mechanism',
    order: 14,
    title: 'Approach the Coupled Gear Mechanism',
    hint: 'Walk to the brass Coupled Gear Mechanism on the right forge wall.',
  },
  {
    id: 'inspect-mechanical-transmission',
    order: 15,
    title: 'Inspect the Broken Transmission',
    hint: 'Press E near the Coupled Gear Mechanism to open the Gear Control Panel.',
  },
  {
    id: 'install-valid-gear-configuration',
    order: 16,
    title: 'Install a compatible gear configuration',
    hint: 'Mount a meshing intermediate gear onto the empty countershaft without overlaps or jams.',
  },
  {
    id: 'establish-transmission-path',
    order: 17,
    title: 'Establish a connected CW transmission path',
    hint: 'Bridge Input Shaft (12T) to Output Shaft (36T) with an even number of meshes for CW rotation.',
  },
  {
    id: 'achieve-output-speed-torque',
    order: 18,
    title: 'Achieve valid output speed and torque',
    hint: 'Configure 15–30 RPM CW output and at least 20 simulated torque units (24T idler achieves 20 RPM, 29.2 torque).',
  },
  {
    id: 'engage-automatic-bellows',
    order: 19,
    title: 'Engage automatic bellows operation',
    hint: 'Click Start Drive and Engage Transmission in the Gear Control Panel.',
  },
  {
    id: 'maintain-automated-airflow',
    order: 20,
    title: 'Maintain 60–80% airflow automatically for 15 seconds',
    hint: 'Let gear-driven bellows sustain 60–80% effective airflow continuously for 15.0s.',
  },
  {
    id: 'maintain-automated-hearth-equilibrium',
    order: 21,
    title: 'Hold 850–950°C automatically for 20 seconds',
    hint: 'Keep furnace lit between 850–950°C with gear-driven Optimal airflow for 20.0s.',
  },
  {
    id: 'approach-barometric-tubes',
    order: 22,
    title: 'Approach the Barometric Tubes',
    hint: 'Step up beneath or onto the workbench by the 3 vertical Barometric Tubes.',
  },
  {
    id: 'inspect-barometric-tubes',
    order: 23,
    title: 'Open Barometric Tube Controls',
    hint: 'Press E near the Barometric Tubes to inspect pressure, levels, and heat valves.',
  },
  {
    id: 'adjust-barometric-valves',
    order: 24,
    title: 'Regulate heat control valves',
    hint: 'Adjust tube heat valves (0–100%) to channel Cinder Hearth heat into the columns.',
  },
  {
    id: 'boil-all-barometric-tubes',
    order: 25,
    title: 'Bring all 3 tubes to boiling (97.8°C)',
    hint: 'Keep hearth heated and open valves until all three water columns boil steadily.',
  },
  {
    id: 'maintain-stable-boiling',
    order: 26,
    title: 'Hold stable boiling for 15 seconds',
    hint: 'Sustain pressure-dependent boiling across all 3 tubes for 15.0s without running empty.',
  },
  {
    id: 'record-tube-measurements',
    order: 27,
    title: 'Record boiling readings from all 3 tubes',
    hint: 'Click Record Reading on Tubes A, B, and C while boiling near 97.8°C.',
  },
  {
    id: 'approach-hypsometer-instrument',
    order: 28,
    title: 'Approach the Hypsometer Instrument',
    hint: 'Step to the brass Hypsometer Instrument on the right end of the stone workbench.',
  },
  {
    id: 'inspect-hypsometer-instrument',
    order: 29,
    title: 'Inspect the instrument and identify measurement error',
    hint: 'Press E near the Hypsometer Instrument to inspect its +2.5°C offset and scale drift.',
  },
  {
    id: 'calibrate-zero-reference',
    order: 30,
    title: 'Calibrate the zero-point reference',
    hint: 'Select Ref A (0.0°C), wait 3.0s to settle, dial Zero-Point Offset within ±0.3°C, and verify Ref A.',
  },
  {
    id: 'calibrate-upper-reference',
    order: 31,
    title: 'Calibrate the upper temperature reference',
    hint: 'Select Ref B (100.0°C), wait 3.0s to settle, adjust Scale Factor within ±0.3°C, and verify Ref B.',
  },
  {
    id: 'verify-calibration-standards',
    order: 32,
    title: 'Verify both calibration standards',
    hint: 'Confirm Two-Point Calibration after both Reference A (0°C) and Reference B (100°C) pass within ±0.3°C.',
  },
  {
    id: 'measure-barometric-tube-a',
    order: 33,
    title: 'Obtain a valid measurement from Tube A',
    hint: 'Connect probe to boiling Tube A, wait for 3.0s lag + 5.0s steady boiling, and click Record Measurement.',
  },
  {
    id: 'measure-barometric-tube-b',
    order: 34,
    title: 'Obtain a valid measurement from Tube B',
    hint: 'Connect probe to boiling Tube B, hold 5.0s stable boiling within ±0.3°C, and record Tube B.',
  },
  {
    id: 'measure-barometric-tube-c',
    order: 35,
    title: 'Obtain a valid measurement from Tube C',
    hint: 'Connect probe to boiling Tube C, hold 5.0s stable boiling within ±0.3°C, and record Tube C.',
  },
  {
    id: 'complete-hypsometer-analysis',
    order: 36,
    title: 'Complete the scientific measurement analysis',
    hint: 'Inspect the 3 consistent tube readings, mean boiling temperature, and uncertainty, then click Complete Analysis.',
  },
  {
    id: 'approach-elevation-workbench',
    order: 37,
    title: 'Approach the Elevation Calculation Workbench',
    hint: 'Walk to the Blacksmith Workbench calculation station below the barometric apparatus.',
  },
  {
    id: 'inspect-elevation-station',
    order: 38,
    title: 'Open the Elevation Calculation Station',
    hint: 'Press E at the Blacksmith Workbench (or cycle with Q) to inspect the Elevation Station.',
  },
  {
    id: 'import-hypsometer-measurements',
    order: 39,
    title: 'Import 3 validated boiling measurements',
    hint: 'Click Calculate: Import Readings (Stage A) to transfer Tube A, B, and C measurements.',
  },
  {
    id: 'calculate-mean-boiling-temp',
    order: 40,
    title: 'Calculate the mean boiling temperature',
    hint: 'Run Stage B to compute the mean boiling point and spread from your 3 tube readings.',
  },
  {
    id: 'convert-temp-to-pressure',
    order: 41,
    title: 'Convert temperature to atmospheric pressure',
    hint: 'Run Stage C to apply the Antoine equation and convert boiling temperature into kPa.',
  },
  {
    id: 'convert-pressure-to-elevation',
    order: 42,
    title: 'Convert pressure into estimated elevation',
    hint: 'Run Stage D to compute estimated elevation above sea level using the Standard Atmosphere equation.',
  },
  {
    id: 'review-elevation-uncertainty',
    order: 43,
    title: 'Review elevation measurement uncertainty',
    hint: 'Run Stage E to evaluate the lower and upper plausible elevation bounds.',
  },
  {
    id: 'submit-elevation-results',
    order: 44,
    title: 'Submit verified elevation results',
    hint: 'Complete Stage F by clicking Submit Results to log your survey in the Scientific Observation Journal.',
  },
  {
    id: 'review-observation-journal',
    order: 45,
    title: 'Review the completed scientific observation journal',
    hint: 'Open The Forge Master’s Trial at the Blacksmith Workbench and inspect your logged survey entry.',
  },
  {
    id: 'verify-trial-readiness',
    order: 46,
    title: 'Verify the final scientific experiment and equipment readiness',
    hint: 'Confirm gears, hypsometer calibration, and elevation results all pass the readiness checklist.',
  },
  {
    id: 'review-resource-efficiency',
    order: 47,
    title: 'Review resource consumption and operational efficiency',
    hint: 'Inspect your charcoal, water, active time, and safety efficiency ledger in the Trial panel.',
  },
  {
    id: 'submit-forge-masters-trial',
    order: 48,
    title: 'Submit the Forge Master’s Trial',
    hint: 'Confirm final completion at the Blacksmith Workbench to submit The Forge Master’s Trial.',
  },
  {
    id: 'receive-performance-evaluation',
    order: 49,
    title: 'Receive the final performance evaluation',
    hint: 'Review your 100-point scientific evaluation, star rank, and earned achievements.',
  },
  {
    id: 'complete-foothill-forge',
    order: 50,
    title: 'Complete Foothill Forge and unlock High Ridge Hearth',
    hint: 'Level 1 is conquered — High Ridge Hearth is unlocked in Level Selection.',
  },
];

export type HeatWarningSeverity = 'info' | 'warning' | 'critical' | 'success';

export interface HeatNotification {
  code: string;
  severity: HeatWarningSeverity;
  message: string;
}

export interface HeatSystemSnapshot {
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
  mechanicalFailureTriggered: MechanicalFailureCode | null;
  barometricAllBoilingNow: boolean;
  barometricLowWaterTriggered: boolean;
  barometricEmptyTriggered: boolean;
  barometricExperimentCompleted: boolean;
  hypsometerStabilityReached: boolean;
  hypsometerPuzzleCompleted: boolean;
  elevationInvalidated: boolean;
  elevationPuzzleCompleted: boolean;
  objectiveCompleted: TutorialObjectiveSpec | null;
  tutorialJustCompleted: boolean;
  level1JustCompleted: boolean;
  warning: HeatNotification | null;
}

export class HeatSystem {
  public readonly config: HeatSystemConfig;
  public readonly airflowConfig: AirflowSystemConfig;
  public readonly mechanicalConfig: MechanicalSystemConfig;
  public readonly barometricConfig: BarometricSystemConfig;
  public readonly hypsometerConfig: HypsometerConfig;
  public readonly elevationConfig: ElevationConfig;
  public readonly resources: ResourceManager;
  public readonly mechanics: MechanicalSimulation;
  public readonly barometric: BarometricSimulation;
  public readonly hypsometer: HypsometerInstrument;
  public readonly elevation: ElevationController;
  public readonly progression: LevelProgressionManager;

  private currentObjectiveIndex = 0;
  private completedObjectiveIds: Set<string> = new Set();
  private targetHoldSeconds = 0;
  private optimalAirflowHoldSeconds = 0;
  private equilibriumHoldSeconds = 0;
  private automatedAirflowHoldSeconds = 0;
  private automatedEquilibriumHoldSeconds = 0;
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
    this.hypsometer = new HypsometerInstrument(hypsometerConfig);
    this.elevation = new ElevationController(elevationConfig);
    this.progression = new LevelProgressionManager();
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

    const currentSpec =
      FOOTHILL_TUTORIAL_OBJECTIVES[
        Math.min(this.currentObjectiveIndex, FOOTHILL_TUTORIAL_OBJECTIVES.length - 1)
      ];

    const automationStatus = this.mechanics.bellowsAdapter.evaluate(this.mechanics.transmission);

    return {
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

      objectiveIndex: this.currentObjectiveIndex,
      totalObjectives: FOOTHILL_TUTORIAL_OBJECTIVES.length,
      currentObjectiveId: currentSpec.id,
      currentObjectiveTitle: this.tutorialCompleted
        ? 'Foothill Forge Complete'
        : currentSpec.title,
      currentObjectiveHint: this.tutorialCompleted
        ? 'The Forge Master’s Trial completed! High Ridge Hearth is unlocked in Level Selection.'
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

    return {
      validationInput: {
        prerequisiteObjectiveIds,
        completedObjectiveIds: this.completedObjectiveIds,
        mechanics: mechSnap,
        hypsometer: hypsoSnap,
        elevation: elevSnap,
      },
      performanceContext: {
        remainingCharcoal,
        remainingWaterMl,
        elevationErrorM:
          elevSnap.accuracyAssessment && elevSnap.accuracyAssessment.passed
            ? elevSnap.accuracyAssessment.absoluteErrorM
            : null,
        hintsUsed,
        completedObjectivesCount: this.completedObjectiveIds.size,
        totalObjectivesCount: FOOTHILL_TUTORIAL_OBJECTIVES.length,
      },
      baroSnap,
    };
  }

  public getLevelCompletionSnapshot(): LevelCompletionSnapshot {
    const { validationInput, performanceContext } = this.buildProgressionInputs();
    return this.progression.getSnapshot({
      validationInput,
      performanceContext,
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
    const res = this.barometric.recordMeasurement(tubeId);
    let warning: HeatNotification | null = null;
    if (!res.ok) {
      this.progression.tracker.recordInvalidMeasurementAttempt();
      warning = this.emitWarning('barometric_unstable_reading', 'warning', res.reason, 3.8);
    } else {
      if (this.barometric.controller.isExperimentCompleted()) {
        this.progression.achievements.unlock(
          'steam-scholar',
          this.progression.tracker.getActiveDurationSeconds(),
        );
      }
      if (this.barometric.recorder.areAllValid()) {
        warning = this.emitWarning(
          'barometric_all_recorded',
          'success',
          'All 3 barometric tube boiling measurements recorded cleanly!',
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
    } else {
      this.progression.achievements.unlock(
        'precision-scientist',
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
          'The Miscalibrated Instrument solved — boiling temperature scientifically verified!',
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
    const res = this.elevation.submitResults(
      this.getReadOnlyElevationInputData(),
      experimentName,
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
      warning = this.emitWarning(
        'elevation_recalibration_needed',
        'critical',
        snap.accuracyAssessment?.feedbackText ??
          'Error exceeds 300 m — recalibrate the Hypsometer and repeat.',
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

    const mechEvents = this.mechanics.step(safeDt);
    if (mechEvents.failureTriggered) {
      this.progression.tracker.recordGearFailureEvent();
      this.progression.invalidateTrialReviewsIfIncomplete();
    }
    if (mechEvents.puzzleJustSolved) {
      this.progression.achievements.unlock(
        'mechanical-mind',
        this.progression.tracker.getActiveDurationSeconds(),
      );
    }

    const prevAirEval = this.resources.airflow.getEvaluation();
    const airStep = this.resources.airflow.step(safeDt, mechEvents.automation);
    const airEval = airStep.evaluation;

    const furnaceEvents = this.resources.furnace.step(safeDt, {
      combustionEfficiency: airEval.combustionEfficiency,
      fuelConsumptionMultiplier: airEval.fuelConsumptionMultiplier,
      flueCoolingMultiplier: airEval.flueCoolingMultiplier,
    });
    if (furnaceEvents.fuelConsumed > 0) {
      this.progression.tracker.recordCharcoalConsumed(furnaceEvents.fuelConsumed);
    }
    if (furnaceEvents.enteredOverheating) {
      this.progression.tracker.recordOverheatEvent();
    }

    const temp = this.resources.thermal.getTemperatureC();
    const isLit = this.resources.furnace.isActive();
    const effAir = airEval.effectiveAirflowPct;
    const draftPct = this.resources.airflow.getDraftOpeningPct();
    let warning: HeatNotification | null = null;

    const enteredExcessiveAirflow =
      prevAirEval.band !== 'excessive' && airEval.band === 'excessive';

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
      }
    }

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

    // Phase 7 Optimal Airflow & Equilibrium Hold Timers (strict consecutive reset rules)
    const inOptimalAirflow =
      effAir >= this.airflowConfig.optimalAirflowMinPct &&
      effAir <= this.airflowConfig.optimalAirflowMaxPct;
    const inEquilibriumTemp =
      temp >= this.airflowConfig.targetHoldTemperatureMinC &&
      temp <= this.airflowConfig.targetHoldTemperatureMaxC;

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
        // Strict consecutive timer reset when leaving 60-80%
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
        // Strict consecutive timer reset when temperature or airflow leaves window
        this.equilibriumHoldSeconds = 0;
      }
    }

    // Phase 8 Mechanical Puzzle solved banner & Automated Airflow / Equilibrium Timers
    if (mechEvents.puzzleJustSolved) {
      warning =
        warning ??
        this.emitWarning(
          'mech_puzzle_solved',
          'success',
          'Broken Transmission restored — coupled gear train verified under continuous drive!',
          4.6,
        );
    }

    if (mechEvents.failureTriggered && !warning) {
      warning = this.maybeEmitMechanicalWarning();
    }

    const gearCoupled = mechEvents.automation.gearCoupled;
    if (this.currentObjectiveIndex === 19 && !this.tutorialCompleted) {
      if (gearCoupled && inOptimalAirflow) {
        this.automatedAirflowHoldSeconds = Math.min(
          this.mechanicalConfig.automatedAirflowHoldSeconds,
          this.automatedAirflowHoldSeconds + safeDt,
        );
      } else {
        this.automatedAirflowHoldSeconds = 0;
      }
    }

    if (this.currentObjectiveIndex === 20 && !this.tutorialCompleted) {
      if (gearCoupled && inOptimalAirflow && inEquilibriumTemp && isLit) {
        this.automatedEquilibriumHoldSeconds = Math.min(
          this.mechanicalConfig.automatedEquilibriumHoldSeconds,
          this.automatedEquilibriumHoldSeconds + safeDt,
        );
      } else {
        this.automatedEquilibriumHoldSeconds = 0;
      }
    }

    const barometricEvents = this.barometric.step(safeDt, {
      furnaceTempC: temp,
      furnaceAmbientC: this.config.ambientTemperatureC,
      isLit,
      thermalEfficiency: this.resources.thermal.getThermalEfficiency(),
    });
    if (barometricEvents.totalEvaporatedStepMl > 0) {
      this.progression.tracker.recordWaterConsumed(barometricEvents.totalEvaporatedStepMl);
    }
    if (barometricEvents.experimentJustCompleted) {
      this.progression.achievements.unlock(
        'steam-scholar',
        this.progression.tracker.getActiveDurationSeconds(),
      );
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
        'Boiling Point Experiment verified across all 3 Barometric Tubes!',
        4.8,
      );
    } else if (barometricEvents.allThreeBoilingNow && !warning) {
      const bp = this.barometric.getBoilingPointC();
      warning = this.emitWarning(
        'barometric_all_boiling',
        'success',
        `All 3 tubes boiling at ${bp.toFixed(1)}°C — hold stability for ${this.barometricConfig.stableBoilingHoldSeconds}s.`,
        4.2,
      );
    }

    const hypsometerEvents = this.hypsometer.step(safeDt, this.barometric.getSnapshot());
    if (hypsometerEvents.tubeStabilityJustReached && !warning) {
      warning = this.emitWarning(
        'hypsometer_tube_stable',
        'success',
        '5.0s steady boiling reached — ready to record calibrated measurement.',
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
    return {
      fuelDepletedNow: furnaceEvents.fuelDepletedNow,
      enteredOverheating: furnaceEvents.enteredOverheating,
      enteredExcessiveAirflow,
      enteredExpanding: airStep.enteredExpanding,
      automatedPulseTriggered: airStep.automatedPulseTriggered,
      mechanicalPuzzleSolved: mechEvents.puzzleJustSolved,
      mechanicalFailureTriggered: mechEvents.failureTriggered,
      barometricAllBoilingNow: barometricEvents.allThreeBoilingNow,
      barometricLowWaterTriggered: barometricEvents.enteredLowWaterTubes.length > 0,
      barometricEmptyTriggered: barometricEvents.becameEmptyTubes.length > 0,
      barometricExperimentCompleted: barometricEvents.experimentJustCompleted,
      hypsometerStabilityReached: hypsometerEvents.tubeStabilityJustReached,
      hypsometerPuzzleCompleted:
        objResult.objectiveCompleted?.id === 'complete-hypsometer-analysis',
      elevationInvalidated,
      elevationPuzzleCompleted:
        objResult.objectiveCompleted?.id === 'submit-elevation-results',
      objectiveCompleted: objResult.objectiveCompleted,
      tutorialJustCompleted: objResult.tutorialJustCompleted,
      level1JustCompleted: objResult.objectiveCompleted?.id === 'complete-foothill-forge',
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

    let lastCompleted: TutorialObjectiveSpec | null = null;
    let guard = 0;

    while (!this.tutorialCompleted && guard < FOOTHILL_TUTORIAL_OBJECTIVES.length) {
      guard++;
      const current = FOOTHILL_TUTORIAL_OBJECTIVES[this.currentObjectiveIndex];
      if (!current) break;

      if (!this.isObjectiveConditionMet(current.id, nearbyStationIds)) {
        break;
      }

      this.completedObjectiveIds.add(current.id);
      lastCompleted = current;

      if (this.currentObjectiveIndex < FOOTHILL_TUTORIAL_OBJECTIVES.length - 1) {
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

    switch (id) {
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
    this.currentObjectiveIndex = 0;
    this.completedObjectiveIds.clear();
    this.targetHoldSeconds = 0;
    this.optimalAirflowHoldSeconds = 0;
    this.equilibriumHoldSeconds = 0;
    this.automatedAirflowHoldSeconds = 0;
    this.automatedEquilibriumHoldSeconds = 0;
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
    };
    barometricState?: {
      atmosphericPressureKpa: number;
      reservoirMl: number;
      totalEvaporatedMl?: number;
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
    };
    elevationState?: PersistedElevationState;
    performanceState?: PersistedPerformanceStats;
    trialState?: PersistedTrialState;
    progressionState?: PersistedProgressionState;
    completedLevelIdsFromRoot?: readonly string[];
  }): void {
    this.resources.restore(saved);
    if (saved.mechanicalState) {
      this.mechanics.restore({
        assignments: saved.mechanicalState.assignments,
        driveRunning: saved.mechanicalState.driveRunning,
        transmissionEngaged: saved.mechanicalState.transmissionEngaged,
        holdSeconds: saved.mechanicalState.puzzleHoldSeconds,
        puzzleSolved: saved.mechanicalState.puzzleSolved,
        hintLevel: saved.mechanicalState.hintLevel,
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
      this.hypsometer.restore(saved.hypsometerState, this.barometric.getSnapshot());
    } else {
      this.hypsometer.reset();
    }
    this.elevation.restore(saved.elevationState, this.getReadOnlyElevationInputData());

    this.completedObjectiveIds = new Set(
      saved.completedObjectiveIds.filter((id) =>
        FOOTHILL_TUTORIAL_OBJECTIVES.some((spec) => spec.id === id),
      ),
    );

    // Restore performance counters or mark historical stats unavailable for pre-v0.12.0 saves
    if (saved.performanceState) {
      this.progression.tracker.restore(saved.performanceState);
    } else if (this.completedObjectiveIds.size > 0 || saved.tutorialCompleted) {
      this.progression.tracker.markMigratedFromLegacySave(
        saved.barometricState?.totalEvaporatedMl ?? null,
      );
    } else {
      this.progression.tracker.reset();
    }

    // Restore progression, trials, and achievements cleanly
    this.progression.restore({
      trial: saved.trialState,
      progression: saved.progressionState,
      completedLevelIdsFromRoot: saved.completedLevelIdsFromRoot,
    });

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
        this.currentObjectiveIndex > 8,
    );
    this.gearPanelInspected = Boolean(
      saved.mechanicalState?.gearPanelInspected || this.currentObjectiveIndex > 14,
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
    this.mechanicalFaultLatchedCode = null;
  }
}
