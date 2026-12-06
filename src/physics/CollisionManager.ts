import { BoundingBox, createBoundingBoxFromCenterBottom } from './BoundingBox';
import { Collider, CollisionCategory } from './Collider';
import { CollisionResolution, CollisionResolver, MovingBodyState, RoomBoundaries } from './CollisionResolver';
import { TriggerTracker, TriggerTransitionEvents, TriggerZone } from './TriggerZone';

export interface ForgeCollisionSnapshot {
  playerBounds: BoundingBox;
  grounded: boolean;
  supportingSurfaceId: string | null;
  collidingColliderIds: string[];
  activeTriggerIds: string[];
  collisionLabel: string;
}

export class CollisionManager {
  private readonly bounds: RoomBoundaries;
  private readonly colliders: Collider[] = [];
  private readonly triggerZones: TriggerZone[] = [];
  private readonly resolver = new CollisionResolver();
  private readonly triggerTracker = new TriggerTracker();
  private readonly playerBoxBuffer: BoundingBox = { x: 0, y: 0, width: 34, height: 136 };
  private readonly defaultSpawnX: number;

  private lastSnapshot: ForgeCollisionSnapshot = {
    playerBounds: { x: 0, y: 0, width: 34, height: 136 },
    grounded: true,
    supportingSurfaceId: 'stone-floor',
    collidingColliderIds: ['stone-floor'],
    activeTriggerIds: [],
    collisionLabel: 'grounded:stone-floor',
  };

  constructor(
    bounds: RoomBoundaries,
    initialColliders: readonly Collider[] = [],
    initialTriggers: readonly TriggerZone[] = [],
    defaultSpawnX = 522,
  ) {
    this.bounds = bounds;
    this.defaultSpawnX = defaultSpawnX;
    for (const c of initialColliders) {
      this.colliders.push(c);
    }
    for (const z of initialTriggers) {
      this.triggerZones.push(z);
    }
  }

  public getBounds(): RoomBoundaries {
    return this.bounds;
  }

  public registerCollider(collider: Collider): void {
    const existingIdx = this.colliders.findIndex((c) => c.id === collider.id);
    if (existingIdx >= 0) {
      this.colliders[existingIdx] = collider;
    } else {
      this.colliders.push(collider);
    }
  }

  public registerTriggerZone(zone: TriggerZone): void {
    const existingIdx = this.triggerZones.findIndex((z) => z.id === zone.id);
    if (existingIdx >= 0) {
      this.triggerZones[existingIdx] = zone;
    } else {
      this.triggerZones.push(zone);
    }
  }

  public getColliders(category?: CollisionCategory): readonly Collider[] {
    if (!category) return this.colliders;
    return this.colliders.filter((c) => c.category === category);
  }

  public getTriggerZones(): readonly TriggerZone[] {
    return this.triggerZones;
  }

  public ensureSafePosition(
    centerX: number,
    feetY: number,
    width: number,
    height: number,
  ): { x: number; y: number } {
    const safe = this.resolver.ensureSafePosition(
      centerX,
      feetY,
      width,
      height,
      this.bounds,
      this.colliders,
      this.defaultSpawnX,
    );
    createBoundingBoxFromCenterBottom(safe.x, safe.y, width, height, this.playerBoxBuffer);
    const triggers = this.triggerTracker.evaluate(this.playerBoxBuffer, this.triggerZones);
    this.lastSnapshot = {
      playerBounds: { ...this.playerBoxBuffer },
      grounded: true,
      supportingSurfaceId: 'stone-floor',
      collidingColliderIds: ['stone-floor'],
      activeTriggerIds: [...triggers.activeIds],
      collisionLabel: 'grounded:stone-floor',
    };
    return safe;
  }

  public computeShadowSurfaceY(centerX: number, feetY: number, halfW: number): number {
    return this.resolver.computeShadowSurfaceY(centerX, feetY, halfW, this.bounds, this.colliders);
  }

  public stepBody(
    prevX: number,
    prevY: number,
    body: MovingBodyState,
    dt: number,
    wasGrounded: boolean,
  ): CollisionResolution & { triggers: TriggerTransitionEvents } {
    const res = this.resolver.resolveStep(
      prevX,
      prevY,
      body,
      dt,
      wasGrounded,
      this.bounds,
      this.colliders,
    );

    createBoundingBoxFromCenterBottom(
      res.x,
      res.y,
      body.width,
      body.height,
      this.playerBoxBuffer,
    );
    const triggers = this.triggerTracker.evaluate(this.playerBoxBuffer, this.triggerZones);

    const stateTag = res.grounded
      ? `grounded:${res.supportingSurfaceId ?? 'floor'}`
      : body.vy < 0
        ? 'airborne:rising'
        : 'airborne:falling';
    const wallTag = res.hitWall ? '+wall' : '';

    this.lastSnapshot = {
      playerBounds: { ...this.playerBoxBuffer },
      grounded: res.grounded,
      supportingSurfaceId: res.supportingSurfaceId,
      collidingColliderIds: res.collidingColliderIds,
      activeTriggerIds: [...triggers.activeIds],
      collisionLabel: `${stateTag}${wallTag}`,
    };

    return {
      ...res,
      triggers,
    };
  }

  public getDebugSnapshot(): ForgeCollisionSnapshot {
    return this.lastSnapshot;
  }

  public resetTriggers(): void {
    this.triggerTracker.reset();
  }
}
