export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;
export const LOGICAL_ASPECT_RATIO = LOGICAL_WIDTH / LOGICAL_HEIGHT;

export const GAME_TITLE = 'Ember Hypsometer';
export const GAME_VERSION = '0.12.0';
export const GAME_PHASE = 'Phase 12';

export const SAVE_SCHEMA_VERSION = 1;
export const SETTINGS_SCHEMA_VERSION = 2;

export const MAX_DELTA_TIME = 0.05;

export const STORAGE_KEYS = {
  SAVE_DATA: 'ember_hypsometer_save_v1',
  SETTINGS: 'ember_hypsometer_settings_v1',
} as const;
