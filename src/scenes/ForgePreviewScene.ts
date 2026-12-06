import { FORGE_PALETTE } from '../assets/ForgePalette';
import { PlayerController } from '../engine/PlayerController';
import { findStationAtPoint, getStationById } from '../levels/levelRegistry';
import { StationPlacement } from '../levels/levelTypes';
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
import { hexToRgba } from '../utils/color';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../utils/constants';
import { randomRange } from '../utils/math';
import { ParticleDensity, SavedPlayerState } from '../utils/storage';
import { BaseScene, SceneUpdateContext } from './BaseScene';

export class ForgePreviewScene implements BaseScene {
  public readonly id = 'forge-preview';

  private readonly backgroundGears = new BackgroundGears();
  private readonly furnace = new Furnace();
  private readonly bellows = new BellowsRig();
  private readonly charcoalStorage = new CharcoalStorage();
  private readonly pipeAssembly = new PipeAssembly();
  private readonly workbench = new Workbench();
  private readonly gearPlaceholder = new GearPlaceholder();
  private readonly embers = new EmberPool(96);
  private readonly atmospheric = new EnvironmentalParticlePool(120);
  private readonly smoke = new SmokePool(30);
  private readonly playerController = new PlayerController();

  private spawnTimer = 0;
  private sparkTimer = 0;
  private dustTimer = 0;
  private ashTimer = 0;
  private smokeTimer = 0;
  private density: ParticleDensity = 'high';
  private reducedMotion = false;
  private elapsedTime = 0;
  private parallaxX = 0;
  private parallaxY = 0;

  private hoveredStation: StationPlacement | null = null;
  private nearbyStation: StationPlacement | null = null;
  private selectedStationId: string | null = null;
  private selectPulse = 0;

  public setSelectedStationId(stationId: string | null): void {
    this.selectedStationId = stationId;
    if (stationId) {
      this.selectPulse = 1;
    }
  }

  public spawnPlayer(savedState?: SavedPlayerState): void {
    this.playerController.spawn(savedState);
    this.nearbyStation = this.playerController.getNearbyStation();
  }

  public resetPlayer(): void {
    this.playerController.resetToSpawn();
    this.nearbyStation = this.playerController.getNearbyStation();
  }

  public getPlayerSavedState(): SavedPlayerState {
    return this.playerController.getSavedState();
  }

  public getNearbyStationId(): string | null {
    return this.nearbyStation?.id ?? null;
  }

  public triggerInspectAnimation(): void {
    this.playerController.triggerInspectAnimation();
  }

  public onEnter(): void {
    this.embers.clear();
    this.atmospheric.clear();
    this.smoke.clear();
    this.hoveredStation = null;
    this.selectedStationId = null;
    this.selectPulse = 0;
    this.parallaxX = 0;
    this.parallaxY = 0;
    this.playerController.spawn();
    this.nearbyStation = this.playerController.getNearbyStation();

    const origin = this.furnace.getEmberOrigin();
    for (let i = 0; i < 28; i++) {
      this.embers.spawn(origin.x + randomRange(-60, 75), origin.y - randomRange(10, 290), 0.85);
    }
    for (let i = 0; i < 24; i++) {
      this.atmospheric.spawnDust();
    }
    for (let i = 0; i < 6; i++) {
      this.smoke.spawn(origin.x + randomRange(-24, 24), this.furnace.y + randomRange(20, 88));
    }
  }

  public onExit(): void {
    this.embers.clear();
    this.atmospheric.clear();
    this.smoke.clear();
    this.hoveredStation = null;
    this.nearbyStation = null;
    this.selectedStationId = null;
  }

  public update(context: SceneUpdateContext): void {
    const {
      dt,
      input,
      physics,
      particleDensity,
      reducedMotion,
      canControlPlayer = false,
      onStationHover,
      onStationSelect,
      onNearbyStationChange,
      onPlayerInspect,
      onPlayerActivateAttempt,
      onPlayerFootstep,
      onPlayerJump,
      onPlayerLand,
      onEmberStir,
    } = context;
    const elapsed = physics.getElapsedTime();
    this.elapsedTime = elapsed;
    this.density = particleDensity;
    this.reducedMotion = reducedMotion;

    this.selectPulse = Math.max(0, this.selectPulse - dt * 2.2);

    // Subtle parallax applied ONLY to distant background & foreground framing so interactive hitboxes remain 1:1 exact
    if (reducedMotion) {
      this.parallaxX = damp(this.parallaxX, 0, 8, dt);
      this.parallaxY = damp(this.parallaxY, 0, 8, dt);
    } else {
      const pointer = input.getPointer();
      const normX = pointer.insideCanvas ? pointer.x / LOGICAL_WIDTH - 0.5 : 0;
      const normY = pointer.insideCanvas ? pointer.y / LOGICAL_HEIGHT - 0.5 : 0;
      this.parallaxX = damp(this.parallaxX, normX * -10, 5, dt);
      this.parallaxY = damp(this.parallaxY, normY * -6, 5, dt);
    }

    this.backgroundGears.update(dt, elapsed, reducedMotion);
    this.furnace.update(dt, elapsed, reducedMotion);
    this.bellows.update(dt, elapsed, reducedMotion);
    this.charcoalStorage.update(dt, elapsed);
    this.pipeAssembly.update(dt, elapsed, reducedMotion);
    this.workbench.update(dt, elapsed, reducedMotion);
    this.gearPlaceholder.update(dt, elapsed, reducedMotion);

    // Player movement, physics, and proximity interaction (active only during unpaused gameplay)
    if (canControlPlayer) {
      const playerEvents = this.playerController.update(dt, input, reducedMotion);
      this.nearbyStation = playerEvents.nearbyStation;

      if (playerEvents.footstep) {
        onPlayerFootstep?.();
      }
      if (playerEvents.jumped) {
        onPlayerJump?.();
      }
      if (playerEvents.landed) {
        onPlayerLand?.();
      }
      if (playerEvents.nearbyChanged) {
        onNearbyStationChange?.(playerEvents.nearbyStation?.id ?? null);
      }

      if (playerEvents.inspectPressed && playerEvents.nearbyStation) {
        this.selectedStationId = playerEvents.nearbyStation.id;
        this.selectPulse = 1;
        this.playerController.triggerInspectAnimation();
        if (playerEvents.nearbyStation.id === 'cinder-hearth') {
          this.triggerHearthFlare(particleDensity);
        }
        onPlayerInspect?.(playerEvents.nearbyStation.id);
      }

      if (playerEvents.activatePressed) {
        this.playerController.triggerInteractAnimation();
        onPlayerActivateAttempt?.(
          this.selectedStationId,
          playerEvents.nearbyStation?.id ?? null,
        );
      }
    }

    const pointer = input.getPointer();
    const prevHoverId = this.hoveredStation?.id ?? null;
    this.hoveredStation =
      canControlPlayer && pointer.insideCanvas ? findStationAtPoint(pointer.x, pointer.y) : null;
    const nextHoverId = this.hoveredStation?.id ?? null;

    if (nextHoverId !== prevHoverId) {
      onStationHover?.(nextHoverId);
    }

    if (canControlPlayer && pointer.justPressed) {
      if (this.hoveredStation) {
        this.selectedStationId = this.hoveredStation.id;
        this.selectPulse = 1;
        this.playerController.triggerInspectAnimation();
        onStationSelect?.(this.hoveredStation.id);

        if (this.hoveredStation.id === 'cinder-hearth') {
          this.triggerHearthFlare(particleDensity);
          onEmberStir?.();
        }
      } else {
        this.selectedStationId = null;
        onStationSelect?.(null);
      }
    }

    const emberInterval = particleDensity === 'low' ? 0.24 : particleDensity === 'medium' ? 0.14 : 0.085;
    this.spawnTimer += dt;
    while (this.spawnTimer >= emberInterval) {
      this.spawnTimer -= emberInterval;
      const origin = this.furnace.getEmberOrigin();
      this.embers.spawn(origin.x + randomRange(-44, 48), origin.y + randomRange(-14, 12), 1.0);
    }

    const sparkInterval = particleDensity === 'low' ? 0.65 : particleDensity === 'medium' ? 0.38 : 0.22;
    this.sparkTimer += dt;
    while (this.sparkTimer >= sparkInterval) {
      this.sparkTimer -= sparkInterval;
      const origin = this.furnace.getEmberOrigin();
      this.atmospheric.spawnSpark(origin.x + randomRange(-32, 32), origin.y + 4, 0.9);
    }

    const dustInterval = particleDensity === 'low' ? 0.95 : particleDensity === 'medium' ? 0.55 : 0.35;
    this.dustTimer += dt;
    while (this.dustTimer >= dustInterval) {
      this.dustTimer -= dustInterval;
      this.atmospheric.spawnDust();
    }

    const ashInterval = particleDensity === 'low' ? 1.1 : particleDensity === 'medium' ? 0.7 : 0.45;
    this.ashTimer += dt;
    while (this.ashTimer >= ashInterval) {
      this.ashTimer -= ashInterval;
      this.atmospheric.spawnAsh(randomRange(160, 560), randomRange(90, 260));
    }

    const smokeInterval = particleDensity === 'low' ? 0.85 : particleDensity === 'medium' ? 0.55 : 0.34;
    this.smokeTimer += dt;
    while (this.smokeTimer >= smokeInterval) {
      this.smokeTimer -= smokeInterval;
      this.smoke.spawn(this.furnace.x + this.furnace.width * 0.5 + randomRange(-26, 26), this.furnace.y + 92);
    }

    this.smoke.update(dt, elapsed, reducedMotion);
    physics.step(dt, this.embers.particles, this.atmospheric.particles, reducedMotion);
  }

  private triggerHearthFlare(particleDensity: ParticleDensity): void {
    this.furnace.triggerFlare();
    const origin = this.furnace.getEmberOrigin();
    const emberCount = particleDensity === 'low' ? 4 : particleDensity === 'medium' ? 8 : 12;
    const sparkCount = particleDensity === 'low' ? 3 : particleDensity === 'medium' ? 6 : 10;
    for (let i = 0; i < emberCount; i++) {
      this.embers.spawn(origin.x + randomRange(-36, 36), origin.y + randomRange(-12, 8), 1.35);
    }
    for (let i = 0; i < sparkCount; i++) {
      this.atmospheric.spawnSpark(origin.x + randomRange(-28, 28), origin.y, 1.2);
    }
  }

  public render(renderer: Renderer): void {
    const ctx = renderer.beginFrame();

    // 1. Distant twilight sky & mountain silhouette (subtle parallax)
    ctx.save();
    ctx.translate(this.parallaxX * 0.4, this.parallaxY * 0.4);
    renderer.environment.renderDistantBackground(ctx, this.elapsedTime, this.reducedMotion);
    ctx.restore();

    // 2. Stone walls, timber beams, iron platform & background gears (light parallax)
    ctx.save();
    ctx.translate(this.parallaxX * 0.65, this.parallaxY * 0.65);
    renderer.environment.renderArchitecture(ctx, renderer.assets, this.elapsedTime, this.reducedMotion);
    this.backgroundGears.render(ctx);
    ctx.restore();

    // 3. Interactive equipment layer (1:1 logical coordinates for exact pointer & collision mapping)
    this.pipeAssembly.render(ctx);
    this.bellows.render(ctx);
    this.smoke.render(ctx, this.density);
    this.furnace.render(ctx);
    this.gearPlaceholder.render(ctx);
    this.charcoalStorage.render(ctx);
    this.workbench.render(ctx);

    // 4. Playable blacksmith apprentice character with shadow & dynamic hearth lighting
    const center = this.furnace.getHearthCenter();
    const hearthIntensity = this.furnace.getGlowIntensity();
    const playerRender = this.playerController.getRenderState();
    playerRender.entity.render(ctx, {
      hearthCenter: center,
      hearthIntensity,
      supportY: playerRender.supportY,
      pose: playerRender.pose,
    });

    // 5. Lighting, volumetric shaft, & all particle pools
    renderer.lighting.renderHearthLighting(ctx, center.x, center.y, hearthIntensity);
    renderer.lighting.renderVolumetricLightShafts(ctx, this.elapsedTime, this.reducedMotion);
    this.embers.render(ctx, this.density);
    this.atmospheric.render(ctx, this.density);

    // 6. Foreground corner framing (subtle reverse parallax)
    ctx.save();
    ctx.translate(-this.parallaxX * 0.35, -this.parallaxY * 0.35);
    renderer.environment.renderForegroundDecorations(ctx);
    ctx.restore();

    renderer.lighting.renderAtmosphereAndVignette(ctx, 0.04);

    // 7. Selected, nearby proximity, & mouse-hovered workstation highlights
    const selectedStation = getStationById(this.selectedStationId);
    if (selectedStation) {
      const promptSuffix =
        this.nearbyStation?.id === selectedStation.id ? ' · [Space] Test' : '';
      this.renderStationBracket(ctx, selectedStation, true, `${selectedStation.label}${promptSuffix}`);
    }

    if (this.nearbyStation && this.nearbyStation.id !== this.selectedStationId) {
      this.renderStationBracket(
        ctx,
        this.nearbyStation,
        false,
        `${this.nearbyStation.label} · [E] Inspect`,
      );
    }

    if (
      this.hoveredStation &&
      this.hoveredStation.id !== this.selectedStationId &&
      this.hoveredStation.id !== this.nearbyStation?.id
    ) {
      this.renderStationBracket(ctx, this.hoveredStation, false, this.hoveredStation.label);
    }
  }

  private renderStationBracket(
    ctx: CanvasRenderingContext2D,
    station: StationPlacement,
    isSelected: boolean,
    labelText: string,
  ): void {
    ctx.save();

    const expand = isSelected ? this.selectPulse * 5 : 0;
    const x = station.x - expand;
    const y = station.y - expand;
    const w = station.width + expand * 2;
    const h = station.height + expand * 2;

    if (isSelected) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.06)';
      ctx.fillRect(x, y, w, h);
    }

    ctx.strokeStyle = isSelected
      ? hexToRgba(FORGE_PALETTE.glowingAmber, 0.88)
      : hexToRgba(FORGE_PALETTE.amberGlow, 0.62);
    ctx.lineWidth = isSelected ? 2 : 1.5;

    const corner = 16;
    ctx.beginPath();
    ctx.moveTo(x, y + corner);
    ctx.lineTo(x, y);
    ctx.lineTo(x + corner, y);

    ctx.moveTo(x + w - corner, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + corner);

    ctx.moveTo(x, y + h - corner);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + corner, y + h);

    ctx.moveTo(x + w - corner, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w, y + h - corner);
    ctx.stroke();

    ctx.restore();
    this.renderNameplate(ctx, station, labelText);
  }

  private renderNameplate(
    ctx: CanvasRenderingContext2D,
    station: StationPlacement,
    labelText: string,
  ): void {
    ctx.save();
    ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
    const textWidth = ctx.measureText(labelText).width;
    const boxW = textWidth + 24;
    const boxH = 26;
    const boxX = Math.max(
      16,
      Math.min(LOGICAL_WIDTH - boxW - 16, station.x + station.width * 0.5 - boxW * 0.5),
    );
    const boxY = Math.max(66, station.y - 34);

    ctx.fillStyle = 'rgba(13, 12, 11, 0.92)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = hexToRgba(FORGE_PALETTE.copper, 0.8);
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = '#F5EDE4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, boxX + boxW * 0.5, boxY + boxH * 0.5 + 0.5);
    ctx.restore();
  }
}
