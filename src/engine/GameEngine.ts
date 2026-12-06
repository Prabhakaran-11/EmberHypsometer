import { AudioManager } from '../audio/AudioManager';
import { InputManager } from '../input/InputManager';
import { getStationById, PLAYABLE_LEVELS, VALID_PLAYABLE_LEVEL_IDS } from '../levels/levelRegistry';
import { DEFAULT_FORGE_SPAWN } from '../physics/CollisionSystem';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { CanvasScaler, ScaledViewport } from '../rendering/CanvasScaler';
import { Renderer } from '../rendering/Renderer';
import { ForgePreviewScene } from '../scenes/ForgePreviewScene';
import { MenuPreviewScene } from '../scenes/MenuPreviewScene';
import {
  clearSaveData,
  createDefaultSettings,
  createNewSaveData,
  GameSettings,
  inspectSaveData,
  loadSettings,
  SaveData,
  saveSettings,
  writeSaveData,
} from '../utils/storage';
import { GameLoop } from './GameLoop';
import { GameStateManager } from './GameStateManager';
import { SceneManager } from './SceneManager';
import { EngineListener, EngineSnapshot } from './types';

export class GameEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly container: HTMLElement;
  private readonly scaler: CanvasScaler;
  private readonly renderer: Renderer;
  private readonly input: InputManager;
  private readonly physics: PhysicsWorld;
  private readonly stateManager: GameStateManager;
  private readonly sceneManager: SceneManager;
  private readonly forgePreviewScene: ForgePreviewScene;
  private readonly audio: AudioManager;
  private readonly loop: GameLoop;

  private readonly listeners: Set<EngineListener> = new Set();
  private resizeObserver: ResizeObserver | null = null;
  private readonly onWindowResizeBound: () => void;
  private readonly onFullscreenChangeBound: () => void;
  private readonly onBeforeUnloadBound: () => void;

  private settings: GameSettings;
  private saveData: SaveData | null = null;
  private corruptedSaveDetected = false;
  private activeLevelId: string = PLAYABLE_LEVELS[0].id;
  private showLevelIntro = false;
  private hoveredStationId: string | null = null;
  private selectedStationId: string | null = null;
  private nearbyStationId: string | null = null;
  private interactionMessage: string | null = null;
  private interactionMessageTimer = 0;
  private autoSaveElapsed = 0;
  private isFullscreen = false;
  private viewport: ScaledViewport;
  private destroyed = false;

  constructor(canvas: HTMLCanvasElement, container: HTMLElement) {
    this.canvas = canvas;
    this.container = container;
    this.scaler = new CanvasScaler();
    this.viewport = this.scaler.resize(this.canvas, this.container);

    this.renderer = new Renderer(this.canvas, this.scaler);
    this.input = new InputManager(this.canvas, this.scaler);
    this.physics = new PhysicsWorld();
    this.stateManager = new GameStateManager();
    this.sceneManager = new SceneManager();
    this.audio = new AudioManager();

    this.settings = loadSettings();
    this.audio.applySettings(this.settings);
    this.refreshSaveInspection();

    this.forgePreviewScene = new ForgePreviewScene();
    this.sceneManager.register('menu-preview', new MenuPreviewScene());
    this.sceneManager.register('forge-preview', this.forgePreviewScene);
    this.sceneManager.switchTo('menu-preview');
    this.audio.setSimulationState(false, false);

    this.onWindowResizeBound = this.handleResize.bind(this);
    this.onFullscreenChangeBound = this.handleFullscreenChange.bind(this);
    this.onBeforeUnloadBound = this.persistActivePlayerState.bind(this);

    window.addEventListener('resize', this.onWindowResizeBound);
    window.addEventListener('beforeunload', this.onBeforeUnloadBound);
    document.addEventListener('fullscreenchange', this.onFullscreenChangeBound);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.handleResize();
      });
      this.resizeObserver.observe(this.container);
    }

    this.loop = new GameLoop((dt) => this.stepFrame(dt));
    this.loop.start();
  }

  private refreshSaveInspection(): void {
    const result = inspectSaveData(VALID_PLAYABLE_LEVEL_IDS);
    this.saveData = result.saveData;
    this.corruptedSaveDetected = result.status === 'corrupted';
  }

  private persistActivePlayerState(): void {
    if (!this.saveData || this.sceneManager.getActiveSceneId() !== 'forge-preview') {
      return;
    }
    const playerState = this.forgePreviewScene.getPlayerSavedState();
    this.saveData = {
      ...this.saveData,
      currentLevelId: this.activeLevelId,
      playerState,
      updatedAt: new Date().toISOString(),
    };
    writeSaveData(this.saveData);
  }

  public subscribe(listener: EngineListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): EngineSnapshot {
    const playerPosition =
      this.sceneManager.getActiveSceneId() === 'forge-preview'
        ? this.forgePreviewScene.getPlayerSavedState()
        : { ...DEFAULT_FORGE_SPAWN };

    return {
      gameState: this.stateManager.getState(),
      previousState: this.stateManager.getReturnState(),
      activeSceneId: this.sceneManager.getActiveSceneId(),
      activeLevelId: this.activeLevelId,
      showLevelIntro: this.showLevelIntro,
      hoveredStationId: this.hoveredStationId,
      selectedStationId: this.selectedStationId,
      nearbyStationId: this.nearbyStationId,
      interactionMessage: this.interactionMessage,
      playerPosition,
      hasSaveData: this.saveData !== null,
      corruptedSaveDetected: this.corruptedSaveDetected,
      saveData: this.saveData
        ? {
            ...this.saveData,
            completedLevelIds: [...this.saveData.completedLevelIds],
            playerState: this.saveData.playerState ? { ...this.saveData.playerState } : undefined,
          }
        : null,
      settings: { ...this.settings },
      isFullscreen: this.isFullscreen,
      viewport: { ...this.viewport },
    };
  }

  public playHoverSfx(): void {
    this.audio.playUiHover();
  }

  public selectStation(stationId: string | null): void {
    this.selectedStationId = stationId;
    this.interactionMessage = null;
    this.interactionMessageTimer = 0;
    this.forgePreviewScene.setSelectedStationId(stationId);
    if (stationId) {
      this.forgePreviewScene.triggerInspectAnimation();
      this.audio.playStationInteract(stationId);
    } else {
      this.audio.playUiClick();
    }
    this.notify();
  }

  public requestNewGame(): void {
    this.audio.playUiClick();
    this.refreshSaveInspection();
    if (this.saveData !== null) {
      this.stateManager.setState('CONFIRM_NEW_GAME');
      this.notify();
      return;
    }
    this.startLevelSession(PLAYABLE_LEVELS[0].id, true, []);
  }

  public confirmNewGame(): void {
    this.audio.playUiClick();
    this.startLevelSession(PLAYABLE_LEVELS[0].id, true, []);
  }

  public continueGame(): void {
    this.refreshSaveInspection();
    if (!this.saveData) {
      this.notify();
      return;
    }
    this.audio.playUiClick();
    this.activeLevelId = this.saveData.currentLevelId;
    this.showLevelIntro = false;
    this.hoveredStationId = null;
    this.selectedStationId = null;
    this.interactionMessage = null;
    this.interactionMessageTimer = 0;

    this.physics.reset();
    this.sceneManager.switchTo('forge-preview');
    this.forgePreviewScene.spawnPlayer(this.saveData.playerState);
    this.nearbyStationId = this.forgePreviewScene.getNearbyStationId();
    this.stateManager.setState('FORGE_PREVIEW');
    this.audio.setSimulationState(true, false);
    this.notify();
  }

  public openLevelSelect(): void {
    this.audio.playUiClick();
    this.refreshSaveInspection();
    this.stateManager.setState('LEVEL_SELECT');
    this.notify();
  }

  public selectLevel(levelId: string): void {
    const level = PLAYABLE_LEVELS.find((lvl) => lvl.id === levelId);
    if (!level) return;

    const completed = this.saveData?.completedLevelIds ?? [];
    const isUnlocked = level.order === 1 || completed.includes(PLAYABLE_LEVELS[0].id);
    if (!isUnlocked) return;

    this.audio.playUiClick();
    this.startLevelSession(level.id, true, completed);
  }

  private startLevelSession(levelId: string, showIntro: boolean, completedIds: string[]): void {
    this.activeLevelId = levelId;
    this.showLevelIntro = showIntro;
    this.hoveredStationId = null;
    this.selectedStationId = null;
    this.interactionMessage = null;
    this.interactionMessageTimer = 0;

    this.physics.reset();
    this.sceneManager.switchTo('forge-preview');
    this.forgePreviewScene.resetPlayer();
    this.nearbyStationId = this.forgePreviewScene.getNearbyStationId();

    const freshSave = createNewSaveData(
      levelId,
      completedIds,
      this.forgePreviewScene.getPlayerSavedState(),
    );
    writeSaveData(freshSave);
    this.saveData = freshSave;
    this.corruptedSaveDetected = false;

    this.stateManager.setState('FORGE_PREVIEW');
    this.audio.setSimulationState(true, false);
    this.notify();
  }

  public dismissCorruptedSave(): void {
    this.audio.playUiClick();
    clearSaveData();
    this.corruptedSaveDetected = false;
    this.saveData = null;
    this.notify();
  }

  public dismissLevelIntro(): void {
    if (!this.showLevelIntro) return;
    this.audio.playUiClick();
    this.showLevelIntro = false;
    this.notify();
  }

  public openHowToPlay(): void {
    this.audio.playUiClick();
    this.stateManager.setState('HOW_TO_PLAY');
    this.notify();
  }

  public openSettings(): void {
    this.audio.playUiClick();
    this.stateManager.setState('SETTINGS');
    this.notify();
  }

  public requestExit(): void {
    this.audio.playUiClick();
    this.stateManager.setState('CONFIRM_EXIT');
    this.notify();
  }

  public confirmExit(): void {
    this.audio.playUiClick();
    this.persistActivePlayerState();
    this.stateManager.setState('EXITED');
    this.audio.setSimulationState(false, true);
    this.notify();
  }

  public returnFromExit(): void {
    this.audio.playUiClick();
    this.sceneManager.switchTo('menu-preview');
    this.stateManager.setState('MAIN_MENU');
    this.audio.setSimulationState(false, false);
    this.notify();
  }

  public closeOverlay(): void {
    this.audio.playUiClick();
    const next = this.stateManager.closeOverlay();
    this.audio.setSimulationState(
      this.sceneManager.getActiveSceneId() === 'forge-preview',
      next === 'PAUSED',
    );
    this.notify();
  }

  public pauseGame(): void {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW') return;
    this.persistActivePlayerState();
    this.audio.playUiClick();
    this.stateManager.setState('PAUSED');
    this.audio.setSimulationState(true, true);
    this.notify();
  }

  public resumeGame(): void {
    if (this.stateManager.getState() !== 'PAUSED') return;
    this.audio.playUiClick();
    this.stateManager.setState('FORGE_PREVIEW');
    this.audio.setSimulationState(true, false);
    this.notify();
  }

  public restartLevel(): void {
    this.audio.playUiClick();
    this.physics.reset();
    this.hoveredStationId = null;
    this.selectedStationId = null;
    this.interactionMessage = null;
    this.interactionMessageTimer = 0;

    this.sceneManager.switchTo('menu-preview');
    this.sceneManager.switchTo('forge-preview');
    this.forgePreviewScene.resetPlayer();
    this.nearbyStationId = this.forgePreviewScene.getNearbyStationId();
    this.persistActivePlayerState();

    this.showLevelIntro = true;
    this.stateManager.setState('FORGE_PREVIEW');
    this.audio.setSimulationState(true, false);
    this.notify();
  }

  public returnToMainMenu(): void {
    this.persistActivePlayerState();
    this.audio.playUiClick();
    this.physics.reset();
    this.showLevelIntro = false;
    this.hoveredStationId = null;
    this.selectedStationId = null;
    this.nearbyStationId = null;
    this.interactionMessage = null;
    this.interactionMessageTimer = 0;
    this.refreshSaveInspection();
    this.sceneManager.switchTo('menu-preview');
    this.stateManager.setState('MAIN_MENU');
    this.audio.setSimulationState(false, false);
    this.notify();
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    this.settings = {
      ...this.settings,
      ...partial,
    };
    saveSettings(this.settings);
    this.audio.applySettings(this.settings);
    this.notify();
  }

  public resetSettings(): void {
    this.audio.playUiClick();
    this.settings = createDefaultSettings();
    saveSettings(this.settings);
    this.audio.applySettings(this.settings);
    this.notify();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.updateSettings({ muted: !this.settings.muted });
  }

  public async toggleFullscreen(): Promise<void> {
    this.audio.playUiClick();
    if (typeof document === 'undefined') return;
    try {
      if (!document.fullscreenElement) {
        const target = this.container.parentElement ?? document.documentElement;
        await target.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Browser or iframe policy may block fullscreen; fail gracefully without crashing.
    }
  }

  private handleFullscreenChange(): void {
    if (this.destroyed) return;
    this.isFullscreen = typeof document !== 'undefined' && Boolean(document.fullscreenElement);
    this.handleResize();
  }

  private handleResize(): void {
    if (this.destroyed) return;
    this.viewport = this.scaler.resize(this.canvas, this.container);
    this.notify();
  }

  private handleActivateAttempt(selectedId: string | null, nearbyId: string | null): void {
    this.audio.playMechanismBlocked();
    const targetStation = getStationById(selectedId ?? nearbyId);
    if (targetStation) {
      this.interactionMessage = `${targetStation.label}: Mechanism activation is not yet available — puzzle systems arrive in later phases.`;
    } else {
      this.interactionMessage =
        'No mechanism selected — approach an apparatus and press E to inspect first.';
    }
    this.interactionMessageTimer = 4.2;
    this.notify();
  }

  private stepFrame(dt: number): void {
    if (this.destroyed) return;

    this.handleGlobalShortcuts();

    if (!this.stateManager.isSimulationPaused()) {
      const canControlPlayer =
        this.stateManager.getState() === 'FORGE_PREVIEW' && !this.showLevelIntro;

      if (this.interactionMessageTimer > 0) {
        this.interactionMessageTimer = Math.max(0, this.interactionMessageTimer - dt);
        if (this.interactionMessageTimer === 0 && this.interactionMessage !== null) {
          this.interactionMessage = null;
          this.notify();
        }
      }

      if (canControlPlayer) {
        this.autoSaveElapsed += dt;
        if (this.autoSaveElapsed >= 2.0) {
          this.autoSaveElapsed = 0;
          this.persistActivePlayerState();
        }
      }

      this.sceneManager.update({
        dt,
        input: this.input,
        physics: this.physics,
        particleDensity: this.settings.particleDensity,
        reducedMotion: this.settings.reducedMotion,
        activeLevelId: this.activeLevelId,
        canControlPlayer,
        onStationHover: canControlPlayer
          ? (stationId) => {
              this.hoveredStationId = stationId;
              if (stationId) {
                this.audio.playUiHover();
              }
              this.notify();
            }
          : undefined,
        onStationSelect: canControlPlayer
          ? (stationId) => {
              this.selectedStationId = stationId;
              this.interactionMessage = null;
              this.interactionMessageTimer = 0;
              if (stationId) {
                this.audio.playStationInteract(stationId);
              }
              this.notify();
            }
          : undefined,
        onNearbyStationChange: canControlPlayer
          ? (stationId) => {
              this.nearbyStationId = stationId;
              this.notify();
            }
          : undefined,
        onPlayerInspect: canControlPlayer
          ? (stationId) => {
              this.selectedStationId = stationId;
              this.interactionMessage = null;
              this.interactionMessageTimer = 0;
              this.audio.playStationInteract(stationId);
              this.notify();
            }
          : undefined,
        onPlayerActivateAttempt: canControlPlayer
          ? (selectedId, nearbyId) => {
              this.handleActivateAttempt(selectedId, nearbyId);
            }
          : undefined,
        onPlayerFootstep: canControlPlayer ? () => this.audio.playFootstep() : undefined,
        onPlayerJump: canControlPlayer ? () => this.audio.playJump() : undefined,
        onPlayerLand: canControlPlayer ? () => this.audio.playLand() : undefined,
        onEmberStir: () => this.audio.playEmberStir(),
      });
    }

    this.sceneManager.render(this.renderer);
    this.input.endFrame();
  }

  private handleGlobalShortcuts(): void {
    if (this.input.wasKeyJustPressed('Escape')) {
      const state = this.stateManager.getState();
      if (
        state === 'HOW_TO_PLAY' ||
        state === 'SETTINGS' ||
        state === 'LEVEL_SELECT' ||
        state === 'CONFIRM_NEW_GAME' ||
        state === 'CONFIRM_EXIT'
      ) {
        this.closeOverlay();
      } else if (state === 'FORGE_PREVIEW') {
        if (this.showLevelIntro) {
          this.dismissLevelIntro();
        } else {
          this.pauseGame();
        }
      } else if (state === 'PAUSED') {
        this.resumeGame();
      }
    }
  }

  private notify(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.persistActivePlayerState();
    this.destroyed = true;

    this.loop.stop();
    window.removeEventListener('resize', this.onWindowResizeBound);
    window.removeEventListener('beforeunload', this.onBeforeUnloadBound);
    document.removeEventListener('fullscreenchange', this.onFullscreenChangeBound);

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    this.input.destroy();
    this.sceneManager.destroy();
    this.renderer.destroy();
    this.audio.destroy();
    this.listeners.clear();
  }
}
