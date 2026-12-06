import { FORGE_PALETTE } from '../assets/ForgePalette';
import { FORGE_PREVIEW_CONFIG } from '../levels/levelRegistry';
import { StationPlacement } from '../levels/levelTypes';
import { BackgroundGears } from '../objects/BackgroundGears';
import { BellowsRig } from '../objects/BellowsRig';
import { EmberPool } from '../objects/EmberParticle';
import { Furnace } from '../objects/Furnace';
import { GearPlaceholder } from '../objects/GearPlaceholder';
import { PipeAssembly } from '../objects/PipeAssembly';
import { SmokePool } from '../objects/SmokeParticle';
import { Workbench } from '../objects/Workbench';
import { pointInRect } from '../physics/MathPhysics';
import { Renderer } from '../rendering/Renderer';
import { hexToRgba } from '../utils/color';
import { LOGICAL_WIDTH } from '../utils/constants';
import { randomRange } from '../utils/math';
import { ParticleDensity } from '../utils/storage';
import { BaseScene, SceneUpdateContext } from './BaseScene';

export class ForgePreviewScene implements BaseScene {
  public readonly id = 'forge-preview';

  private readonly backgroundGears = new BackgroundGears();
  private readonly furnace = new Furnace();
  private readonly bellows = new BellowsRig();
  private readonly pipeAssembly = new PipeAssembly();
  private readonly workbench = new Workbench();
  private readonly gearPlaceholder = new GearPlaceholder();
  private readonly embers = new EmberPool(96);
  private readonly smoke = new SmokePool(28);

  private spawnTimer = 0;
  private smokeTimer = 0;
  private density: ParticleDensity = 'high';
  private hoveredStation: StationPlacement | null = null;

  public onEnter(): void {
    this.embers.clear();
    this.smoke.clear();
    this.hoveredStation = null;

    const origin = this.furnace.getEmberOrigin();
    for (let i = 0; i < 28; i++) {
      this.embers.spawn(
        origin.x + randomRange(-60, 75),
        origin.y - randomRange(10, 290),
        0.85,
      );
    }
  }

  public onExit(): void {
    this.embers.clear();
    this.smoke.clear();
    this.hoveredStation = null;
  }

  public update(context: SceneUpdateContext): void {
    const { dt, input, physics, particleDensity, reducedMotion, onEmberStir } = context;
    const elapsed = physics.getElapsedTime();
    this.density = particleDensity;

    this.backgroundGears.update(dt, elapsed, reducedMotion);
    this.furnace.update(dt, elapsed);
    this.bellows.update(dt, elapsed);
    this.pipeAssembly.update(dt, elapsed);
    this.workbench.update(dt, elapsed);
    this.gearPlaceholder.update(dt, elapsed);

    const pointer = input.getPointer();
    this.hoveredStation = null;
    if (pointer.insideCanvas) {
      for (const station of FORGE_PREVIEW_CONFIG.stations) {
        if (pointInRect(pointer.x, pointer.y, station)) {
          this.hoveredStation = station;
          break;
        }
      }
    }

    if (pointer.justPressed && this.hoveredStation?.id === 'furnace-hearth') {
      this.furnace.triggerFlare();
      const origin = this.furnace.getEmberOrigin();
      const burstCount = particleDensity === 'low' ? 4 : particleDensity === 'medium' ? 8 : 12;
      for (let i = 0; i < burstCount; i++) {
        this.embers.spawn(origin.x + randomRange(-36, 36), origin.y + randomRange(-12, 8), 1.35);
      }
      onEmberStir?.();
    }

    const spawnInterval =
      particleDensity === 'low' ? 0.24 : particleDensity === 'medium' ? 0.14 : 0.085;
    this.spawnTimer += dt;
    while (this.spawnTimer >= spawnInterval) {
      this.spawnTimer -= spawnInterval;
      const origin = this.furnace.getEmberOrigin();
      this.embers.spawn(origin.x + randomRange(-44, 48), origin.y + randomRange(-14, 12), 1.0);
    }

    const smokeInterval =
      particleDensity === 'low' ? 0.85 : particleDensity === 'medium' ? 0.55 : 0.34;
    this.smokeTimer += dt;
    while (this.smokeTimer >= smokeInterval) {
      this.smokeTimer -= smokeInterval;
      this.smoke.spawn(this.furnace.x + this.furnace.width * 0.5 + randomRange(-26, 26), this.furnace.y + 92);
    }

    this.smoke.update(dt, elapsed, reducedMotion);
    physics.step(dt, this.embers.particles);
  }

  public render(renderer: Renderer): void {
    const ctx = renderer.beginFrame();

    renderer.environment.renderArchitecture(ctx, renderer.assets);
    this.backgroundGears.render(ctx);
    this.pipeAssembly.render(ctx);
    this.bellows.render(ctx);
    this.smoke.render(ctx, this.density);
    this.furnace.render(ctx);
    this.gearPlaceholder.render(ctx);
    this.workbench.render(ctx);

    const center = this.furnace.getHearthCenter();
    renderer.lighting.renderHearthLighting(ctx, center.x, center.y, this.furnace.getGlowIntensity());
    this.embers.render(ctx, this.density);
    renderer.lighting.renderAtmosphereAndVignette(ctx, 0.04);

    if (this.hoveredStation) {
      this.renderStationHighlight(ctx, this.hoveredStation);
    }
  }

  private renderStationHighlight(ctx: CanvasRenderingContext2D, station: StationPlacement): void {
    ctx.save();

    ctx.strokeStyle = hexToRgba(FORGE_PALETTE.amberGlow, 0.55);
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(station.x, station.y, station.width, station.height);
    ctx.setLineDash([]);

    ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
    const textWidth = ctx.measureText(station.label).width;
    const boxW = textWidth + 24;
    const boxH = 28;
    const boxX = Math.max(16, Math.min(LOGICAL_WIDTH - boxW - 16, station.x + station.width * 0.5 - boxW * 0.5));
    const boxY = Math.max(18, station.y - 38);

    ctx.fillStyle = 'rgba(13, 12, 11, 0.88)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = hexToRgba(FORGE_PALETTE.copper, 0.7);
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = '#F5EDE4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(station.label, boxX + boxW * 0.5, boxY + boxH * 0.5 + 0.5);

    ctx.restore();
  }
}
