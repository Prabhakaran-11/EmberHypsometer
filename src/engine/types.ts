import { BarometricSimulationSnapshot } from '../barometric/BarometricSimulation';
import { HighAltitudeExperimentSnapshot } from '../elevation/HighAltitudeExperimentController';
import { ElevationCalculationSnapshot } from '../elevation/ElevationState';
import { HeatSystemSnapshot } from '../heat/HeatSystem';
import { HypsometerSnapshot } from '../hypsometer/HypsometerState';
import { InteractionState } from '../interaction/InteractionTypes';
import { MechanicalSimulationSnapshot } from '../mechanics/MechanicalSimulation';
import {
  EndingSequenceSnapshot,
} from '../progression/EndingSequenceController';
import { FinalScientificReportData } from '../progression/FinalScientificReportGenerator';
import {
  LevelCompletionSnapshot,
  UnlockedAchievementEvent,
} from '../progression/LevelResult';
import { ScaledViewport } from '../rendering/CanvasScaler';
import { GameSettings, SaveData, SavedPlayerState } from '../utils/storage';

export type GameState =
  | 'MAIN_MENU'
  | 'LEVEL_SELECT'
  | 'HOW_TO_PLAY'
  | 'SETTINGS'
  | 'CONFIRM_NEW_GAME'
  | 'CONFIRM_EXIT'
  | 'CONFIRM_RESET_PROFILE'
  | 'EXITED'
  | 'FORGE_PREVIEW'
  | 'PAUSED'
  | 'GAME_ENDING'
  | 'FINAL_GAME_RESULTS'
  | 'FINAL_SCIENTIFIC_REPORT'
  | 'CREDITS'
  | 'ACHIEVEMENT_GALLERY'
  | 'PERFORMANCE_ANALYTICS';

export type SceneId = 'menu-preview' | 'forge-preview' | 'high-ridge-hearth';

export interface EngineSnapshot {
  gameState: GameState;
  previousState: GameState | null;
  activeSceneId: SceneId;
  activeLevelId: string;
  showLevelIntro: boolean;
  hoveredStationId: string | null;
  selectedStationId: string | null;
  selectedStationState: InteractionState | null;
  nearbyStationId: string | null;
  nearbyStationIds: string[];
  nearbyDistance: number | null;
  interactionMessage: string | null;
  playerPosition: SavedPlayerState;
  heat: HeatSystemSnapshot;
  mechanics: MechanicalSimulationSnapshot;
  barometric: BarometricSimulationSnapshot;
  hypsometer: HypsometerSnapshot;
  elevation: ElevationCalculationSnapshot;
  highAltitudeExperiment: HighAltitudeExperimentSnapshot;
  levelCompletion: LevelCompletionSnapshot;
  finalScientificReport: FinalScientificReportData;
  endingSequence: EndingSequenceSnapshot;
  completionScreenOpen: boolean;
  activeAchievementToast: UnlockedAchievementEvent | null;
  furnacePanelOpen: boolean;
  bellowsPanelOpen: boolean;
  gearPanelOpen: boolean;
  barometricPanelOpen: boolean;
  hypsometerPanelOpen: boolean;
  elevationPanelOpen: boolean;
  weatherStationPanelOpen: boolean;
  windShieldPanelOpen: boolean;
  debugEnabled: boolean;
  fps: number;
  hasSaveData: boolean;
  corruptedSaveDetected: boolean;
  saveData: SaveData | null;
  settings: GameSettings;
  isFullscreen: boolean;
  viewport: ScaledViewport;
}

export type EngineListener = (snapshot: EngineSnapshot) => void;
