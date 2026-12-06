import { DEFAULT_AIRFLOW_CONFIG } from '../heat/AirflowConfiguration';
import { BellowsCyclePhase, isValidBellowsCyclePhase } from '../heat/AirflowState';
import { FurnaceOperatingState, isValidFurnaceOperatingState } from '../heat/FurnaceState';
import { DEFAULT_HEAT_CONFIG } from '../heat/HeatConfiguration';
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
  airflowState?: SavedAirflowState;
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

function parseSavedHeatState(raw: unknown): { valid: boolean; value?: SavedHeatState } {
  if (raw === undefined) {
    return { valid: true, value: undefined };
  }
  if (!raw || typeof raw !== 'object') {
    return { valid: false };
  }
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

  const airflowCheck = parseSavedAirflowState(candidate.airflowState);
  if (!airflowCheck.valid) {
    return { valid: false };
  }

  const clampedFuel = clamp(
    candidate.furnaceFuel,
    0,
    DEFAULT_HEAT_CONFIG.furnaceFuelCapacity,
  );

  return {
    valid: true,
    value: {
      playerCharcoal: clamp(
        candidate.playerCharcoal,
        0,
        DEFAULT_HEAT_CONFIG.playerInventoryCapacity,
      ),
      storageCharcoal: clamp(
        candidate.storageCharcoal,
        0,
        DEFAULT_HEAT_CONFIG.charcoalStorageCapacity,
      ),
      furnaceFuel: clampedFuel,
      furnaceTemperatureC: clamp(
        candidate.furnaceTemperatureC,
        DEFAULT_HEAT_CONFIG.ambientTemperatureC,
        DEFAULT_HEAT_CONFIG.maxTemperatureC,
      ),
      isLit: Boolean(candidate.isLit && clampedFuel > 0),
      operatingState: candidate.operatingState,
      currentObjectiveIndex: clamp(Math.floor(candidate.currentObjectiveIndex), 0, 12),
      completedObjectiveIds: completedIds,
      targetHoldSeconds: clamp(
        candidate.targetHoldSeconds,
        0,
        DEFAULT_HEAT_CONFIG.targetHoldDurationSeconds,
      ),
      tutorialCompleted: candidate.tutorialCompleted,
      airflowState: airflowCheck.value,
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
    if (parsed.schemaVersion !== SAVE_SCHEMA_VERSION) {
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

    const heatCheck = parseSavedHeatState(parsed.heatState);
    if (!heatCheck.valid) {
      return { status: 'corrupted', saveData: null };
    }

    return {
      status: 'valid',
      saveData: {
        schemaVersion: SAVE_SCHEMA_VERSION,
        gameVersion: typeof parsed.gameVersion === 'string' ? parsed.gameVersion : GAME_VERSION,
        currentLevelId: parsed.currentLevelId,
        completedLevelIds,
        playerState: playerCheck.value,
        heatState: heatCheck.value,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      },
    };
  } catch {
    return { status: 'corrupted', saveData: null };
  }
}

export function createNewSaveData(
  levelId: string,
  completedLevelIds: string[] = [],
  playerState?: SavedPlayerState,
  heatState?: SavedHeatState,
): SaveData {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    gameVersion: GAME_VERSION,
    currentLevelId: levelId,
    completedLevelIds: [...completedLevelIds],
    playerState: playerState ? { ...playerState } : undefined,
    heatState: heatState
      ? {
          ...heatState,
          completedObjectiveIds: [...heatState.completedObjectiveIds],
          airflowState: heatState.airflowState ? { ...heatState.airflowState } : undefined,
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
