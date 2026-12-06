import { clamp } from '../utils/math';
import { BoundingBox, createBoundingBoxFromCenterBottom } from './BoundingBox';
import { Collider } from './Collider';

export interface RoomBoundaries {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly floorY: number;
}

export interface MovingBodyState {
  x: number; // Center X
  y: number; // Feet Y
  width: number;
  height: number;
  vx: number;
  vy: number;
}

export interface CollisionResolution {
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  landed: boolean;
  hitWall: boolean;
  hitCeiling: boolean;
  supportY: number;
  supportingSurfaceId: string | null;
  collidingColliderIds: string[];
}

export class CollisionResolver {
  private readonly scratchBox: BoundingBox = { x: 0, y: 0, width: 0, height: 0 };
  private readonly collidingIdsBuffer: string[] = [];

  public ensureSafePosition(
    centerX: number,
    feetY: number,
    width: number,
    height: number,
    bounds: RoomBoundaries,
    colliders: readonly Collider[],
    fallbackX: number,
  ): { x: number; y: number } {
    const halfW = width * 0.5;
    let x = Number.isFinite(centerX)
      ? clamp(centerX, bounds.minX + halfW, bounds.maxX - halfW)
      : fallbackX;
    let y = Number.isFinite(feetY)
      ? clamp(feetY, bounds.minY + height, bounds.floorY)
      : bounds.floorY;

    // Resolve horizontal penetration against full-solid colliders iteratively
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < colliders.length; i++) {
        const col = colliders[i];
        if (!col.enabled || !col.solid || col.oneWayTop) continue;

        const boxTop = y - height;
        const overlapsY = y > col.bounds.y + 2 && boxTop < col.bounds.y + col.bounds.height - 2;
        const overlapsX = x + halfW > col.bounds.x && x - halfW < col.bounds.x + col.bounds.width;
        if (!overlapsX || !overlapsY) continue;

        const pushLeft = col.bounds.x - halfW;
        const pushRight = col.bounds.x + col.bounds.width + halfW;
        const distLeft = Math.abs(x - pushLeft);
        const distRight = Math.abs(pushRight - x);

        if (
          pushLeft >= bounds.minX + halfW &&
          (distLeft <= distRight || pushRight > bounds.maxX - halfW)
        ) {
          x = pushLeft;
        } else {
          x = pushRight;
        }
      }
      x = clamp(x, bounds.minX + halfW, bounds.maxX - halfW);
    }

    // Snap down to floor unless cleanly resting atop a solid or one-way platform
    const onPlatform = this.findSupportingSurface(x, y, halfW, colliders);
    if (!onPlatform && y < bounds.floorY) {
      y = bounds.floorY;
    }

    return { x, y };
  }

  private findSupportingSurface(
    centerX: number,
    feetY: number,
    halfW: number,
    colliders: readonly Collider[],
  ): Collider | null {
    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      if (!col.enabled || !col.solid) continue;
      const margin = col.oneWayTop ? 0.72 : 0.88;
      if (
        Math.abs(feetY - col.bounds.y) <= 2 &&
        centerX + halfW * margin > col.bounds.x &&
        centerX - halfW * margin < col.bounds.x + col.bounds.width
      ) {
        return col;
      }
    }
    return null;
  }

  public resolveStep(
    prevX: number,
    prevY: number,
    body: MovingBodyState,
    dt: number,
    wasGrounded: boolean,
    bounds: RoomBoundaries,
    colliders: readonly Collider[],
  ): CollisionResolution {
    const halfW = body.width * 0.5;
    let x = body.x + body.vx * dt;
    let y = prevY;
    let vx = body.vx;
    let vy = body.vy;
    let hitWall = false;
    let hitCeiling = false;

    this.collidingIdsBuffer.length = 0;

    // 1. Horizontal room boundaries
    if (x - halfW < bounds.minX) {
      x = bounds.minX + halfW;
      if (vx < 0) vx = 0;
      hitWall = true;
      this.collidingIdsBuffer.push('left-wall');
    } else if (x + halfW > bounds.maxX) {
      x = bounds.maxX - halfW;
      if (vx > 0) vx = 0;
      hitWall = true;
      this.collidingIdsBuffer.push('right-wall');
    }

    // 2. Horizontal separation against full-solid colliders
    const prevTop = prevY - body.height;
    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      if (!col.enabled || !col.solid || col.oneWayTop) continue;

      const overlapsY = prevY > col.bounds.y + 4 && prevTop < col.bounds.y + col.bounds.height - 2;
      if (!overlapsY) continue;

      if (prevX + halfW <= col.bounds.x + 1 && x + halfW > col.bounds.x) {
        x = col.bounds.x - halfW;
        if (vx > 0) vx = 0;
        hitWall = true;
        this.collidingIdsBuffer.push(col.id);
      } else if (
        prevX - halfW >= col.bounds.x + col.bounds.width - 1 &&
        x - halfW < col.bounds.x + col.bounds.width
      ) {
        x = col.bounds.x + col.bounds.width + halfW;
        if (vx < 0) vx = 0;
        hitWall = true;
        this.collidingIdsBuffer.push(col.id);
      }
    }

    // 3. Vertical step & ceiling check
    y = prevY + vy * dt;
    let grounded = false;
    let supportingSurfaceId: string | null = null;

    if (y - body.height < bounds.minY) {
      y = bounds.minY + body.height;
      if (vy < 0) vy = 0;
      hitCeiling = true;
      this.collidingIdsBuffer.push('ceiling-beam');
    }

    // 4. Vertical separation against full-solid colliders
    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      if (!col.enabled || !col.solid || col.oneWayTop) continue;

      const overlapsX = x + halfW * 0.88 > col.bounds.x && x - halfW * 0.88 < col.bounds.x + col.bounds.width;
      if (!overlapsX) continue;

      if (vy >= 0 && prevY <= col.bounds.y + 4 && y >= col.bounds.y) {
        y = col.bounds.y;
        vy = 0;
        grounded = true;
        supportingSurfaceId = col.id;
        this.collidingIdsBuffer.push(col.id);
      } else if (
        vy < 0 &&
        prevY - body.height >= col.bounds.y + col.bounds.height - 4 &&
        y - body.height < col.bounds.y + col.bounds.height
      ) {
        y = col.bounds.y + col.bounds.height + body.height;
        vy = 0;
        hitCeiling = true;
        this.collidingIdsBuffer.push(col.id);
      }
    }

    // 5. One-way elevated platform landing when descending
    if (vy >= 0) {
      for (let i = 0; i < colliders.length; i++) {
        const col = colliders[i];
        if (!col.enabled || !col.solid || !col.oneWayTop) continue;

        const overlapsX =
          x + halfW * 0.72 > col.bounds.x && x - halfW * 0.72 < col.bounds.x + col.bounds.width;
        if (!overlapsX) continue;

        if (prevY <= col.bounds.y + 6 && y >= col.bounds.y) {
          y = col.bounds.y;
          vy = 0;
          grounded = true;
          supportingSurfaceId = col.id;
          this.collidingIdsBuffer.push(col.id);
          break;
        }
      }
    }

    // 6. Main stone floor clamp
    if (y >= bounds.floorY) {
      y = bounds.floorY;
      if (vy > 0) vy = 0;
      grounded = true;
      supportingSurfaceId = 'stone-floor';
      this.collidingIdsBuffer.push('stone-floor');
    }

    // Post-step safety pass to guarantee zero penetration if squeezed into any solid
    createBoundingBoxFromCenterBottom(x, y, body.width, body.height, this.scratchBox);
    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      if (!col.enabled || !col.solid || col.oneWayTop) continue;
      if (
        this.scratchBox.x < col.bounds.x + col.bounds.width &&
        this.scratchBox.x + this.scratchBox.width > col.bounds.x &&
        this.scratchBox.y < col.bounds.y + col.bounds.height - 2 &&
        this.scratchBox.y + this.scratchBox.height > col.bounds.y + 2
      ) {
        const leftExit = col.bounds.x - halfW;
        const rightExit = col.bounds.x + col.bounds.width + halfW;
        x = Math.abs(x - leftExit) <= Math.abs(rightExit - x) ? leftExit : rightExit;
        x = clamp(x, bounds.minX + halfW, bounds.maxX - halfW);
      }
    }

    const supportY = this.computeShadowSurfaceY(x, y, halfW, bounds, colliders);

    return {
      x,
      y,
      vx,
      vy,
      grounded,
      landed: !wasGrounded && grounded,
      hitWall,
      hitCeiling,
      supportY,
      supportingSurfaceId,
      collidingColliderIds: [...this.collidingIdsBuffer],
    };
  }

  public computeShadowSurfaceY(
    centerX: number,
    feetY: number,
    halfW: number,
    bounds: RoomBoundaries,
    colliders: readonly Collider[],
  ): number {
    let bestY = bounds.floorY;

    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      if (!col.enabled || !col.solid) continue;
      const margin = col.oneWayTop ? 0.72 : 0.88;
      if (
        feetY <= col.bounds.y + 2 &&
        col.bounds.y < bestY &&
        centerX + halfW * margin > col.bounds.x &&
        centerX - halfW * margin < col.bounds.x + col.bounds.width
      ) {
        bestY = col.bounds.y;
      }
    }

    return bestY;
  }
}
