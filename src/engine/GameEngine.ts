import { AudioManager } from '../audio/AudioManager';
import { TubeId } from '../barometric/BarometricConfiguration';
import { HeatSystem } from '../heat/HeatSystem';
import {
  HypsometerProbeSource,
  ReferenceStandardId,
} from '../hypsometer/HypsometerConfiguration';
import { InputManager } from '../input/InputManager';
import { InteractionAttemptResult } from '../interaction/InteractionTypes';
import { PLAYABLE_LEVELS, VALID_PLAYABLE_LEVEL_IDS } from '../levels/levelRegistry';
import {
  LEVEL_1_ID,
  LEVEL_2_COMING_SOON_NOTICE,
  LEVEL_2_ID,
} from '../progression/LevelProgressionManager';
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
  private gearPanelOpen = false;
  private barometricPanelOpen = false;
  private hypsometerPanelOpen = false;
  private elevationPanelOpen = false;
  private completionScreenOpen = false;
  private lastNotifiedAchievementId: string | null = null;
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
    const mechSnap = this.heatSystem.mechanics.getSnapshot();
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
      mechanicalState: {
        assignments: this.heatSystem.mechanics.getInstalledAssignments(),
        driveRunning: mechSnap.driveRunning,
        transmissionEngaged: mechSnap.transmissionEngaged,
        puzzleHoldSeconds: mechSnap.puzzleRequirements.holdSeconds,
        puzzleSolved: mechSnap.puzzleRequirements.puzzleSolved,
        hintLevel: mechSnap.hintLevel,
        gearPanelInspected: snap.gearPanelInspected,
        automatedAirflowHoldSeconds: snap.automatedAirflowHoldSeconds,
        automatedEquilibriumHoldSeconds: snap.automatedEquilibriumHoldSeconds,
      },
      barometricState: (() => {
        const baro = this.heatSystem.barometric.getSnapshot();
        return {
          atmosphericPressureKpa: baro.atmosphericPressureKpa,
          reservoirMl: baro.reservoirMl,
          totalEvaporatedMl: baro.totalEvaporatedMl,
          selectedTubeId: baro.selectedTubeId,
          stableBoilingHoldSeconds: baro.stableBoilingHoldSeconds,
          panelInspected: baro.panelInspected,
          experimentCompleted: baro.experimentCompleted,
          anyValveAdjusted: baro.anyValveAdjusted,
          tubes: baro.tubes.map((t) => ({
            id: t.id,
            waterMl: t.waterMl,
            temperatureC: t.temperatureC,
            valvePct: t.valvePct,
            recordedTempC: t.recordedTempC,
            recordedAtSeconds: t.recordedAtSeconds,
          })),
        };
      })(),
      hypsometerState: (() => {
        const hypso = this.heatSystem.hypsometer.getSnapshot();
        return {
          activeSource: hypso.activeSource,
          estimatedOffsetC: hypso.estimatedOffsetC,
          estimatedScaleFactor: hypso.estimatedScaleFactor,
          refAVerified: hypso.refAVerified,
          refBVerified: hypso.refBVerified,
          calibrationConfirmed: hypso.calibrationConfirmed,
          panelInspected: hypso.panelInspected,
          analysisCompleted: hypso.analysisCompleted,
          hintLevel: hypso.hintLevel,
          recordedMeasurements: hypso.recordedMeasurements.map((m) => ({ ...m })),
        };
      })(),
      elevationState: this.heatSystem.elevation.getPersistedState(),
      performanceState: this.heatSystem.progression.tracker.serialize(),
      trialState: this.heatSystem.progression.serializeTrial(),
    };
  }

  private persistActivePlayerState(): void {
    if (!this.saveData || this.sceneManager.getActiveSceneId() !== 'forge-preview') {
      return;
    }
    const playerState = this.forgePreviewScene.getPlayerSavedState();
    const heatState = this.buildSavedHeatState();
    const progressionState = this.heatSystem.progression.serializeProgression();
    this.saveData = {
      ...this.saveData,
      currentLevelId: this.activeLevelId,
      completedLevelIds: [...progressionState.completedLevelIds],
      playerState,
      heatState,
      progressionState,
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
    const mechanics = this.heatSystem.mechanics.getSnapshot();
    const barometric = this.heatSystem.barometric.getSnapshot();
    const hypsometer = this.heatSystem.hypsometer.getSnapshot();
    const elevation = this.heatSystem.getElevationSnapshot();
    const levelCompletion = this.heatSystem.getLevelCompletionSnapshot();
    const activeAchievementToast = this.heatSystem.progression.achievements.peekNotification();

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
      mechanics,
      barometric,
      hypsometer,
      elevation,
      levelCompletion,
      completionScreenOpen: this.completionScreenOpen,
      activeAchievementToast,
      furnacePanelOpen: this.furnacePanelOpen,
      bellowsPanelOpen: this.bellowsPanelOpen,
      gearPanelOpen: this.gearPanelOpen,
      barometricPanelOpen: this.barometricPanelOpen,
      hypsometerPanelOpen: this.hypsometerPanelOpen,
      elevationPanelOpen: this.elevationPanelOpen,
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
                  mechanicalState: this.saveData.heatState.mechanicalState
                    ? {
                        ...this.saveData.heatState.mechanicalState,
                        assignments: { ...this.saveData.heatState.mechanicalState.assignments },
                      }
                    : undefined,
                  barometricState: this.saveData.heatState.barometricState
                    ? {
                        ...this.saveData.heatState.barometricState,
                        tubes: this.saveData.heatState.barometricState.tubes.map((t) => ({ ...t })),
                      }
                    : undefined,
                  hypsometerState: this.saveData.heatState.hypsometerState
                    ? {
                        ...this.saveData.heatState.hypsometerState,
                        recordedMeasurements:
                          this.saveData.heatState.hypsometerState.recordedMeasurements.map((m) => ({
                            ...m,
                          })),
                      }
                    : undefined,
                  elevationState: this.saveData.heatState.elevationState
                    ? {
                        ...this.saveData.heatState.elevationState,
                        importedMeasurements:
                          this.saveData.heatState.elevationState.importedMeasurements.map((r) => ({
                            ...r,
                          })),
                        journalEntries:
                          this.saveData.heatState.elevationState.journalEntries.map((j) => ({
                            ...j,
                            tubeReadings: j.tubeReadings.map((tr) => ({ ...tr })),
                          })),
                      }
                    : undefined,
                  performanceState: this.saveData.heatState.performanceState
                    ? { ...this.saveData.heatState.performanceState }
                    : undefined,
                  trialState: this.saveData.heatState.trialState
                    ? { ...this.saveData.heatState.trialState }
                    : undefined,
                }
              : undefined,
            progressionState: this.saveData.progressionState
              ? {
                  ...this.saveData.progressionState,
                  completedLevelIds: [...this.saveData.progressionState.completedLevelIds],
                  unlockedLevelIds: [...this.saveData.progressionState.unlockedLevelIds],
                  bestLevelResults: { ...this.saveData.progressionState.bestLevelResults },
                  unlockedAchievements:
                    this.saveData.progressionState.unlockedAchievements.map((a) => ({ ...a })),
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
    if (stationId !== 'coupled-gear-mechanism' && this.gearPanelOpen) {
      this.gearPanelOpen = false;
    }
    if (stationId !== 'barometric-tubes' && this.barometricPanelOpen) {
      this.barometricPanelOpen = false;
    }
    if (stationId !== 'hypsometer-instrument' && this.hypsometerPanelOpen) {
      this.hypsometerPanelOpen = false;
    }
    if (stationId !== 'blacksmith-workbench' && this.elevationPanelOpen) {
      this.elevationPanelOpen = false;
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
      this.heatSystem.restore({
        ...this.saveData.heatState,
        progressionState: this.saveData.progressionState,
        completedLevelIdsFromRoot: this.saveData.completedLevelIds,
      });
    } else if (this.saveData.progressionState) {
      this.heatSystem.progression.restore({
        progression: this.saveData.progressionState,
        completedLevelIdsFromRoot: this.saveData.completedLevelIds,
      });
    }
    this.heatSystem.evaluateObjectives(this.nearbyStationIds);
    this.furnacePanelOpen = false;
    this.bellowsPanelOpen = false;
    this.gearPanelOpen = false;
    this.barometricPanelOpen = false;
    this.hypsometerPanelOpen = false;
    this.elevationPanelOpen = false;
    this.completionScreenOpen = false;
    const heatSnap = this.heatSystem.getSnapshot();
    const mechSnap = this.heatSystem.mechanics.getSnapshot();
    const baroSnap = this.heatSystem.barometric.getSnapshot();
    this.audio.setFurnaceAudioState(heatSnap.operatingState, heatSnap.normalizedHeat);
    this.audio.setAirflowAudioState(
      heatSnap.effectiveAirflowPct,
      heatSnap.draftOpeningPct,
      heatSnap.airflowBand,
    );
    this.audio.setMechanicalAudioState(
      mechSnap.driveRunning,
      mechSnap.transmissionEngaged,
      mechSnap.outputRpmMagnitude,
      mechSnap.operatingStatus === 'jammed' || mechSnap.operatingStatus === 'overload',
    );
    this.audio.setBarometricAudioState(baroSnap.maxBubbleIntensity, baroSnap.maxSteamIntensity);

    this.stateManager.setState('FORGE_PREVIEW');
    this.audio.setSimulationState(true, false);
    this.notify();
  }

  public openLevelSelect(): void {
    this.audio.playUiClick();
    this.refreshSaveInspection();
    if (this.saveData?.progressionState) {
      this.heatSystem.progression.restore({
        progression: this.saveData.progressionState,
        completedLevelIdsFromRoot: this.saveData.completedLevelIds,
      });
    }
    this.stateManager.setState('LEVEL_SELECT');
    this.notify();
  }

  public selectLevel(levelId: string): void {
    const level = PLAYABLE_LEVELS.find((lvl) => lvl.id === levelId);
    if (!level) return;

    // Prevent navigation into unfinished Level 2 scene in Phase 12
    if (level.id === LEVEL_2_ID || level.order > 1) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage(LEVEL_2_COMING_SOON_NOTICE, 4.5);
      this.notify();
      return;
    }

    const completed = this.saveData?.completedLevelIds ?? [];
    if (this.saveData?.progressionState) {
      this.heatSystem.progression.restore({
        progression: this.saveData.progressionState,
        completedLevelIdsFromRoot: completed,
      });
    }
    const preserveProgression =
      completed.includes(LEVEL_1_ID) ||
      this.heatSystem.progression.isLevelCompleted(LEVEL_1_ID);

    this.audio.playUiClick();
    this.startLevelSession(level.id, true, completed, preserveProgression);
  }

  private startLevelSession(
    levelId: string,
    showIntro: boolean,
    completedIds: string[],
    preserveProgression = false,
  ): void {
    this.activeLevelId = levelId;
    this.showLevelIntro = showIntro;
    this.hoveredStationId = null;
    this.selectedStationId = null;
    this.interactionMessage = null;
    this.interactionMessageTimer = 0;

    this.physics.reset();
    if (preserveProgression) {
      this.heatSystem.resetForReplay();
    } else {
      this.heatSystem.reset();
      this.lastNotifiedAchievementId = null;
    }
    this.furnacePanelOpen = false;
    this.bellowsPanelOpen = false;
    this.gearPanelOpen = false;
    this.barometricPanelOpen = false;
    this.hypsometerPanelOpen = false;
    this.elevationPanelOpen = false;
    this.completionScreenOpen = false;
    this.sceneManager.switchTo('forge-preview');
    this.forgePreviewScene.resetPlayer();
    this.syncNearbyFromScene();
    this.heatSystem.evaluateObjectives(this.nearbyStationIds);
    const heatSnap = this.heatSystem.getSnapshot();
    const mechSnap = this.heatSystem.mechanics.getSnapshot();
    const baroSnap = this.heatSystem.barometric.getSnapshot();
    this.audio.setFurnaceAudioState(heatSnap.operatingState, heatSnap.normalizedHeat);
    this.audio.setAirflowAudioState(
      heatSnap.effectiveAirflowPct,
      heatSnap.draftOpeningPct,
      heatSnap.airflowBand,
    );
    this.audio.setMechanicalAudioState(
      mechSnap.driveRunning,
      mechSnap.transmissionEngaged,
      mechSnap.outputRpmMagnitude,
      mechSnap.operatingStatus === 'jammed' || mechSnap.operatingStatus === 'overload',
    );
    this.audio.setBarometricAudioState(baroSnap.maxBubbleIntensity, baroSnap.maxSteamIntensity);

    const progressionState = this.heatSystem.progression.serializeProgression();
    const effectiveCompletedIds =
      progressionState.completedLevelIds.length > 0
        ? [...progressionState.completedLevelIds]
        : completedIds;
    const freshSave = createNewSaveData(
      levelId,
      effectiveCompletedIds,
      this.forgePreviewScene.getPlayerSavedState(),
      this.buildSavedHeatState(),
      progressionState,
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
    this.heatSystem.resetForReplay();
    this.furnacePanelOpen = false;
    this.bellowsPanelOpen = false;
    this.gearPanelOpen = false;
    this.barometricPanelOpen = false;
    this.hypsometerPanelOpen = false;
    this.elevationPanelOpen = false;
    this.completionScreenOpen = false;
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
    const mechSnap = this.heatSystem.mechanics.getSnapshot();
    const baroSnap = this.heatSystem.barometric.getSnapshot();
    this.audio.setFurnaceAudioState(heatSnap.operatingState, heatSnap.normalizedHeat);
    this.audio.setAirflowAudioState(
      heatSnap.effectiveAirflowPct,
      heatSnap.draftOpeningPct,
      heatSnap.airflowBand,
    );
    this.audio.setMechanicalAudioState(
      mechSnap.driveRunning,
      mechSnap.transmissionEngaged,
      mechSnap.outputRpmMagnitude,
      mechSnap.operatingStatus === 'jammed' || mechSnap.operatingStatus === 'overload',
    );
    this.audio.setBarometricAudioState(baroSnap.maxBubbleIntensity, baroSnap.maxSteamIntensity);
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
    this.gearPanelOpen = false;
    this.barometricPanelOpen = false;
    this.hypsometerPanelOpen = false;
    this.elevationPanelOpen = false;
    this.completionScreenOpen = false;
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
    this.audio.setMechanicalAudioState(false, false, 0, false);
    this.audio.setBarometricAudioState(0, 0);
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

  public closeGearPanel(): void {
    if (!this.gearPanelOpen) return;
    this.gearPanelOpen = false;
    this.audio.playPanelClose();
    this.notify();
  }

  public closeBarometricPanel(): void {
    if (!this.barometricPanelOpen) return;
    this.barometricPanelOpen = false;
    this.audio.playPanelClose();
    this.notify();
  }

  private ensureBarometricStationInRange(actionDescription: string): boolean {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW' || this.showLevelIntro) return false;
    if (!this.forgePreviewScene.isStationInRange('barometric-tubes')) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage(`Out of range — approach the Barometric Tubes to ${actionDescription}.`);
      this.notify();
      return false;
    }
    return true;
  }

  public selectBarometricTube(tubeId: TubeId): void {
    if (!this.ensureBarometricStationInRange('select a glass column')) return;
    this.heatSystem.selectBarometricTube(tubeId);
    this.audio.playEquipmentSelect();
    this.persistActivePlayerState();
    this.notify();
  }

  public setBarometricValve(tubeId: TubeId, nextPct: number): void {
    if (!this.ensureBarometricStationInRange('adjust heat control valves')) return;
    const res = this.heatSystem.setBarometricValve(tubeId, nextPct);
    if (res.changed) {
      this.audio.playValveAdjust();
      this.persistActivePlayerState();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public refillBarometricTube(tubeId: TubeId): void {
    if (!this.ensureBarometricStationInRange('refill water')) return;
    const res = this.heatSystem.refillBarometricTube(tubeId);
    if (res.ok) {
      this.audio.playWaterFill();
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.setTransientMessage(res.reason, 3.2);
    this.notify();
  }

  public recordBarometricMeasurement(tubeId: TubeId): void {
    if (!this.ensureBarometricStationInRange('record boiling measurements')) return;
    const res = this.heatSystem.recordBarometricMeasurement(tubeId);
    if (res.ok) {
      this.audio.playMeasurementRecord();
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.setTransientMessage(res.reason, 3.6);
    this.notify();
  }

  public closeHypsometerPanel(): void {
    if (!this.hypsometerPanelOpen) return;
    this.hypsometerPanelOpen = false;
    this.audio.playPanelClose();
    this.notify();
  }

  private ensureHypsometerStationInRange(actionDescription: string): boolean {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW' || this.showLevelIntro) return false;
    if (!this.forgePreviewScene.isStationInRange('hypsometer-instrument')) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage(
        `Out of range — approach the Hypsometer Instrument to ${actionDescription}.`,
      );
      this.notify();
      return false;
    }
    return true;
  }

  public selectHypsometerSource(source: HypsometerProbeSource): void {
    if (!this.ensureHypsometerStationInRange('switch measurement probe source')) return;
    const changed = this.heatSystem.selectHypsometerSource(source);
    if (changed) {
      this.audio.playEquipmentSelect();
      this.persistActivePlayerState();
    }
    this.notify();
  }

  public adjustHypsometerOffset(offsetC: number): void {
    if (!this.ensureHypsometerStationInRange('turn the zero-point screw')) return;
    const res = this.heatSystem.adjustHypsometerOffset(offsetC);
    if (res.changed) {
      if (res.invalidated) {
        this.audio.playCalibrationInvalidWarning();
        this.setTransientMessage(
          'Zero-point shift moved a verified reference outside ±0.3°C — re-verify standards.',
          3.8,
        );
      } else {
        this.audio.playCalibrationScrewClick();
      }
      this.persistActivePlayerState();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public adjustHypsometerScale(scaleFactor: number): void {
    if (!this.ensureHypsometerStationInRange('turn the scale factor screw')) return;
    const res = this.heatSystem.adjustHypsometerScale(scaleFactor);
    if (res.changed) {
      if (res.invalidated) {
        this.audio.playCalibrationInvalidWarning();
        this.setTransientMessage(
          'Scale shift moved a verified reference outside ±0.3°C — re-verify standards.',
          3.8,
        );
      } else {
        this.audio.playCalibrationScrewClick();
      }
      this.persistActivePlayerState();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public verifyHypsometerReference(id: ReferenceStandardId): void {
    if (!this.ensureHypsometerStationInRange('verify calibration standard')) return;
    const res = this.heatSystem.verifyHypsometerReference(id);
    if (res.ok) {
      this.audio.playCalibrationStandardVerify();
      this.persistActivePlayerState();
      this.setTransientMessage(
        `${id === 'ref-a' ? 'Reference A (0°C)' : 'Reference B (100°C)'} verified within ±0.3°C.`,
        3.2,
      );
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 3.6);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public confirmHypsometerCalibration(): void {
    if (!this.ensureHypsometerStationInRange('confirm two-point calibration')) return;
    const res = this.heatSystem.confirmHypsometerCalibration();
    if (res.ok) {
      this.audio.playCalibrationConfirmed();
      this.persistActivePlayerState();
      this.setTransientMessage(
        'Two-point calibration confirmed! Connect to boiling Tubes A, B, and C.',
        4.0,
      );
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 3.8);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public recordHypsometerMeasurement(): void {
    if (!this.ensureHypsometerStationInRange('record a calibrated tube measurement')) return;
    const res = this.heatSystem.recordHypsometerMeasurement();
    if (res.ok) {
      this.audio.playMeasurementRecord();
      this.persistActivePlayerState();
      const notice = this.heatSystem.hypsometer.getSnapshot().activeStatusNotice;
      if (notice) this.setTransientMessage(notice, 3.6);
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 3.8);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public completeHypsometerAnalysis(): void {
    if (!this.ensureHypsometerStationInRange('finalize scientific analysis')) return;
    const res = this.heatSystem.completeHypsometerAnalysis();
    if (res.ok) {
      this.audio.playHypsometerPuzzleSuccess();
      this.persistActivePlayerState();
      this.setTransientMessage(
        'The Miscalibrated Instrument complete — all 3 boiling temperatures verified!',
        5.5,
      );
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 3.8);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public resetHypsometerCalibration(): void {
    if (!this.ensureHypsometerStationInRange('reset calibration')) return;
    const res = this.heatSystem.resetHypsometerCalibration();
    this.audio.playGearRemove();
    this.persistActivePlayerState();
    this.setTransientMessage('Hypsometer calibration & measurements reset to initial error.', 3.4);
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public requestHypsometerHint(): void {
    if (!this.ensureHypsometerStationInRange('view calibration hints')) return;
    const res = this.heatSystem.requestHypsometerHint();
    this.audio.playUiClick();
    this.persistActivePlayerState();
    this.setTransientMessage(`Hint ${res.hintLevel}: ${res.hintText}`, 5.5);
    this.notify();
  }

  public closeElevationPanel(): void {
    if (!this.elevationPanelOpen) return;
    this.elevationPanelOpen = false;
    this.audio.playPanelClose();
    this.notify();
  }

  private ensureWorkbenchStationInRange(actionDescription: string): boolean {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW' || this.showLevelIntro) return false;
    if (!this.forgePreviewScene.isStationInRange('blacksmith-workbench')) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage(
        `Out of range — approach the Blacksmith Workbench to ${actionDescription}.`,
      );
      this.notify();
      return false;
    }
    return true;
  }

  public importElevationMeasurements(): void {
    if (!this.ensureWorkbenchStationInRange('import boiling measurements')) return;
    const res = this.heatSystem.importElevationMeasurements();
    if (res.ok) {
      this.audio.playParchmentRustle();
      this.audio.playCalculationStepClick();
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    if (res.reason) {
      this.setTransientMessage(res.reason, 3.8);
    }
    this.notify();
  }

  public calculateElevationMean(): void {
    if (!this.ensureWorkbenchStationInRange('calculate mean boiling temperature')) return;
    const res = this.heatSystem.calculateElevationMean();
    if (res.ok) {
      this.audio.playCalculationStepClick();
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    if (res.reason) {
      this.setTransientMessage(res.reason, 3.6);
    }
    this.notify();
  }

  public calculateElevationPressure(): void {
    if (!this.ensureWorkbenchStationInRange('convert boiling temperature to pressure')) return;
    const res = this.heatSystem.calculateElevationPressure();
    if (res.ok) {
      this.audio.playCalculationStepClick();
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    if (res.reason) {
      this.setTransientMessage(res.reason, 3.6);
    }
    this.notify();
  }

  public calculateElevationEstimate(): void {
    if (!this.ensureWorkbenchStationInRange('convert atmospheric pressure to elevation')) return;
    const res = this.heatSystem.calculateElevationEstimate();
    if (res.ok) {
      this.audio.playCalculationStepClick();
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    if (res.reason) {
      this.setTransientMessage(res.reason, 3.6);
    }
    this.notify();
  }

  public reviewElevationUncertainty(): void {
    if (!this.ensureWorkbenchStationInRange('review elevation measurement uncertainty')) return;
    const res = this.heatSystem.reviewElevationUncertainty();
    if (res.ok) {
      this.audio.playCalculationStepClick();
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    if (res.reason) {
      this.setTransientMessage(res.reason, 3.6);
    }
    this.notify();
  }

  public calculateNextElevationStage(): void {
    if (!this.ensureWorkbenchStationInRange('run the elevation calculation')) return;
    const res = this.heatSystem.calculateNextElevationStage();
    if (res.ok) {
      this.audio.playCalculationStepClick();
      this.persistActivePlayerState();
      const notice = this.heatSystem.getElevationSnapshot().activeStatusNotice;
      if (notice) this.setTransientMessage(notice, 3.4);
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 3.8);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public submitElevationResults(experimentName?: string): void {
    if (!this.ensureWorkbenchStationInRange('submit elevation results')) return;
    const res = this.heatSystem.submitElevationResults(experimentName);
    if (res.ok) {
      this.audio.playJournalQuillWrite();
      if (res.passed) {
        this.audio.playElevationPuzzleSuccess();
      } else {
        this.audio.playCalibrationInvalidWarning();
      }
      this.persistActivePlayerState();
      const notice = this.heatSystem.getElevationSnapshot().activeStatusNotice;
      if (notice) this.setTransientMessage(notice, 5.2);
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 3.8);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public resetElevationCalculation(): void {
    if (!this.ensureWorkbenchStationInRange('reset calculation worksheet')) return;
    this.heatSystem.resetElevationCalculation();
    this.audio.playParchmentRustle();
    this.persistActivePlayerState();
    this.setTransientMessage('Elevation calculation worksheet cleared for a fresh run.', 3.2);
    this.notify();
  }

  public requestElevationHint(): void {
    if (!this.ensureWorkbenchStationInRange('view elevation calculation hints')) return;
    const res = this.heatSystem.requestElevationHint();
    this.audio.playParchmentRustle();
    this.persistActivePlayerState();
    this.setTransientMessage(`Hint ${res.hintLevel}: ${res.hintText}`, 5.5);
    this.notify();
  }

  public reviewTrialJournal(): void {
    if (!this.ensureWorkbenchStationInRange('review the completed scientific journal')) return;
    const res = this.heatSystem.reviewTrialJournal();
    if (res.ok) {
      this.audio.playParchmentRustle();
      this.persistActivePlayerState();
      this.setTransientMessage('Observation journal reviewed for The Forge Master’s Trial.', 3.2);
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 3.6);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public verifyTrialReadiness(): void {
    if (!this.ensureWorkbenchStationInRange('verify equipment and experiment readiness')) return;
    const res = this.heatSystem.verifyTrialReadiness();
    if (res.ok) {
      this.audio.playCalibrationStandardVerify();
      this.persistActivePlayerState();
      this.setTransientMessage('All trial equipment and scientific readiness gates verified.', 3.6);
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 4.0);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public reviewTrialEfficiency(): void {
    if (!this.ensureWorkbenchStationInRange('review resource consumption and efficiency')) return;
    const res = this.heatSystem.reviewTrialEfficiency();
    if (res.ok) {
      this.audio.playCalculationStepClick();
      this.persistActivePlayerState();
      this.setTransientMessage('Resource and operational efficiency audit confirmed.', 3.4);
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 3.8);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public submitForgeMastersTrial(): void {
    if (!this.ensureWorkbenchStationInRange('submit The Forge Master’s Trial')) return;
    const res = this.heatSystem.submitForgeMastersTrial();
    if (res.ok && res.result) {
      this.elevationPanelOpen = false;
      this.completionScreenOpen = true;
      this.audio.playLevelCompleteVictory();
      this.audio.playLevelUnlock();
      this.persistActivePlayerState();
      this.setTransientMessage(
        `Level 1 Complete — ${res.result.scoreBreakdown.normalizedScore}/100 (${res.result.stars}★)! High Ridge Hearth unlocked!`,
        6.0,
      );
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 4.2);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public openLevelCompletionScreen(): void {
    if (!this.heatSystem.progression.getLatestLevel1Result()) return;
    this.furnacePanelOpen = false;
    this.bellowsPanelOpen = false;
    this.gearPanelOpen = false;
    this.barometricPanelOpen = false;
    this.hypsometerPanelOpen = false;
    this.elevationPanelOpen = false;
    this.completionScreenOpen = true;
    this.audio.playPanelOpen();
    this.notify();
  }

  public closeLevelCompletionScreen(): void {
    if (!this.completionScreenOpen) return;
    this.completionScreenOpen = false;
    this.audio.playPanelClose();
    this.notify();
  }

  public replayLevel1(): void {
    this.restartLevel();
  }

  public continueToLevelSelectFromCompletion(): void {
    this.persistActivePlayerState();
    this.audio.playUiClick();
    this.physics.reset();
    this.furnacePanelOpen = false;
    this.bellowsPanelOpen = false;
    this.gearPanelOpen = false;
    this.barometricPanelOpen = false;
    this.hypsometerPanelOpen = false;
    this.elevationPanelOpen = false;
    this.completionScreenOpen = false;
    this.showLevelIntro = false;
    this.hoveredStationId = null;
    this.selectedStationId = null;
    this.refreshSaveInspection();
    this.sceneManager.switchTo('menu-preview');
    this.stateManager.setState('MAIN_MENU');
    this.stateManager.setState('LEVEL_SELECT');
    this.audio.setSimulationState(false, false);
    this.audio.setMechanicalAudioState(false, false, 0, false);
    this.audio.setBarometricAudioState(0, 0);
    this.notify();
  }

  public viewJournalFromCompletion(): void {
    this.completionScreenOpen = false;
    this.selectedStationId = 'blacksmith-workbench';
    this.forgePreviewScene.setSelectedStationId('blacksmith-workbench');
    this.elevationPanelOpen = true;
    this.audio.playParchmentRustle();
    this.notify();
  }

  public playStarRevealSfx(starIndex: number): void {
    this.audio.playStarReveal(starIndex);
  }

  public dismissAchievementNotification(): void {
    this.heatSystem.progression.achievements.dismissCurrentNotification();
    this.lastNotifiedAchievementId = null;
    this.notify();
  }

  private syncMechanicalAudio(): void {
    const mechSnap = this.heatSystem.mechanics.getSnapshot();
    this.audio.setMechanicalAudioState(
      mechSnap.driveRunning,
      mechSnap.transmissionEngaged,
      mechSnap.outputRpmMagnitude,
      mechSnap.operatingStatus === 'jammed' || mechSnap.operatingStatus === 'overload',
    );
  }

  private ensureGearStationInRange(actionDescription: string): boolean {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW' || this.showLevelIntro) return false;
    if (!this.forgePreviewScene.isStationInRange('coupled-gear-mechanism')) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage(`Out of range — approach the Coupled Gear Mechanism to ${actionDescription}.`);
      this.notify();
      return false;
    }
    return true;
  }

  public placeGear(slotId: string, gearId: string): void {
    if (!this.ensureGearStationInRange('install gears')) return;
    const res = this.heatSystem.placeGear(slotId, gearId);
    if (res.ok) {
      if (res.failureCode === 'gear_jam' || res.failureCode === 'gear_overlap') {
        this.audio.playGearJam();
      } else if (res.failureCode === 'mechanical_overload') {
        this.audio.playMechanicalOverload();
      } else {
        this.audio.playGearPlace();
      }
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    if (res.reason) {
      this.setTransientMessage(res.reason);
    }
    this.syncMechanicalAudio();
    this.notify();
  }

  public removeGear(slotId: string): void {
    if (!this.ensureGearStationInRange('remove gears')) return;
    const res = this.heatSystem.removeGear(slotId);
    if (res.ok) {
      this.audio.playGearRemove();
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    if (res.reason) {
      this.setTransientMessage(res.reason);
    }
    this.syncMechanicalAudio();
    this.notify();
  }

  public resetGearPuzzle(): void {
    if (!this.ensureGearStationInRange('reset the gear puzzle')) return;
    const res = this.heatSystem.resetGearPuzzle();
    this.audio.playGearRemove();
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.persistActivePlayerState();
    this.setTransientMessage('Broken Transmission reset to initial forge state.');
    this.syncMechanicalAudio();
    this.notify();
  }

  public startMechanicalDrive(): void {
    if (!this.ensureGearStationInRange('start the input drive')) return;
    const res = this.heatSystem.startMechanicalDrive();
    if (res.ok) {
      this.audio.playMechanicalCrankStart();
      this.forgePreviewScene.triggerInspectAnimation();
      this.persistActivePlayerState();
      this.setTransientMessage('Hand-crank Input Drive running (60 RPM CW · 12 torque units).');
    } else {
      if (res.failureCode === 'gear_jam' || res.failureCode === 'gear_overlap') {
        this.audio.playGearJam();
      } else if (res.failureCode === 'mechanical_overload') {
        this.audio.playMechanicalOverload();
      } else {
        this.audio.playMechanismBlocked();
      }
      if (res.reason) this.setTransientMessage(res.reason);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.syncMechanicalAudio();
    this.notify();
  }

  public stopMechanicalDrive(): void {
    if (!this.ensureGearStationInRange('stop the input drive')) return;
    const res = this.heatSystem.stopMechanicalDrive();
    this.audio.playGearDisengage();
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.persistActivePlayerState();
    this.setTransientMessage('Input Drive halted — bellows automation paused.');
    this.syncMechanicalAudio();
    this.notify();
  }

  public engageGearTransmission(): void {
    if (!this.ensureGearStationInRange('engage the bellows transmission')) return;
    const res = this.heatSystem.engageGearTransmission();
    if (res.ok) {
      this.audio.playGearEngage();
      this.forgePreviewScene.triggerInspectAnimation();
      this.persistActivePlayerState();
      this.setTransientMessage('Gear transmission engaged — automatic bellows pumping active.');
    } else {
      if (res.failureCode === 'gear_jam' || res.failureCode === 'gear_overlap') {
        this.audio.playGearJam();
      } else if (res.failureCode === 'mechanical_overload') {
        this.audio.playMechanicalOverload();
      } else {
        this.audio.playMechanismBlocked();
      }
      if (res.reason) this.setTransientMessage(res.reason);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.syncMechanicalAudio();
    this.notify();
  }

  public disengageGearTransmission(): void {
    if (!this.ensureGearStationInRange('disengage the bellows transmission')) return;
    const res = this.heatSystem.disengageGearTransmission();
    this.audio.playGearDisengage();
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.persistActivePlayerState();
    this.setTransientMessage('Transmission disengaged — manual bellows control restored.');
    this.syncMechanicalAudio();
    this.notify();
  }

  public testGearTransmission(): void {
    if (!this.ensureGearStationInRange('test the gear transmission')) return;
    const res = this.heatSystem.testGearTransmission();
    if (res.ok) {
      this.audio.playMechanicalCrankStart();
    } else if (res.failureCode === 'gear_jam' || res.failureCode === 'gear_overlap') {
      this.audio.playGearJam();
    } else if (res.failureCode === 'mechanical_overload') {
      this.audio.playMechanicalOverload();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.persistActivePlayerState();
    if (res.reason) {
      this.setTransientMessage(res.reason);
    }
    this.syncMechanicalAudio();
    this.notify();
  }

  public requestGearHint(): void {
    if (!this.ensureGearStationInRange('view transmission hints')) return;
    const res = this.heatSystem.mechanics.requestHint();
    this.audio.playUiClick();
    this.persistActivePlayerState();
    this.setTransientMessage(`Hint ${res.hintLevel}/${res.maxHints}: ${res.hint}`, 5.5);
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
      this.gearPanelOpen = false;
      this.barometricPanelOpen = false;
      this.hypsometerPanelOpen = false;
      this.elevationPanelOpen = false;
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
      this.gearPanelOpen = false;
      this.barometricPanelOpen = false;
      this.hypsometerPanelOpen = false;
      this.elevationPanelOpen = false;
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
      this.gearPanelOpen = false;
      this.barometricPanelOpen = false;
      this.hypsometerPanelOpen = false;
      this.elevationPanelOpen = false;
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
      return;
    }

    if (stationId === 'coupled-gear-mechanism') {
      if (!this.forgePreviewScene.isStationInRange('coupled-gear-mechanism')) {
        this.audio.playMechanismBlocked();
        this.setTransientMessage('Out of range — approach the Coupled Gear Mechanism to configure gears.');
        this.notify();
        return;
      }
      this.selectedStationId = stationId;
      this.forgePreviewScene.setSelectedStationId(stationId);
      this.furnacePanelOpen = false;
      this.bellowsPanelOpen = false;
      this.barometricPanelOpen = false;
      this.hypsometerPanelOpen = false;
      this.elevationPanelOpen = false;
      this.gearPanelOpen = !this.gearPanelOpen;
      if (this.gearPanelOpen) {
        const completed = this.heatSystem.markGearPanelInspected();
        if (completed) {
          this.audio.playObjectiveComplete();
        }
        this.audio.playPanelOpen();
      } else {
        this.audio.playPanelClose();
      }
      this.notify();
      return;
    }

    if (stationId === 'barometric-tubes') {
      if (!this.forgePreviewScene.isStationInRange('barometric-tubes')) {
        this.audio.playMechanismBlocked();
        this.setTransientMessage('Out of range — approach the Barometric Tubes to operate valves and boiling.');
        this.notify();
        return;
      }
      this.selectedStationId = stationId;
      this.forgePreviewScene.setSelectedStationId(stationId);
      this.furnacePanelOpen = false;
      this.bellowsPanelOpen = false;
      this.gearPanelOpen = false;
      this.hypsometerPanelOpen = false;
      this.elevationPanelOpen = false;
      this.barometricPanelOpen = !this.barometricPanelOpen;
      if (this.barometricPanelOpen) {
        const completed = this.heatSystem.markBarometricPanelInspected();
        if (completed) {
          this.audio.playObjectiveComplete();
        }
        this.audio.playPanelOpen();
      } else {
        this.audio.playPanelClose();
      }
      this.notify();
      return;
    }

    if (stationId === 'hypsometer-instrument') {
      if (!this.forgePreviewScene.isStationInRange('hypsometer-instrument')) {
        this.audio.playMechanismBlocked();
        this.setTransientMessage(
          'Out of range — step near the Hypsometer Instrument on the workbench.',
        );
        this.notify();
        return;
      }
      this.selectedStationId = stationId;
      this.forgePreviewScene.setSelectedStationId(stationId);
      this.furnacePanelOpen = false;
      this.bellowsPanelOpen = false;
      this.gearPanelOpen = false;
      this.barometricPanelOpen = false;
      this.elevationPanelOpen = false;
      this.hypsometerPanelOpen = !this.hypsometerPanelOpen;
      if (this.hypsometerPanelOpen) {
        const completed = this.heatSystem.markHypsometerPanelInspected();
        if (completed) {
          this.audio.playObjectiveComplete();
        }
        this.audio.playPanelOpen();
      } else {
        this.audio.playPanelClose();
      }
      this.notify();
      return;
    }

    if (stationId === 'blacksmith-workbench') {
      if (!this.forgePreviewScene.isStationInRange('blacksmith-workbench')) {
        this.audio.playMechanismBlocked();
        this.setTransientMessage(
          'Out of range — step up to the Blacksmith Workbench to use the Elevation Calculation Station.',
        );
        this.notify();
        return;
      }
      this.selectedStationId = stationId;
      this.forgePreviewScene.setSelectedStationId(stationId);
      this.furnacePanelOpen = false;
      this.bellowsPanelOpen = false;
      this.gearPanelOpen = false;
      this.barometricPanelOpen = false;
      this.hypsometerPanelOpen = false;
      this.elevationPanelOpen = !this.elevationPanelOpen;
      if (this.elevationPanelOpen) {
        const completed = this.heatSystem.markElevationPanelInspected();
        if (completed) {
          this.audio.playObjectiveComplete();
        }
        this.audio.playParchmentRustle();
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
        result.interactable.id === 'bellows-assembly' ||
        result.interactable.id === 'coupled-gear-mechanism' ||
        result.interactable.id === 'barometric-tubes' ||
        result.interactable.id === 'hypsometer-instrument' ||
        result.interactable.id === 'blacksmith-workbench')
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
        this.stateManager.getState() === 'FORGE_PREVIEW' &&
        !this.showLevelIntro &&
        !this.completionScreenOpen;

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
        const mechSnap = this.heatSystem.mechanics.getSnapshot();
        const baroSnap = this.heatSystem.barometric.getSnapshot();
        const hypsoSnap = this.heatSystem.hypsometer.getSnapshot();
        const elevSnap = this.heatSystem.getElevationSnapshot();
        this.audio.setFurnaceAudioState(heatSnap.operatingState, heatSnap.normalizedHeat);
        this.audio.setAirflowAudioState(
          heatSnap.effectiveAirflowPct,
          heatSnap.draftOpeningPct,
          heatSnap.airflowBand,
        );
        this.audio.setMechanicalAudioState(
          mechSnap.driveRunning,
          mechSnap.transmissionEngaged,
          mechSnap.outputRpmMagnitude,
          mechSnap.operatingStatus === 'jammed' || mechSnap.operatingStatus === 'overload',
        );
        this.audio.setBarometricAudioState(baroSnap.maxBubbleIntensity, baroSnap.maxSteamIntensity);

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
        if (heatEvents.automatedPulseTriggered) {
          this.audio.playBellowsCompress();
          this.forgePreviewScene.triggerBellowsPumpVisual();
        }
        if (heatEvents.mechanicalPuzzleSolved) {
          this.audio.playTransmissionSuccess();
        }
        if (
          heatEvents.mechanicalFailureTriggered === 'gear_jam' ||
          heatEvents.mechanicalFailureTriggered === 'gear_overlap'
        ) {
          this.audio.playGearJam();
        } else if (heatEvents.mechanicalFailureTriggered === 'mechanical_overload') {
          this.audio.playMechanicalOverload();
        }
        if (heatEvents.barometricExperimentCompleted) {
          this.audio.playExperimentSuccess();
        } else if (heatEvents.barometricAllBoilingNow) {
          this.audio.playSteamHiss();
        }
        if (heatEvents.hypsometerPuzzleCompleted) {
          this.audio.playHypsometerPuzzleSuccess();
        }
        if (heatEvents.elevationInvalidated) {
          this.audio.playCalibrationInvalidWarning();
        }
        if (heatEvents.elevationPuzzleCompleted) {
          this.audio.playElevationPuzzleSuccess();
        }
        if (heatEvents.objectiveCompleted) {
          this.audio.playObjectiveComplete();
          if (heatEvents.tutorialJustCompleted) {
            this.setTransientMessage(
              'The Height of the Forge Complete! Survey logged in the Scientific Observation Journal.',
              6.0,
            );
          }
        }

        const compSnap = this.heatSystem.getLevelCompletionSnapshot();
        const toastId = this.heatSystem.progression.achievements.peekNotification()?.id ?? '';
        const tubeSync = baroSnap.tubes
          .map((t) => `${Math.round(t.temperatureC)}:${Math.round(t.waterMl)}:${t.valvePct}`)
          .join(',');
        const syncKey = `${Math.round(heatSnap.temperatureC)}|${heatSnap.operatingState}|${heatSnap.furnaceFuel.toFixed(1)}|${heatSnap.playerCharcoal}|${heatSnap.storageCharcoal}|${Math.round(heatSnap.effectiveAirflowPct)}|${heatSnap.draftOpeningPct}|${heatSnap.bellowsPhase}|${heatSnap.pumpCooldownRemaining.toFixed(1)}|${heatSnap.objectiveIndex}|${heatSnap.targetHoldSeconds.toFixed(1)}|${heatSnap.optimalAirflowHoldSeconds.toFixed(1)}|${heatSnap.equilibriumHoldSeconds.toFixed(1)}|${heatSnap.automatedAirflowHoldSeconds.toFixed(1)}|${heatSnap.automatedEquilibriumHoldSeconds.toFixed(1)}|${mechSnap.operatingStatus}|${mechSnap.signedOutputRpm}|${mechSnap.outputTorqueUnits}|${mechSnap.puzzleRequirements.holdSeconds.toFixed(1)}|${baroSnap.reservoirMl}|${baroSnap.boilingTubeCount}|${baroSnap.stableBoilingHoldSeconds.toFixed(1)}|${baroSnap.validMeasurementsCount}|${hypsoSnap.activeSource}|${hypsoSnap.rawReadingC.toFixed(1)}|${hypsoSnap.correctedReadingC.toFixed(1)}|${hypsoSnap.responseElapsedSeconds.toFixed(1)}|${hypsoSnap.stabilityHoldSeconds.toFixed(1)}|${hypsoSnap.calibrationStatus}|${hypsoSnap.recordedCount}|${hypsoSnap.analysisCompleted}|${elevSnap.stage}|${elevSnap.sourceValidated}|${elevSnap.puzzleSolved}|${elevSnap.journalCount}|${compSnap.unlockedAchievementCount}|${compSnap.checklist.readyForTrialSubmission}|${toastId}|${tubeSync}|${heatSnap.activeWarning?.code ?? ''}`;
        this.hudSyncElapsed += dt;
        if (
          syncKey !== this.lastHudSyncKey &&
          (this.hudSyncElapsed >= 0.1 ||
            this.gearPanelOpen ||
            this.barometricPanelOpen ||
            this.hypsometerPanelOpen ||
            this.elevationPanelOpen ||
            heatEvents.fuelDepletedNow ||
            heatEvents.enteredOverheating ||
            heatEvents.enteredExcessiveAirflow ||
            heatEvents.enteredExpanding ||
            heatEvents.automatedPulseTriggered ||
            heatEvents.mechanicalPuzzleSolved ||
            heatEvents.mechanicalFailureTriggered !== null ||
            heatEvents.barometricAllBoilingNow ||
            heatEvents.barometricLowWaterTriggered ||
            heatEvents.barometricEmptyTriggered ||
            heatEvents.barometricExperimentCompleted ||
            heatEvents.hypsometerStabilityReached ||
            heatEvents.hypsometerPuzzleCompleted ||
            heatEvents.elevationInvalidated ||
            heatEvents.elevationPuzzleCompleted ||
            heatEvents.level1JustCompleted ||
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
      const currentMechSnapshot = this.heatSystem.mechanics.getSnapshot();
      const currentBarometricSnapshot = this.heatSystem.barometric.getSnapshot();
      const currentHypsometerSnapshot = this.heatSystem.hypsometer.getSnapshot();
      const currentElevationSnapshot = this.heatSystem.getElevationSnapshot();

      this.sceneManager.update({
        dt,
        input: this.input,
        physics: this.physics,
        particleDensity: this.settings.particleDensity,
        reducedMotion: this.settings.reducedMotion,
        activeLevelId: this.activeLevelId,
        canControlPlayer,
        blockGameplayInput:
          this.gearPanelOpen ||
          this.barometricPanelOpen ||
          this.hypsometerPanelOpen ||
          this.elevationPanelOpen ||
          this.completionScreenOpen,
        selectedStationId: this.selectedStationId,
        heatSnapshot: currentHeatSnapshot,
        mechanicalSnapshot: currentMechSnapshot,
        barometricSnapshot: currentBarometricSnapshot,
        hypsometerSnapshot: currentHypsometerSnapshot,
        elevationSnapshot: currentElevationSnapshot,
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
              if (stationId !== 'coupled-gear-mechanism' && this.gearPanelOpen) {
                this.gearPanelOpen = false;
              }
              if (stationId !== 'barometric-tubes' && this.barometricPanelOpen) {
                this.barometricPanelOpen = false;
              }
              if (stationId !== 'hypsometer-instrument' && this.hypsometerPanelOpen) {
                this.hypsometerPanelOpen = false;
              }
              if (stationId !== 'blacksmith-workbench' && this.elevationPanelOpen) {
                this.elevationPanelOpen = false;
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
              if (this.gearPanelOpen && !eligibleIds.includes('coupled-gear-mechanism')) {
                this.gearPanelOpen = false;
                this.audio.playPanelClose();
              }
              if (this.barometricPanelOpen && !eligibleIds.includes('barometric-tubes')) {
                this.barometricPanelOpen = false;
                this.audio.playPanelClose();
              }
              if (this.hypsometerPanelOpen && !eligibleIds.includes('hypsometer-instrument')) {
                this.hypsometerPanelOpen = false;
                this.audio.playPanelClose();
              }
              if (this.elevationPanelOpen && !eligibleIds.includes('blacksmith-workbench')) {
                this.elevationPanelOpen = false;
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
                stationId === 'bellows-assembly' ||
                stationId === 'coupled-gear-mechanism' ||
                stationId === 'barometric-tubes' ||
                stationId === 'hypsometer-instrument' ||
                stationId === 'blacksmith-workbench'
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
        } else if (this.completionScreenOpen) {
          this.closeLevelCompletionScreen();
        } else if (this.elevationPanelOpen) {
          this.closeElevationPanel();
        } else if (this.hypsometerPanelOpen) {
          this.closeHypsometerPanel();
        } else if (this.barometricPanelOpen) {
          this.closeBarometricPanel();
        } else if (this.gearPanelOpen) {
          this.closeGearPanel();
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

  private maybeTriggerAchievementAudio(): void {
    const toast = this.heatSystem.progression.achievements.peekNotification();
    if (toast && toast.id !== this.lastNotifiedAchievementId) {
      this.lastNotifiedAchievementId = toast.id;
      this.audio.playAchievementUnlock();
    } else if (!toast) {
      this.lastNotifiedAchievementId = null;
    }
  }

  private notify(): void {
    this.maybeTriggerAchievementAudio();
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
