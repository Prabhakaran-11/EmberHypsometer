import { AudioManager } from '../audio/AudioManager';
import { HeatSystem } from '../heat/HeatSystem';
import { InputManager } from '../input/InputManager';
import { InteractionAttemptResult } from '../interaction/InteractionTypes';
import { PLAYABLE_LEVELS, VALID_PLAYABLE_LEVEL_IDS } from '../levels/levelRegistry';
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
  SavedHeatState,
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
  private readonly heatSystem: HeatSystem;
  private readonly loop: GameLoop;

  private readonly listeners: Set<EngineListener> = new Set();
  private resizeObserver: ResizeObserver | null = null;
  private readonly onWindowResizeBound: () => void;
  private readonly onFullscreenChangeBound: () => void;
  private readonly onBeforeUnloadBound: () => void;
  private readonly onVisibilityChangeBound: () => void;

  private settings: GameSettings;
  private saveData: SaveData | null = null;
  private corruptedSaveDetected = false;
  private activeLevelId: string = PLAYABLE_LEVELS[0].id;
  private showLevelIntro = false;
  private hoveredStationId: string | null = null;
  private selectedStationId: string | null = null;
  private nearbyStationId: string | null = null;
  private nearbyStationIds: string[] = [];
  private nearbyDistance: number | null = null;
  private interactionMessage: string | null = null;
  private interactionMessageTimer = 0;
  private furnacePanelOpen = false;
  private bellowsPanelOpen = false;
  private autoSaveElapsed = 0;
  private hudSyncElapsed = 0;
  private lastHudSyncKey = '';
  private isPageHidden = false;
  private debugEnabled = false;
  private fps = 60;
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
    this.heatSystem = new HeatSystem();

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
    this.onVisibilityChangeBound = this.handleVisibilityChange.bind(this);

    window.addEventListener('resize', this.onWindowResizeBound);
    window.addEventListener('beforeunload', this.onBeforeUnloadBound);
    document.addEventListener('fullscreenchange', this.onFullscreenChangeBound);
    document.addEventListener('visibilitychange', this.onVisibilityChangeBound);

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

  private buildSavedHeatState(): SavedHeatState {
    const snap = this.heatSystem.getSnapshot();
    const airflow = this.heatSystem.resources.airflow;
    return {
      playerCharcoal: snap.playerCharcoal,
      storageCharcoal: snap.storageCharcoal,
      furnaceFuel: snap.furnaceFuel,
      furnaceTemperatureC: snap.temperatureC,
      isLit: snap.isLit,
      operatingState: snap.operatingState,
      currentObjectiveIndex: snap.objectiveIndex,
      completedObjectiveIds: [...snap.completedObjectiveIds],
      targetHoldSeconds: snap.targetHoldSeconds,
      tutorialCompleted: snap.tutorialCompleted,
      airflowState: {
        generatedAirflowPct: snap.generatedAirflowPct,
        draftOpeningPct: snap.draftOpeningPct,
        normalizedPressure: snap.normalizedAirPressure,
        bellowsPhase: snap.bellowsPhase,
        pumpCooldownRemaining: snap.pumpCooldownRemaining,
        pumpCount: snap.pumpCount,
        draftAdjusted: airflow.draft.hasBeenAdjusted(),
        optimalAirflowHoldSeconds: snap.optimalAirflowHoldSeconds,
        equilibriumHoldSeconds: snap.equilibriumHoldSeconds,
        bellowsOperated:
          snap.pumpCount > 0 ||
          airflow.draft.hasBeenAdjusted() ||
          snap.objectiveIndex > 8,
      },
    };
  }

  private persistActivePlayerState(): void {
    if (!this.saveData || this.sceneManager.getActiveSceneId() !== 'forge-preview') {
      return;
    }
    const playerState = this.forgePreviewScene.getPlayerSavedState();
    const heatState = this.buildSavedHeatState();
    this.saveData = {
      ...this.saveData,
      currentLevelId: this.activeLevelId,
      playerState,
      heatState,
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
    const isForgeActive = this.sceneManager.getActiveSceneId() === 'forge-preview';
    const playerPosition = isForgeActive
      ? this.forgePreviewScene.getPlayerSavedState()
      : { ...DEFAULT_FORGE_SPAWN };
    const heat = this.heatSystem.getSnapshot();

    return {
      gameState: this.stateManager.getState(),
      previousState: this.stateManager.getReturnState(),
      activeSceneId: this.sceneManager.getActiveSceneId(),
      activeLevelId: this.activeLevelId,
      showLevelIntro: this.showLevelIntro,
      hoveredStationId: this.hoveredStationId,
      selectedStationId: this.selectedStationId,
      selectedStationState: isForgeActive
        ? this.forgePreviewScene.getSelectedStationState()
        : null,
      nearbyStationId: this.nearbyStationId,
      nearbyStationIds: [...this.nearbyStationIds],
      nearbyDistance: this.nearbyDistance,
      interactionMessage: this.interactionMessage,
      playerPosition,
      heat,
      furnacePanelOpen: this.furnacePanelOpen,
      bellowsPanelOpen: this.bellowsPanelOpen,
      debugEnabled: this.debugEnabled,
      fps: Math.round(this.fps),
      hasSaveData: this.saveData !== null,
      corruptedSaveDetected: this.corruptedSaveDetected,
      saveData: this.saveData
        ? {
            ...this.saveData,
            completedLevelIds: [...this.saveData.completedLevelIds],
            playerState: this.saveData.playerState ? { ...this.saveData.playerState } : undefined,
            heatState: this.saveData.heatState
              ? {
                  ...this.saveData.heatState,
                  completedObjectiveIds: [...this.saveData.heatState.completedObjectiveIds],
                  airflowState: this.saveData.heatState.airflowState
                    ? { ...this.saveData.heatState.airflowState }
                    : undefined,
                }
              : undefined,
          }
        : null,
      settings: { ...this.settings },
      isFullscreen: this.isFullscreen,
      viewport: { ...this.viewport },
    };
  }

  private syncNearbyFromScene(): void {
    this.nearbyStationId = this.forgePreviewScene.getNearbyStationId();
    this.nearbyStationIds = this.forgePreviewScene.getNearbyStationIds();
    this.nearbyDistance = this.forgePreviewScene.getNearestDistance();
  }

  public playHoverSfx(): void {
    this.audio.playUiHover();
  }

  public selectStation(stationId: string | null): void {
    const prevId = this.selectedStationId;
    this.selectedStationId = stationId;
    this.interactionMessage = null;
    this.interactionMessageTimer = 0;
    if (stationId !== 'cinder-hearth' && this.furnacePanelOpen) {
      this.furnacePanelOpen = false;
    }
    if (stationId !== 'bellows-assembly' && this.bellowsPanelOpen) {
      this.bellowsPanelOpen = false;
    }
    this.forgePreviewScene.setSelectedStationId(stationId);
    if (stationId) {
      this.forgePreviewScene.triggerInspectAnimation();
      if (prevId === null) {
        this.audio.playPanelOpen();
      } else if (prevId !== stationId) {
        this.audio.playEquipmentSelect();
      }
      this.audio.playStationInteract(stationId);
    } else if (prevId !== null) {
      this.audio.playPanelClose();
    } else {
      this.audio.playUiClick();
    }
    this.notify();
  }

  public cycleNearbyStation(): void {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW' || this.showLevelIntro) return;
    const nextId = this.forgePreviewScene.cycleNearbyTarget();
    this.syncNearbyFromScene();
    if (nextId) {
      this.audio.playEquipmentSelect();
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
    this.syncNearbyFromScene();

    this.heatSystem.reset();
    if (this.saveData.heatState) {
      this.heatSystem.restore(this.saveData.heatState);
    }
    this.heatSystem.evaluateObjectives(this.nearbyStationIds);
    this.furnacePanelOpen = false;
    this.bellowsPanelOpen = false;
    const heatSnap = this.heatSystem.getSnapshot();
    this.audio.setFurnaceAudioState(heatSnap.operatingState, heatSnap.normalizedHeat);
    this.audio.setAirflowAudioState(
      heatSnap.effectiveAirflowPct,
      heatSnap.draftOpeningPct,
      heatSnap.airflowBand,
    );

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
    this.heatSystem.reset();
    this.furnacePanelOpen = false;
    this.bellowsPanelOpen = false;
    this.sceneManager.switchTo('forge-preview');
    this.forgePreviewScene.resetPlayer();
    this.syncNearbyFromScene();
    this.heatSystem.evaluateObjectives(this.nearbyStationIds);
    const heatSnap = this.heatSystem.getSnapshot();
    this.audio.setFurnaceAudioState(heatSnap.operatingState, heatSnap.normalizedHeat);
    this.audio.setAirflowAudioState(
      heatSnap.effectiveAirflowPct,
      heatSnap.draftOpeningPct,
      heatSnap.airflowBand,
    );

    const freshSave = createNewSaveData(
      levelId,
      completedIds,
      this.forgePreviewScene.getPlayerSavedState(),
      this.buildSavedHeatState(),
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
    this.heatSystem.reset();
    this.furnacePanelOpen = false;
    this.bellowsPanelOpen = false;
    this.hoveredStationId = null;
    this.selectedStationId = null;
    this.interactionMessage = null;
    this.interactionMessageTimer = 0;

    this.sceneManager.switchTo('menu-preview');
    this.sceneManager.switchTo('forge-preview');
    this.forgePreviewScene.resetPlayer();
    this.syncNearbyFromScene();
    this.heatSystem.evaluateObjectives(this.nearbyStationIds);
    const heatSnap = this.heatSystem.getSnapshot();
    this.audio.setFurnaceAudioState(heatSnap.operatingState, heatSnap.normalizedHeat);
    this.audio.setAirflowAudioState(
      heatSnap.effectiveAirflowPct,
      heatSnap.draftOpeningPct,
      heatSnap.airflowBand,
    );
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
    this.furnacePanelOpen = false;
    this.bellowsPanelOpen = false;
    this.showLevelIntro = false;
    this.hoveredStationId = null;
    this.selectedStationId = null;
    this.nearbyStationId = null;
    this.nearbyStationIds = [];
    this.nearbyDistance = null;
    this.debugEnabled = false;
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

  public closeFurnacePanel(): void {
    if (!this.furnacePanelOpen) return;
    this.furnacePanelOpen = false;
    this.audio.playPanelClose();
    this.notify();
  }

  public closeBellowsPanel(): void {
    if (!this.bellowsPanelOpen) return;
    this.bellowsPanelOpen = false;
    this.audio.playPanelClose();
    this.notify();
  }

  public pumpBellows(): void {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW' || this.showLevelIntro) return;
    if (!this.forgePreviewScene.isStationInRange('bellows-assembly')) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage('Out of range — jump onto Charcoal Storage to operate the Bellows.');
      this.notify();
      return;
    }

    const res = this.heatSystem.pumpBellows();
    const snap = this.heatSystem.getSnapshot();
    this.audio.setAirflowAudioState(
      snap.effectiveAirflowPct,
      snap.draftOpeningPct,
      snap.airflowBand,
    );

    if (res.pumped) {
      this.audio.playBellowsCompress();
      this.forgePreviewScene.triggerBellowsPumpVisual();
      if (snap.airflowBand === 'excessive') {
        this.audio.playExcessiveAirflowWarning();
      }
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.setTransientMessage(res.message);
    this.notify();
  }

  public setDraftOpening(nextPct: number): void {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW' || this.showLevelIntro) return;
    if (!this.forgePreviewScene.isStationInRange('bellows-assembly')) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage('Out of range — approach the Bellows Assembly to adjust the draft vent.');
      this.notify();
      return;
    }

    const res = this.heatSystem.setDraftOpeningPct(nextPct);
    const snap = this.heatSystem.getSnapshot();
    this.audio.setAirflowAudioState(
      snap.effectiveAirflowPct,
      snap.draftOpeningPct,
      snap.airflowBand,
    );
    if (res.changed) {
      this.audio.playDraftVentMove();
      this.persistActivePlayerState();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.setTransientMessage(res.message, 3.2);
    this.notify();
  }

  public collectCharcoalAtStorage(): void {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW' || this.showLevelIntro) return;
    if (!this.forgePreviewScene.isStationInRange('charcoal-storage')) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage('Move closer to Charcoal Storage to collect charcoal.');
      this.notify();
      return;
    }

    const res = this.heatSystem.collectCharcoal();
    if (res.collected > 0) {
      this.audio.playCharcoalCollect();
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.setTransientMessage(res.message);
    this.notify();
  }

  public loadCharcoalIntoFurnace(): void {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW' || this.showLevelIntro) return;
    if (!this.forgePreviewScene.isStationInRange('cinder-hearth')) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage('Out of range — step up to Cinder Hearth to load charcoal.');
      this.notify();
      return;
    }

    const res = this.heatSystem.loadCharcoal();
    if (res.loaded > 0) {
      this.audio.playCharcoalLoad();
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.setTransientMessage(res.message);
    this.notify();
  }

  public igniteFurnace(): void {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW' || this.showLevelIntro) return;
    if (!this.forgePreviewScene.isStationInRange('cinder-hearth')) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage('Out of range — step up to Cinder Hearth to ignite the furnace.');
      this.notify();
      return;
    }

    const res = this.heatSystem.igniteFurnace();
    if (res.ok) {
      this.audio.playFurnaceIgnite();
      this.forgePreviewScene.triggerInspectAnimation();
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.setTransientMessage(res.message);
    this.notify();
  }

  public extinguishFurnace(): void {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW' || this.showLevelIntro) return;
    if (!this.forgePreviewScene.isStationInRange('cinder-hearth')) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage('Out of range — step up to Cinder Hearth to extinguish the furnace.');
      this.notify();
      return;
    }

    const res = this.heatSystem.extinguishFurnace();
    if (res.ok) {
      this.audio.playFurnaceExtinguish();
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    this.setTransientMessage(res.message);
    this.notify();
  }

  private setTransientMessage(message: string, duration = 4.2): void {
    this.interactionMessage = message;
    this.interactionMessageTimer = duration;
  }

  private handleVisibilityChange(): void {
    if (this.destroyed || typeof document === 'undefined') return;
    this.isPageHidden = document.hidden;
    if (document.hidden) {
      this.persistActivePlayerState();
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

  private handleOperationalStationAction(stationId: string, viaActivateKey = false): void {
    if (stationId === 'charcoal-storage') {
      this.selectedStationId = stationId;
      this.forgePreviewScene.setSelectedStationId(stationId);
      this.furnacePanelOpen = false;
      this.bellowsPanelOpen = false;
      this.collectCharcoalAtStorage();
      return;
    }

    if (stationId === 'cinder-hearth') {
      if (!this.forgePreviewScene.isStationInRange('cinder-hearth')) {
        this.audio.playMechanismBlocked();
        this.setTransientMessage('Out of range — step up to Cinder Hearth to open Furnace Controls.');
        this.notify();
        return;
      }
      this.selectedStationId = stationId;
      this.forgePreviewScene.setSelectedStationId(stationId);
      this.bellowsPanelOpen = false;
      this.furnacePanelOpen = !this.furnacePanelOpen;
      if (this.furnacePanelOpen) {
        this.audio.playPanelOpen();
      } else {
        this.audio.playPanelClose();
      }
      this.notify();
      return;
    }

    if (stationId === 'bellows-assembly') {
      if (!this.forgePreviewScene.isStationInRange('bellows-assembly')) {
        this.audio.playMechanismBlocked();
        this.setTransientMessage('Out of range — approach the Bellows Assembly to operate airflow.');
        this.notify();
        return;
      }
      this.selectedStationId = stationId;
      this.forgePreviewScene.setSelectedStationId(stationId);
      this.furnacePanelOpen = false;
      this.heatSystem.markBellowsOperated();
      const objRes = this.heatSystem.evaluateObjectives(this.nearbyStationIds);
      if (objRes.objectiveCompleted) {
        this.audio.playObjectiveComplete();
      }

      if (viaActivateKey) {
        if (!this.bellowsPanelOpen) {
          this.bellowsPanelOpen = true;
          this.audio.playPanelOpen();
        }
        this.pumpBellows();
        return;
      }

      this.bellowsPanelOpen = !this.bellowsPanelOpen;
      if (this.bellowsPanelOpen) {
        this.audio.playPanelOpen();
      } else {
        this.audio.playPanelClose();
      }
      this.notify();
    }
  }

  private handleActivateAttempt(result: InteractionAttemptResult): void {
    if (
      result.outcome === 'activated' &&
      result.interactable &&
      (result.interactable.id === 'charcoal-storage' ||
        result.interactable.id === 'cinder-hearth' ||
        result.interactable.id === 'bellows-assembly')
    ) {
      this.handleOperationalStationAction(result.interactable.id, true);
      return;
    }

    if (result.outcome === 'locked') {
      this.audio.playLockedMechanism();
    } else {
      this.audio.playMechanismBlocked();
    }
    this.setTransientMessage(
      result.message ??
        'No equipment nearby or selected — approach an apparatus and press E to inspect.',
    );
    this.notify();
  }

  private stepFrame(dt: number): void {
    if (this.destroyed || this.isPageHidden) return;

    if (dt > 0) {
      const instantFps = Math.min(240, 1 / Math.max(dt, 0.001));
      this.fps = this.fps * 0.9 + instantFps * 0.1;
    }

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
        const heatEvents = this.heatSystem.step(dt, this.nearbyStationIds);
        const heatSnap = this.heatSystem.getSnapshot();
        this.audio.setFurnaceAudioState(heatSnap.operatingState, heatSnap.normalizedHeat);
        this.audio.setAirflowAudioState(
          heatSnap.effectiveAirflowPct,
          heatSnap.draftOpeningPct,
          heatSnap.airflowBand,
        );

        if (heatEvents.fuelDepletedNow) {
          this.audio.playFuelDepleted();
        }
        if (heatEvents.enteredOverheating) {
          this.audio.playOverheatWarning();
        }
        if (heatEvents.enteredExcessiveAirflow) {
          this.audio.playExcessiveAirflowWarning();
        }
        if (heatEvents.enteredExpanding) {
          this.audio.playBellowsExpand();
        }
        if (heatEvents.objectiveCompleted) {
          this.audio.playObjectiveComplete();
          if (heatEvents.tutorialJustCompleted) {
            this.setTransientMessage(
              'Tutorial Complete! Hearth stabilized (850–950°C) under Optimal 60–80% airflow.',
              6.0,
            );
          }
        }

        const syncKey = `${Math.round(heatSnap.temperatureC)}|${heatSnap.operatingState}|${heatSnap.furnaceFuel.toFixed(1)}|${heatSnap.playerCharcoal}|${heatSnap.storageCharcoal}|${Math.round(heatSnap.effectiveAirflowPct)}|${heatSnap.draftOpeningPct}|${heatSnap.bellowsPhase}|${heatSnap.pumpCooldownRemaining.toFixed(1)}|${heatSnap.objectiveIndex}|${heatSnap.targetHoldSeconds.toFixed(1)}|${heatSnap.optimalAirflowHoldSeconds.toFixed(1)}|${heatSnap.equilibriumHoldSeconds.toFixed(1)}|${heatSnap.activeWarning?.code ?? ''}`;
        this.hudSyncElapsed += dt;
        if (
          syncKey !== this.lastHudSyncKey &&
          (this.hudSyncElapsed >= 0.1 ||
            heatEvents.fuelDepletedNow ||
            heatEvents.enteredOverheating ||
            heatEvents.enteredExcessiveAirflow ||
            heatEvents.enteredExpanding ||
            heatEvents.objectiveCompleted !== null)
        ) {
          this.lastHudSyncKey = syncKey;
          this.hudSyncElapsed = 0;
          this.notify();
        }

        this.autoSaveElapsed += dt;
        if (this.autoSaveElapsed >= 2.0) {
          this.autoSaveElapsed = 0;
          this.persistActivePlayerState();
        }
      }

      const currentHeatSnapshot = this.heatSystem.getSnapshot();

      this.sceneManager.update({
        dt,
        input: this.input,
        physics: this.physics,
        particleDensity: this.settings.particleDensity,
        reducedMotion: this.settings.reducedMotion,
        activeLevelId: this.activeLevelId,
        canControlPlayer,
        selectedStationId: this.selectedStationId,
        heatSnapshot: currentHeatSnapshot,
        debugEnabled: this.debugEnabled,
        fps: Math.round(this.fps),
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
              const prevId = this.selectedStationId;
              this.selectedStationId = stationId;
              this.interactionMessage = null;
              this.interactionMessageTimer = 0;
              if (stationId !== 'cinder-hearth' && this.furnacePanelOpen) {
                this.furnacePanelOpen = false;
              }
              if (stationId !== 'bellows-assembly' && this.bellowsPanelOpen) {
                this.bellowsPanelOpen = false;
              }
              if (stationId) {
                if (prevId === null) {
                  this.audio.playPanelOpen();
                } else if (prevId !== stationId) {
                  this.audio.playEquipmentSelect();
                }
                this.audio.playStationInteract(stationId);
              } else if (prevId !== null) {
                this.audio.playPanelClose();
              }
              this.notify();
            }
          : undefined,
        onNearbyStationsUpdate: canControlPlayer
          ? (focusedId, eligibleIds, nearestDistance) => {
              this.nearbyStationId = focusedId;
              this.nearbyStationIds = eligibleIds;
              this.nearbyDistance = nearestDistance;
              if (this.furnacePanelOpen && !eligibleIds.includes('cinder-hearth')) {
                this.furnacePanelOpen = false;
                this.audio.playPanelClose();
              }
              if (this.bellowsPanelOpen && !eligibleIds.includes('bellows-assembly')) {
                this.bellowsPanelOpen = false;
                this.audio.playPanelClose();
              }
              const objRes = this.heatSystem.evaluateObjectives(eligibleIds);
              if (objRes.objectiveCompleted) {
                this.audio.playObjectiveComplete();
              }
              this.notify();
            }
          : undefined,
        onPlayerInspect: canControlPlayer
          ? (stationId) => {
              if (
                stationId === 'charcoal-storage' ||
                stationId === 'cinder-hearth' ||
                stationId === 'bellows-assembly'
              ) {
                this.handleOperationalStationAction(stationId, false);
                return;
              }
              const prevId = this.selectedStationId;
              this.selectedStationId = stationId;
              this.interactionMessage = null;
              this.interactionMessageTimer = 0;
              if (prevId === null) {
                this.audio.playPanelOpen();
              } else if (prevId !== stationId) {
                this.audio.playEquipmentSelect();
              }
              this.audio.playStationInteract(stationId);
              this.notify();
            }
          : undefined,
        onPlayerActivateAttempt: canControlPlayer
          ? (result) => {
              this.handleActivateAttempt(result);
            }
          : undefined,
        onPlayerCycleNearby: canControlPlayer
          ? (focusedId) => {
              this.syncNearbyFromScene();
              if (focusedId) {
                this.audio.playEquipmentSelect();
              }
              this.notify();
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
    if (
      this.input.wasKeyJustPressed('F3') &&
      this.stateManager.getState() === 'FORGE_PREVIEW' &&
      !this.showLevelIntro
    ) {
      this.debugEnabled = !this.debugEnabled;
      this.audio.playUiClick();
      this.notify();
    }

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
        } else if (this.bellowsPanelOpen) {
          this.closeBellowsPanel();
        } else if (this.furnacePanelOpen) {
          this.closeFurnacePanel();
        } else if (this.selectedStationId !== null) {
          this.selectStation(null);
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
    document.removeEventListener('visibilitychange', this.onVisibilityChangeBound);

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
