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
import { ScientificJournalEntry } from '../elevation/ElevationState';
import { EndingSequenceController } from '../progression/EndingSequenceController';
import { LEVEL_1_ID, LEVEL_2_ID } from '../progression/LevelProgressionManager';
import { DEFAULT_FORGE_SPAWN, HIGH_RIDGE_SPAWN } from '../physics/CollisionSystem';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { CanvasScaler, ScaledViewport } from '../rendering/CanvasScaler';
import { Renderer } from '../rendering/Renderer';
import { ForgePreviewScene } from '../scenes/ForgePreviewScene';
import { HighRidgeHearthScene } from '../scenes/HighRidgeHearthScene';
import { MenuPreviewScene } from '../scenes/MenuPreviewScene';
import {
  clearSaveData,
  cloneSavedHeatState,
  createDefaultSettings,
  createNewSaveData,
  GameSettings,
  inspectSaveData,
  loadSettings,
  SaveData,
  SavedHeatState,
  SavedLevelStateEntry,
  saveSettings,
  writeSaveData,
} from '../utils/storage';
import { GameLoop } from './GameLoop';
import { GameStateManager } from './GameStateManager';
import { SceneManager } from './SceneManager';
import { EngineListener, EngineSnapshot, SceneId } from './types';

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
  private readonly highRidgeHearthScene: HighRidgeHearthScene;
  private readonly audio: AudioManager;
  private readonly heatSystem: HeatSystem;
  private readonly endingSequence: EndingSequenceController;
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
  private weatherStationPanelOpen = false;
  private windShieldPanelOpen = false;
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
    this.endingSequence = new EndingSequenceController();

    this.settings = loadSettings();
    this.audio.applySettings(this.settings);
    this.refreshSaveInspection();
    if (this.saveData?.progressionState) {
      this.heatSystem.progression.restore({
        progression: this.saveData.progressionState,
        completedLevelIdsFromRoot: this.saveData.completedLevelIds,
      });
      this.syncCrossLevelComparisonFromSave();
    } else {
      const draftName = this.loadDraftProfileName();
      if (draftName) {
        this.heatSystem.progression.analytics.setDisplayName(draftName);
      }
    }

    this.forgePreviewScene = new ForgePreviewScene();
    this.highRidgeHearthScene = new HighRidgeHearthScene();
    this.sceneManager.register('menu-preview', new MenuPreviewScene());
    this.sceneManager.register('forge-preview', this.forgePreviewScene);
    this.sceneManager.register('high-ridge-hearth', this.highRidgeHearthScene);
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

  private getGameplaySceneIdForLevel(levelId: string): SceneId {
    return levelId === LEVEL_2_ID ? 'high-ridge-hearth' : 'forge-preview';
  }

  private getActiveGameplayScene(): ForgePreviewScene | HighRidgeHearthScene {
    return this.activeLevelId === LEVEL_2_ID
      ? this.highRidgeHearthScene
      : this.forgePreviewScene;
  }

  private isGameplaySceneActive(): boolean {
    const activeSceneId = this.sceneManager.getActiveSceneId();
    return activeSceneId === 'forge-preview' || activeSceneId === 'high-ridge-hearth';
  }

  private closeAllStationPanels(): void {
    this.furnacePanelOpen = false;
    this.bellowsPanelOpen = false;
    this.gearPanelOpen = false;
    this.barometricPanelOpen = false;
    this.hypsometerPanelOpen = false;
    this.elevationPanelOpen = false;
    this.weatherStationPanelOpen = false;
    this.windShieldPanelOpen = false;
  }

  private syncAllLoopingAudio(): void {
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
    this.audio.setEnvironmentAudioState(
      this.activeLevelId === LEVEL_2_ID,
      heatSnap.environment.windIntensityPct,
      heatSnap.environment.gustActive,
    );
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
      frozenHearthHoldSeconds: snap.frozenHearthHoldSeconds,
      environmentState: this.heatSystem.environment.serialize(),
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
        stressPct: mechSnap.stress.stressPct,
        coldWarmupProgress: mechSnap.stress.coldWarmupProgress,
        peakStressPct: mechSnap.stress.peakStressPct,
        recoverableJamActive: mechSnap.condition.recoverableJamActive,
        jamCause: mechSnap.condition.jamCause,
        criticalHoldSeconds: mechSnap.condition.criticalHoldSeconds,
        lubricantRemaining: mechSnap.maintenance.lubricantRemaining,
        applicationsUsed: mechSnap.maintenance.applicationsUsed,
        lubricationQualityPct: mechSnap.maintenance.lubricationQualityPct,
        conditionInspected: mechSnap.maintenance.conditionInspected,
        jamsClearedCount: mechSnap.maintenance.jamsClearedCount,
        mountainWindHoldSeconds: mechSnap.mountainStability.holdSeconds,
        mountainWindChallengeCompleted: mechSnap.mountainStability.challengeCompleted,
      },
      barometricState: (() => {
        const baro = this.heatSystem.barometric.getSnapshot(false);
        return {
          atmosphericPressureKpa: baro.atmosphericPressureKpa,
          reservoirMl: baro.reservoirMl,
          totalEvaporatedMl: baro.totalEvaporatedMl,
          totalRefillsPerformed: baro.totalRefillsPerformed,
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
          coldDrift: this.heatSystem.hypsometer.serializeColdDrift(),
        };
      })(),
      elevationState: this.heatSystem.elevation.getPersistedState(),
      comparisonState: this.heatSystem.comparison.serialize(),
      performanceState: this.heatSystem.progression.tracker.serialize(),
      trialState: this.heatSystem.progression.serializeTrial(),
      summitTrialState: this.heatSystem.progression.serializeSummitTrial(),
    };
  }

  private getSavedLevel1JournalEntries(): readonly ScientificJournalEntry[] | undefined {
    const level1Entry = this.saveData?.levelStates?.[LEVEL_1_ID]?.heatState;
    const saved =
      level1Entry?.elevationState?.journalEntries ??
      (this.saveData?.currentLevelId === LEVEL_1_ID
        ? this.saveData.heatState?.elevationState?.journalEntries
        : undefined);
    return saved && saved.length > 0 ? saved : undefined;
  }

  private syncCrossLevelComparisonFromSave(): void {
    const level1Journal = this.getSavedLevel1JournalEntries();
    if (level1Journal && level1Journal.length > 0) {
      this.heatSystem.syncFoothillSummaryFromJournal(level1Journal, LEVEL_1_ID);
    }
  }

  private persistProgressionOnly(): void {
    if (!this.saveData) {
      return;
    }
    const progressionState = this.heatSystem.progression.serializeProgression();
    this.saveData = {
      ...this.saveData,
      completedLevelIds: [...progressionState.completedLevelIds],
      progressionState,
      updatedAt: new Date().toISOString(),
    };
    writeSaveData(this.saveData);
  }

  private persistActivePlayerState(): void {
    if (!this.saveData || !this.isGameplaySceneActive()) {
      return;
    }
    const playerState = this.getActiveGameplayScene().getPlayerSavedState();
    const heatState = this.buildSavedHeatState();
    const progressionState = this.heatSystem.progression.serializeProgression();
    const nextLevelStates: Record<string, SavedLevelStateEntry> = {
      ...(this.saveData.levelStates ?? {}),
      [this.activeLevelId]: {
        playerState: { ...playerState },
        heatState: cloneSavedHeatState(heatState),
      },
    };
    this.saveData = {
      ...this.saveData,
      currentLevelId: this.activeLevelId,
      completedLevelIds: [...progressionState.completedLevelIds],
      playerState,
      heatState,
      levelStates: nextLevelStates,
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
    const isForgeActive = this.isGameplaySceneActive();
    const defaultSpawn =
      this.activeLevelId === LEVEL_2_ID ? HIGH_RIDGE_SPAWN : DEFAULT_FORGE_SPAWN;
    const playerPosition = isForgeActive
      ? this.getActiveGameplayScene().getPlayerSavedState()
      : { ...defaultSpawn };
    const heat = this.heatSystem.getSnapshot();
    const mechanics = this.heatSystem.mechanics.getSnapshot();
    const barometric = this.heatSystem.getBarometricSnapshot();
    const hypsometer = this.heatSystem.getHypsometerSnapshot();
    const elevation = this.heatSystem.getElevationSnapshot();
    const highAltitudeExperiment = this.heatSystem.getHighAltitudeExperimentSnapshot();
    const levelCompletion = this.heatSystem.getLevelCompletionSnapshot();
    const finalScientificReport = this.heatSystem.getFinalScientificReportData(
      this.getSavedLevel1JournalEntries(),
    );
    const endingSequence = this.endingSequence.getSnapshot();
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
        ? this.getActiveGameplayScene().getSelectedStationState()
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
      highAltitudeExperiment,
      levelCompletion,
      finalScientificReport,
      endingSequence,
      completionScreenOpen: this.completionScreenOpen,
      activeAchievementToast,
      furnacePanelOpen: this.furnacePanelOpen,
      bellowsPanelOpen: this.bellowsPanelOpen,
      gearPanelOpen: this.gearPanelOpen,
      barometricPanelOpen: this.barometricPanelOpen,
      hypsometerPanelOpen: this.hypsometerPanelOpen,
      elevationPanelOpen: this.elevationPanelOpen,
      weatherStationPanelOpen: this.weatherStationPanelOpen,
      windShieldPanelOpen: this.windShieldPanelOpen,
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
              ? cloneSavedHeatState(this.saveData.heatState)
              : undefined,
            levelStates: this.saveData.levelStates
              ? Object.fromEntries(
                  Object.entries(this.saveData.levelStates).map(([lvlId, entry]) => [
                    lvlId,
                    {
                      playerState: entry.playerState ? { ...entry.playerState } : undefined,
                      heatState: entry.heatState ? cloneSavedHeatState(entry.heatState) : undefined,
                    },
                  ]),
                )
              : undefined,
            progressionState: this.saveData.progressionState
              ? {
                  ...this.saveData.progressionState,
                  completedLevelIds: [...this.saveData.progressionState.completedLevelIds],
                  unlockedLevelIds: [...this.saveData.progressionState.unlockedLevelIds],
                  bestLevelResults: { ...this.saveData.progressionState.bestLevelResults },
                  gameCompletionState: this.saveData.progressionState.gameCompletionState
                    ? { ...this.saveData.progressionState.gameCompletionState }
                    : undefined,
                  unlockedAchievements:
                    this.saveData.progressionState.unlockedAchievements.map((a) => ({ ...a })),
                  analyticsState: this.saveData.progressionState.analyticsState,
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
    const scene = this.getActiveGameplayScene();
    this.nearbyStationId = scene.getNearbyStationId();
    this.nearbyStationIds = scene.getNearbyStationIds();
    this.nearbyDistance = scene.getNearestDistance();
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
    if (stationId !== 'mountain-weather-station' && this.weatherStationPanelOpen) {
      this.weatherStationPanelOpen = false;
    }
    if (stationId !== 'wind-shield-control' && this.windShieldPanelOpen) {
      this.windShieldPanelOpen = false;
    }
    const scene = this.getActiveGameplayScene();
    scene.setSelectedStationId(stationId);
    if (stationId) {
      scene.triggerInspectAnimation();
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
    const nextId = this.getActiveGameplayScene().cycleNearbyTarget();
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
    const targetSceneId = this.getGameplaySceneIdForLevel(this.activeLevelId);
    const activeScene = this.getActiveGameplayScene();
    const levelEntry = this.saveData.levelStates?.[this.activeLevelId];
    const playerToRestore = levelEntry?.playerState ?? this.saveData.playerState;
    const heatToRestore = levelEntry?.heatState ?? this.saveData.heatState;

    this.sceneManager.switchTo(targetSceneId);
    activeScene.spawnPlayer(playerToRestore);
    this.syncNearbyFromScene();

    this.heatSystem.reset();
    if (heatToRestore) {
      this.heatSystem.restore({
        ...heatToRestore,
        activeLevelId: this.activeLevelId,
        progressionState: this.saveData.progressionState,
        completedLevelIdsFromRoot: this.saveData.completedLevelIds,
      });
    } else {
      this.heatSystem.setActiveLevel(this.activeLevelId, false);
      if (this.saveData.progressionState) {
        this.heatSystem.progression.restore({
          progression: this.saveData.progressionState,
          completedLevelIdsFromRoot: this.saveData.completedLevelIds,
        });
      }
    }
    this.syncCrossLevelComparisonFromSave();
    this.heatSystem.evaluateObjectives(this.nearbyStationIds);
    this.closeAllStationPanels();
    this.completionScreenOpen = false;
    this.syncAllLoopingAudio();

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

    if (this.isGameplaySceneActive()) {
      this.persistActivePlayerState();
    }

    const completed = this.saveData?.completedLevelIds ?? [];
    if (this.saveData?.progressionState) {
      this.heatSystem.progression.restore({
        progression: this.saveData.progressionState,
        completedLevelIdsFromRoot: completed,
      });
    }
    if (!this.heatSystem.progression.isLevelUnlocked(level.id)) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage(
        'Complete Level 1: Foothill Forge to unlock High Ridge Hearth.',
        4.2,
      );
      this.notify();
      return;
    }

    const preserveProgression =
      this.saveData !== null ||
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
    this.heatSystem.setActiveLevel(levelId, true);
    if (!preserveProgression) {
      const prevName = this.saveData === null ? this.loadDraftProfileName() : null;
      this.heatSystem.progression.resetAll();
      if (prevName) {
        this.heatSystem.progression.analytics.setDisplayName(prevName);
      }
      this.heatSystem.comparison.resetAll();
      this.lastNotifiedAchievementId = null;
    } else {
      this.syncCrossLevelComparisonFromSave();
    }
    this.closeAllStationPanels();
    this.completionScreenOpen = false;
    const targetSceneId = this.getGameplaySceneIdForLevel(levelId);
    const scene = this.getActiveGameplayScene();
    this.sceneManager.switchTo(targetSceneId);
    scene.resetPlayer();
    this.syncNearbyFromScene();
    this.heatSystem.evaluateObjectives(this.nearbyStationIds);
    this.syncAllLoopingAudio();

    const progressionState = this.heatSystem.progression.serializeProgression();
    const effectiveCompletedIds =
      progressionState.completedLevelIds.length > 0
        ? [...progressionState.completedLevelIds]
        : completedIds;
    const preservedLevelStates: Record<string, SavedLevelStateEntry> = {};
    if (preserveProgression && this.saveData?.levelStates) {
      for (const [savedLvlId, entry] of Object.entries(this.saveData.levelStates)) {
        if (savedLvlId !== levelId) {
          preservedLevelStates[savedLvlId] = entry;
        }
      }
    }
    const freshSave = createNewSaveData(
      levelId,
      effectiveCompletedIds,
      scene.getPlayerSavedState(),
      this.buildSavedHeatState(),
      progressionState,
      preservedLevelStates,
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
      this.isGameplaySceneActive(),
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
    this.heatSystem.setActiveLevel(this.activeLevelId, true);
    this.syncCrossLevelComparisonFromSave();
    this.closeAllStationPanels();
    this.completionScreenOpen = false;
    this.hoveredStationId = null;
    this.selectedStationId = null;
    this.interactionMessage = null;
    this.interactionMessageTimer = 0;

    const targetSceneId = this.getGameplaySceneIdForLevel(this.activeLevelId);
    const scene = this.getActiveGameplayScene();
    this.sceneManager.switchTo('menu-preview');
    this.sceneManager.switchTo(targetSceneId);
    scene.resetPlayer();
    this.syncNearbyFromScene();
    this.heatSystem.evaluateObjectives(this.nearbyStationIds);
    this.syncAllLoopingAudio();
    this.persistActivePlayerState();

    this.showLevelIntro = true;
    this.stateManager.setState('FORGE_PREVIEW');
    this.audio.setSimulationState(true, false);
    this.notify();
  }

  public returnToLevelSelect(): void {
    this.persistActivePlayerState();
    this.audio.playUiClick();
    this.physics.reset();
    this.closeAllStationPanels();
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
    if (this.saveData?.progressionState) {
      this.heatSystem.progression.restore({
        progression: this.saveData.progressionState,
        completedLevelIdsFromRoot: this.saveData.completedLevelIds,
      });
    }
    this.sceneManager.switchTo('menu-preview');
    this.stateManager.setState('MAIN_MENU');
    this.stateManager.setState('LEVEL_SELECT');
    this.audio.setSimulationState(false, false);
    this.audio.setMechanicalAudioState(false, false, 0, false);
    this.audio.setBarometricAudioState(0, 0);
    this.audio.setEnvironmentAudioState(false, 0, false);
    this.notify();
  }

  public returnToMainMenu(): void {
    this.persistActivePlayerState();
    this.audio.playUiClick();
    this.physics.reset();
    this.closeAllStationPanels();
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
    if (this.saveData?.progressionState) {
      this.heatSystem.progression.restore({
        progression: this.saveData.progressionState,
        completedLevelIdsFromRoot: this.saveData.completedLevelIds,
      });
      this.syncCrossLevelComparisonFromSave();
    } else {
      const draftName = this.loadDraftProfileName();
      if (draftName) {
        this.heatSystem.progression.analytics.setDisplayName(draftName);
      }
    }
    this.sceneManager.switchTo('menu-preview');
    this.stateManager.setState('MAIN_MENU');
    this.audio.setSimulationState(false, false);
    this.audio.setMechanicalAudioState(false, false, 0, false);
    this.audio.setBarometricAudioState(0, 0);
    this.audio.setEnvironmentAudioState(false, 0, false);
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

  public closeWeatherStationPanel(): void {
    if (!this.weatherStationPanelOpen) return;
    this.weatherStationPanelOpen = false;
    this.audio.playPanelClose();
    this.notify();
  }

  public closeWindShieldPanel(): void {
    if (!this.windShieldPanelOpen) return;
    this.windShieldPanelOpen = false;
    this.audio.playPanelClose();
    this.notify();
  }

  public setWindShieldPositionPct(nextPct: number): void {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW' || this.showLevelIntro) return;
    if (!this.getActiveGameplayScene().isStationInRange('wind-shield-control')) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage(
        'Out of range — step near the Hearth Wind Shield to adjust wind protection.',
      );
      this.notify();
      return;
    }
    const res = this.heatSystem.setWindShieldPositionPct(nextPct);
    if (res.changed) {
      this.audio.playWindShieldAdjust();
      this.persistActivePlayerState();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.setTransientMessage(
      `Wind Shield set to ${res.positionPct}% closed · Crosswind Exposure ${res.effectiveExposurePct}% · Heat Loss ${res.environmentalHeatLossMultiplier.toFixed(2)}×.`,
      3.4,
    );
    this.notify();
  }

  private ensureBarometricStationInRange(actionDescription: string): boolean {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW' || this.showLevelIntro) return false;
    if (!this.getActiveGameplayScene().isStationInRange('barometric-tubes')) {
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
    if (!this.getActiveGameplayScene().isStationInRange('hypsometer-instrument')) {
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

  public stabilizeHypsometer(): void {
    if (!this.ensureHypsometerStationInRange('stabilize cold-start sensor drift')) return;
    const res = this.heatSystem.stabilizeHypsometer();
    if (res.started) {
      this.audio.playCalibrationScrewClick();
      this.persistActivePlayerState();
    } else {
      this.audio.playEquipmentSelect();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.setTransientMessage(res.reason, 3.8);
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
        this.activeLevelId === LEVEL_2_ID
          ? 'Precision in the Cold complete — high-altitude boiling dataset validated!'
          : 'The Miscalibrated Instrument complete — all 3 boiling temperatures verified!',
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
    if (!this.getActiveGameplayScene().isStationInRange('blacksmith-workbench')) {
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

  public reviewComparativeAnalysis(): void {
    if (!this.ensureWorkbenchStationInRange('review comparative scientific analysis')) return;
    const res = this.heatSystem.reviewComparativeAnalysis();
    if (res.ok) {
      this.audio.playParchmentRustle();
      this.audio.playElevationPuzzleSuccess();
      this.persistActivePlayerState();
      this.setTransientMessage(
        'Comparative Scientific Analysis confirmed — The Height of the Mountain complete!',
        5.2,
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

  public reviewSummitTrialRequirements(): void {
    if (!this.ensureWorkbenchStationInRange("review The Summit Master's Trial requirements")) return;
    const res = this.heatSystem.reviewSummitTrialRequirements();
    if (res.ok) {
      this.audio.playParchmentRustle();
      this.persistActivePlayerState();
      this.setTransientMessage("The Summit Master's Trial requirements opened for verification.", 3.4);
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 4.0);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public verifySummitMechanicalMastery(): void {
    if (!this.ensureWorkbenchStationInRange('verify Stage 1 mechanical mastery')) return;
    const res = this.heatSystem.verifySummitMechanicalMastery();
    if (res.ok) {
      this.audio.playCalibrationStandardVerify();
      this.persistActivePlayerState();
      this.setTransientMessage(
        'Stage 1 Verified — Compound Gear Transmission, maintenance, and automatic bellows confirmed.',
        3.8,
      );
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 4.0);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public verifySummitEnvironmentalMastery(): void {
    if (!this.ensureWorkbenchStationInRange('verify Stage 2 environmental mastery')) return;
    const res = this.heatSystem.verifySummitEnvironmentalMastery();
    if (res.ok) {
      this.audio.playCalibrationStandardVerify();
      this.persistActivePlayerState();
      this.setTransientMessage(
        'Stage 2 Verified — Mountain hearth stabilization under alpine wind confirmed.',
        3.8,
      );
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 4.0);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public verifySummitScientificPrecision(): void {
    if (!this.ensureWorkbenchStationInRange('verify Stage 3 scientific precision')) return;
    const res = this.heatSystem.verifySummitScientificPrecision();
    if (res.ok) {
      this.audio.playCalibrationStandardVerify();
      this.persistActivePlayerState();
      this.setTransientMessage(
        'Stage 3 Verified — Two-point calibration and three boiling measurements confirmed.',
        3.8,
      );
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 4.0);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public verifySummitElevationResults(): void {
    if (!this.ensureWorkbenchStationInRange('verify Stage 4 mountain elevation results')) return;
    const res = this.heatSystem.verifySummitElevationResults();
    if (res.ok) {
      this.audio.playCalibrationStandardVerify();
      this.persistActivePlayerState();
      this.setTransientMessage(
        'Stage 4 Verified — Mountain elevation, atmospheric pressure, and uncertainty confirmed.',
        3.8,
      );
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 4.0);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public reviewSummitEfficiency(): void {
    if (!this.ensureWorkbenchStationInRange('review alpine resource and operational efficiency')) return;
    const res = this.heatSystem.reviewSummitEfficiency();
    if (res.ok) {
      this.audio.playCalculationStepClick();
      this.persistActivePlayerState();
      this.setTransientMessage(
        'Alpine efficiency audit confirmed — charcoal, water, and mechanical stress reviewed.',
        3.6,
      );
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 4.0);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public prepareFinalScientificReport(): void {
    if (!this.ensureWorkbenchStationInRange('prepare the Final Scientific Report')) return;
    const res = this.heatSystem.prepareFinalScientificReport();
    if (res.ok) {
      this.audio.playFinalReportConfirm();
      this.persistActivePlayerState();
      this.setTransientMessage(
        "Final Scientific Report prepared — ready to submit The Summit Master's Trial.",
        4.0,
      );
    } else {
      this.audio.playMechanismBlocked();
      if (res.reason) this.setTransientMessage(res.reason, 4.0);
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.notify();
  }

  public submitSummitMastersTrial(): void {
    if (!this.ensureWorkbenchStationInRange("submit The Summit Master's Trial")) return;
    const res = this.heatSystem.submitSummitMastersTrial();
    if (res.ok && res.result) {
      this.elevationPanelOpen = false;
      this.audio.playGameVictoryFinale();
      this.persistActivePlayerState();
      this.setTransientMessage(
        `High Ridge Hearth Complete — ${res.result.scoreBreakdown.normalizedScore}/100 (${res.result.stars}★ ${res.result.rankTitle})! Ember Hypsometer Journey Complete!`,
        6.5,
      );
      if (res.shouldAutoPlayEnding) {
        this.completionScreenOpen = false;
        this.endingSequence.reset();
        this.stateManager.setState('GAME_ENDING');
        this.audio.setSimulationState(this.isGameplaySceneActive(), true);
        this.audio.playEndingSceneChord(0);
      } else {
        this.completionScreenOpen = true;
      }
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
    if (this.activeLevelId === LEVEL_1_ID) {
      if (!this.heatSystem.progression.getLatestLevel1Result()) return;
    } else if (this.activeLevelId === LEVEL_2_ID) {
      if (!this.heatSystem.progression.getLatestLevel2Result()) return;
    } else {
      return;
    }
    this.closeAllStationPanels();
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

  public openFinalGameResults(): void {
    this.audio.playUiClick();
    if (this.isGameplaySceneActive()) {
      this.persistActivePlayerState();
    } else {
      this.refreshSaveInspection();
      if (this.saveData?.progressionState) {
        this.heatSystem.progression.restore({
          progression: this.saveData.progressionState,
          completedLevelIdsFromRoot: this.saveData.completedLevelIds,
        });
        this.syncCrossLevelComparisonFromSave();
      }
    }
    this.completionScreenOpen = false;
    this.closeAllStationPanels();
    this.stateManager.setState('FINAL_GAME_RESULTS');
    this.audio.setSimulationState(this.isGameplaySceneActive(), true);
    this.notify();
  }

  public openFinalScientificReport(): void {
    this.audio.playParchmentRustle();
    if (this.isGameplaySceneActive()) {
      this.persistActivePlayerState();
    } else {
      this.refreshSaveInspection();
      if (this.saveData?.progressionState) {
        this.heatSystem.progression.restore({
          progression: this.saveData.progressionState,
          completedLevelIdsFromRoot: this.saveData.completedLevelIds,
        });
        this.syncCrossLevelComparisonFromSave();
      }
    }
    this.completionScreenOpen = false;
    this.closeAllStationPanels();
    this.stateManager.setState('FINAL_SCIENTIFIC_REPORT');
    this.audio.setSimulationState(this.isGameplaySceneActive(), true);
    this.notify();
  }

  public openGameEnding(): void {
    this.audio.playUiClick();
    if (this.isGameplaySceneActive()) {
      this.persistActivePlayerState();
    }
    this.completionScreenOpen = false;
    this.closeAllStationPanels();
    this.endingSequence.reset();
    this.stateManager.setState('GAME_ENDING');
    this.audio.setSimulationState(this.isGameplaySceneActive(), true);
    this.audio.playEndingSceneChord(0);
    this.notify();
  }

  public nextEndingScene(): void {
    const snap = this.endingSequence.nextScene();
    if (snap.completed) {
      this.finishEndingToResults();
      return;
    }
    this.audio.playEndingSceneChord(snap.currentSceneIndex);
    this.notify();
  }

  public prevEndingScene(): void {
    const snap = this.endingSequence.prevScene();
    this.audio.playEndingSceneChord(snap.currentSceneIndex);
    this.notify();
  }

  public goToEndingScene(index: number): void {
    const snap = this.endingSequence.goToScene(index);
    this.audio.playEndingSceneChord(snap.currentSceneIndex);
    this.notify();
  }

  public skipEnding(): void {
    this.endingSequence.skipToFinish();
    this.finishEndingToResults();
  }

  public finishEndingToResults(): void {
    this.audio.playFinalReportConfirm();
    this.heatSystem.markEndingWatched();
    if (this.isGameplaySceneActive()) {
      this.persistActivePlayerState();
    } else {
      this.persistProgressionOnly();
    }
    if (this.heatSystem.progression.isGameCompleted()) {
      this.stateManager.setState('FINAL_GAME_RESULTS');
      this.audio.setSimulationState(this.isGameplaySceneActive(), true);
    } else {
      this.stateManager.closeOverlay();
      this.audio.setSimulationState(
        this.isGameplaySceneActive(),
        this.stateManager.isSimulationPaused(),
      );
    }
    this.notify();
  }

  public openCredits(): void {
    this.audio.playUiClick();
    this.stateManager.setState('CREDITS');
    this.audio.setSimulationState(this.isGameplaySceneActive(), true);
    this.notify();
  }

  public openAchievementGallery(): void {
    this.audio.playUiClick();
    this.refreshSaveInspection();
    if (this.saveData?.progressionState) {
      this.heatSystem.progression.restore({
        progression: this.saveData.progressionState,
        completedLevelIdsFromRoot: this.saveData.completedLevelIds,
      });
    }
    this.stateManager.setState('ACHIEVEMENT_GALLERY');
    this.audio.setSimulationState(this.isGameplaySceneActive(), true);
    this.notify();
  }

  public openPerformanceAnalytics(): void {
    this.audio.playUiClick();
    this.refreshSaveInspection();
    if (this.saveData?.progressionState) {
      this.heatSystem.progression.restore({
        progression: this.saveData.progressionState,
        completedLevelIdsFromRoot: this.saveData.completedLevelIds,
      });
    }
    this.stateManager.setState('PERFORMANCE_ANALYTICS');
    this.audio.setSimulationState(this.isGameplaySceneActive(), true);
    this.notify();
  }

  public updatePlayerDisplayName(nextName: string): void {
    const updated = this.heatSystem.progression.analytics.setDisplayName(nextName);
    if (this.saveData) {
      this.persistProgressionOnly();
    } else {
      this.saveDraftProfileName(updated.displayName);
    }
    this.audio.playUiClick();
    this.notify();
  }

  public requestResetAllPlayerData(): void {
    this.audio.playUiClick();
    this.stateManager.setState('CONFIRM_RESET_PROFILE');
    this.notify();
  }

  public confirmResetAllPlayerData(): void {
    this.audio.playUiClick();
    clearSaveData();
    this.saveDraftProfileName('');
    this.saveData = null;
    this.corruptedSaveDetected = false;
    this.lastNotifiedAchievementId = null;
    this.heatSystem.reset();
    this.stateManager.setState('MAIN_MENU');
    this.audio.setSimulationState(false, false);
    this.notify();
  }

  private loadDraftProfileName(): string | null {
    try {
      const val = window.localStorage.getItem('ember_hypsometer_profile_name_v1');
      return val && val.trim().length > 0 ? val : null;
    } catch {
      return null;
    }
  }

  private saveDraftProfileName(name: string): void {
    try {
      if (!name) {
        window.localStorage.removeItem('ember_hypsometer_profile_name_v1');
      } else {
        window.localStorage.setItem('ember_hypsometer_profile_name_v1', name);
      }
    } catch {
      // Ignore storage errors cleanly
    }
  }

  public replayLevel(levelId: string): void {
    const level = PLAYABLE_LEVELS.find((lvl) => lvl.id === levelId);
    if (!level) return;

    if (this.isGameplaySceneActive()) {
      this.persistActivePlayerState();
    }

    const completed = this.saveData?.completedLevelIds ?? [];
    if (this.saveData?.progressionState) {
      this.heatSystem.progression.restore({
        progression: this.saveData.progressionState,
        completedLevelIdsFromRoot: completed,
      });
    }
    if (!this.heatSystem.progression.isLevelUnlocked(level.id)) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage(
        'Complete Level 1: Foothill Forge to unlock High Ridge Hearth.',
        4.2,
      );
      this.notify();
      return;
    }

    this.audio.playUiClick();
    this.startLevelSession(level.id, true, completed, true);
  }

  public replayLevel1(): void {
    this.replayLevel(LEVEL_1_ID);
  }

  public replayLevel2(): void {
    this.replayLevel(LEVEL_2_ID);
  }

  public continueToLevelSelectFromCompletion(): void {
    this.persistActivePlayerState();
    this.audio.playUiClick();
    this.physics.reset();
    this.closeAllStationPanels();
    this.completionScreenOpen = false;
    this.showLevelIntro = false;
    this.hoveredStationId = null;
    this.selectedStationId = null;
    this.refreshSaveInspection();
    if (this.saveData?.progressionState) {
      this.heatSystem.progression.restore({
        progression: this.saveData.progressionState,
        completedLevelIdsFromRoot: this.saveData.completedLevelIds,
      });
      this.syncCrossLevelComparisonFromSave();
    } else {
      const draftName = this.loadDraftProfileName();
      if (draftName) {
        this.heatSystem.progression.analytics.setDisplayName(draftName);
      }
    }
    this.sceneManager.switchTo('menu-preview');
    this.stateManager.setState('MAIN_MENU');
    this.stateManager.setState('LEVEL_SELECT');
    this.audio.setSimulationState(false, false);
    this.audio.setMechanicalAudioState(false, false, 0, false);
    this.audio.setBarometricAudioState(0, 0);
    this.audio.setEnvironmentAudioState(false, 0, false);
    this.notify();
  }

  public viewJournalFromCompletion(): void {
    this.completionScreenOpen = false;
    this.selectedStationId = 'blacksmith-workbench';
    this.getActiveGameplayScene().setSelectedStationId('blacksmith-workbench');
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
    if (!this.getActiveGameplayScene().isStationInRange('coupled-gear-mechanism')) {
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
    this.setTransientMessage(
      this.activeLevelId === LEVEL_2_ID
        ? 'The Frozen Transmission reset to initial ridge state.'
        : 'Broken Transmission reset to initial forge state.',
    );
    this.syncMechanicalAudio();
    this.notify();
  }

  public startMechanicalDrive(): void {
    if (!this.ensureGearStationInRange('start the input drive')) return;
    const res = this.heatSystem.startMechanicalDrive();
    if (res.ok) {
      this.audio.playMechanicalCrankStart();
      this.getActiveGameplayScene().triggerInspectAnimation();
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
      this.getActiveGameplayScene().triggerInspectAnimation();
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

  public inspectGearCondition(): void {
    if (!this.ensureGearStationInRange('inspect gear condition')) return;
    const res = this.heatSystem.inspectGearCondition();
    this.audio.playEquipmentSelect();
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.persistActivePlayerState();
    this.setTransientMessage(res.message, 4.6);
    this.syncMechanicalAudio();
    this.notify();
  }

  public applyGearLubricant(): void {
    if (!this.ensureGearStationInRange('apply gear lubricant')) return;
    const res = this.heatSystem.applyGearLubricant();
    if (res.ok) {
      this.audio.playGearLubricate();
      if (this.activeLevelId === LEVEL_2_ID) {
        this.highRidgeHearthScene.triggerGearLubricationVisual();
      }
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.setTransientMessage(res.message, 4.4);
    this.syncMechanicalAudio();
    this.notify();
  }

  public clearGearJam(): void {
    if (!this.ensureGearStationInRange('clear a gear jam')) return;
    const res = this.heatSystem.clearGearJam();
    if (res.ok) {
      this.audio.playJamCleared();
      if (this.activeLevelId === LEVEL_2_ID) {
        this.highRidgeHearthScene.triggerInspectAnimation();
      }
      this.persistActivePlayerState();
    } else {
      this.audio.playMechanismBlocked();
    }
    if (res.objectiveCompleted) {
      this.audio.playObjectiveComplete();
    }
    this.setTransientMessage(res.message, 4.6);
    this.syncMechanicalAudio();
    this.notify();
  }

  public pumpBellows(): void {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW' || this.showLevelIntro) return;
    if (!this.getActiveGameplayScene().isStationInRange('bellows-assembly')) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage('Out of range — approach the Bellows Assembly to operate airflow.');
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
      this.getActiveGameplayScene().triggerBellowsPumpVisual();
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
    if (!this.getActiveGameplayScene().isStationInRange('bellows-assembly')) {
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
    if (!this.getActiveGameplayScene().isStationInRange('charcoal-storage')) {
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
    if (!this.getActiveGameplayScene().isStationInRange('cinder-hearth')) {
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
    if (!this.getActiveGameplayScene().isStationInRange('cinder-hearth')) {
      this.audio.playMechanismBlocked();
      this.setTransientMessage('Out of range — step up to Cinder Hearth to ignite the furnace.');
      this.notify();
      return;
    }

    const res = this.heatSystem.igniteFurnace();
    if (res.ok) {
      this.audio.playFurnaceIgnite();
      this.getActiveGameplayScene().triggerInspectAnimation();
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
    if (!this.getActiveGameplayScene().isStationInRange('cinder-hearth')) {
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
    const scene = this.getActiveGameplayScene();

    if (stationId === 'charcoal-storage') {
      this.selectedStationId = stationId;
      scene.setSelectedStationId(stationId);
      this.closeAllStationPanels();
      this.collectCharcoalAtStorage();
      return;
    }

    if (stationId === 'cinder-hearth') {
      if (!scene.isStationInRange('cinder-hearth')) {
        this.audio.playMechanismBlocked();
        this.setTransientMessage('Out of range — step up to Cinder Hearth to open Furnace Controls.');
        this.notify();
        return;
      }
      this.selectedStationId = stationId;
      scene.setSelectedStationId(stationId);
      const nextOpen = !this.furnacePanelOpen;
      this.closeAllStationPanels();
      this.furnacePanelOpen = nextOpen;
      if (this.furnacePanelOpen) {
        this.audio.playPanelOpen();
      } else {
        this.audio.playPanelClose();
      }
      this.notify();
      return;
    }

    if (stationId === 'bellows-assembly') {
      if (!scene.isStationInRange('bellows-assembly')) {
        this.audio.playMechanismBlocked();
        this.setTransientMessage('Out of range — approach the Bellows Assembly to operate airflow.');
        this.notify();
        return;
      }
      this.selectedStationId = stationId;
      scene.setSelectedStationId(stationId);
      const wasOpen = this.bellowsPanelOpen;
      this.closeAllStationPanels();
      this.heatSystem.markBellowsOperated();
      const objRes = this.heatSystem.evaluateObjectives(this.nearbyStationIds);
      if (objRes.objectiveCompleted) {
        this.audio.playObjectiveComplete();
      }

      if (viaActivateKey) {
        this.bellowsPanelOpen = true;
        if (!wasOpen) {
          this.audio.playPanelOpen();
        }
        this.pumpBellows();
        return;
      }

      this.bellowsPanelOpen = !wasOpen;
      if (this.bellowsPanelOpen) {
        this.audio.playPanelOpen();
      } else {
        this.audio.playPanelClose();
      }
      this.notify();
      return;
    }

    if (stationId === 'coupled-gear-mechanism') {
      if (!scene.isStationInRange('coupled-gear-mechanism')) {
        this.audio.playMechanismBlocked();
        this.setTransientMessage('Out of range — approach the Coupled Gear Mechanism to configure gears.');
        this.notify();
        return;
      }
      this.selectedStationId = stationId;
      scene.setSelectedStationId(stationId);
      const nextOpen = !this.gearPanelOpen;
      this.closeAllStationPanels();
      this.gearPanelOpen = nextOpen;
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
      if (!scene.isStationInRange('barometric-tubes')) {
        this.audio.playMechanismBlocked();
        this.setTransientMessage('Out of range — approach the Barometric Tubes to operate valves and boiling.');
        this.notify();
        return;
      }
      this.selectedStationId = stationId;
      scene.setSelectedStationId(stationId);
      const nextOpen = !this.barometricPanelOpen;
      this.closeAllStationPanels();
      this.barometricPanelOpen = nextOpen;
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
      if (!scene.isStationInRange('hypsometer-instrument')) {
        this.audio.playMechanismBlocked();
        this.setTransientMessage(
          'Out of range — step near the Hypsometer Instrument on the workbench.',
        );
        this.notify();
        return;
      }
      this.selectedStationId = stationId;
      scene.setSelectedStationId(stationId);
      const nextOpen = !this.hypsometerPanelOpen;
      this.closeAllStationPanels();
      this.hypsometerPanelOpen = nextOpen;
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
      if (!scene.isStationInRange('blacksmith-workbench')) {
        this.audio.playMechanismBlocked();
        this.setTransientMessage(
          'Out of range — step up to the Blacksmith Workbench to use the Elevation Calculation Station.',
        );
        this.notify();
        return;
      }
      this.selectedStationId = stationId;
      scene.setSelectedStationId(stationId);
      const nextOpen = !this.elevationPanelOpen;
      this.closeAllStationPanels();
      this.elevationPanelOpen = nextOpen;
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
      return;
    }

    if (stationId === 'mountain-weather-station') {
      if (!scene.isStationInRange('mountain-weather-station')) {
        this.audio.playMechanismBlocked();
        this.setTransientMessage(
          'Out of range — walk to the Mountain Weather Station on the right ridge wall.',
        );
        this.notify();
        return;
      }
      this.selectedStationId = stationId;
      scene.setSelectedStationId(stationId);
      const nextOpen = !this.weatherStationPanelOpen;
      this.closeAllStationPanels();
      this.weatherStationPanelOpen = nextOpen;
      if (this.weatherStationPanelOpen) {
        const res = this.heatSystem.markWeatherStationInspected();
        if (res.objectiveCompleted) {
          this.audio.playObjectiveComplete();
        }
        if (res.changed) {
          this.persistActivePlayerState();
        }
        this.audio.playPanelOpen();
      } else {
        this.audio.playPanelClose();
      }
      this.notify();
      return;
    }

    if (stationId === 'wind-shield-control') {
      if (!scene.isStationInRange('wind-shield-control')) {
        this.audio.playMechanismBlocked();
        this.setTransientMessage(
          'Out of range — step beside the Hearth Wind Shield to adjust wind protection.',
        );
        this.notify();
        return;
      }
      this.selectedStationId = stationId;
      scene.setSelectedStationId(stationId);
      const nextOpen = !this.windShieldPanelOpen;
      this.closeAllStationPanels();
      this.windShieldPanelOpen = nextOpen;
      if (this.windShieldPanelOpen) {
        const res = this.heatSystem.markWindShieldInspected();
        if (res.objectiveCompleted) {
          this.audio.playObjectiveComplete();
        }
        if (res.changed) {
          this.persistActivePlayerState();
        }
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
        result.interactable.id === 'blacksmith-workbench' ||
        result.interactable.id === 'mountain-weather-station' ||
        result.interactable.id === 'wind-shield-control')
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
        const baroSnap = this.heatSystem.getBarometricSnapshot();
        const hypsoSnap = this.heatSystem.getHypsometerSnapshot();
        const elevSnap = this.heatSystem.getElevationSnapshot();
        const highAltSnap = this.heatSystem.getHighAltitudeExperimentSnapshot();
        this.syncAllLoopingAudio();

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
          this.getActiveGameplayScene().triggerBellowsPumpVisual();
        }
        if (heatEvents.mechanicalPuzzleSolved) {
          this.audio.playTransmissionSuccess();
        }
        if (heatEvents.enteredCriticalStress) {
          this.audio.playEquipmentStressWarning();
        }
        if (heatEvents.mountainChallengeJustCompleted) {
          this.audio.playMountainChallengeSuccess();
        }
        if (
          heatEvents.mechanicalFailureTriggered === 'gear_jam' ||
          heatEvents.mechanicalFailureTriggered === 'gear_overlap' ||
          heatEvents.jamJustTriggered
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
        if (heatEvents.hypsometerColdStabilizedNow) {
          this.audio.playCalibrationStandardVerify();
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
        if (heatEvents.gustStartedNow) {
          this.audio.playWindGust();
        }
        if (
          heatEvents.environmentWarningLevelChanged &&
          heatSnap.environment.warningLevel === 'warning'
        ) {
          this.audio.playColdExposureWarning();
        }
        if (heatEvents.objectiveCompleted) {
          this.audio.playObjectiveComplete();
          if (heatEvents.tutorialJustCompleted) {
            this.setTransientMessage(
              this.activeLevelId === LEVEL_2_ID
                ? 'The Height of the Mountain Complete! High-altitude boiling, cold hypsometry, and elevation determination verified.'
                : 'The Height of the Forge Complete! Survey logged in the Scientific Observation Journal.',
              6.0,
            );
          }
        }

        const compSnap = this.heatSystem.getLevelCompletionSnapshot();
        const toastId = this.heatSystem.progression.achievements.peekNotification()?.id ?? '';
        const tubeSync = baroSnap.tubes
          .map((t) => `${Math.round(t.temperatureC)}:${Math.round(t.waterMl)}:${t.valvePct}`)
          .join(',');
        const envSnap = heatSnap.environment;
        const envSync = `${this.activeLevelId}|${Math.round(envSnap.windIntensityPct)}|${envSnap.windDirection}|${envSnap.gustActive}|${envSnap.windShieldPositionPct}|${envSnap.environmentalHeatLossMultiplier.toFixed(2)}|${envSnap.warningLevel}|${heatSnap.frozenHearthHoldSeconds.toFixed(1)}|${heatSnap.essentialResourcesExhausted}`;
        const l2MechSync = `${Math.round(mechSnap.stress.stressPct)}|${mechSnap.condition.condition}|${mechSnap.maintenance.lubricantRemaining}|${Math.round(mechSnap.maintenance.lubricationQualityPct)}|${mechSnap.mountainStability.holdSeconds.toFixed(1)}|${mechSnap.mountainStability.challengeCompleted}|${mechSnap.mountainStability.blockingReason ?? ''}`;
        const l2SciSync = `${hypsoSnap.coldDrift.isStabilized}|${hypsoSnap.coldDrift.stabilizationProgress.toFixed(2)}|${highAltSnap.boilingSummary.allPreconditionsMet}|${highAltSnap.comparisonSummary.comparisonReviewed}`;
        const syncKey = `${Math.round(heatSnap.temperatureC)}|${heatSnap.operatingState}|${heatSnap.furnaceFuel.toFixed(1)}|${heatSnap.playerCharcoal}|${heatSnap.storageCharcoal}|${Math.round(heatSnap.effectiveAirflowPct)}|${heatSnap.draftOpeningPct}|${heatSnap.bellowsPhase}|${heatSnap.pumpCooldownRemaining.toFixed(1)}|${heatSnap.objectiveIndex}|${heatSnap.targetHoldSeconds.toFixed(1)}|${heatSnap.optimalAirflowHoldSeconds.toFixed(1)}|${heatSnap.equilibriumHoldSeconds.toFixed(1)}|${heatSnap.automatedAirflowHoldSeconds.toFixed(1)}|${heatSnap.automatedEquilibriumHoldSeconds.toFixed(1)}|${mechSnap.operatingStatus}|${mechSnap.signedOutputRpm}|${mechSnap.outputTorqueUnits}|${mechSnap.puzzleRequirements.holdSeconds.toFixed(1)}|${baroSnap.reservoirMl}|${baroSnap.boilingTubeCount}|${baroSnap.stableBoilingHoldSeconds.toFixed(1)}|${baroSnap.validMeasurementsCount}|${hypsoSnap.activeSource}|${hypsoSnap.rawReadingC.toFixed(1)}|${hypsoSnap.correctedReadingC.toFixed(1)}|${hypsoSnap.responseElapsedSeconds.toFixed(1)}|${hypsoSnap.stabilityHoldSeconds.toFixed(1)}|${hypsoSnap.calibrationStatus}|${hypsoSnap.recordedCount}|${hypsoSnap.analysisCompleted}|${elevSnap.stage}|${elevSnap.sourceValidated}|${elevSnap.puzzleSolved}|${elevSnap.journalCount}|${compSnap.unlockedAchievementCount}|${compSnap.checklist.readyForTrialSubmission}|${compSnap.summitChecklist.readyForSubmission}|${compSnap.gameCompletion.gameCompleted}|${toastId}|${tubeSync}|${envSync}|${l2MechSync}|${l2SciSync}|${heatSnap.activeWarning?.code ?? ''}`;
        this.hudSyncElapsed += dt;
        if (
          syncKey !== this.lastHudSyncKey &&
          (this.hudSyncElapsed >= 0.1 ||
            this.gearPanelOpen ||
            this.barometricPanelOpen ||
            this.hypsometerPanelOpen ||
            this.elevationPanelOpen ||
            this.weatherStationPanelOpen ||
            this.windShieldPanelOpen ||
            heatEvents.fuelDepletedNow ||
            heatEvents.enteredOverheating ||
            heatEvents.enteredExcessiveAirflow ||
            heatEvents.enteredExpanding ||
            heatEvents.automatedPulseTriggered ||
            heatEvents.mechanicalPuzzleSolved ||
            heatEvents.enteredCriticalStress ||
            heatEvents.jamJustTriggered ||
            heatEvents.mountainChallengeJustCompleted ||
            heatEvents.mechanicalFailureTriggered !== null ||
            heatEvents.barometricAllBoilingNow ||
            heatEvents.barometricLowWaterTriggered ||
            heatEvents.barometricEmptyTriggered ||
            heatEvents.barometricExperimentCompleted ||
            heatEvents.hypsometerColdStabilizedNow ||
            heatEvents.hypsometerStabilityReached ||
            heatEvents.hypsometerPuzzleCompleted ||
            heatEvents.elevationInvalidated ||
            heatEvents.elevationPuzzleCompleted ||
            heatEvents.gustStartedNow ||
            heatEvents.gustEndedNow ||
            heatEvents.environmentWarningLevelChanged ||
            heatEvents.level1JustCompleted ||
            heatEvents.level2JustCompleted ||
            heatEvents.gameJustCompleted ||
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
      const currentBarometricSnapshot = this.heatSystem.getBarometricSnapshot();
      const currentHypsometerSnapshot = this.heatSystem.getHypsometerSnapshot();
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
              if (stationId !== 'mountain-weather-station' && this.weatherStationPanelOpen) {
                this.weatherStationPanelOpen = false;
              }
              if (stationId !== 'wind-shield-control' && this.windShieldPanelOpen) {
                this.windShieldPanelOpen = false;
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
              if (
                this.weatherStationPanelOpen &&
                !eligibleIds.includes('mountain-weather-station')
              ) {
                this.weatherStationPanelOpen = false;
                this.audio.playPanelClose();
              }
              if (this.windShieldPanelOpen && !eligibleIds.includes('wind-shield-control')) {
                this.windShieldPanelOpen = false;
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
                stationId === 'blacksmith-workbench' ||
                stationId === 'mountain-weather-station' ||
                stationId === 'wind-shield-control'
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
      if (state === 'GAME_ENDING') {
        this.skipEnding();
      } else if (
        state === 'HOW_TO_PLAY' ||
        state === 'SETTINGS' ||
        state === 'LEVEL_SELECT' ||
        state === 'CONFIRM_NEW_GAME' ||
        state === 'CONFIRM_EXIT' ||
        state === 'FINAL_GAME_RESULTS' ||
        state === 'FINAL_SCIENTIFIC_REPORT' ||
        state === 'CREDITS' ||
        state === 'ACHIEVEMENT_GALLERY' ||
        state === 'PERFORMANCE_ANALYTICS' ||
        state === 'CONFIRM_RESET_PROFILE'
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
        } else if (this.windShieldPanelOpen) {
          this.closeWindShieldPanel();
        } else if (this.weatherStationPanelOpen) {
          this.closeWeatherStationPanel();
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
