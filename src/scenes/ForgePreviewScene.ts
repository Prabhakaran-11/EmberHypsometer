import { FORGE_PALETTE } from '../assets/ForgePalette';
import { BarometricSimulationSnapshot } from '../barometric/BarometricSimulation';
import { ElevationCalculationSnapshot } from '../elevation/ElevationState';
import { PlayerController } from '../engine/PlayerController';
import { HeatSystemSnapshot } from '../heat/HeatSystem';
import { HypsometerSnapshot } from '../hypsometer/HypsometerState';
import { Interactable } from '../interaction/InteractionTypes';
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
import { MechanicalSimulationSnapshot } from '../mechanics/MechanicalSimulation';
import { damp } from '../physics/MathPhysics';
import { CollisionDebugRenderer } from '../rendering/CollisionDebugRenderer';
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
  private readonly debugRenderer = new CollisionDebugRenderer();
  private readonly highlightAlphaMap: Map<string, number> = new Map();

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
  private debugEnabled = false;
  private currentFps = 60;

  private hoveredStation: StationPlacement | null = null;
  private nearbyInteractable: Interactable | null = null;
  private eligibleNearbyCount = 0;
  private selectedStationId: string | null = null;
  private latestHeat: HeatSystemSnapshot | null = null;
  private latestMechanics: MechanicalSimulationSnapshot | null = null;
  private latestBarometric: BarometricSimulationSnapshot | null = null;
  private latestHypsometer: HypsometerSnapshot | null = null;
  private latestElevation: ElevationCalculationSnapshot | null = null;
  private selectPulse = 0;
  private interactionFeedbackPulse = 0;

  public setSelectedStationId(stationId: string | null): void {
    this.selectedStationId = stationId;
    if (stationId) {
      this.selectPulse = 1;
    }
    this.playerController.getInteractionManager().syncStates(stationId);
  }

  public spawnPlayer(savedState?: SavedPlayerState): void {
    this.playerController.spawn(savedState);
    this.nearbyInteractable = this.playerController.getNearbyInteractable();
    this.eligibleNearbyCount = this.playerController.getEligibleNearbyIds().length;
  }

  public resetPlayer(): void {
    this.playerController.resetToSpawn();
    this.nearbyInteractable = this.playerController.getNearbyInteractable();
    this.eligibleNearbyCount = this.playerController.getEligibleNearbyIds().length;
  }

  public getPlayerSavedState(): SavedPlayerState {
    return this.playerController.getSavedState();
  }

  public getNearbyStationId(): string | null {
    return this.nearbyInteractable?.id ?? null;
  }

  public getNearbyStationIds(): string[] {
    return this.playerController.getEligibleNearbyIds();
  }

  public getNearestDistance(): number | null {
    return this.playerController.getNearestDistance();
  }

  public getSelectedStationState(): Interactable['state'] | null {
    return (
      this.playerController
        .getInteractionManager()
        .getInteractableById(this.selectedStationId)?.state ?? null
    );
  }

  public isStationInRange(stationId: string | null): boolean {
    return this.playerController.getInteractionManager().isStationInRange(stationId);
  }

  public cycleNearbyTarget(): string | null {
    const next = this.playerController.cycleNearbyTarget();
    this.nearbyInteractable = next;
    return next?.id ?? null;
  }

  public triggerInspectAnimation(): void {
    this.playerController.triggerInspectAnimation();
    this.interactionFeedbackPulse = 1;
  }

  public triggerBellowsPumpVisual(): void {
    this.bellows.triggerPumpPulse();
    this.interactionFeedbackPulse = 1;
    if (this.latestHeat === null || this.latestHeat.isLit || this.latestHeat.normalizedHeat > 0.05) {
      this.triggerHearthFlare(this.density);
    }
  }

  public onEnter(): void {
    this.embers.clear();
    this.atmospheric.clear();
    this.smoke.clear();
    this.highlightAlphaMap.clear();
    this.hoveredStation = null;
    this.selectedStationId = null;
    this.selectPulse = 0;
    this.interactionFeedbackPulse = 0;
    this.parallaxX = 0;
    this.parallaxY = 0;
    this.playerController.spawn();
    this.nearbyInteractable = this.playerController.getNearbyInteractable();
    this.eligibleNearbyCount = this.playerController.getEligibleNearbyIds().length;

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
    this.highlightAlphaMap.clear();
    this.hoveredStation = null;
    this.nearbyInteractable = null;
    this.eligibleNearbyCount = 0;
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
      blockGameplayInput = false,
      selectedStationId = this.selectedStationId,
      heatSnapshot,
      mechanicalSnapshot,
      barometricSnapshot,
      hypsometerSnapshot,
      elevationSnapshot,
      debugEnabled = false,
      fps = 60,
      onStationHover,
      onStationSelect,
      onNearbyStationsUpdate,
      onPlayerInspect,
      onPlayerActivateAttempt,
      onPlayerCycleNearby,
      onPlayerFootstep,
      onPlayerJump,
      onPlayerLand,
      onEmberStir,
    } = context;

    const elapsed = physics.getElapsedTime();
    this.elapsedTime = elapsed;
    this.density = particleDensity;
    this.reducedMotion = reducedMotion;
    this.selectedStationId = selectedStationId;
    this.latestHeat = heatSnapshot ?? null;
    this.latestMechanics = mechanicalSnapshot ?? null;
    this.latestBarometric = barometricSnapshot ?? null;
    this.latestHypsometer = hypsometerSnapshot ?? null;
    this.latestElevation = elevationSnapshot ?? null;
    this.debugEnabled = debugEnabled;
    this.currentFps = fps;

    this.selectPulse = Math.max(0, this.selectPulse - dt * 2.2);
    this.interactionFeedbackPulse = Math.max(0, this.interactionFeedbackPulse - dt * 2.6);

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
    if (heatSnapshot) {
      this.furnace.update(dt, elapsed, reducedMotion, {
        temperatureC: heatSnapshot.temperatureC,
        ambientTemperatureC: heatSnapshot.ambientTemperatureC,
        maxTemperatureC: heatSnapshot.maxTemperatureC,
        operatingState: heatSnapshot.operatingState,
        isLit: heatSnapshot.isLit,
        fuelRatio:
          heatSnapshot.furnaceFuelCapacity > 0
            ? heatSnapshot.furnaceFuel / heatSnapshot.furnaceFuelCapacity
            : 0,
        effectiveAirflowPct: heatSnapshot.effectiveAirflowPct,
        airflowBand: heatSnapshot.airflowBand,
        draftOpeningPct: heatSnapshot.draftOpeningPct,
        ductPulse: heatSnapshot.ductPulse,
      });
      this.bellows.update(dt, elapsed, reducedMotion, {
        compressionRatio: heatSnapshot.bellowsCompressionRatio,
        phase: heatSnapshot.bellowsPhase,
        effectiveAirflowPct: heatSnapshot.effectiveAirflowPct,
        draftOpeningPct: heatSnapshot.draftOpeningPct,
        ductPulse: heatSnapshot.ductPulse,
        gearAutomated: heatSnapshot.bellowsAutomated,
      });
      this.charcoalStorage.setFillRatio(
        heatSnapshot.storageCharcoalCapacity > 0
          ? heatSnapshot.storageCharcoal / heatSnapshot.storageCharcoalCapacity
          : 0,
      );
    } else {
      this.furnace.update(dt, elapsed, reducedMotion);
      this.bellows.update(dt, elapsed, reducedMotion);
    }
    this.charcoalStorage.update(dt, elapsed);
    this.pipeAssembly.update(dt, elapsed, reducedMotion, barometricSnapshot);
    this.workbench.update(dt, elapsed, reducedMotion, hypsometerSnapshot, elevationSnapshot);
    this.gearPlaceholder.update(dt, elapsed, reducedMotion, mechanicalSnapshot);

    if (canControlPlayer) {
      const playerEvents = this.playerController.update(
        dt,
        input,
        reducedMotion,
        selectedStationId,
        blockGameplayInput,
      );
      this.nearbyInteractable = playerEvents.nearbyInteractable;
      this.eligibleNearbyCount = playerEvents.eligibleIds.length;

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
        onNearbyStationsUpdate?.(
          playerEvents.nearbyInteractable?.id ?? null,
          playerEvents.eligibleIds,
          playerEvents.nearestDistance,
        );
      }
      if (playerEvents.cycledNearby) {
        this.interactionFeedbackPulse = 0.7;
        onPlayerCycleNearby?.(playerEvents.cycledNearby.id);
      }

      if (playerEvents.inspectResult && playerEvents.inspectResult.outcome === 'inspected' && playerEvents.inspectResult.interactable) {
        const target = playerEvents.inspectResult.interactable;
        this.selectedStationId = target.id;
        this.selectPulse = 1;
        this.interactionFeedbackPulse = 1;
        if (
          target.id === 'cinder-hearth' &&
          (this.latestHeat === null || this.latestHeat.isLit || this.latestHeat.normalizedHeat > 0.05)
        ) {
          this.triggerHearthFlare(particleDensity);
        }
        onPlayerInspect?.(target.id);
      }

      if (playerEvents.activateResult) {
        this.interactionFeedbackPulse = 1;
        onPlayerActivateAttempt?.(playerEvents.activateResult);
      }
    } else {
      this.playerController.getInteractionManager().syncStates(selectedStationId);
    }

    const pointer = input.getPointer();
    const prevHoverId = this.hoveredStation?.id ?? null;
    this.hoveredStation =
      canControlPlayer && !blockGameplayInput && pointer.insideCanvas
        ? findStationAtPoint(pointer.x, pointer.y)
        : null;
    const nextHoverId = this.hoveredStation?.id ?? null;

    if (nextHoverId !== prevHoverId) {
      onStationHover?.(nextHoverId);
    }

    if (canControlPlayer && !blockGameplayInput && pointer.justPressed) {
      if (this.hoveredStation) {
        this.selectedStationId = this.hoveredStation.id;
        this.selectPulse = 1;
        this.interactionFeedbackPulse = 0.85;
        this.playerController.triggerInspectAnimation();
        onStationSelect?.(this.hoveredStation.id);

        if (
          this.hoveredStation.id === 'cinder-hearth' &&
          (this.latestHeat === null || this.latestHeat.isLit || this.latestHeat.normalizedHeat > 0.05)
        ) {
          this.triggerHearthFlare(particleDensity);
          onEmberStir?.();
        }
      } else {
        this.selectedStationId = null;
        onStationSelect?.(null);
      }
    }

    // Smooth highlight transitions for all 8 workstations (respecting reducedMotion)
    const interactables = this.playerController.getInteractionManager().getAllInteractables();
    for (let i = 0; i < interactables.length; i++) {
      const item = interactables[i];
      const isTarget =
        item.id === this.selectedStationId ||
        item.id === this.nearbyInteractable?.id ||
        item.id === this.hoveredStation?.id;
      const targetAlpha = isTarget ? 1 : 0;
      const prevAlpha = this.highlightAlphaMap.get(item.id) ?? 0;
      const nextAlpha = reducedMotion ? targetAlpha : damp(prevAlpha, targetAlpha, 14, dt);
      this.highlightAlphaMap.set(item.id, nextAlpha < 0.01 ? 0 : nextAlpha);
    }

    const densityScale = particleDensity === 'low' ? 2.6 : particleDensity === 'medium' ? 1.5 : 1.0;
    const heatNorm = heatSnapshot ? heatSnapshot.normalizedHeat : 0.7;
    const isLit = heatSnapshot ? heatSnapshot.isLit : true;
    const opState = heatSnapshot ? heatSnapshot.operatingState : 'stable';
    const effAir = heatSnapshot ? heatSnapshot.effectiveAirflowPct : 40;
    const airBand = heatSnapshot ? heatSnapshot.airflowBand : 'moderate';
    const airRatio = effAir / 100;

    if (isLit || heatNorm > 0.08) {
      const airEmberFactor = isLit ? Math.max(0.58, 1.45 - airRatio * 0.78) : 1.0;
      const emberBase =
        (isLit
          ? Math.max(0.06, 0.24 - heatNorm * 0.16)
          : Math.max(0.22, 0.7 - heatNorm * 0.42)) * airEmberFactor;
      const emberInterval = emberBase * densityScale;
      this.spawnTimer += dt;
      while (this.spawnTimer >= emberInterval) {
        this.spawnTimer -= emberInterval;
        const origin = this.furnace.getEmberOrigin();
        this.embers.spawn(
          origin.x + randomRange(-42, 46),
          origin.y + randomRange(-12, 10),
          0.5 + heatNorm * 0.6 + airRatio * 0.4,
        );
      }
    } else {
      this.spawnTimer = 0;
    }

    if ((isLit && (heatNorm > 0.14 || effAir >= 45)) || opState === 'overheating') {
      const airSparkFactor =
        airBand === 'excessive'
          ? 0.56
          : airBand === 'optimal'
            ? 0.8
            : airBand === 'insufficient'
              ? 2.2
              : 1.0;
      const sparkBase =
        (opState === 'overheating' ? 0.14 : Math.max(0.18, 0.66 - heatNorm * 0.42)) *
        airSparkFactor;
      const sparkInterval = sparkBase * densityScale;
      this.sparkTimer += dt;
      while (this.sparkTimer >= sparkInterval) {
        this.sparkTimer -= sparkInterval;
        const origin = this.furnace.getEmberOrigin();
        this.atmospheric.spawnSpark(
          origin.x + randomRange(-30, 30),
          origin.y + 4,
          0.55 + heatNorm * 0.45 + airRatio * 0.45,
        );
      }
    } else {
      this.sparkTimer = 0;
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

    if (isLit || opState === 'cooling' || opState === 'fuel_depleted') {
      const smokeBase =
        opState === 'overheating' || airBand === 'excessive'
          ? 0.2
          : isLit && airBand === 'insufficient'
            ? 0.23
            : isLit && airBand === 'optimal'
              ? 0.54
              : isLit
                ? Math.max(0.32, 0.64 - heatNorm * 0.3)
                : 0.52;
      const smokeInterval = smokeBase * densityScale;
      this.smokeTimer += dt;
      while (this.smokeTimer >= smokeInterval) {
        this.smokeTimer -= smokeInterval;
        this.smoke.spawn(
          this.furnace.x + this.furnace.width * 0.5 + randomRange(-26, 26),
          this.furnace.y + 92,
        );
      }
    } else {
      this.smokeTimer = 0;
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

    // 1. Distant sky & mountain silhouette
    ctx.save();
    ctx.translate(this.parallaxX * 0.4, this.parallaxY * 0.4);
    renderer.environment.renderDistantBackground(ctx, this.elapsedTime, this.reducedMotion);
    ctx.restore();

    // 2. Stone masonry, beams, catwalk, tools, chains & background gears
    ctx.save();
    ctx.translate(this.parallaxX * 0.65, this.parallaxY * 0.65);
    renderer.environment.renderArchitecture(ctx, renderer.assets, this.elapsedTime, this.reducedMotion);
    this.backgroundGears.render(ctx);
    ctx.restore();

    // 3. Interactive forge equipment (1:1 logical coordinates)
    this.pipeAssembly.render(ctx);
    this.bellows.render(ctx);
    this.smoke.render(ctx, this.density);
    this.furnace.render(ctx);
    this.gearPlaceholder.render(ctx);
    this.charcoalStorage.render(ctx);
    this.workbench.render(ctx);

    // 4. Playable blacksmith apprentice character
    const center = this.furnace.getHearthCenter();
    const hearthIntensity = this.furnace.getGlowIntensity();
    const playerRender = this.playerController.getRenderState();
    playerRender.entity.render(ctx, {
      hearthCenter: center,
      hearthIntensity,
      supportY: playerRender.supportY,
      pose: playerRender.pose,
    });

    // 5. Dynamic lighting & particles
    renderer.lighting.renderHearthLighting(ctx, center.x, center.y, hearthIntensity);
    renderer.lighting.renderVolumetricLightShafts(ctx, this.elapsedTime, this.reducedMotion);
    this.embers.render(ctx, this.density);
    this.atmospheric.render(ctx, this.density);

    // 6. Foreground corner framing & vignette
    ctx.save();
    ctx.translate(-this.parallaxX * 0.35, -this.parallaxY * 0.35);
    renderer.environment.renderForegroundDecorations(ctx);
    ctx.restore();

    renderer.lighting.renderAtmosphereAndVignette(ctx, 0.04);

    // 7. Smooth interaction highlights, locked badges, & floating contextual prompts
    const interactionManager = this.playerController.getInteractionManager();
    const selectedStation = getStationById(this.selectedStationId);
    const selectedInteractable = interactionManager.getInteractableById(this.selectedStationId);

    if (selectedStation && selectedInteractable) {
      const inRange = interactionManager.isStationInRange(selectedStation.id);
      const isLocked = selectedInteractable.availability === 'locked';
      const isOperational = selectedInteractable.availability === 'operational';
      const promptSuffix = inRange
        ? isLocked
          ? ' · [Space] Locked'
          : isOperational
            ? selectedStation.id === 'charcoal-storage'
              ? ` · [E] Collect (${this.latestHeat?.storageCharcoal ?? 0} left)`
              : selectedStation.id === 'bellows-assembly'
                ? ` · [E] ${this.latestHeat?.bellowsAutomated ? 'Auto Bellows' : 'Operate Bellows'} (${Math.round(this.latestHeat?.effectiveAirflowPct ?? 40)}% · ${this.latestHeat?.airflowBandLabel ?? 'Moderate'})`
                : selectedStation.id === 'coupled-gear-mechanism'
                  ? ` · [E] Configure Gears (${this.latestMechanics?.statusLabel ?? 'Ready'})`
                  : selectedStation.id === 'barometric-tubes'
                    ? ` · [E] Barometric Tubes (${this.latestBarometric?.boilingTubeCount ?? 0}/3 Boiling)`
                    : selectedStation.id === 'hypsometer-instrument'
                      ? ` · [E] Calibrate Hypsometer (${this.latestHypsometer?.operatingStateLabel ?? 'Uncalibrated'})`
                      : selectedStation.id === 'blacksmith-workbench'
                        ? ` · [E] Elevation Station (${this.latestElevation?.puzzleSolved ? `${Math.round(this.latestElevation.estimatedElevationM ?? 0)} m · Verified` : this.latestElevation?.stageLabel ?? 'Ready'})`
                        : ` · [E] Furnace Controls (${Math.round(this.latestHeat?.temperatureC ?? 25)}°C)`
            : ' · [Space] Test'
        : ' · Remote Inspection';

      this.renderStationHighlight(
        ctx,
        selectedStation,
        true,
        isLocked,
        this.highlightAlphaMap.get(selectedStation.id) ?? 1,
        `${selectedStation.label}${promptSuffix}`,
      );
    }

    if (this.nearbyInteractable && this.nearbyInteractable.id !== this.selectedStationId) {
      const nearbyPlacement = getStationById(this.nearbyInteractable.id);
      if (nearbyPlacement) {
        const isLocked = this.nearbyInteractable.availability === 'locked';
        const isOperational = this.nearbyInteractable.availability === 'operational';
        const switchHint = this.eligibleNearbyCount > 1 ? ' · [Q] Switch' : '';
        const lockTag = isLocked ? ' · Locked' : '';
        const actionTag = isOperational
          ? nearbyPlacement.id === 'charcoal-storage'
            ? ` · [E] Collect (${this.latestHeat?.storageCharcoal ?? 0} left)`
            : nearbyPlacement.id === 'bellows-assembly'
              ? ` · [E] ${this.latestHeat?.bellowsAutomated ? 'Auto Bellows' : 'Operate Bellows'} (${Math.round(this.latestHeat?.effectiveAirflowPct ?? 40)}% · ${this.latestHeat?.airflowBandLabel ?? 'Moderate'})`
              : nearbyPlacement.id === 'coupled-gear-mechanism'
                ? ` · [E] Configure Gears (${this.latestMechanics?.statusLabel ?? 'Ready'})`
                : nearbyPlacement.id === 'barometric-tubes'
                  ? ` · [E] Barometric Tubes (${this.latestBarometric?.boilingTubeCount ?? 0}/3 Boiling)`
                  : nearbyPlacement.id === 'hypsometer-instrument'
                    ? ` · [E] Calibrate Hypsometer (${this.latestHypsometer?.operatingStateLabel ?? 'Uncalibrated'})`
                    : nearbyPlacement.id === 'blacksmith-workbench'
                      ? ` · [E] Elevation Station (${this.latestElevation?.puzzleSolved ? `${Math.round(this.latestElevation.estimatedElevationM ?? 0)} m · Verified` : this.latestElevation?.stageLabel ?? 'Ready'})`
                      : ` · [E] Furnace Controls (${Math.round(this.latestHeat?.temperatureC ?? 25)}°C)`
          : ' · [E] Inspect';
        this.renderStationHighlight(
          ctx,
          nearbyPlacement,
          false,
          isLocked,
          this.highlightAlphaMap.get(nearbyPlacement.id) ?? 1,
          `${nearbyPlacement.label}${actionTag}${lockTag}${switchHint}`,
        );
      }
    }

    if (
      this.hoveredStation &&
      this.hoveredStation.id !== this.selectedStationId &&
      this.hoveredStation.id !== this.nearbyInteractable?.id
    ) {
      const hoverItem = interactionManager.getInteractableById(this.hoveredStation.id);
      const isLocked = hoverItem?.availability === 'locked';
      this.renderStationHighlight(
        ctx,
        this.hoveredStation,
        false,
        Boolean(isLocked),
        this.highlightAlphaMap.get(this.hoveredStation.id) ?? 1,
        isLocked ? `${this.hoveredStation.label} · Locked` : this.hoveredStation.label,
      );
    }

    // 8. Optional F3 collision & interaction debug visualization
    if (this.debugEnabled) {
      const collisionMgr = this.playerController.getCollisionManager();
      const entity = playerRender.entity;
      this.debugRenderer.render(ctx, {
        bounds: collisionMgr.getBounds(),
        colliders: collisionMgr.getColliders(),
        triggerZones: collisionMgr.getTriggerZones(),
        interactables: interactionManager.getAllInteractables(),
        collisionSnapshot: collisionMgr.getDebugSnapshot(),
        playerX: entity.x,
        playerY: entity.y,
        playerVx: entity.vx,
        playerVy: entity.vy,
        selectedId: this.selectedStationId,
        nearbyId: this.nearbyInteractable?.id ?? null,
        nearestDistance: this.playerController.getNearestDistance(),
        fps: this.currentFps,
      });
    }
  }

  private renderStationHighlight(
    ctx: CanvasRenderingContext2D,
    station: StationPlacement,
    isSelected: boolean,
    isLocked: boolean,
    alpha: number,
    labelText: string,
  ): void {
    const clampedAlpha = Math.max(0.15, Math.min(1, alpha));
    ctx.save();

    const pulseWave = this.reducedMotion ? 0 : Math.sin(this.elapsedTime * 3.8) * 1.5;
    const expand = (isSelected ? this.selectPulse * 5 : 0) + this.interactionFeedbackPulse * 3 + (isSelected ? pulseWave : 0);
    const x = station.x - expand;
    const y = station.y - expand;
    const w = station.width + expand * 2;
    const h = station.height + expand * 2;

    if (isSelected) {
      ctx.fillStyle = isLocked
        ? `rgba(180, 125, 75, ${(0.06 * clampedAlpha).toFixed(3)})`
        : `rgba(245, 158, 11, ${(0.075 * clampedAlpha).toFixed(3)})`;
      ctx.fillRect(x, y, w, h);
    }

    // Subtle full-outline glow on selected/active equipment
    ctx.strokeStyle = isSelected
      ? hexToRgba(FORGE_PALETTE.glowingAmber, 0.32 * clampedAlpha)
      : hexToRgba(FORGE_PALETTE.copperBright, 0.22 * clampedAlpha);
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);

    // Crisp corner brackets
    ctx.strokeStyle = isSelected
      ? hexToRgba(FORGE_PALETTE.glowingAmber, 0.92 * clampedAlpha)
      : hexToRgba(FORGE_PALETTE.amberGlow, 0.72 * clampedAlpha);
    ctx.lineWidth = isSelected ? 2.25 : 1.75;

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

    // Floating bob indicator diamond over nearby/selected apparatus
    if (!isSelected) {
      const floatY = y - 10 + (this.reducedMotion ? 0 : Math.sin(this.elapsedTime * 3.2) * 2.5);
      const midX = x + w * 0.5;
      ctx.fillStyle = hexToRgba(FORGE_PALETTE.glowingAmber, 0.9 * clampedAlpha);
      ctx.beginPath();
      ctx.moveTo(midX, floatY - 5);
      ctx.lineTo(midX + 5, floatY);
      ctx.lineTo(midX, floatY + 5);
      ctx.lineTo(midX - 5, floatY);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
    this.renderNameplate(ctx, station, labelText, isLocked, clampedAlpha);
  }

  private renderNameplate(
    ctx: CanvasRenderingContext2D,
    station: StationPlacement,
    labelText: string,
    isLocked: boolean,
    alpha: number,
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
    const textWidth = ctx.measureText(labelText).width;
    const boxW = textWidth + 24;
    const boxH = 26;
    const boxX = Math.max(
      16,
      Math.min(LOGICAL_WIDTH - boxW - 16, station.x + station.width * 0.5 - boxW * 0.5),
    );
    const boxY = Math.max(66, station.y - 38);

    ctx.fillStyle = 'rgba(13, 12, 11, 0.92)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = isLocked
      ? hexToRgba(FORGE_PALETTE.bronzeLight, 0.85)
      : hexToRgba(FORGE_PALETTE.copper, 0.85);
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = isLocked ? '#E7D5B8' : '#F5EDE4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, boxX + boxW * 0.5, boxY + boxH * 0.5 + 0.5);
    ctx.restore();
  }
}
