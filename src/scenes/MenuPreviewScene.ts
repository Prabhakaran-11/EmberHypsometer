import { FORGE_PALETTE } from '../assets/ForgePalette';
import { BellowsRig } from '../objects/BellowsRig';
import { EmberPool } from '../objects/EmberParticle';
import { Furnace } from '../objects/Furnace';
import { GearPlaceholder } from '../objects/GearPlaceholder';
import { PipeAssembly } from '../objects/PipeAssembly';
import { Workbench } from '../objects/Workbench';
import { Renderer } from '../rendering/Renderer';
import { randomRange } from '../utils/math';
import { BaseScene, SceneUpdateContext } from './BaseScene';

export class MenuPreviewScene implements BaseScene {
  public readonly id = 'menu-preview';

  private readonly furnace = new Furnace();
  private readonly bellows = new BellowsRig();
  private readonly pipeAssembly = new PipeAssembly();
  private readonly workbench = new Workbench();
  private readonly gearPlaceholder = new GearPlaceholder();
  private readonly embers = new EmberPool(64);
  private spawnTimer = 0;

  public onEnter(): void {
    this.embers.clear();
    const origin = this.furnace.getEmberOrigin();
    for (let i = 0; i < 20; i++) {
      this.embers.spawn(
        origin.x + randomRange(-55, 65),
        origin.y - randomRange(10, 260),
        0.75,
      );
    }
  }

  public onExit(): void {
    this.embers.clear();
  }

  public update(context: SceneUpdateContext): void {
    const { dt, physics, reducedParticles } = context;
    const elapsed = physics.getElapsedTime();

    this.furnace.update(dt, elapsed);
    this.bellows.update(dt, elapsed);
    this.pipeAssembly.update(dt, elapsed);
    this.workbench.update(dt, elapsed);
    this.gearPlaceholder.update(dt, elapsed);

    const spawnInterval = reducedParticles ? 0.24 : 0.11;
    this.spawnTimer += dt;
    while (this.spawnTimer >= spawnInterval) {
      this.spawnTimer -= spawnInterval;
      const origin = this.furnace.getEmberOrigin();
      this.embers.spawn(origin.x + randomRange(-42, 46), origin.y + randomRange(-16, 12), 0.9);
    }

    physics.step(dt, this.embers.particles);
    this.reducedFlag = reducedParticles;
  }

  private reducedFlag = false;

  public render(renderer: Renderer): void {
    const ctx = renderer.beginFrame();

    renderer.environment.renderArchitecture(ctx, renderer.assets);
    this.pipeAssembly.render(ctx);
    this.bellows.render(ctx);
    this.furnace.render(ctx);
    this.gearPlaceholder.render(ctx);
    this.workbench.render(ctx);

    const center = this.furnace.getHearthCenter();
    renderer.lighting.renderHearthLighting(ctx, center.x, center.y, this.furnace.getGlowIntensity());
    this.embers.render(ctx, this.reducedFlag);

    // Subtle dark scrim behind Main Menu overlay so menu typography reads cleanly
    renderer.lighting.renderAtmosphereAndVignette(ctx, 0.34);

    // Soft copper floor edge accent
    ctx.fillStyle = FORGE_PALETTE.charcoalBlack;
    ctx.fillRect(0, 716, 1280, 4);
  }
}
