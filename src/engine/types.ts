import { ScaledViewport } from '../rendering/CanvasScaler';
import { GameSettings, SaveData, SavedPlayerState } from '../utils/storage';

export type GameState =
  | 'MAIN_MENU'
  | 'LEVEL_SELECT'
  | 'HOW_TO_PLAY'
  | 'SETTINGS'
  | 'CONFIRM_NEW_GAME'
  | 'CONFIRM_EXIT'
  | 'EXITED'
  | 'FORGE_PREVIEW'
  | 'PAUSED';

export type SceneId = 'menu-preview' | 'forge-preview';

export interface EngineSnapshot {
  gameState: GameState;
  previousState: GameState | null;
  activeSceneId: SceneId;
  activeLevelId: string;
  showLevelIntro: boolean;
  hoveredStationId: string | null;
  selectedStationId: string | null;
  nearbyStationId: string | null;
  interactionMessage: string | null;
  playerPosition: SavedPlayerState;
  hasSaveData: boolean;
  corruptedSaveDetected: boolean;
  saveData: SaveData | null;
  settings: GameSettings;
  isFullscreen: boolean;
  viewport: ScaledViewport;
}

export type EngineListener = (snapshot: EngineSnapshot) => void;
