import {
  PersistedPlayerAnalyticsState,
  PlayerAnalyticsCoordinator,
} from '../analytics/PlayerAnalyticsCoordinator';
import { DEFAULT_AIRFLOW_CONFIG } from '../heat/AirflowConfiguration';
import { BellowsCyclePhase, isValidBellowsCyclePhase } from '../heat/AirflowState';
import { FurnaceOperatingState, isValidFurnaceOperatingState } from '../heat/FurnaceState';
import { DEFAULT_HEAT_CONFIG } from '../heat/HeatConfiguration';
import {
  BAROMETRIC_TUBE_DESCRIPTORS,
  DEFAULT_BAROMETRIC_CONFIG,
  isValidTubeId,
  TubeId,
} from '../barometric/BarometricConfiguration';
import {
  DEFAULT_HYPSOMETER_CONFIG,
  HYPSOMETER_PUZZLE_HINTS,
  HypsometerProbeSource,
  isValidHypsometerProbeSource,
} from '../hypsometer/HypsometerConfiguration';
import { PersistedColdSensorDriftState } from '../hypsometer/ColdSensorDriftModel';
import { RecordedHypsometerMeasurement } from '../hypsometer/HypsometerState';
import {
  BROKEN_TRANSMISSION_SLOTS,
  DEFAULT_MECHANICAL_CONFIG,
  FROZEN_TRANSMISSION_CONFIG,
  FROZEN_TRANSMISSION_GEARS,
  FROZEN_TRANSMISSION_SLOTS,
  INITIAL_LUBRICANT_CHARGES,
  INITIAL_PUZZLE_GEARS,
} from '../mechanics/MechanicalConfiguration';
import {
  DEFAULT_ELEVATION_CONFIG,
  ELEVATION_PUZZLE_HINTS,
} from '../elevation/ElevationConfiguration';
import {
  ElevationAccuracyCategory,
  ElevationCalculationStage,
  ImportedTubeReading,
  ScientificJournalEntry,
} from '../elevation/ElevationState';
import { LevelScientificSummaryRecord } from '../elevation/ComparativeExperimentAnalyzer';
import { getScientificProfileForLevel } from '../elevation/LevelScientificConfiguration';
import { PersistedComparisonState } from '../elevation/ScientificComparisonController';
import {
  AchievementManager,
  PersistedAchievementEntry,
} from '../progression/AchievementManager';
import { isValidAchievementId } from '../progression/AchievementRegistry';
import { PersistedEnvironmentState, isValidWindDirection } from '../environment/EnvironmentState';
import { HIGH_RIDGE_ENVIRONMENT_PROFILE } from '../environment/EnvironmentConfiguration';
import { getObjectivesForLevel } from '../levels/LevelObjectiveRegistry';
import { getLevelResourceProfile } from '../levels/LevelResourceConfiguration';
import { PersistedGameCompletionState } from '../progression/GameCompletionController';
import { PersistedSummitTrialState } from '../progression/Level2CompletionController';
import {
  LEVEL_1_ID,
  LEVEL_2_ID,
  PersistedProgressionState,
  PersistedTrialState,
} from '../progression/LevelProgressionManager';
import {
  LevelBestResult,
  LevelCompletionResult,
  OverallMasteryTitle,
} from '../progression/LevelResult';
import { PersistedPerformanceStats } from '../progression/PerformanceTracker';
import { evaluateStarRatingForLevel } from '../progression/StarRatingSystem';
import {
  GAME_VERSION,
  SAVE_SCHEMA_VERSION,
  SETTINGS_SCHEMA_VERSION,
  STORAGE_KEYS,
} from './constants';
import { clamp } from './math';

export type ParticleDensity = 'low' | 'medium' | 'high';
export type PlayerFacing = 'left' | 'right';

export interface SavedPlayerState {
  x: number;
  y: number;
  facing: PlayerFacing;
}

export interface SavedAirflowState {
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
}

export interface SavedMechanicalState {
  assignments: Record<string, string | null>;
  driveRunning: boolean;
  transmissionEngaged: boolean;
  puzzleHoldSeconds: number;
  puzzleSolved: boolean;
  hintLevel?: number;
  gearPanelInspected?: boolean;
  automatedAirflowHoldSeconds?: number;
  automatedEquilibriumHoldSeconds?: number;
  // Phase 14 Level 2 stress, condition, maintenance & mountain stability fields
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
}

export interface SavedBarometricTubeState {
  id: TubeId;
  waterMl: number;
  temperatureC: number;
  valvePct: number;
  recordedTempC: number | null;
  recordedAtSeconds: number | null;
}

export interface SavedBarometricState {
  atmosphericPressureKpa: number;
  reservoirMl: number;
  totalEvaporatedMl?: number;
  totalRefillsPerformed?: number;
  selectedTubeId: TubeId;
  stableBoilingHoldSeconds: number;
  panelInspected: boolean;
  experimentCompleted: boolean;
  anyValveAdjusted?: boolean;
  tubes: SavedBarometricTubeState[];
}

export interface SavedHypsometerState {
  activeSource: HypsometerProbeSource;
  estimatedOffsetC: number;
  estimatedScaleFactor: number;
  refAVerified: boolean;
  refBVerified: boolean;
  calibrationConfirmed: boolean;
  panelInspected: boolean;
  analysisCompleted: boolean;
  hintLevel: number;
  recordedMeasurements: RecordedHypsometerMeasurement[];
  coldDrift?: PersistedColdSensorDriftState;
}

export interface SavedElevationState {
  stage: ElevationCalculationStage;
  panelInspected: boolean;
  puzzleSolved: boolean;
  hintLevel: number;
  sourceSignature: string | null;
  importedMeasurements: readonly ImportedTubeReading[];
  uncertaintyC: number | null;
  stdDevC: number | null;
  journalEntries: readonly ScientificJournalEntry[];
}

export interface SavedHeatState {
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
  airflowState?: SavedAirflowState;
  mechanicalState?: SavedMechanicalState;
  barometricState?: SavedBarometricState;
  hypsometerState?: SavedHypsometerState;
  elevationState?: SavedElevationState;
  comparisonState?: PersistedComparisonState;
  performanceState?: PersistedPerformanceStats;
  trialState?: PersistedTrialState;
  summitTrialState?: PersistedSummitTrialState;
}

export interface SavedLevelStateEntry {
  playerState?: SavedPlayerState;
  heatState?: SavedHeatState;
}

export interface GameSettings {
  schemaVersion: number;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  particleDensity: ParticleDensity;
  reducedMotion: boolean;
}

export interface SaveData {
  schemaVersion: number;
  gameVersion: string;
  currentLevelId: string;
  completedLevelIds: string[];
  playerState?: SavedPlayerState;
  heatState?: SavedHeatState;
  levelStates?: Record<string, SavedLevelStateEntry>;
  progressionState?: PersistedProgressionState;
  updatedAt: string;
}

export type SaveInspectionStatus = 'empty' | 'valid' | 'corrupted';

export interface SaveInspectionResult {
  status: SaveInspectionStatus;
  saveData: SaveData | null;
}

function prefersReducedMotionDefault(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function createDefaultSettings(): GameSettings {
  return {
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    masterVolume: 0.75,
    musicVolume: 0.6,
    sfxVolume: 0.7,
    muted: false,
    particleDensity: 'high',
    reducedMotion: prefersReducedMotionDefault(),
  };
}

export const DEFAULT_SETTINGS: GameSettings = {
  schemaVersion: SETTINGS_SCHEMA_VERSION,
  masterVolume: 0.75,
  musicVolume: 0.6,
  sfxVolume: 0.7,
  muted: false,
  particleDensity: 'high',
  reducedMotion: false,
};

function isStorageAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function isValidDensity(value: unknown): value is ParticleDensity {
  return value === 'low' || value === 'medium' || value === 'high';
}

function parseSavedPlayerState(raw: unknown): { valid: boolean; value?: SavedPlayerState } {
  if (raw === undefined) {
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
  const candidate = raw as Partial<SavedPlayerState>;
  if (
    typeof candidate.x !== 'number' ||
    !Number.isFinite(candidate.x) ||
    typeof candidate.y !== 'number' ||
    !Number.isFinite(candidate.y) ||
    (candidate.facing !== 'left' && candidate.facing !== 'right')
  ) {
    return { valid: false };
  }
  return {
    valid: true,
    value: {
      x: candidate.x,
      y: candidate.y,
      facing: candidate.facing,
    },
  };
}

function parseSavedAirflowState(raw: unknown): { valid: boolean; value?: SavedAirflowState } {
  if (raw === undefined) {
    // Phase 6 saves without airflowState remain valid and fall back to Phase 7 defaults
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
  const c = raw as Partial<SavedAirflowState>;
  if (
    typeof c.generatedAirflowPct !== 'number' ||
    !Number.isFinite(c.generatedAirflowPct) ||
    typeof c.draftOpeningPct !== 'number' ||
    !Number.isFinite(c.draftOpeningPct) ||
    typeof c.normalizedPressure !== 'number' ||
    !Number.isFinite(c.normalizedPressure) ||
    !isValidBellowsCyclePhase(c.bellowsPhase) ||
    typeof c.pumpCooldownRemaining !== 'number' ||
    !Number.isFinite(c.pumpCooldownRemaining) ||
    typeof c.pumpCount !== 'number' ||
    !Number.isFinite(c.pumpCount)
  ) {
    return { valid: false };
  }

  return {
    valid: true,
    value: {
      generatedAirflowPct: clamp(c.generatedAirflowPct, 0, DEFAULT_AIRFLOW_CONFIG.maxAirflowPct),
      draftOpeningPct: Math.round(clamp(c.draftOpeningPct, 0, 100)),
      normalizedPressure: clamp(c.normalizedPressure, 0, 1),
      bellowsPhase: c.bellowsPhase,
      pumpCooldownRemaining: clamp(
        c.pumpCooldownRemaining,
        0,
        DEFAULT_AIRFLOW_CONFIG.pumpCooldownSeconds,
      ),
      pumpCount: Math.max(0, Math.floor(c.pumpCount)),
      draftAdjusted: typeof c.draftAdjusted === 'boolean' ? c.draftAdjusted : false,
      optimalAirflowHoldSeconds:
        typeof c.optimalAirflowHoldSeconds === 'number' && Number.isFinite(c.optimalAirflowHoldSeconds)
          ? clamp(c.optimalAirflowHoldSeconds, 0, DEFAULT_AIRFLOW_CONFIG.optimalAirflowHoldSeconds)
          : 0,
      equilibriumHoldSeconds:
        typeof c.equilibriumHoldSeconds === 'number' && Number.isFinite(c.equilibriumHoldSeconds)
          ? clamp(c.equilibriumHoldSeconds, 0, DEFAULT_AIRFLOW_CONFIG.equilibriumHoldSeconds)
          : 0,
      bellowsOperated: typeof c.bellowsOperated === 'boolean' ? c.bellowsOperated : false,
    },
  };
}

function parseSavedMechanicalState(
  raw: unknown,
  levelId: string = LEVEL_1_ID,
  schemaVersion: number = SAVE_SCHEMA_VERSION,
): { valid: boolean; value?: SavedMechanicalState } {
  if (raw === undefined) {
    // Phase 2–7 & Phase 13 saves without mechanicalState remain valid
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
  const c = raw as Partial<SavedMechanicalState>;
  if (
    !c.assignments ||
    typeof c.assignments !== 'object' ||
    typeof c.driveRunning !== 'boolean' ||
    typeof c.transmissionEngaged !== 'boolean' ||
    typeof c.puzzleHoldSeconds !== 'number' ||
    !Number.isFinite(c.puzzleHoldSeconds) ||
    typeof c.puzzleSolved !== 'boolean'
  ) {
    return { valid: false };
  }

  const isL2 = levelId === LEVEL_2_ID;
  const legacySlotIds = new Set(BROKEN_TRANSMISSION_SLOTS.map((s) => s.id));
  if (
    isL2 &&
    schemaVersion === 1 &&
    Object.keys(c.assignments).some((slotId) => legacySlotIds.has(slotId))
  ) {
    // Migrate Phase 13 (v0.13.0) Level 2 saves cleanly onto the Phase 14 compound gear layout
    return { valid: true, value: undefined };
  }

  const mechCfg = isL2 ? FROZEN_TRANSMISSION_CONFIG : DEFAULT_MECHANICAL_CONFIG;
  const slotSource = isL2 ? FROZEN_TRANSMISSION_SLOTS : BROKEN_TRANSMISSION_SLOTS;
  const gearSource = isL2 ? FROZEN_TRANSMISSION_GEARS : INITIAL_PUZZLE_GEARS;
  const validSlotIds = new Set(slotSource.map((s) => s.id));
  const validGearIds = new Set(gearSource.map((g) => g.id));
  const usedGearIds = new Set<string>();
  const cleanAssignments: Record<string, string | null> = {};

  for (const [slotId, gearId] of Object.entries(c.assignments)) {
    if (!validSlotIds.has(slotId)) {
      return { valid: false };
    }
    if (gearId !== null) {
      if (
        typeof gearId !== 'string' ||
        !validGearIds.has(gearId) ||
        usedGearIds.has(gearId)
      ) {
        return { valid: false };
      }
      usedGearIds.add(gearId);
    }
    cleanAssignments[slotId] = gearId;
  }

  for (const slotId of validSlotIds) {
    if (!(slotId in cleanAssignments)) {
      cleanAssignments[slotId] = null;
    }
  }

  const cleanLubricantRemaining =
    typeof c.lubricantRemaining === 'number' && Number.isFinite(c.lubricantRemaining)
      ? Math.round(clamp(c.lubricantRemaining, 0, INITIAL_LUBRICANT_CHARGES))
      : INITIAL_LUBRICANT_CHARGES;
  const cleanApplicationsUsed =
    typeof c.applicationsUsed === 'number' && Number.isFinite(c.applicationsUsed)
      ? Math.round(
          clamp(
            c.applicationsUsed,
            0,
            INITIAL_LUBRICANT_CHARGES - cleanLubricantRemaining,
          ),
        )
      : INITIAL_LUBRICANT_CHARGES - cleanLubricantRemaining;

  return {
    valid: true,
    value: {
      assignments: cleanAssignments,
      driveRunning: c.driveRunning,
      transmissionEngaged: c.transmissionEngaged,
      puzzleHoldSeconds: clamp(
        c.puzzleHoldSeconds,
        0,
        mechCfg.puzzleHoldDurationSeconds,
      ),
      puzzleSolved: c.puzzleSolved,
      hintLevel:
        typeof c.hintLevel === 'number' && Number.isFinite(c.hintLevel)
          ? clamp(Math.floor(c.hintLevel), 0, 4)
          : 0,
      gearPanelInspected:
        typeof c.gearPanelInspected === 'boolean' ? c.gearPanelInspected : false,
      automatedAirflowHoldSeconds:
        typeof c.automatedAirflowHoldSeconds === 'number' &&
        Number.isFinite(c.automatedAirflowHoldSeconds)
          ? clamp(
              c.automatedAirflowHoldSeconds,
              0,
              mechCfg.automatedAirflowHoldSeconds,
            )
          : 0,
      automatedEquilibriumHoldSeconds:
        typeof c.automatedEquilibriumHoldSeconds === 'number' &&
        Number.isFinite(c.automatedEquilibriumHoldSeconds)
          ? clamp(
              c.automatedEquilibriumHoldSeconds,
              0,
              mechCfg.automatedEquilibriumHoldSeconds,
            )
          : 0,
      stressPct:
        typeof c.stressPct === 'number' && Number.isFinite(c.stressPct)
          ? clamp(c.stressPct, 0, 100)
          : 0,
      coldWarmupProgress:
        typeof c.coldWarmupProgress === 'number' && Number.isFinite(c.coldWarmupProgress)
          ? clamp(c.coldWarmupProgress, 0, 1)
          : 0,
      peakStressPct:
        typeof c.peakStressPct === 'number' && Number.isFinite(c.peakStressPct)
          ? clamp(c.peakStressPct, 0, 100)
          : 0,
      recoverableJamActive:
        typeof c.recoverableJamActive === 'boolean' ? c.recoverableJamActive : false,
      jamCause: typeof c.jamCause === 'string' ? c.jamCause.slice(0, 180) : null,
      criticalHoldSeconds:
        typeof c.criticalHoldSeconds === 'number' && Number.isFinite(c.criticalHoldSeconds)
          ? clamp(c.criticalHoldSeconds, 0, 30)
          : 0,
      lubricantRemaining: cleanLubricantRemaining,
      applicationsUsed: cleanApplicationsUsed,
      lubricationQualityPct:
        typeof c.lubricationQualityPct === 'number' && Number.isFinite(c.lubricationQualityPct)
          ? clamp(c.lubricationQualityPct, 0, 100)
          : 50,
      conditionInspected:
        typeof c.conditionInspected === 'boolean' ? c.conditionInspected : false,
      jamsClearedCount:
        typeof c.jamsClearedCount === 'number' && Number.isFinite(c.jamsClearedCount)
          ? Math.max(0, Math.floor(c.jamsClearedCount))
          : 0,
      mountainWindHoldSeconds:
        typeof c.mountainWindHoldSeconds === 'number' && Number.isFinite(c.mountainWindHoldSeconds)
          ? clamp(c.mountainWindHoldSeconds, 0, mechCfg.automatedEquilibriumHoldSeconds)
          : 0,
      mountainWindChallengeCompleted:
        typeof c.mountainWindChallengeCompleted === 'boolean'
          ? c.mountainWindChallengeCompleted
          : false,
    },
  };
}

function parseSavedEnvironmentState(
  raw: unknown,
): { valid: boolean; value?: PersistedEnvironmentState } {
  if (raw === undefined) {
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
  const c = raw as Partial<PersistedEnvironmentState>;
  if (
    typeof c.seedState !== 'number' ||
    !Number.isFinite(c.seedState) ||
    typeof c.simulationElapsedSeconds !== 'number' ||
    !Number.isFinite(c.simulationElapsedSeconds) ||
    typeof c.windSpeedMps !== 'number' ||
    !Number.isFinite(c.windSpeedMps) ||
    typeof c.targetWindSpeedMps !== 'number' ||
    !Number.isFinite(c.targetWindSpeedMps) ||
    !isValidWindDirection(c.windDirection) ||
    typeof c.gustActive !== 'boolean' ||
    typeof c.gustRemainingSeconds !== 'number' ||
    !Number.isFinite(c.gustRemainingSeconds) ||
    typeof c.gustDurationSeconds !== 'number' ||
    !Number.isFinite(c.gustDurationSeconds) ||
    typeof c.timeUntilNextGustSeconds !== 'number' ||
    !Number.isFinite(c.timeUntilNextGustSeconds) ||
    typeof c.gustBonusMps !== 'number' ||
    !Number.isFinite(c.gustBonusMps) ||
    typeof c.snowfallIntensity !== 'number' ||
    !Number.isFinite(c.snowfallIntensity) ||
    typeof c.windShieldPositionPct !== 'number' ||
    !Number.isFinite(c.windShieldPositionPct) ||
    typeof c.windShieldAdjusted !== 'boolean' ||
    typeof c.weatherStationInspected !== 'boolean' ||
    typeof c.windShieldInspected !== 'boolean'
  ) {
    return { valid: false };
  }

  return {
    valid: true,
    value: {
      seedState: Math.floor(c.seedState) >>> 0,
      simulationElapsedSeconds: Math.max(0, c.simulationElapsedSeconds),
      windSpeedMps: clamp(
        c.windSpeedMps,
        0,
        HIGH_RIDGE_ENVIRONMENT_PROFILE.maxBaseWindSpeedMps +
          HIGH_RIDGE_ENVIRONMENT_PROFILE.gustMaxBonusMps +
          2,
      ),
      targetWindSpeedMps: clamp(
        c.targetWindSpeedMps,
        0,
        HIGH_RIDGE_ENVIRONMENT_PROFILE.maxBaseWindSpeedMps +
          HIGH_RIDGE_ENVIRONMENT_PROFILE.gustMaxBonusMps +
          2,
      ),
      windDirection: c.windDirection,
      gustActive: c.gustActive,
      gustRemainingSeconds: Math.max(0, c.gustRemainingSeconds),
      gustDurationSeconds: Math.max(0, c.gustDurationSeconds),
      timeUntilNextGustSeconds: Math.max(0, c.timeUntilNextGustSeconds),
      gustBonusMps: Math.max(0, c.gustBonusMps),
      snowfallIntensity: clamp(c.snowfallIntensity, 0, 1),
      windShieldPositionPct: Math.round(clamp(c.windShieldPositionPct, 0, 100)),
      windShieldAdjusted: c.windShieldAdjusted,
      weatherStationInspected: c.weatherStationInspected,
      windShieldInspected: c.windShieldInspected,
    },
  };
}

function parseSavedBarometricState(
  raw: unknown,
  levelId: string = LEVEL_1_ID,
): { valid: boolean; value?: SavedBarometricState } {
  if (raw === undefined) {
    // Phase 2–8 saves without barometricState remain valid
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
  const barometricCfg = getScientificProfileForLevel(levelId).barometricConfig;
  const c = raw as Partial<SavedBarometricState>;
  if (
    typeof c.atmosphericPressureKpa !== 'number' ||
    !Number.isFinite(c.atmosphericPressureKpa) ||
    typeof c.reservoirMl !== 'number' ||
    !Number.isFinite(c.reservoirMl) ||
    !isValidTubeId(c.selectedTubeId) ||
    typeof c.stableBoilingHoldSeconds !== 'number' ||
    !Number.isFinite(c.stableBoilingHoldSeconds) ||
    typeof c.panelInspected !== 'boolean' ||
    typeof c.experimentCompleted !== 'boolean' ||
    !Array.isArray(c.tubes) ||
    c.tubes.length !== BAROMETRIC_TUBE_DESCRIPTORS.length
  ) {
    return { valid: false };
  }

  const seenIds = new Set<TubeId>();
  const cleanTubes: SavedBarometricTubeState[] = [];
  let sumTubeWater = 0;

  for (const item of c.tubes) {
    if (!item || typeof item !== 'object') {
      return { valid: false };
    }
    const t = item as Partial<SavedBarometricTubeState>;
    if (
      !isValidTubeId(t.id) ||
      seenIds.has(t.id) ||
      typeof t.waterMl !== 'number' ||
      !Number.isFinite(t.waterMl) ||
      typeof t.temperatureC !== 'number' ||
      !Number.isFinite(t.temperatureC) ||
      typeof t.valvePct !== 'number' ||
      !Number.isFinite(t.valvePct) ||
      t.waterMl < -0.5 ||
      t.waterMl > barometricCfg.maxTubeCapacityMl + 0.5
    ) {
      return { valid: false };
    }

    if (
      t.recordedTempC !== null &&
      t.recordedTempC !== undefined &&
      (typeof t.recordedTempC !== 'number' || !Number.isFinite(t.recordedTempC))
    ) {
      return { valid: false };
    }
    if (
      t.recordedAtSeconds !== null &&
      t.recordedAtSeconds !== undefined &&
      (typeof t.recordedAtSeconds !== 'number' || !Number.isFinite(t.recordedAtSeconds))
    ) {
      return { valid: false };
    }

    seenIds.add(t.id);
    const cleanWater = clamp(t.waterMl, 0, barometricCfg.maxTubeCapacityMl);
    sumTubeWater += cleanWater;
    cleanTubes.push({
      id: t.id,
      waterMl: cleanWater,
      temperatureC: clamp(t.temperatureC, barometricCfg.ambientWaterTempC, 125),
      valvePct: Math.round(clamp(t.valvePct, 0, 100)),
      recordedTempC:
        typeof t.recordedTempC === 'number' ? clamp(t.recordedTempC, 0, 125) : null,
      recordedAtSeconds:
        typeof t.recordedAtSeconds === 'number' ? Math.max(0, t.recordedAtSeconds) : null,
    });
  }

  const maxSystemWater =
    barometricCfg.initialReservoirMl +
    BAROMETRIC_TUBE_DESCRIPTORS.length * barometricCfg.initialTubeWaterMl;

  if (
    c.reservoirMl < -0.5 ||
    c.reservoirMl > barometricCfg.initialReservoirMl + 0.5 ||
    c.reservoirMl + sumTubeWater > maxSystemWater + 1
  ) {
    return { valid: false };
  }

  const cleanReservoir = clamp(c.reservoirMl, 0, barometricCfg.initialReservoirMl);

  return {
    valid: true,
    value: {
      atmosphericPressureKpa: clamp(
        c.atmosphericPressureKpa,
        barometricCfg.minPressureKpa,
        barometricCfg.maxPressureKpa,
      ),
      reservoirMl: cleanReservoir,
      totalEvaporatedMl:
        typeof c.totalEvaporatedMl === 'number' && Number.isFinite(c.totalEvaporatedMl)
          ? clamp(c.totalEvaporatedMl, 0, maxSystemWater)
          : Math.max(0, maxSystemWater - cleanReservoir - sumTubeWater),
      totalRefillsPerformed:
        typeof c.totalRefillsPerformed === 'number' && Number.isFinite(c.totalRefillsPerformed)
          ? Math.max(0, Math.floor(c.totalRefillsPerformed))
          : 0,
      selectedTubeId: c.selectedTubeId,
      stableBoilingHoldSeconds: clamp(
        c.stableBoilingHoldSeconds,
        0,
        barometricCfg.stableBoilingHoldSeconds,
      ),
      panelInspected: c.panelInspected,
      experimentCompleted: c.experimentCompleted,
      anyValveAdjusted: typeof c.anyValveAdjusted === 'boolean' ? c.anyValveAdjusted : false,
      tubes: cleanTubes,
    },
  };
}

function parseSavedHypsometerState(
  raw: unknown,
  levelId: string = LEVEL_1_ID,
): { valid: boolean; value?: SavedHypsometerState } {
  if (raw === undefined) {
    // Phase 2-9 saves without hypsometerState remain valid
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
  const hypsoCfg = getScientificProfileForLevel(levelId).hypsometerConfig;
  const coldCfg = getScientificProfileForLevel(levelId).coldSensorDrift;
  const c = raw as Partial<SavedHypsometerState>;
  if (
    !isValidHypsometerProbeSource(c.activeSource) ||
    typeof c.estimatedOffsetC !== 'number' ||
    !Number.isFinite(c.estimatedOffsetC) ||
    typeof c.estimatedScaleFactor !== 'number' ||
    !Number.isFinite(c.estimatedScaleFactor) ||
    typeof c.refAVerified !== 'boolean' ||
    typeof c.refBVerified !== 'boolean' ||
    typeof c.calibrationConfirmed !== 'boolean' ||
    typeof c.panelInspected !== 'boolean' ||
    typeof c.analysisCompleted !== 'boolean' ||
    !Array.isArray(c.recordedMeasurements)
  ) {
    return { valid: false };
  }

  const seenTubes = new Set<TubeId>();
  const cleanMeasurements: RecordedHypsometerMeasurement[] = [];
  for (const item of c.recordedMeasurements) {
    if (!item || typeof item !== 'object') {
      return { valid: false };
    }
    const m = item as Partial<RecordedHypsometerMeasurement>;
    if (
      !isValidTubeId(m.tubeId) ||
      seenTubes.has(m.tubeId) ||
      typeof m.shortLabel !== 'string' ||
      typeof m.tubeName !== 'string' ||
      typeof m.correctedTempC !== 'number' ||
      !Number.isFinite(m.correctedTempC) ||
      typeof m.rawTempC !== 'number' ||
      !Number.isFinite(m.rawTempC) ||
      typeof m.stabilityDurationSeconds !== 'number' ||
      !Number.isFinite(m.stabilityDurationSeconds) ||
      typeof m.recordedAtSeconds !== 'number' ||
      !Number.isFinite(m.recordedAtSeconds) ||
      typeof m.estimatedOffsetC !== 'number' ||
      !Number.isFinite(m.estimatedOffsetC) ||
      typeof m.estimatedScaleFactor !== 'number' ||
      !Number.isFinite(m.estimatedScaleFactor) ||
      typeof m.waterMlAtRecord !== 'number' ||
      !Number.isFinite(m.waterMlAtRecord)
    ) {
      return { valid: false };
    }
    seenTubes.add(m.tubeId);
    cleanMeasurements.push({
      tubeId: m.tubeId,
      shortLabel: m.shortLabel,
      tubeName: m.tubeName,
      correctedTempC: clamp(m.correctedTempC, 0, 150),
      rawTempC: clamp(m.rawTempC, 0, 180),
      stabilityDurationSeconds: clamp(
        m.stabilityDurationSeconds,
        0,
        hypsoCfg.requiredStabilitySeconds * 2,
      ),
      recordedAtSeconds: Math.max(0, m.recordedAtSeconds),
      estimatedOffsetC: clamp(
        m.estimatedOffsetC,
        hypsoCfg.minEstimatedOffsetC,
        hypsoCfg.maxEstimatedOffsetC,
      ),
      estimatedScaleFactor: clamp(
        m.estimatedScaleFactor,
        hypsoCfg.minEstimatedScaleFactor,
        hypsoCfg.maxEstimatedScaleFactor,
      ),
      waterMlAtRecord: clamp(m.waterMlAtRecord, 0, DEFAULT_BAROMETRIC_CONFIG.maxTubeCapacityMl),
    });
  }

  let cleanColdDrift: PersistedColdSensorDriftState | undefined;
  if (c.coldDrift !== undefined) {
    if (!c.coldDrift || typeof c.coldDrift !== 'object') {
      return { valid: false };
    }
    const cd = c.coldDrift as Partial<PersistedColdSensorDriftState>;
    if (
      typeof cd.warmingActive !== 'boolean' ||
      typeof cd.elapsedWarmupSeconds !== 'number' ||
      !Number.isFinite(cd.elapsedWarmupSeconds) ||
      typeof cd.isStabilized !== 'boolean'
    ) {
      return { valid: false };
    }
    cleanColdDrift = {
      warmingActive: cd.warmingActive,
      elapsedWarmupSeconds: clamp(
        cd.elapsedWarmupSeconds,
        0,
        Math.max(10, coldCfg.warmupDurationSeconds * 2),
      ),
      isStabilized: cd.isStabilized,
    };
  }

  return {
    valid: true,
    value: {
      activeSource: c.activeSource,
      estimatedOffsetC: clamp(
        c.estimatedOffsetC,
        hypsoCfg.minEstimatedOffsetC,
        hypsoCfg.maxEstimatedOffsetC,
      ),
      estimatedScaleFactor: clamp(
        c.estimatedScaleFactor,
        hypsoCfg.minEstimatedScaleFactor,
        hypsoCfg.maxEstimatedScaleFactor,
      ),
      refAVerified: c.refAVerified,
      refBVerified: c.refBVerified,
      calibrationConfirmed: c.calibrationConfirmed,
      panelInspected: c.panelInspected,
      analysisCompleted: c.analysisCompleted,
      hintLevel:
        typeof c.hintLevel === 'number' && Number.isFinite(c.hintLevel)
          ? clamp(Math.floor(c.hintLevel), 0, HYPSOMETER_PUZZLE_HINTS.length)
          : 0,
      recordedMeasurements: cleanMeasurements,
      coldDrift: cleanColdDrift,
    },
  };
}

const VALID_ELEVATION_STAGES = new Set<ElevationCalculationStage>([
  'idle',
  'measurements_imported',
  'mean_calculated',
  'pressure_calculated',
  'elevation_calculated',
  'uncertainty_reviewed',
  'submitted',
]);

const VALID_ELEVATION_CATEGORIES = new Set<ElevationAccuracyCategory>([
  'excellent',
  'good',
  'acceptable',
  'recalibration_required',
]);

function parseSavedElevationState(
  raw: unknown,
): { valid: boolean; value?: SavedElevationState } {
  if (raw === undefined) {
    // Phase 2-10 saves without elevationState remain valid
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
  const c = raw as Partial<SavedElevationState>;
  if (
    typeof c.stage !== 'string' ||
    !VALID_ELEVATION_STAGES.has(c.stage as ElevationCalculationStage) ||
    typeof c.panelInspected !== 'boolean' ||
    typeof c.puzzleSolved !== 'boolean' ||
    !Array.isArray(c.importedMeasurements) ||
    !Array.isArray(c.journalEntries)
  ) {
    return { valid: false };
  }

  const seenTubes = new Set<TubeId>();
  const cleanMeasurements: ImportedTubeReading[] = [];
  for (const item of c.importedMeasurements) {
    if (!item || typeof item !== 'object') {
      return { valid: false };
    }
    const r = item as Partial<ImportedTubeReading>;
    if (
      !isValidTubeId(r.tubeId) ||
      seenTubes.has(r.tubeId) ||
      typeof r.shortLabel !== 'string' ||
      typeof r.tubeName !== 'string' ||
      typeof r.correctedTempC !== 'number' ||
      !Number.isFinite(r.correctedTempC)
    ) {
      return { valid: false };
    }
    seenTubes.add(r.tubeId);
    cleanMeasurements.push({
      tubeId: r.tubeId,
      shortLabel: r.shortLabel,
      tubeName: r.tubeName,
      correctedTempC: clamp(r.correctedTempC, 0, 150),
    });
  }

  const cleanJournal: ScientificJournalEntry[] = [];
  for (const item of c.journalEntries.slice(0, DEFAULT_ELEVATION_CONFIG.maxJournalEntries)) {
    if (!item || typeof item !== 'object') {
      return { valid: false };
    }
    const j = item as Partial<ScientificJournalEntry>;
    if (
      typeof j.id !== 'string' ||
      typeof j.entryNumber !== 'number' ||
      !Number.isFinite(j.entryNumber) ||
      typeof j.experimentName !== 'string' ||
      !Array.isArray(j.tubeReadings) ||
      typeof j.meanBoilingTempC !== 'number' ||
      !Number.isFinite(j.meanBoilingTempC) ||
      typeof j.estimatedPressureKpa !== 'number' ||
      !Number.isFinite(j.estimatedPressureKpa) ||
      typeof j.estimatedPressureMmHg !== 'number' ||
      !Number.isFinite(j.estimatedPressureMmHg) ||
      typeof j.estimatedElevationM !== 'number' ||
      !Number.isFinite(j.estimatedElevationM) ||
      typeof j.minElevationM !== 'number' ||
      !Number.isFinite(j.minElevationM) ||
      typeof j.maxElevationM !== 'number' ||
      !Number.isFinite(j.maxElevationM) ||
      typeof j.approximateUncertaintyM !== 'number' ||
      !Number.isFinite(j.approximateUncertaintyM) ||
      typeof j.accuracyCategory !== 'string' ||
      !VALID_ELEVATION_CATEGORIES.has(j.accuracyCategory as ElevationAccuracyCategory)
    ) {
      return { valid: false };
    }

    const journalReadings: ImportedTubeReading[] = [];
    for (const tr of j.tubeReadings.slice(0, 3)) {
      if (
        !tr ||
        typeof tr !== 'object' ||
        !isValidTubeId(tr.tubeId) ||
        typeof tr.correctedTempC !== 'number' ||
        !Number.isFinite(tr.correctedTempC)
      ) {
        return { valid: false };
      }
      journalReadings.push({
        tubeId: tr.tubeId,
        shortLabel: typeof tr.shortLabel === 'string' ? tr.shortLabel : tr.tubeId.toUpperCase(),
        tubeName: typeof tr.tubeName === 'string' ? tr.tubeName : tr.tubeId,
        correctedTempC: clamp(tr.correctedTempC, 0, 150),
      });
    }

    cleanJournal.push({
      id: j.id,
      entryNumber: Math.max(1, Math.floor(j.entryNumber)),
      levelId: typeof j.levelId === 'string' ? j.levelId : undefined,
      experimentId: typeof j.experimentId === 'string' ? j.experimentId.slice(0, 64) : undefined,
      experimentName: j.experimentName.slice(0, 64),
      tubeReadings: journalReadings,
      calibrationStatusLabel:
        typeof j.calibrationStatusLabel === 'string'
          ? j.calibrationStatusLabel
          : 'Two-Point Verified',
      meanBoilingTempC: j.meanBoilingTempC,
      stdDevC: typeof j.stdDevC === 'number' && Number.isFinite(j.stdDevC) ? Math.max(0, j.stdDevC) : 0,
      uncertaintyC:
        typeof j.uncertaintyC === 'number' && Number.isFinite(j.uncertaintyC)
          ? Math.max(0, j.uncertaintyC)
          : 0.1,
      estimatedPressureKpa: j.estimatedPressureKpa,
      estimatedPressureMmHg: j.estimatedPressureMmHg,
      estimatedElevationM: j.estimatedElevationM,
      minElevationM: Math.min(j.minElevationM, j.maxElevationM),
      maxElevationM: Math.max(j.minElevationM, j.maxElevationM),
      approximateUncertaintyM: Math.max(0, j.approximateUncertaintyM),
      referenceElevationM:
        typeof j.referenceElevationM === 'number' && Number.isFinite(j.referenceElevationM)
          ? j.referenceElevationM
          : undefined,
      absoluteErrorM:
        typeof j.absoluteErrorM === 'number' && Number.isFinite(j.absoluteErrorM)
          ? Math.max(0, j.absoluteErrorM)
          : undefined,
      accuracyCategory: j.accuracyCategory,
      accuracyLabel: typeof j.accuracyLabel === 'string' ? j.accuracyLabel : j.accuracyCategory,
      completed: Boolean(j.completed),
      recordedAtSeconds:
        typeof j.recordedAtSeconds === 'number' && Number.isFinite(j.recordedAtSeconds)
          ? Math.max(0, j.recordedAtSeconds)
          : 0,
      recordedAtIso: typeof j.recordedAtIso === 'string' ? j.recordedAtIso.slice(0, 48) : undefined,
      charcoalConsumed:
        typeof j.charcoalConsumed === 'number' && Number.isFinite(j.charcoalConsumed)
          ? Math.max(0, j.charcoalConsumed)
          : j.charcoalConsumed === null
            ? null
            : undefined,
      waterConsumedMl:
        typeof j.waterConsumedMl === 'number' && Number.isFinite(j.waterConsumedMl)
          ? Math.max(0, j.waterConsumedMl)
          : j.waterConsumedMl === null
            ? null
            : undefined,
    });
  }

  return {
    valid: true,
    value: {
      stage: c.stage as ElevationCalculationStage,
      panelInspected: c.panelInspected,
      puzzleSolved: c.puzzleSolved,
      hintLevel:
        typeof c.hintLevel === 'number' && Number.isFinite(c.hintLevel)
          ? clamp(Math.floor(c.hintLevel), 0, ELEVATION_PUZZLE_HINTS.length)
          : 0,
      sourceSignature: typeof c.sourceSignature === 'string' ? c.sourceSignature : null,
      importedMeasurements: cleanMeasurements,
      uncertaintyC:
        typeof c.uncertaintyC === 'number' && Number.isFinite(c.uncertaintyC)
          ? Math.max(0, c.uncertaintyC)
          : null,
      stdDevC:
        typeof c.stdDevC === 'number' && Number.isFinite(c.stdDevC)
          ? Math.max(0, c.stdDevC)
          : null,
      journalEntries: cleanJournal,
    },
  };
}

function parseSavedSummaryRecord(
  raw: unknown,
): { valid: boolean; value: LevelScientificSummaryRecord | null } {
  if (raw === null || raw === undefined) {
    return { valid: true, value: null };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false, value: null };
  }
  const s = raw as Partial<LevelScientificSummaryRecord>;
  if (
    typeof s.levelId !== 'string' ||
    typeof s.levelName !== 'string' ||
    typeof s.experimentName !== 'string' ||
    typeof s.recordedAt !== 'string' ||
    typeof s.meanBoilingTempC !== 'number' ||
    !Number.isFinite(s.meanBoilingTempC) ||
    typeof s.tempUncertaintyC !== 'number' ||
    !Number.isFinite(s.tempUncertaintyC) ||
    typeof s.calculatedPressureKpa !== 'number' ||
    !Number.isFinite(s.calculatedPressureKpa) ||
    typeof s.estimatedElevationM !== 'number' ||
    !Number.isFinite(s.estimatedElevationM) ||
    typeof s.minElevationM !== 'number' ||
    !Number.isFinite(s.minElevationM) ||
    typeof s.maxElevationM !== 'number' ||
    !Number.isFinite(s.maxElevationM) ||
    typeof s.elevationUncertaintyM !== 'number' ||
    !Number.isFinite(s.elevationUncertaintyM) ||
    typeof s.referenceElevationM !== 'number' ||
    !Number.isFinite(s.referenceElevationM) ||
    typeof s.absoluteErrorM !== 'number' ||
    !Number.isFinite(s.absoluteErrorM) ||
    typeof s.accuracyCategory !== 'string' ||
    !VALID_ELEVATION_CATEGORIES.has(s.accuracyCategory as ElevationAccuracyCategory) ||
    typeof s.accuracyLabel !== 'string'
  ) {
    return { valid: false, value: null };
  }
  return {
    valid: true,
    value: {
      levelId: s.levelId,
      levelName: s.levelName.slice(0, 64),
      experimentName: s.experimentName.slice(0, 64),
      recordedAt: s.recordedAt.slice(0, 48),
      meanBoilingTempC: clamp(s.meanBoilingTempC, 50, 120),
      tempUncertaintyC: Math.max(0, s.tempUncertaintyC),
      calculatedPressureKpa: clamp(s.calculatedPressureKpa, 10, 130),
      estimatedElevationM: clamp(s.estimatedElevationM, -500, 10000),
      minElevationM: Math.min(s.minElevationM, s.maxElevationM),
      maxElevationM: Math.max(s.minElevationM, s.maxElevationM),
      elevationUncertaintyM: Math.max(0, s.elevationUncertaintyM),
      referenceElevationM: clamp(s.referenceElevationM, -500, 10000),
      absoluteErrorM: Math.max(0, s.absoluteErrorM),
      accuracyCategory: s.accuracyCategory,
      accuracyLabel: s.accuracyLabel.slice(0, 40),
      charcoalConsumed:
        typeof s.charcoalConsumed === 'number' && Number.isFinite(s.charcoalConsumed)
          ? Math.max(0, s.charcoalConsumed)
          : null,
      waterConsumedMl:
        typeof s.waterConsumedMl === 'number' && Number.isFinite(s.waterConsumedMl)
          ? Math.max(0, s.waterConsumedMl)
          : null,
    },
  };
}

function parseSavedComparisonState(
  raw: unknown,
): { valid: boolean; value?: PersistedComparisonState } {
  if (raw === undefined) {
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
  const c = raw as Partial<PersistedComparisonState>;
  if (typeof c.comparisonReviewed !== 'boolean') {
    return { valid: false };
  }
  const fCheck = parseSavedSummaryRecord(c.foothillSummary);
  const hCheck = parseSavedSummaryRecord(c.highRidgeSummary);
  if (!fCheck.valid || !hCheck.valid) {
    return { valid: false };
  }
  return {
    valid: true,
    value: {
      comparisonReviewed: c.comparisonReviewed,
      foothillSummary: fCheck.value,
      highRidgeSummary: hCheck.value,
    },
  };
}

function parseOptionalNonNegNumOrNull(
  raw: unknown,
  max: number,
): { valid: boolean; value: number | null } {
  if (raw === null) {
    return { valid: true, value: null };
  }
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return { valid: false, value: null };
  }
  return { valid: true, value: clamp(raw, 0, max) };
}

function parseSavedPerformanceState(
  raw: unknown,
): { valid: boolean; value?: PersistedPerformanceStats } {
  if (raw === undefined) {
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
  const c = raw as Partial<PersistedPerformanceStats>;
  const activeTime = parseOptionalNonNegNumOrNull(c.activeDurationSeconds, 365 * 24 * 3600);
  const collected = parseOptionalNonNegNumOrNull(c.totalCharcoalCollected, 10000);
  const consumed = parseOptionalNonNegNumOrNull(c.totalCharcoalConsumed, 10000);
  const water = parseOptionalNonNegNumOrNull(c.totalWaterConsumedMl, 100000);
  const overheat = parseOptionalNonNegNumOrNull(c.furnaceOverheatEvents, 1000);
  const gearFail = parseOptionalNonNegNumOrNull(c.gearFailureEvents, 1000);
  const invalidMeas = parseOptionalNonNegNumOrNull(c.invalidMeasurementAttempts, 1000);
  const calAttempts = parseOptionalNonNegNumOrNull(c.calibrationAttempts, 1000);
  const stressEvents =
    c.equipmentStressEvents === undefined
      ? { valid: true, value: null as number | null }
      : parseOptionalNonNegNumOrNull(c.equipmentStressEvents, 1000);
  const maintApps =
    c.maintenanceApplications === undefined
      ? { valid: true, value: null as number | null }
      : parseOptionalNonNegNumOrNull(c.maintenanceApplications, 1000);
  const envStable =
    c.environmentalStableSeconds === undefined
      ? { valid: true, value: null as number | null }
      : parseOptionalNonNegNumOrNull(c.environmentalStableSeconds, 365 * 24 * 3600);
  const envTracked =
    c.environmentalTrackedSeconds === undefined
      ? { valid: true, value: null as number | null }
      : parseOptionalNonNegNumOrNull(c.environmentalTrackedSeconds, 365 * 24 * 3600);

  if (
    !activeTime.valid ||
    !collected.valid ||
    !consumed.valid ||
    !water.valid ||
    !overheat.valid ||
    !gearFail.valid ||
    !invalidMeas.valid ||
    !calAttempts.valid ||
    !stressEvents.valid ||
    !maintApps.valid ||
    !envStable.valid ||
    !envTracked.valid
  ) {
    return { valid: false };
  }

  return {
    valid: true,
    value: {
      activeDurationSeconds: activeTime.value,
      totalCharcoalCollected: collected.value,
      totalCharcoalConsumed: consumed.value,
      totalWaterConsumedMl: water.value,
      furnaceOverheatEvents: overheat.value !== null ? Math.floor(overheat.value) : null,
      gearFailureEvents: gearFail.value !== null ? Math.floor(gearFail.value) : null,
      invalidMeasurementAttempts:
        invalidMeas.value !== null ? Math.floor(invalidMeas.value) : null,
      calibrationAttempts: calAttempts.value !== null ? Math.floor(calAttempts.value) : null,
      equipmentStressEvents:
        c.equipmentStressEvents !== undefined
          ? stressEvents.value !== null
            ? Math.floor(stressEvents.value)
            : null
          : undefined,
      maintenanceApplications:
        c.maintenanceApplications !== undefined
          ? maintApps.value !== null
            ? Math.floor(maintApps.value)
            : null
          : undefined,
      environmentalStableSeconds:
        c.environmentalStableSeconds !== undefined ? envStable.value : undefined,
      environmentalTrackedSeconds:
        c.environmentalTrackedSeconds !== undefined ? envTracked.value : undefined,
      migratedPartialStats: Boolean(c.migratedPartialStats),
    },
  };
}

function parseSavedTrialState(
  raw: unknown,
): { valid: boolean; value?: PersistedTrialState } {
  if (raw === undefined) {
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
  const c = raw as Partial<PersistedTrialState>;
  if (
    typeof c.journalReviewed !== 'boolean' ||
    typeof c.equipmentVerified !== 'boolean' ||
    typeof c.efficiencyReviewed !== 'boolean' ||
    typeof c.trialSubmitted !== 'boolean' ||
    typeof c.evaluationAcknowledged !== 'boolean'
  ) {
    return { valid: false };
  }
  return {
    valid: true,
    value: {
      journalReviewed: c.journalReviewed,
      equipmentVerified: c.equipmentVerified,
      efficiencyReviewed: c.efficiencyReviewed,
      trialSubmitted: c.trialSubmitted,
      evaluationAcknowledged: c.evaluationAcknowledged,
    },
  };
}

function parseSavedSummitTrialState(
  raw: unknown,
): { valid: boolean; value?: PersistedSummitTrialState } {
  if (raw === undefined) {
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
  const c = raw as Partial<PersistedSummitTrialState>;
  if (
    typeof c.requirementsReviewed !== 'boolean' ||
    typeof c.mechanicalVerified !== 'boolean' ||
    typeof c.environmentalVerified !== 'boolean' ||
    typeof c.scientificVerified !== 'boolean' ||
    typeof c.elevationVerified !== 'boolean' ||
    typeof c.efficiencyReviewed !== 'boolean' ||
    typeof c.reportPrepared !== 'boolean' ||
    typeof c.trialSubmitted !== 'boolean' ||
    typeof c.evaluationAcknowledged !== 'boolean'
  ) {
    return { valid: false };
  }
  return {
    valid: true,
    value: {
      requirementsReviewed: c.requirementsReviewed,
      mechanicalVerified: c.mechanicalVerified,
      environmentalVerified: c.environmentalVerified,
      scientificVerified: c.scientificVerified,
      elevationVerified: c.elevationVerified,
      efficiencyReviewed: c.efficiencyReviewed,
      reportPrepared: c.reportPrepared,
      trialSubmitted: c.trialSubmitted,
      evaluationAcknowledged: c.evaluationAcknowledged,
    },
  };
}

const VALID_MASTERY_TITLES = new Set<OverallMasteryTitle>([
  'Grand Master of Ember',
  'Master Hypsometrist',
  'Distinguished Artificer',
  'Mountain Scholar',
  'Forge Explorer',
]);

function parseOptionalFiniteNum(raw: unknown, min: number, max: number): number | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
  return clamp(raw, min, max);
}

function parseSavedCompletionResult(
  raw: unknown,
  validLevelIds: readonly string[],
): { valid: boolean; value: LevelCompletionResult | null } {
  if (raw === null || raw === undefined) {
    return { valid: true, value: null };
  }
  if (typeof raw !== 'object') {
    return { valid: false, value: null };
  }
  const lr = raw as Partial<LevelCompletionResult>;
  if (
    typeof lr.levelId !== 'string' ||
    !validLevelIds.includes(lr.levelId) ||
    typeof lr.estimatedElevationM !== 'number' ||
    !Number.isFinite(lr.estimatedElevationM) ||
    typeof lr.referenceElevationM !== 'number' ||
    !Number.isFinite(lr.referenceElevationM) ||
    typeof lr.elevationErrorM !== 'number' ||
    !Number.isFinite(lr.elevationErrorM) ||
    !lr.metrics ||
    !lr.scoreBreakdown
  ) {
    return { valid: false, value: null };
  }
  return { valid: true, value: raw as LevelCompletionResult };
}

function parseSavedGameCompletionState(
  raw: unknown,
): { valid: boolean; value?: PersistedGameCompletionState } {
  if (raw === undefined) {
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
  const g = raw as Partial<PersistedGameCompletionState>;
  if (
    typeof g.gameCompleted !== 'boolean' ||
    typeof g.endingWatched !== 'boolean'
  ) {
    return { valid: false };
  }
  const cleanTitle =
    typeof g.bestMasteryTitle === 'string' &&
    VALID_MASTERY_TITLES.has(g.bestMasteryTitle as OverallMasteryTitle)
      ? (g.bestMasteryTitle as OverallMasteryTitle)
      : null;

  return {
    valid: true,
    value: {
      gameCompleted: g.gameCompleted,
      firstCompletedAt: typeof g.firstCompletedAt === 'string' ? g.firstCompletedAt : null,
      endingWatched: g.endingWatched,
      endingViewCount:
        typeof g.endingViewCount === 'number' && Number.isFinite(g.endingViewCount)
          ? Math.max(0, Math.floor(g.endingViewCount))
          : 0,
      bestOverallScore:
        typeof g.bestOverallScore === 'number' && Number.isFinite(g.bestOverallScore)
          ? clamp(Math.round(g.bestOverallScore), 0, 200)
          : null,
      bestOverallPercentage:
        typeof g.bestOverallPercentage === 'number' && Number.isFinite(g.bestOverallPercentage)
          ? clamp(g.bestOverallPercentage, 0, 100)
          : null,
      bestMasteryTitle: cleanTitle,
    },
  };
}

function parseSavedProgressionState(
  raw: unknown,
  validLevelIds: readonly string[],
): { valid: boolean; value?: PersistedProgressionState } {
  if (raw === undefined) {
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
  const c = raw as Partial<PersistedProgressionState>;
  if (
    !Array.isArray(c.completedLevelIds) ||
    !Array.isArray(c.unlockedLevelIds) ||
    !c.bestLevelResults ||
    typeof c.bestLevelResults !== 'object' ||
    !Array.isArray(c.unlockedAchievements)
  ) {
    return { valid: false };
  }

  const completedLevelIds = c.completedLevelIds.filter(
    (id): id is string => typeof id === 'string' && validLevelIds.includes(id),
  );
  if (completedLevelIds.length !== c.completedLevelIds.length) {
    return { valid: false };
  }

  const unlockedLevelIds = c.unlockedLevelIds.filter(
    (id): id is string => typeof id === 'string' && validLevelIds.includes(id),
  );
  if (unlockedLevelIds.length !== c.unlockedLevelIds.length) {
    return { valid: false };
  }

  const cleanBest: Record<string, LevelBestResult> = {};
  for (const [lvlId, item] of Object.entries(c.bestLevelResults)) {
    if (!validLevelIds.includes(lvlId) || !item || typeof item !== 'object') {
      return { valid: false };
    }
    const b = item as Partial<LevelBestResult>;
    if (
      typeof b.levelId !== 'string' ||
      b.levelId !== lvlId ||
      typeof b.completed !== 'boolean' ||
      typeof b.bestScore !== 'number' ||
      !Number.isFinite(b.bestScore)
    ) {
      return { valid: false };
    }
    const cleanScore = clamp(Math.round(b.bestScore), 0, 100);
    const rating = evaluateStarRatingForLevel(lvlId, cleanScore);
    cleanBest[lvlId] = {
      levelId: lvlId,
      completed: b.completed,
      bestScore: cleanScore,
      bestStars: rating.stars,
      bestRankTitle: rating.rankTitle,
      bestAccuracyLabel: typeof b.bestAccuracyLabel === 'string' ? b.bestAccuracyLabel : null,
      bestElevationErrorM:
        typeof b.bestElevationErrorM === 'number' && Number.isFinite(b.bestElevationErrorM)
          ? Math.max(0, b.bestElevationErrorM)
          : null,
      bestEstimatedElevationM: parseOptionalFiniteNum(b.bestEstimatedElevationM, -500, 10000),
      bestReferenceElevationM: parseOptionalFiniteNum(b.bestReferenceElevationM, -500, 10000),
      bestMeanBoilingTempC: parseOptionalFiniteNum(b.bestMeanBoilingTempC, 50, 120),
      bestCalculatedPressureKpa: parseOptionalFiniteNum(b.bestCalculatedPressureKpa, 10, 130),
      bestTempUncertaintyC: parseOptionalFiniteNum(b.bestTempUncertaintyC, 0, 20),
      bestMinElevationM: parseOptionalFiniteNum(b.bestMinElevationM, -500, 10000),
      bestMaxElevationM: parseOptionalFiniteNum(b.bestMaxElevationM, -500, 10000),
      bestElevationUncertaintyM: parseOptionalFiniteNum(b.bestElevationUncertaintyM, 0, 5000),
      bestActiveDurationSeconds: parseOptionalFiniteNum(b.bestActiveDurationSeconds, 0, 365 * 24 * 3600),
      bestCharcoalConsumed: parseOptionalFiniteNum(b.bestCharcoalConsumed, 0, 10000),
      bestWaterConsumedMl: parseOptionalFiniteNum(b.bestWaterConsumedMl, 0, 100000),
      bestMaintenanceUsed: parseOptionalFiniteNum(b.bestMaintenanceUsed, 0, 1000),
      bestCompletedObjectives: parseOptionalFiniteNum(b.bestCompletedObjectives, 0, 200) ?? undefined,
      bestTotalObjectives: parseOptionalFiniteNum(b.bestTotalObjectives, 1, 200) ?? undefined,
      completionCount:
        typeof b.completionCount === 'number' && Number.isFinite(b.completionCount)
          ? Math.max(1, Math.floor(b.completionCount))
          : 1,
      lastCompletedAt:
        typeof b.lastCompletedAt === 'string' ? b.lastCompletedAt : new Date().toISOString(),
    };
  }

  const cleanAchievements: PersistedAchievementEntry[] = [];
  const seenAch = new Set<string>();
  for (const item of c.unlockedAchievements) {
    if (!item || typeof item !== 'object') {
      return { valid: false };
    }
    const a = item as Partial<PersistedAchievementEntry>;
    if (!isValidAchievementId(a.id) || seenAch.has(a.id)) {
      return { valid: false };
    }
    if (
      a.unlockedAtSeconds !== null &&
      a.unlockedAtSeconds !== undefined &&
      (typeof a.unlockedAtSeconds !== 'number' || !Number.isFinite(a.unlockedAtSeconds))
    ) {
      return { valid: false };
    }
    seenAch.add(a.id);
    cleanAchievements.push({
      id: a.id,
      unlockedAtSeconds:
        typeof a.unlockedAtSeconds === 'number' ? Math.max(0, a.unlockedAtSeconds) : null,
      unlockedAtIso:
        typeof a.unlockedAtIso === 'string' && a.unlockedAtIso.trim().length > 0
          ? a.unlockedAtIso
          : null,
    });
  }

  const l1Check = parseSavedCompletionResult(c.latestLevel1Result, validLevelIds);
  if (!l1Check.valid) {
    return { valid: false };
  }
  const l2Check = parseSavedCompletionResult(c.latestLevel2Result, validLevelIds);
  if (!l2Check.valid) {
    return { valid: false };
  }
  const gameCompCheck = parseSavedGameCompletionState(c.gameCompletionState);
  if (!gameCompCheck.valid) {
    return { valid: false };
  }

  let cleanAnalytics: PersistedPlayerAnalyticsState | undefined;
  if (c.analyticsState !== undefined) {
    if (!c.analyticsState || typeof c.analyticsState !== 'object') {
      return { valid: false };
    }
    const coord = new PlayerAnalyticsCoordinator();
    coord.restore(c.analyticsState as Partial<PersistedPlayerAnalyticsState>);
    cleanAnalytics = coord.serialize();
  }

  return {
    valid: true,
    value: {
      completedLevelIds,
      unlockedLevelIds,
      bestLevelResults: cleanBest,
      latestLevel1Result: l1Check.value,
      latestLevel2Result: l2Check.value,
      gameCompletionState: gameCompCheck.value,
      unlockedAchievements: cleanAchievements,
      analyticsState: cleanAnalytics,
    },
  };
}

function parseSavedHeatState(
  raw: unknown,
  levelId: string = LEVEL_1_ID,
  schemaVersion: number = SAVE_SCHEMA_VERSION,
): { valid: boolean; value?: SavedHeatState } {
  if (raw === undefined) {
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
  const profile = getLevelResourceProfile(levelId);
  const heatCfg = profile.heat;
  const maxObjectiveIdx = Math.max(0, getObjectivesForLevel(levelId).length - 1);
  const candidate = raw as Partial<SavedHeatState>;
  if (
    typeof candidate.playerCharcoal !== 'number' ||
    !Number.isFinite(candidate.playerCharcoal) ||
    typeof candidate.storageCharcoal !== 'number' ||
    !Number.isFinite(candidate.storageCharcoal) ||
    typeof candidate.furnaceFuel !== 'number' ||
    !Number.isFinite(candidate.furnaceFuel) ||
    typeof candidate.furnaceTemperatureC !== 'number' ||
    !Number.isFinite(candidate.furnaceTemperatureC) ||
    typeof candidate.isLit !== 'boolean' ||
    !isValidFurnaceOperatingState(candidate.operatingState) ||
    typeof candidate.currentObjectiveIndex !== 'number' ||
    !Number.isFinite(candidate.currentObjectiveIndex) ||
    !Array.isArray(candidate.completedObjectiveIds) ||
    typeof candidate.targetHoldSeconds !== 'number' ||
    !Number.isFinite(candidate.targetHoldSeconds) ||
    typeof candidate.tutorialCompleted !== 'boolean'
  ) {
    return { valid: false };
  }

  const completedIds = candidate.completedObjectiveIds.filter(
    (id): id is string => typeof id === 'string',
  );
  if (completedIds.length !== candidate.completedObjectiveIds.length) {
    return { valid: false };
  }

  const envCheck = parseSavedEnvironmentState(candidate.environmentState);
  if (!envCheck.valid) {
    return { valid: false };
  }

  const airflowCheck = parseSavedAirflowState(candidate.airflowState);
  if (!airflowCheck.valid) {
    return { valid: false };
  }

  const mechCheck = parseSavedMechanicalState(
    candidate.mechanicalState,
    levelId,
    schemaVersion,
  );
  if (!mechCheck.valid) {
    return { valid: false };
  }

  const barometricCheck = parseSavedBarometricState(candidate.barometricState, levelId);
  if (!barometricCheck.valid) {
    return { valid: false };
  }

  const hypsometerCheck = parseSavedHypsometerState(candidate.hypsometerState, levelId);
  if (!hypsometerCheck.valid) {
    return { valid: false };
  }

  const elevationCheck = parseSavedElevationState(candidate.elevationState);
  if (!elevationCheck.valid) {
    return { valid: false };
  }

  const comparisonCheck = parseSavedComparisonState(candidate.comparisonState);
  if (!comparisonCheck.valid) {
    return { valid: false };
  }

  const perfCheck = parseSavedPerformanceState(candidate.performanceState);
  if (!perfCheck.valid) {
    return { valid: false };
  }

  const trialCheck = parseSavedTrialState(candidate.trialState);
  if (!trialCheck.valid) {
    return { valid: false };
  }

  const summitTrialCheck = parseSavedSummitTrialState(candidate.summitTrialState);
  if (!summitTrialCheck.valid) {
    return { valid: false };
  }

  const clampedFuel = clamp(candidate.furnaceFuel, 0, heatCfg.furnaceFuelCapacity);

  return {
    valid: true,
    value: {
      playerCharcoal: clamp(candidate.playerCharcoal, 0, heatCfg.playerInventoryCapacity),
      storageCharcoal: clamp(candidate.storageCharcoal, 0, heatCfg.charcoalStorageCapacity),
      furnaceFuel: clampedFuel,
      furnaceTemperatureC: clamp(
        candidate.furnaceTemperatureC,
        heatCfg.ambientTemperatureC,
        heatCfg.maxTemperatureC,
      ),
      isLit: Boolean(candidate.isLit && clampedFuel > 0),
      operatingState: candidate.operatingState,
      currentObjectiveIndex: clamp(Math.floor(candidate.currentObjectiveIndex), 0, maxObjectiveIdx),
      completedObjectiveIds: completedIds,
      targetHoldSeconds: clamp(candidate.targetHoldSeconds, 0, heatCfg.targetHoldDurationSeconds),
      tutorialCompleted: candidate.tutorialCompleted,
      frozenHearthHoldSeconds:
        typeof candidate.frozenHearthHoldSeconds === 'number' &&
        Number.isFinite(candidate.frozenHearthHoldSeconds)
          ? clamp(candidate.frozenHearthHoldSeconds, 0, profile.frozenHearthStabilityHoldSeconds)
          : 0,
      environmentState: envCheck.value,
      airflowState: airflowCheck.value,
      mechanicalState: mechCheck.value,
      barometricState: barometricCheck.value,
      hypsometerState: hypsometerCheck.value,
      elevationState: elevationCheck.value,
      comparisonState: comparisonCheck.value,
      performanceState: perfCheck.value,
      trialState: trialCheck.value,
      summitTrialState: summitTrialCheck.value,
    },
  };
}

export function loadSettings(): GameSettings {
  const fallback = createDefaultSettings();
  if (!isStorageAvailable()) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<GameSettings> & { reducedParticles?: boolean };
    if (!parsed || typeof parsed !== 'object') {
      return fallback;
    }

    let density: ParticleDensity = fallback.particleDensity;
    if (isValidDensity(parsed.particleDensity)) {
      density = parsed.particleDensity;
    } else if (typeof parsed.reducedParticles === 'boolean') {
      density = parsed.reducedParticles ? 'low' : 'high';
    }

    return {
      schemaVersion: SETTINGS_SCHEMA_VERSION,
      masterVolume:
        typeof parsed.masterVolume === 'number' && Number.isFinite(parsed.masterVolume)
          ? clamp(parsed.masterVolume, 0, 1)
          : fallback.masterVolume,
      musicVolume:
        typeof parsed.musicVolume === 'number' && Number.isFinite(parsed.musicVolume)
          ? clamp(parsed.musicVolume, 0, 1)
          : fallback.musicVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number' && Number.isFinite(parsed.sfxVolume)
          ? clamp(parsed.sfxVolume, 0, 1)
          : fallback.sfxVolume,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : fallback.muted,
      particleDensity: density,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : fallback.reducedMotion,
    };
  } catch {
    return fallback;
  }
}

export function saveSettings(settings: GameSettings): void {
  if (!isStorageAvailable()) {
    return;
  }
  try {
    const payload: GameSettings = {
      ...settings,
      schemaVersion: SETTINGS_SCHEMA_VERSION,
    };
    window.localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or restricted context errors cleanly.
  }
}

export function inspectSaveData(validLevelIds: readonly string[]): SaveInspectionResult {
  if (!isStorageAvailable()) {
    return { status: 'empty', saveData: null };
  }
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEYS.SAVE_DATA);
  } catch {
    return { status: 'empty', saveData: null };
  }

  if (!raw) {
    return { status: 'empty', saveData: null };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || typeof parsed !== 'object') {
      return { status: 'corrupted', saveData: null };
    }
    if (
      parsed.schemaVersion !== 1 &&
      parsed.schemaVersion !== 2 &&
      parsed.schemaVersion !== 3 &&
      parsed.schemaVersion !== 4 &&
      parsed.schemaVersion !== SAVE_SCHEMA_VERSION
    ) {
      return { status: 'corrupted', saveData: null };
    }
    if (typeof parsed.currentLevelId !== 'string' || !validLevelIds.includes(parsed.currentLevelId)) {
      return { status: 'corrupted', saveData: null };
    }
    if (!Array.isArray(parsed.completedLevelIds)) {
      return { status: 'corrupted', saveData: null };
    }
    const completedLevelIds = parsed.completedLevelIds.filter(
      (id): id is string => typeof id === 'string' && validLevelIds.includes(id),
    );
    if (completedLevelIds.length !== parsed.completedLevelIds.length) {
      return { status: 'corrupted', saveData: null };
    }

    const playerCheck = parseSavedPlayerState(parsed.playerState);
    if (!playerCheck.valid) {
      return { status: 'corrupted', saveData: null };
    }

    const heatCheck = parseSavedHeatState(
      parsed.heatState,
      parsed.currentLevelId,
      parsed.schemaVersion,
    );
    if (!heatCheck.valid) {
      return { status: 'corrupted', saveData: null };
    }

    let cleanLevelStates: Record<string, SavedLevelStateEntry> | undefined;
    if (parsed.levelStates !== undefined) {
      if (!parsed.levelStates || typeof parsed.levelStates !== 'object') {
        return { status: 'corrupted', saveData: null };
      }
      cleanLevelStates = {};
      for (const [lvlId, rawEntry] of Object.entries(parsed.levelStates)) {
        if (!validLevelIds.includes(lvlId) || !rawEntry || typeof rawEntry !== 'object') {
          return { status: 'corrupted', saveData: null };
        }
        const entry = rawEntry as Partial<SavedLevelStateEntry>;
        const pCheck = parseSavedPlayerState(entry.playerState);
        const hCheck = parseSavedHeatState(entry.heatState, lvlId, parsed.schemaVersion);
        if (!pCheck.valid || !hCheck.valid) {
          return { status: 'corrupted', saveData: null };
        }
        cleanLevelStates[lvlId] = {
          playerState: pCheck.value,
          heatState: hCheck.value,
        };
      }
    }

    const progCheck = parseSavedProgressionState(parsed.progressionState, validLevelIds);
    if (!progCheck.valid) {
      return { status: 'corrupted', saveData: null };
    }

    // Reject fabricated completedLevelIds lacking backing progression records
    const verifiedRawIds = completedLevelIds.filter((lvlId) => {
      if (!progCheck.value) {
        return false;
      }
      const hasBest = Boolean(progCheck.value.bestLevelResults[lvlId]?.completed);
      const hasLatest =
        progCheck.value.latestLevel1Result?.levelId === lvlId ||
        progCheck.value.latestLevel2Result?.levelId === lvlId;
      return hasBest || hasLatest;
    });
    const hasVerifiedL1 = verifiedRawIds.includes(LEVEL_1_ID);
    const verifiedCompletedIds = verifiedRawIds.filter(
      (lvlId) => lvlId !== LEVEL_2_ID || hasVerifiedL1,
    );
    const hasVerifiedBoth =
      hasVerifiedL1 && verifiedCompletedIds.includes(LEVEL_2_ID);

    let sanitizedProgression = progCheck.value;
    if (sanitizedProgression) {
      const cleanBestResults = { ...sanitizedProgression.bestLevelResults };
      if (!hasVerifiedL1) {
        delete cleanBestResults[LEVEL_2_ID];
      }
      sanitizedProgression = {
        ...sanitizedProgression,
        completedLevelIds: verifiedCompletedIds,
        unlockedLevelIds: hasVerifiedL1
          ? Array.from(new Set([...sanitizedProgression.unlockedLevelIds, LEVEL_1_ID, LEVEL_2_ID]))
          : [LEVEL_1_ID],
        bestLevelResults: cleanBestResults,
        latestLevel2Result: hasVerifiedL1 ? sanitizedProgression.latestLevel2Result : null,
        gameCompletionState: hasVerifiedBoth
          ? sanitizedProgression.gameCompletionState
          : {
              gameCompleted: false,
              firstCompletedAt: null,
              endingWatched: false,
              endingViewCount: 0,
              bestOverallScore: null,
              bestOverallPercentage: null,
              bestMasteryTitle: null,
            },
      };

      if (!sanitizedProgression.analyticsState) {
        const journalEntries: ScientificJournalEntry[] = [];
        const seenJournalIds = new Set<string>();
        const pushEntries = (entries?: readonly ScientificJournalEntry[]) => {
          if (!entries) return;
          for (const e of entries) {
            const key = `${e.levelId ?? ''}:${e.id}:${e.entryNumber}`;
            if (!seenJournalIds.has(key)) {
              seenJournalIds.add(key);
              journalEntries.push(e);
            }
          }
        };
        pushEntries(heatCheck.value?.elevationState?.journalEntries);
        if (cleanLevelStates) {
          for (const entry of Object.values(cleanLevelStates)) {
            pushEntries(entry.heatState?.elevationState?.journalEntries);
          }
        }

        const coord = new PlayerAnalyticsCoordinator();
        const achMgr = new AchievementManager();
        achMgr.restore(sanitizedProgression.unlockedAchievements);
        const bestL1 = cleanBestResults[LEVEL_1_ID] ?? null;
        const bestL2 = cleanBestResults[LEVEL_2_ID] ?? null;
        const l1Score = bestL1?.bestScore ?? null;
        const l2Score = bestL2?.bestScore ?? null;
        const combined =
          hasVerifiedBoth && l1Score !== null && l2Score !== null ? l1Score + l2Score : null;
        coord.migrateFromLegacyRecords({
          level1Best: bestL1,
          level2Best: bestL2,
          latestLevel1Result: sanitizedProgression.latestLevel1Result,
          latestLevel2Result: hasVerifiedL1 ? sanitizedProgression.latestLevel2Result ?? null : null,
          journalEntries,
          gameCompletion: {
            gameCompleted: hasVerifiedBoth,
            firstCompletedAt: sanitizedProgression.gameCompletionState?.firstCompletedAt ?? null,
            endingWatched: Boolean(sanitizedProgression.gameCompletionState?.endingWatched),
            endingViewCount: sanitizedProgression.gameCompletionState?.endingViewCount ?? 0,
            combinedScore: combined,
            maxCombinedScore: 200,
            overallPercentage: combined !== null ? Math.round((combined / 200) * 1000) / 10 : null,
            totalStarsEarned: (bestL1?.bestStars ?? 0) + (bestL2?.bestStars ?? 0),
            maxTotalStars: 6,
            totalCompletedObjectives: (hasVerifiedL1 ? 50 : 0) + (hasVerifiedBoth ? 60 : 0),
            maxTotalObjectives: 110,
            totalActiveDurationSeconds: null,
            combinedCharcoalConsumed: null,
            combinedWaterConsumedMl: null,
            masteryTitle: sanitizedProgression.gameCompletionState?.bestMasteryTitle ?? null,
            masterySummary: null,
            bestOverallScore: sanitizedProgression.gameCompletionState?.bestOverallScore ?? combined,
            bestOverallPercentage:
              sanitizedProgression.gameCompletionState?.bestOverallPercentage ?? null,
            bestMasteryTitle: sanitizedProgression.gameCompletionState?.bestMasteryTitle ?? null,
            level1Best: bestL1,
            level2Best: bestL2,
            latestLevel1Result: sanitizedProgression.latestLevel1Result,
            latestLevel2Result: hasVerifiedL1 ? sanitizedProgression.latestLevel2Result ?? null : null,
          },
          achievements: achMgr,
        });
        sanitizedProgression = {
          ...sanitizedProgression,
          unlockedAchievements: achMgr.serialize(),
          analyticsState: coord.serialize(),
        };
      }
    }

    return {
      status: 'valid',
      saveData: {
        schemaVersion: SAVE_SCHEMA_VERSION,
        gameVersion: typeof parsed.gameVersion === 'string' ? parsed.gameVersion : GAME_VERSION,
        currentLevelId: parsed.currentLevelId,
        completedLevelIds: verifiedCompletedIds,
        playerState: playerCheck.value,
        heatState: heatCheck.value,
        levelStates: cleanLevelStates,
        progressionState: sanitizedProgression,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      },
    };
  } catch {
    return { status: 'corrupted', saveData: null };
  }
}

export function cloneSavedHeatState(heatState: SavedHeatState): SavedHeatState {
  return {
    ...heatState,
    completedObjectiveIds: [...heatState.completedObjectiveIds],
    environmentState: heatState.environmentState ? { ...heatState.environmentState } : undefined,
    airflowState: heatState.airflowState ? { ...heatState.airflowState } : undefined,
    mechanicalState: heatState.mechanicalState
      ? {
          ...heatState.mechanicalState,
          assignments: { ...heatState.mechanicalState.assignments },
        }
      : undefined,
    barometricState: heatState.barometricState
      ? {
          ...heatState.barometricState,
          tubes: heatState.barometricState.tubes.map((t) => ({ ...t })),
        }
      : undefined,
    hypsometerState: heatState.hypsometerState
      ? {
          ...heatState.hypsometerState,
          recordedMeasurements: heatState.hypsometerState.recordedMeasurements.map((m) => ({
            ...m,
          })),
          coldDrift: heatState.hypsometerState.coldDrift
            ? { ...heatState.hypsometerState.coldDrift }
            : undefined,
        }
      : undefined,
    elevationState: heatState.elevationState
      ? {
          ...heatState.elevationState,
          importedMeasurements: heatState.elevationState.importedMeasurements.map((r) => ({
            ...r,
          })),
          journalEntries: heatState.elevationState.journalEntries.map((j) => ({
            ...j,
            tubeReadings: j.tubeReadings.map((tr) => ({ ...tr })),
          })),
        }
      : undefined,
    comparisonState: heatState.comparisonState
      ? {
          comparisonReviewed: heatState.comparisonState.comparisonReviewed,
          foothillSummary: heatState.comparisonState.foothillSummary
            ? { ...heatState.comparisonState.foothillSummary }
            : null,
          highRidgeSummary: heatState.comparisonState.highRidgeSummary
            ? { ...heatState.comparisonState.highRidgeSummary }
            : null,
        }
      : undefined,
    performanceState: heatState.performanceState
      ? { ...heatState.performanceState }
      : undefined,
    trialState: heatState.trialState ? { ...heatState.trialState } : undefined,
    summitTrialState: heatState.summitTrialState ? { ...heatState.summitTrialState } : undefined,
  };
}

export function createNewSaveData(
  levelId: string,
  completedLevelIds: string[] = [],
  playerState?: SavedPlayerState,
  heatState?: SavedHeatState,
  progressionState?: PersistedProgressionState,
  levelStates?: Record<string, SavedLevelStateEntry>,
): SaveData {
  const clonedLevelStates: Record<string, SavedLevelStateEntry> = {};
  if (levelStates) {
    for (const [lvlId, entry] of Object.entries(levelStates)) {
      clonedLevelStates[lvlId] = {
        playerState: entry.playerState ? { ...entry.playerState } : undefined,
        heatState: entry.heatState ? cloneSavedHeatState(entry.heatState) : undefined,
      };
    }
  }
  if (playerState || heatState) {
    clonedLevelStates[levelId] = {
      playerState: playerState ? { ...playerState } : undefined,
      heatState: heatState ? cloneSavedHeatState(heatState) : undefined,
    };
  }

  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    gameVersion: GAME_VERSION,
    currentLevelId: levelId,
    completedLevelIds: [...completedLevelIds],
    playerState: playerState ? { ...playerState } : undefined,
    heatState: heatState ? cloneSavedHeatState(heatState) : undefined,
    levelStates: clonedLevelStates,
    progressionState: progressionState
      ? {
          completedLevelIds: [...progressionState.completedLevelIds],
          unlockedLevelIds: [...progressionState.unlockedLevelIds],
          bestLevelResults: { ...progressionState.bestLevelResults },
          latestLevel1Result: progressionState.latestLevel1Result,
          latestLevel2Result: progressionState.latestLevel2Result ?? null,
          gameCompletionState: progressionState.gameCompletionState
            ? { ...progressionState.gameCompletionState }
            : undefined,
          unlockedAchievements: progressionState.unlockedAchievements.map((a) => ({ ...a })),
          analyticsState: progressionState.analyticsState,
        }
      : undefined,
    updatedAt: new Date().toISOString(),
  };
}

export function writeSaveData(saveData: SaveData): void {
  if (!isStorageAvailable()) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEYS.SAVE_DATA, JSON.stringify(saveData));
  } catch {
    // Ignore storage quota or restricted context errors cleanly.
  }
}

export function clearSaveData(): void {
  if (!isStorageAvailable()) {
    return;
  }
  try {
    window.localStorage.removeItem(STORAGE_KEYS.SAVE_DATA);
  } catch {
    // Ignore storage errors cleanly.
  }
}
