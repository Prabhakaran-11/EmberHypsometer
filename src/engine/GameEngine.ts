import { AudioManager } from '../audio/AudioManager';
import { InputManager } from '../input/InputManager';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { CanvasScaler, ScaledViewport } from '../rendering/CanvasScaler';
import { Renderer } from '../rendering/Renderer';
import { ForgePreviewScene } from '../scenes/ForgePreviewScene';
import { MenuPreviewScene } from '../scenes/MenuPreviewScene';
import {
  DEFAULT_SETTINGS,
  GameSettings,
  hasSaveData,
  loadSettings,
  saveSettings,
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
  private readonly audio: AudioManager;
  private readonly loop: GameLoop;

  private readonly listeners: Set<EngineListener> = new Set();
  private resizeObserver: ResizeObserver | null = null;
  private readonly onWindowResizeBound: () => void;

  private settings: GameSettings;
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

    this.sceneManager.register('menu-preview', new MenuPreviewScene());
    this.sceneManager.register('forge-preview', new ForgePreviewScene());
    this.sceneManager.switchTo('menu-preview');

    this.onWindowResizeBound = this.handleResize.bind(this);
    window.addEventListener('resize', this.onWindowResizeBound);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.handleResize();
      });
      this.resizeObserver.observe(this.container);
    }

    this.loop = new GameLoop((dt) => this.stepFrame(dt));
    this.loop.start();
  }

  public subscribe(listener: EngineListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): EngineSnapshot {
    return {
      gameState: this.stateManager.getState(),
      previousState: this.stateManager.getReturnState(),
      activeSceneId: this.sceneManager.getActiveSceneId(),
      hasSaveData: hasSaveData(),
      settings: { ...this.settings },
      viewport: { ...this.viewport },
    };
  }

  public startNewGame(): void {
    this.audio.playUiClick();
    this.physics.reset();
    this.sceneManager.switchTo('forge-preview');
    this.stateManager.setState('FORGE_PREVIEW');
    this.notify();
  }

  public continueGame(): void {
    if (!hasSaveData()) {
      return;
    }
    this.audio.playUiClick();
    this.physics.reset();
    this.sceneManager.switchTo('forge-preview');
    this.stateManager.setState('FORGE_PREVIEW');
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

  public closeOverlay(): void {
    this.audio.playUiClick();
    this.stateManager.closeOverlay();
    this.notify();
  }

  public pauseGame(): void {
    if (this.stateManager.getState() !== 'FORGE_PREVIEW') return;
    this.audio.playUiClick();
    this.stateManager.setState('PAUSED');
    this.notify();
  }

  public resumeGame(): void {
    if (this.stateManager.getState() !== 'PAUSED') return;
    this.audio.playUiClick();
    this.stateManager.setState('FORGE_PREVIEW');
    this.notify();
  }

  public returnToMainMenu(): void {
    this.audio.playUiClick();
    this.physics.reset();
    this.sceneManager.switchTo('menu-preview');
    this.stateManager.setState('MAIN_MENU');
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
    this.settings = { ...DEFAULT_SETTINGS };
    saveSettings(this.settings);
    this.audio.applySettings(this.settings);
    this.notify();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.updateSettings({ muted: !this.settings.muted });
  }

  private handleResize(): void {
    if (this.destroyed) return;
    this.viewport = this.scaler.resize(this.canvas, this.container);
    this.notify();
  }

  private stepFrame(dt: number): void {
    if (this.destroyed) return;

    this.handleGlobalShortcuts();

    if (!this.stateManager.isSimulationPaused()) {
      this.sceneManager.update({
        dt,
        input: this.input,
        physics: this.physics,
        reducedParticles: this.settings.reducedParticles,
        onEmberStir: () => this.audio.playEmberStir(),
      });
    }

    this.sceneManager.render(this.renderer);
    this.input.endFrame();
  }

  private handleGlobalShortcuts(): void {
    if (this.input.wasKeyJustPressed('Escape')) {
      const state = this.stateManager.getState();
      if (state === 'HOW_TO_PLAY' || state === 'SETTINGS') {
        this.closeOverlay();
      } else if (state === 'FORGE_PREVIEW') {
        this.pauseGame();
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
    this.destroyed = true;

    this.loop.stop();
    window.removeEventListener('resize', this.onWindowResizeBound);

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
