import { FORGE_PALETTE } from '../assets/ForgePalette';
import { BackgroundGears } from '../objects/BackgroundGears';
import { BellowsRig } from '../objects/BellowsRig';
import { EmberPool } from '../objects/EmberParticle';
import { Furnace } from '../objects/Furnace';
import { GearPlaceholder } from '../objects/GearPlaceholder';
import { PipeAssembly } from '../objects/PipeAssembly';
import { SmokePool } from '../objects/SmokeParticle';
import { Workbench } from '../objects/Workbench';
import { damp } from '../physics/MathPhysics';
import { Renderer } from '../rendering/Renderer';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../utils/constants';
import { randomRange } from '../utils/math';
import { ParticleDensity } from '../utils/storage';
import { BaseScene, SceneUpdateContext } from './BaseScene';

export class MenuPreviewScene implements BaseScene {
  public readonly id = 'menu-preview';

  private readonly backgroundGears = new BackgroundGears();
  private readonly furnace = new Furnace();
  private readonly bellows = new BellowsRig();
  private readonly pipeAssembly = new PipeAssembly();
  private readonly workbench = new Workbench();
  private readonly gearPlaceholder = new GearPlaceholder();
  private readonly embers = new EmberPool(72);
  private readonly smoke = new SmokePool(26);

  private spawnTimer = 0;
  private smokeTimer = 0;
  private density: ParticleDensity = 'high';
  private parallaxX = 0;
  private parallaxY = 0;

  public onEnter(): void {
    this.embers.clear();
    this.smoke.clear();
    this.parallaxX = 0;
    this.parallaxY = 0;

    const origin = this.furnace.getEmberOrigin();
    for (let i = 0; i < 24; i++) {
      this.embers.spawn(
        origin.x + randomRange(-55, 65),
        origin.y - randomRange(10, 260),
        0.75,
      );
    }
    for (let i = 0; i < 6; i++) {
      this.smoke.spawn(origin.x + randomRange(-24, 24), this.furnace.y + randomRange(18, 86));
    }
  }

  public onExit(): void {
    this.embers.clear();
    this.smoke.clear();
  }

  public update(context: SceneUpdateContext): void {
    const { dt, input, physics, particleDensity, reducedMotion } = context;
    const elapsed = physics.getElapsedTime();
    this.density = particleDensity;

    // Subtle pointer-driven parallax offset (disabled under reduced motion)
    if (reducedMotion) {
      this.parallaxX = damp(this.parallaxX, 0, 8, dt);
      this.parallaxY = damp(this.parallaxY, 0, 8, dt);
    } else {
      const pointer = input.getPointer();
      const normX = pointer.insideCanvas ? pointer.x / LOGICAL_WIDTH - 0.5 : Math.sin(elapsed * 0.28) * 0.14;
      const normY = pointer.insideCanvas ? pointer.y / LOGICAL_HEIGHT - 0.5 : Math.cos(elapsed * 0.22) * 0.08;
      this.parallaxX = damp(this.parallaxX, normX * -14, 4.5, dt);
      this.parallaxY = damp(this.parallaxY, normY * -8, 4.5, dt);
    }

    this.backgroundGears.update(dt, elapsed, reducedMotion);
    this.furnace.update(dt, elapsed);
    this.bellows.update(dt, elapsed);
    this.pipeAssembly.update(dt, elapsed);
    this.workbench.update(dt, elapsed);
    this.gearPlaceholder.update(dt, elapsed);

    const spawnInterval =
      particleDensity === 'low' ? 0.28 : particleDensity === 'medium' ? 0.16 : 0.1;
    this.spawnTimer += dt;
    while (this.spawnTimer >= spawnInterval) {
      this.spawnTimer -= spawnInterval;
      const origin = this.furnace.getEmberOrigin();
      this.embers.spawn(origin.x + randomRange(-42, 46), origin.y + randomRange(-16, 12), 0.9);
    }

    const smokeInterval =
      particleDensity === 'low' ? 0.85 : particleDensity === 'medium' ? 0.55 : 0.36;
    this.smokeTimer += dt;
    while (this.smokeTimer >= smokeInterval) {
      this.smokeTimer -= smokeInterval;
      this.smoke.spawn(this.furnace.x + this.furnace.width * 0.5 + randomRange(-28, 28), this.furnace.y + 92);
    }

    this.smoke.update(dt, elapsed, reducedMotion);
    physics.step(dt, this.embers.particles);
  }

  public render(renderer: Renderer): void {
    const ctx = renderer.beginFrame();

    // Background stone & animated gears with deeper parallax
    ctx.save();
    ctx.translate(this.parallaxX * 0.45, this.parallaxY * 0.45);
    renderer.environment.renderArchitecture(ctx, renderer.assets);
    this.backgroundGears.render(ctx);
    ctx.restore();

    // Midground forge equipment
    ctx.save();
    ctx.translate(this.parallaxX * 0.8, this.parallaxY * 0.8);
    this.pipeAssembly.render(ctx);
    this.bellows.render(ctx);
    this.smoke.render(ctx, this.density);
    this.furnace.render(ctx);
    this.gearPlaceholder.render(ctx);
    ctx.restore();

    // Foreground workbench & warm hearth illumination
    ctx.save();
    ctx.translate(this.parallaxX, this.parallaxY);
    this.workbench.render(ctx);
    const center = this.furnace.getHearthCenter();
    renderer.lighting.renderHearthLighting(ctx, center.x, center.y, this.furnace.getGlowIntensity());
    this.embers.render(ctx, this.density);
    ctx.restore();

    // Atmospheric vignette & subtle scrim for clean menu legibility
    renderer.lighting.renderAtmosphereAndVignette(ctx, 0.3);

    ctx.fillStyle = FORGE_PALETTE.charcoalBlack;
    ctx.fillRect(0, 716, 1280, 4);
  }
}
