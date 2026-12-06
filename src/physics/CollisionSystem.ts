import { clamp } from '../utils/math';

export interface SolidRect {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface RoomBoundaries {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly floorY: number;
}

export interface PlayerColliderBox {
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
}

export const FORGE_ROOM_BOUNDS: RoomBoundaries = {
  minX: 68,
  maxX: 1210,
  minY: 56,
  floorY: 595,
};

// Solid full-collision structures inside the forge bay
export const FORGE_SOLID_OBJECTS: readonly SolidRect[] = [
  {
    id: 'furnace-masonry-pier',
    x: 92,
    y: 340,
    width: 88,
    height: 255,
  },
  {
    id: 'gear-drive-pedestal',
    x: 1142,
    y: 380,
    width: 68,
    height: 215,
  },
];

// Elevated top-solid platforms (charcoal bunker rim and oak workbench slab)
export const FORGE_ONE_WAY_PLATFORMS: readonly SolidRect[] = [
  {
    id: 'charcoal-bunker-top',
    x: 378,
    y: 506,
    width: 108,
    height: 14,
  },
  {
    id: 'workbench-slab-top',
    x: 535,
    y: 432,
    width: 395,
    height: 18,
  },
];

export const DEFAULT_FORGE_SPAWN = {
  x: 522,
  y: FORGE_ROOM_BOUNDS.floorY,
  facing: 'right' as const,
};

export class CollisionSystem {
  private readonly bounds: RoomBoundaries;
  private readonly solids: readonly SolidRect[];
  private readonly platforms: readonly SolidRect[];

  constructor(
    bounds: RoomBoundaries = FORGE_ROOM_BOUNDS,
    solids: readonly SolidRect[] = FORGE_SOLID_OBJECTS,
    platforms: readonly SolidRect[] = FORGE_ONE_WAY_PLATFORMS,
  ) {
    this.bounds = bounds;
    this.solids = solids;
    this.platforms = platforms;
  }

  public getBounds(): RoomBoundaries {
    return this.bounds;
  }

  public ensureSafePosition(
    centerX: number,
    feetY: number,
    width: number,
    height: number,
  ): { x: number; y: number } {
    const halfW = width * 0.5;
    let x = Number.isFinite(centerX)
      ? clamp(centerX, this.bounds.minX + halfW, this.bounds.maxX - halfW)
      : DEFAULT_FORGE_SPAWN.x;
    let y = Number.isFinite(feetY)
      ? clamp(feetY, this.bounds.minY + height, this.bounds.floorY)
      : this.bounds.floorY;

    // Push horizontally clear of any solid obstacle if spawned overlapping
    for (const solid of this.solids) {
      const boxTop = y - height;
      const boxBottom = y;
      const overlapsY = boxBottom > solid.y + 2 && boxTop < solid.y + solid.height - 2;
      const overlapsX = x + halfW > solid.x && x - halfW < solid.x + solid.width;
      if (overlapsX && overlapsY) {
        const pushLeft = solid.x - halfW;
        const pushRight = solid.x + solid.width + halfW;
        const distLeft = Math.abs(x - pushLeft);
        const distRight = Math.abs(pushRight - x);
        if (pushLeft >= this.bounds.minX + halfW && (distLeft <= distRight || pushRight > this.bounds.maxX - halfW)) {
          x = pushLeft;
        } else {
          x = pushRight;
        }
      }
    }

    x = clamp(x, this.bounds.minX + halfW, this.bounds.maxX - halfW);

    // If not resting on a valid one-way platform or the main floor, snap safely to floor
    const onPlatform = this.findPlatformAtSurface(x, y, halfW);
    if (!onPlatform && y < this.bounds.floorY) {
      y = this.bounds.floorY;
    }

    return { x, y };
  }

  private findPlatformAtSurface(centerX: number, feetY: number, halfW: number): SolidRect | null {
    for (const plat of this.platforms) {
      if (
        Math.abs(feetY - plat.y) <= 2 &&
        centerX + halfW * 0.72 > plat.x &&
        centerX - halfW * 0.72 < plat.x + plat.width
      ) {
        return plat;
      }
    }
    return null;
  }

  public resolveStep(
    prevX: number,
    prevY: number,
    collider: PlayerColliderBox,
    dt: number,
    wasGrounded: boolean,
  ): CollisionResolution {
    const halfW = collider.width * 0.5;
    let x = collider.x + collider.vx * dt;
    let y = collider.y;
    let vx = collider.vx;
    let vy = collider.vy;
    let hitWall = false;
    let hitCeiling = false;

    // 1. Horizontal room boundaries
    if (x - halfW < this.bounds.minX) {
      x = this.bounds.minX + halfW;
      if (vx < 0) vx = 0;
      hitWall = true;
    } else if (x + halfW > this.bounds.maxX) {
      x = this.bounds.maxX - halfW;
      if (vx > 0) vx = 0;
      hitWall = true;
    }

    // 2. Horizontal collision against solid obstacles
    const prevTop = prevY - collider.height;
    for (const solid of this.solids) {
      const overlapsY = prevY > solid.y + 4 && prevTop < solid.y + solid.height - 2;
      if (!overlapsY) continue;

      if (prevX + halfW <= solid.x + 1 && x + halfW > solid.x) {
        x = solid.x - halfW;
        if (vx > 0) vx = 0;
        hitWall = true;
      } else if (prevX - halfW >= solid.x + solid.width - 1 && x - halfW < solid.x + solid.width) {
        x = solid.x + solid.width + halfW;
        if (vx < 0) vx = 0;
        hitWall = true;
      }
    }

    // 3. Vertical movement + ceiling/floor/solid/platform collision
    y = prevY + vy * dt;
    let grounded = false;
    let supportingSurfaceId: string | null = null;

    if (y - collider.height < this.bounds.minY) {
      y = this.bounds.minY + collider.height;
      if (vy < 0) vy = 0;
      hitCeiling = true;
    }

    // Check top & bottom of solid obstacles
    for (const solid of this.solids) {
      const overlapsX = x + halfW * 0.88 > solid.x && x - halfW * 0.88 < solid.x + solid.width;
      if (!overlapsX) continue;

      if (vy >= 0 && prevY <= solid.y + 4 && y >= solid.y) {
        y = solid.y;
        vy = 0;
        grounded = true;
        supportingSurfaceId = solid.id;
      } else if (vy < 0 && prevY - collider.height >= solid.y + solid.height - 4 && y - collider.height < solid.y + solid.height) {
        y = solid.y + solid.height + collider.height;
        vy = 0;
        hitCeiling = true;
      }
    }

    // Check one-way elevated platforms when descending or standing on them
    if (vy >= 0) {
      for (const plat of this.platforms) {
        const overlapsX = x + halfW * 0.72 > plat.x && x - halfW * 0.72 < plat.x + plat.width;
        if (!overlapsX) continue;

        if (prevY <= plat.y + 6 && y >= plat.y) {
          y = plat.y;
          vy = 0;
          grounded = true;
          supportingSurfaceId = plat.id;
          break;
        }
      }
    }

    // Main stone floor clamp (never fall through floor)
    if (y >= this.bounds.floorY) {
      y = this.bounds.floorY;
      if (vy > 0) vy = 0;
      grounded = true;
      supportingSurfaceId = 'stone-floor';
    }

    const supportY = this.computeShadowSurfaceY(x, y, halfW);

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
    };
  }

  public computeShadowSurfaceY(centerX: number, feetY: number, halfW: number): number {
    let bestY = this.bounds.floorY;

    for (const plat of this.platforms) {
      if (
        feetY <= plat.y + 2 &&
        plat.y < bestY &&
        centerX + halfW * 0.72 > plat.x &&
        centerX - halfW * 0.72 < plat.x + plat.width
      ) {
        bestY = plat.y;
      }
    }

    for (const solid of this.solids) {
      if (
        feetY <= solid.y + 2 &&
        solid.y < bestY &&
        centerX + halfW * 0.88 > solid.x &&
        centerX - halfW * 0.88 < solid.x + solid.width
      ) {
        bestY = solid.y;
      }
    }

    return bestY;
  }
}
