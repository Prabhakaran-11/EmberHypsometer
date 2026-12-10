import { AssetRegistry } from '../assets/AssetRegistry';
import { FORGE_PALETTE } from '../assets/ForgePalette';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../utils/constants';
import { CanvasScaler } from './CanvasScaler';
import { ForgeEnvironmentRenderer } from './ForgeEnvironmentRenderer';
import { HighRidgeEnvironmentRenderer } from './HighRidgeEnvironmentRenderer';
import { LightingRenderer } from './LightingRenderer';

export class Renderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly scaler: CanvasScaler;
  public readonly assets: AssetRegistry;
  public readonly environment: ForgeEnvironmentRenderer;
  public readonly highRidgeEnvironment: HighRidgeEnvironmentRenderer;
  public readonly lighting: LightingRenderer;

  constructor(canvas: HTMLCanvasElement, scaler: CanvasScaler) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to acquire 2D rendering context for Ember Hypsometer.');
    }

    this.canvas = canvas;
    this.ctx = context;
    this.scaler = scaler;
    this.assets = new AssetRegistry();
    this.assets.initialize();
    this.environment = new ForgeEnvironmentRenderer();
    this.highRidgeEnvironment = new HighRidgeEnvironmentRenderer();
    this.lighting = new LightingRenderer();
  }

  public beginFrame(): CanvasRenderingContext2D {
    const { dpr } = this.scaler.getViewport();
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.fillStyle = FORGE_PALETTE.charcoalBlack;
    this.ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    return this.ctx;
  }

  public getContext(): CanvasRenderingContext2D {
    return this.ctx;
  }

  public getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  public destroy(): void {
    this.assets.dispose();
  }
}
