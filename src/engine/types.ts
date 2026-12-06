import { ScaledViewport } from '../rendering/CanvasScaler';
import { GameSettings } from '../utils/storage';

export type GameState =
  | 'MAIN_MENU'
  | 'FORGE_PREVIEW'
  | 'HOW_TO_PLAY'
  | 'SETTINGS'
  | 'PAUSED';

export type SceneId = 'menu-preview' | 'forge-preview';

export interface EngineSnapshot {
  gameState: GameState;
  previousState: GameState | null;
  activeSceneId: SceneId;
  hasSaveData: boolean;
  settings: GameSettings;
  viewport: ScaledViewport;
}

export type EngineListener = (snapshot: EngineSnapshot) => void;
