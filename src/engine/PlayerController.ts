import { InputManager } from '../input/InputManager';
import { InteractionSystem } from '../levels/InteractionSystem';
import { StationPlacement } from '../levels/levelTypes';
import { PlayerAnimationController, PlayerPose } from '../objects/PlayerAnimationController';
import { PlayerEntity } from '../objects/PlayerEntity';
import { CollisionSystem, DEFAULT_FORGE_SPAWN } from '../physics/CollisionSystem';
import { SavedPlayerState } from '../utils/storage';

const MAX_WALK_SPEED = 265;
const GROUND_ACCEL = 1850;
const GROUND_DECEL = 2200;
const AIR_ACCEL = 1150;
const AIR_DECEL = 420;
const GRAVITY = 1950;
const JUMP_VELOCITY = -825;

export interface PlayerStepEvents {
  nearbyStation: StationPlacement | null;
  nearbyChanged: boolean;
  inspectPressed: boolean;
  activatePressed: boolean;
  jumped: boolean;
  landed: boolean;
  footstep: boolean;
}

export class PlayerController {
  private readonly entity: PlayerEntity;
  private readonly animations: PlayerAnimationController;
  private readonly collision: CollisionSystem;
  private readonly interaction: InteractionSystem;

  private supportY: number = DEFAULT_FORGE_SPAWN.y;
  private nearbyStation: StationPlacement | null = null;

  constructor(
    collision: CollisionSystem = new CollisionSystem(),
    interaction: InteractionSystem = new InteractionSystem(),
  ) {
    this.collision = collision;
    this.interaction = interaction;
    this.entity = new PlayerEntity(
      DEFAULT_FORGE_SPAWN.x,
      DEFAULT_FORGE_SPAWN.y,
      DEFAULT_FORGE_SPAWN.facing,
    );
    this.animations = new PlayerAnimationController();
  }

  public spawn(savedState?: SavedPlayerState): void {
    const targetX = savedState ? savedState.x : DEFAULT_FORGE_SPAWN.x;
    const targetY = savedState ? savedState.y : DEFAULT_FORGE_SPAWN.y;
    const safe = this.collision.ensureSafePosition(
      targetX,
      targetY,
      this.entity.width,
      this.entity.height,
    );

    this.entity.x = safe.x;
    this.entity.y = safe.y;
    this.entity.vx = 0;
    this.entity.vy = 0;
    this.entity.facing = savedState?.facing ?? DEFAULT_FORGE_SPAWN.facing;
    this.entity.grounded = true;
    this.supportY = this.collision.computeShadowSurfaceY(
      this.entity.x,
      this.entity.y,
      this.entity.width * 0.5,
    );

    this.animations.reset();
    const proximity = this.interaction.findNearbyStation(this.entity);
    this.nearbyStation = proximity.station;
  }

  public resetToSpawn(): void {
    this.spawn(DEFAULT_FORGE_SPAWN);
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

  public getNearbyStation(): StationPlacement | null {
    return this.nearbyStation;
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

  private isUiTextElementFocused(): boolean {
    if (typeof document === 'undefined' || !document.activeElement) {
      return false;
    }
    const tag = document.activeElement.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  private isButtonFocused(): boolean {
    if (typeof document === 'undefined' || !document.activeElement) {
      return false;
    }
    return document.activeElement.tagName === 'BUTTON';
  }

  public update(dt: number, input: InputManager, reducedMotion: boolean): PlayerStepEvents {
    const blockControls = this.isUiTextElementFocused();

    let moveDir = 0;
    if (!blockControls) {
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
      !blockControls &&
      this.entity.grounded &&
      (input.wasKeyJustPressed('KeyW') || input.wasKeyJustPressed('ArrowUp'))
    ) {
      this.entity.vy = JUMP_VELOCITY;
      this.entity.grounded = false;
      jumped = true;
    }

    // Apply gravity
    this.entity.vy += GRAVITY * dt;

    const prevX = this.entity.x;
    const prevY = this.entity.y;
    const wasGrounded = this.entity.grounded;

    const resolved = this.collision.resolveStep(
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

    const prevNearbyId = this.nearbyStation?.id ?? null;
    const proximity = this.interaction.findNearbyStation(this.entity);
    this.nearbyStation = proximity.station;
    const nextNearbyId = this.nearbyStation?.id ?? null;

    const inspectPressed = !blockControls && input.wasKeyJustPressed('KeyE');
    const activatePressed =
      !blockControls && !this.isButtonFocused() && input.wasKeyJustPressed('Space');

    return {
      nearbyStation: this.nearbyStation,
      nearbyChanged: prevNearbyId !== nextNearbyId,
      inspectPressed,
      activatePressed,
      jumped,
      landed: resolved.landed,
      footstep,
    };
  }
}
