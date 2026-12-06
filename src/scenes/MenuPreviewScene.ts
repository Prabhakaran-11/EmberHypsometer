import { BackgroundGears } from '../objects/BackgroundGears';
import { BellowsRig } from '../objects/BellowsRig';
import { CharcoalStorage } from '../objects/CharcoalStorage';
import { EmberPool } from '../objects/EmberParticle';
import { EnvironmentalParticlePool } from '../objects/EnvironmentalParticles';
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
  private readonly charcoalStorage = new CharcoalStorage();
  private readonly pipeAssembly = new PipeAssembly();
  private readonly workbench = new Workbench();
  private readonly gearPlaceholder = new GearPlaceholder();
  private readonly embers = new EmberPool(72);
  private readonly atmospheric = new EnvironmentalParticlePool(90);
  private readonly smoke = new SmokePool(26);

  private spawnTimer = 0;
  private smokeTimer = 0;
  private sparkTimer = 0;
  private dustTimer = 0;
  private density: ParticleDensity = 'high';
  private reducedMotion = false;
  private elapsedTime = 0;
  private parallaxX = 0;
  private parallaxY = 0;

  public onEnter(): void {
    this.embers.clear();
    this.atmospheric.clear();
    this.smoke.clear();
    this.parallaxX = 0;
    this.parallaxY = 0;

    const origin = this.furnace.getEmberOrigin();
    for (let i = 0; i < 24; i++) {
      this.embers.spawn(origin.x + randomRange(-55, 65), origin.y - randomRange(10, 260), 0.75);
    }
    for (let i = 0; i < 18; i++) {
      this.atmospheric.spawnDust();
    }
    for (let i = 0; i < 6; i++) {
      this.smoke.spawn(origin.x + randomRange(-24, 24), this.furnace.y + randomRange(18, 86));
    }
  }

  public onExit(): void {
    this.embers.clear();
    this.atmospheric.clear();
    this.smoke.clear();
  }

  public update(context: SceneUpdateContext): void {
    const { dt, input, physics, particleDensity, reducedMotion } = context;
    const elapsed = physics.getElapsedTime();
    this.elapsedTime = elapsed;
    this.density = particleDensity;
    this.reducedMotion = reducedMotion;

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
    this.furnace.update(dt, elapsed, reducedMotion);
    this.bellows.update(dt, elapsed, reducedMotion);
    this.charcoalStorage.update(dt, elapsed);
    this.pipeAssembly.update(dt, elapsed, reducedMotion);
    this.workbench.update(dt, elapsed, reducedMotion);
    this.gearPlaceholder.update(dt, elapsed, reducedMotion);

    const emberInterval = particleDensity === 'low' ? 0.28 : particleDensity === 'medium' ? 0.16 : 0.1;
    this.spawnTimer += dt;
    while (this.spawnTimer >= emberInterval) {
      this.spawnTimer -= emberInterval;
      const origin = this.furnace.getEmberOrigin();
      this.embers.spawn(origin.x + randomRange(-42, 46), origin.y + randomRange(-16, 12), 0.9);
    }

    const sparkInterval = particleDensity === 'low' ? 0.7 : particleDensity === 'medium' ? 0.42 : 0.25;
    this.sparkTimer += dt;
    while (this.sparkTimer >= sparkInterval) {
      this.sparkTimer -= sparkInterval;
      const origin = this.furnace.getEmberOrigin();
      this.atmospheric.spawnSpark(origin.x + randomRange(-30, 30), origin.y + 4, 0.85);
    }

    this.dustTimer += dt;
    if (this.dustTimer >= 0.45) {
      this.dustTimer = 0;
      this.atmospheric.spawnDust();
    }

    const smokeInterval = particleDensity === 'low' ? 0.85 : particleDensity === 'medium' ? 0.55 : 0.36;
    this.smokeTimer += dt;
    while (this.smokeTimer >= smokeInterval) {
      this.smokeTimer -= smokeInterval;
      this.smoke.spawn(this.furnace.x + this.furnace.width * 0.5 + randomRange(-28, 28), this.furnace.y + 92);
    }

    this.smoke.update(dt, elapsed, reducedMotion);
    physics.step(dt, this.embers.particles, this.atmospheric.particles, reducedMotion);
  }

  public render(renderer: Renderer): void {
    const ctx = renderer.beginFrame();

    // Distant twilight ridge layer
    ctx.save();
    ctx.translate(this.parallaxX * 0.25, this.parallaxY * 0.25);
    renderer.environment.renderDistantBackground(ctx, this.elapsedTime, this.reducedMotion);
    ctx.restore();

    // Stone walls, timber beams, iron platform & background gears
    ctx.save();
    ctx.translate(this.parallaxX * 0.48, this.parallaxY * 0.48);
    renderer.environment.renderArchitecture(ctx, renderer.assets, this.elapsedTime, this.reducedMotion);
    this.backgroundGears.render(ctx);
    ctx.restore();

    // Midground mechanical infrastructure & interactive forge bay
    ctx.save();
    ctx.translate(this.parallaxX * 0.82, this.parallaxY * 0.82);
    this.pipeAssembly.render(ctx);
    this.bellows.render(ctx);
    this.smoke.render(ctx, this.density);
    this.furnace.render(ctx);
    this.gearPlaceholder.render(ctx);
    this.charcoalStorage.render(ctx);
    this.workbench.render(ctx);
    ctx.restore();

    // Particles, volumetric shaft, & warm furnace lighting
    ctx.save();
    ctx.translate(this.parallaxX, this.parallaxY);
    const center = this.furnace.getHearthCenter();
    renderer.lighting.renderHearthLighting(ctx, center.x, center.y, this.furnace.getGlowIntensity());
    renderer.lighting.renderVolumetricLightShafts(ctx, this.elapsedTime, this.reducedMotion);
    this.embers.render(ctx, this.density);
    this.atmospheric.render(ctx, this.density);
    renderer.environment.renderForegroundDecorations(ctx);
    ctx.restore();

    renderer.lighting.renderAtmosphereAndVignette(ctx, 0.3);
  }
}
