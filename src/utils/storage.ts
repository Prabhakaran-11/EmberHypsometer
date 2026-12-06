import { STORAGE_KEYS } from './constants';

export interface GameSettings {
  masterVolume: number;
  ambientVolume: number;
  sfxVolume: number;
  muted: boolean;
  reducedParticles: boolean;
}

export interface SaveData {
  version: string;
  currentLevelId: string;
  updatedAt: string;
}

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.75,
  ambientVolume: 0.6,
  sfxVolume: 0.7,
  muted: false,
  reducedParticles: false,
};

function isStorageAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadSettings(): GameSettings {
  if (!isStorageAvailable()) {
    return { ...DEFAULT_SETTINGS };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) {
      return { ...DEFAULT_SETTINGS };
    }
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      masterVolume: typeof parsed.masterVolume === 'number' ? parsed.masterVolume : DEFAULT_SETTINGS.masterVolume,
      ambientVolume: typeof parsed.ambientVolume === 'number' ? parsed.ambientVolume : DEFAULT_SETTINGS.ambientVolume,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? parsed.sfxVolume : DEFAULT_SETTINGS.sfxVolume,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
      reducedParticles:
        typeof parsed.reducedParticles === 'boolean' ? parsed.reducedParticles : DEFAULT_SETTINGS.reducedParticles,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  if (!isStorageAvailable()) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or restricted context errors cleanly.
  }
}

export function loadSaveData(): SaveData | null {
  if (!isStorageAvailable()) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.SAVE_DATA);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (typeof parsed.currentLevelId !== 'string' || !parsed.currentLevelId) {
      return null;
    }
    return {
      version: typeof parsed.version === 'string' ? parsed.version : '0.1.0',
      currentLevelId: parsed.currentLevelId,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return null;
  }
}

export function hasSaveData(): boolean {
  return loadSaveData() !== null;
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
