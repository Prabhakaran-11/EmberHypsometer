import { InputManager } from '../input/InputManager';
import { InteractionManager } from '../interaction/InteractionManager';
import { Interactable, InteractionAttemptResult } from '../interaction/InteractionTypes';
import { CollisionManager } from '../physics/CollisionManager';
import { createForgeCollisionManager, DEFAULT_FORGE_SPAWN } from '../physics/CollisionSystem';
import { PlayerAnimationController, PlayerPose } from '../objects/PlayerAnimationController';
import { PlayerEntity } from '../objects/PlayerEntity';
import { SavedPlayerState } from '../utils/storage';

const MAX_WALK_SPEED = 265;
const GROUND_ACCEL = 1850;
const GROUND_DECEL = 2200;
const AIR_ACCEL = 1150;
const AIR_DECEL = 420;
const GRAVITY = 1950;
const JUMP_VELOCITY = -825;

export interface PlayerStepEvents {
  nearbyInteractable: Interactable | null;
  eligibleIds: string[];
  nearestDistance: number | null;
  nearbyChanged: boolean;
  inspectResult: InteractionAttemptResult | null;
  activateResult: InteractionAttemptResult | null;
  cycledNearby: Interactable | null;
  jumped: boolean;
  landed: boolean;
  footstep: boolean;
}

export class PlayerController {
  private readonly entity: PlayerEntity;
  private readonly animations: PlayerAnimationController;
  private readonly collisionManager: CollisionManager;
  private readonly interactionManager: InteractionManager;
  private readonly defaultSpawn: SavedPlayerState;

  private supportY: number;
  private prevEligibleCount = 0;

  constructor(
    collisionManager: CollisionManager = createForgeCollisionManager(),
    interactionManager: InteractionManager = new InteractionManager(true),
    defaultSpawn: SavedPlayerState = DEFAULT_FORGE_SPAWN,
  ) {
    this.collisionManager = collisionManager;
    this.interactionManager = interactionManager;
    this.defaultSpawn = { ...defaultSpawn };
    this.supportY = defaultSpawn.y;
    this.entity = new PlayerEntity(
      defaultSpawn.x,
      defaultSpawn.y,
      defaultSpawn.facing,
    );
    this.animations = new PlayerAnimationController();
  }

  public getCollisionManager(): CollisionManager {
    return this.collisionManager;
  }

  public getInteractionManager(): InteractionManager {
    return this.interactionManager;
  }

  public spawn(savedState?: SavedPlayerState): void {
    const targetX = savedState ? savedState.x : this.defaultSpawn.x;
    const targetY = savedState ? savedState.y : this.defaultSpawn.y;
    const safe = this.collisionManager.ensureSafePosition(
      targetX,
      targetY,
      this.entity.width,
      this.entity.height,
    );

    this.entity.x = safe.x;
    this.entity.y = safe.y;
    this.entity.vx = 0;
    this.entity.vy = 0;
    this.entity.facing = savedState?.facing ?? this.defaultSpawn.facing;
    this.entity.grounded = true;
    this.supportY = this.collisionManager.computeShadowSurfaceY(
      this.entity.x,
      this.entity.y,
      this.entity.width * 0.5,
    );

    this.animations.reset();
    this.interactionManager.reset();
    const prox = this.interactionManager.evaluateProximity(this.entity);
    this.prevEligibleCount = prox.eligible.length;
    this.interactionManager.syncStates(null);
  }

  public resetToSpawn(): void {
    this.spawn(this.defaultSpawn);
  }

  public getEntity(): PlayerEntity {
    return this.entity;
  }

  public getSavedState(): SavedPlayerState {
    return {
      x: Math.round(this.entity.x * 10) / 10,
      y: Math.round(this.entity.y * 10) / 10,
      facing: this.entity.facing,
    };
  }

  public getNearbyInteractable(): Interactable | null {
    return this.interactionManager.getFocusedNearby();
  }

  public getEligibleNearbyIds(): string[] {
    return this.interactionManager.getEligibleNearby().map((item) => item.id);
  }

  public getNearestDistance(): number | null {
    return this.interactionManager.getNearestDistance();
  }

  public cycleNearbyTarget(): Interactable | null {
    return this.interactionManager.cycleNearbyTarget();
  }

  public getRenderState(): {
    entity: PlayerEntity;
    pose: PlayerPose;
    supportY: number;
  } {
    return {
      entity: this.entity,
      pose: this.animations.getPose(),
      supportY: this.supportY,
    };
  }

  public triggerInspectAnimation(): void {
    this.animations.triggerInspect();
  }

  public triggerInteractAnimation(): void {
    this.animations.triggerInteract();
  }

  private isUiTextInputFocused(): boolean {
    if (typeof document === 'undefined' || !document.activeElement) {
      return false;
    }
    const el = document.activeElement;
    if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') {
      return true;
    }
    if (el.tagName === 'INPUT') {
      return (el as HTMLInputElement).type !== 'range';
    }
    return false;
  }

  private isRangeInputFocused(): boolean {
    if (typeof document === 'undefined' || !document.activeElement) {
      return false;
    }
    const el = document.activeElement;
    return el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'range';
  }

  private isButtonFocused(): boolean {
    if (typeof document === 'undefined' || !document.activeElement) {
      return false;
    }
    return document.activeElement.tagName === 'BUTTON';
  }

  public update(
    dt: number,
    input: InputManager,
    reducedMotion: boolean,
    selectedStationId: string | null = null,
    blockGameplayInput = false,
  ): PlayerStepEvents {
    const blockTextControls = blockGameplayInput || this.isUiTextInputFocused();
    const blockDirectionalControls = blockTextControls || this.isRangeInputFocused();

    let moveDir = 0;
    if (!blockDirectionalControls) {
      const moveLeft = input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft');
      const moveRight = input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight');
      if (moveLeft && !moveRight) moveDir = -1;
      else if (moveRight && !moveLeft) moveDir = 1;
    }

    if (moveDir !== 0) {
      this.entity.facing = moveDir > 0 ? 'right' : 'left';
      const accel = this.entity.grounded ? GROUND_ACCEL : AIR_ACCEL;
      this.entity.vx += moveDir * accel * dt;
      if (Math.abs(this.entity.vx) > MAX_WALK_SPEED) {
        this.entity.vx = moveDir * MAX_WALK_SPEED;
      }
    } else {
      const decel = this.entity.grounded ? GROUND_DECEL : AIR_DECEL;
      const drop = decel * dt;
      if (Math.abs(this.entity.vx) <= drop) {
        this.entity.vx = 0;
      } else {
        this.entity.vx -= Math.sign(this.entity.vx) * drop;
      }
    }

    let jumped = false;
    if (
      !blockDirectionalControls &&
      this.entity.grounded &&
      (input.wasKeyJustPressed('KeyW') || input.wasKeyJustPressed('ArrowUp'))
    ) {
      this.entity.vy = JUMP_VELOCITY;
      this.entity.grounded = false;
      jumped = true;
    }

    this.entity.vy += GRAVITY * dt;

    const prevX = this.entity.x;
    const prevY = this.entity.y;
    const wasGrounded = this.entity.grounded;

    const resolved = this.collisionManager.stepBody(
      prevX,
      prevY,
      {
        x: prevX,
        y: prevY,
        width: this.entity.width,
        height: this.entity.height,
        vx: this.entity.vx,
        vy: this.entity.vy,
      },
      dt,
      wasGrounded,
    );

    this.entity.x = resolved.x;
    this.entity.y = resolved.y;
    this.entity.vx = resolved.vx;
    this.entity.vy = resolved.vy;
    this.entity.grounded = resolved.grounded;
    this.supportY = resolved.supportY;

    let footstep = false;
    this.animations.update(
      dt,
      {
        vx: this.entity.vx,
        vy: this.entity.vy,
        grounded: this.entity.grounded,
        justLanded: resolved.landed,
        reducedMotion,
      },
      () => {
        footstep = true;
      },
    );

    this.interactionManager.stepTimers(dt);
    const proximity = this.interactionManager.evaluateProximity(this.entity);
    const eligibleIds = proximity.eligible.map((item) => item.id);
    const countChanged = eligibleIds.length !== this.prevEligibleCount;
    this.prevEligibleCount = eligibleIds.length;

    let cycledNearby: Interactable | null = null;
    if (!blockTextControls && input.wasKeyJustPressed('KeyQ') && eligibleIds.length > 1) {
      cycledNearby = this.interactionManager.cycleNearbyTarget();
    }

    // One physical interaction per key press (held keys ignored by InputManager)
    let inspectResult: InteractionAttemptResult | null = null;
    if (!blockTextControls && input.wasKeyJustPressed('KeyE')) {
      inspectResult = this.interactionManager.attemptInspectNearby();
      if (inspectResult.outcome === 'inspected') {
        this.animations.triggerInspect();
      }
    }

    let activateResult: InteractionAttemptResult | null = null;
    if (!blockTextControls && !this.isButtonFocused() && input.wasKeyJustPressed('Space')) {
      activateResult = this.interactionManager.attemptActivateMechanism(selectedStationId);
      if (activateResult.outcome !== 'none') {
        this.animations.triggerInteract();
      }
    }

    this.interactionManager.syncStates(selectedStationId);

    return {
      nearbyInteractable: this.interactionManager.getFocusedNearby(),
      eligibleIds,
      nearestDistance: this.interactionManager.getNearestDistance(),
      nearbyChanged: proximity.changed || countChanged || cycledNearby !== null,
      inspectResult,
      activateResult,
      cycledNearby,
      jumped,
      landed: resolved.landed,
      footstep,
    };
  }
}
