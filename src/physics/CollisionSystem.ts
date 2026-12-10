import { getWorkstationsForLevel } from '../levels/levelRegistry';
import { Collider } from './Collider';
import { CollisionManager } from './CollisionManager';
import { CollisionResolution, MovingBodyState, RoomBoundaries } from './CollisionResolver';
import { TriggerZone } from './TriggerZone';

export type SolidRect = {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

export const FORGE_ROOM_BOUNDS: RoomBoundaries = {
  minX: 68,
  maxX: 1210,
  minY: 56,
  floorY: 595,
};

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

export const FORGE_TRIGGER_ZONES: readonly TriggerZone[] = [
  {
    id: 'hearth-warmth-zone',
    label: 'Hearth Draft Zone',
    category: 'trigger_zone',
    bounds: { x: 180, y: 380, width: 190, height: 215 },
    enabled: true,
  },
  {
    id: 'bench-calibration-zone',
    label: 'Calibration Bay',
    category: 'trigger_zone',
    bounds: { x: 535, y: 210, width: 395, height: 240 },
    enabled: true,
  },
  {
    id: 'gear-drive-bay',
    label: 'Gear Drive Bay',
    category: 'trigger_zone',
    bounds: { x: 945, y: 260, width: 205, height: 335 },
    enabled: true,
  },
];

export const DEFAULT_FORGE_SPAWN = {
  x: 522,
  y: FORGE_ROOM_BOUNDS.floorY,
  facing: 'right' as const,
};

export const HIGH_RIDGE_SOLID_OBJECTS: readonly SolidRect[] = [
  {
    id: 'ridge-hearth-pier',
    x: 236,
    y: 340,
    width: 82,
    height: 255,
  },
];

export const HIGH_RIDGE_ONE_WAY_PLATFORMS: readonly SolidRect[] = [
  {
    id: 'ridge-charcoal-bunker-top',
    x: 90,
    y: 506,
    width: 120,
    height: 14,
  },
  {
    id: 'ridge-workbench-slab-top',
    x: 536,
    y: 448,
    width: 360,
    height: 18,
  },
  {
    id: 'ridge-weather-deck-top',
    x: 1068,
    y: 496,
    width: 136,
    height: 14,
  },
];

export const HIGH_RIDGE_TRIGGER_ZONES: readonly TriggerZone[] = [
  {
    id: 'ridge-hearth-warmth-zone',
    label: 'Frozen Hearth Draft Zone',
    category: 'trigger_zone',
    bounds: { x: 318, y: 270, width: 205, height: 325 },
    enabled: true,
  },
  {
    id: 'ridge-calibration-zone',
    label: 'Ridge Assay Bay',
    category: 'trigger_zone',
    bounds: { x: 536, y: 200, width: 360, height: 260 },
    enabled: true,
  },
  {
    id: 'ridge-weather-exposure-zone',
    label: 'Alpine Weather Exposure Zone',
    category: 'trigger_zone',
    bounds: { x: 1060, y: 280, width: 150, height: 315 },
    enabled: true,
  },
];

export const HIGH_RIDGE_SPAWN = {
  x: 492,
  y: FORGE_ROOM_BOUNDS.floorY,
  facing: 'left' as const,
};

export function getSpawnForLevel(levelId?: string): {
  x: number;
  y: number;
  facing: 'left' | 'right';
} {
  if (levelId === 'level-02-high-ridge-hearth') {
    return HIGH_RIDGE_SPAWN;
  }
  return DEFAULT_FORGE_SPAWN;
}

export function createForgeCollisionManager(
  levelId = 'level-01-foothill-forge',
): CollisionManager {
  const isHighRidge = levelId === 'level-02-high-ridge-hearth';
  const solids = isHighRidge ? HIGH_RIDGE_SOLID_OBJECTS : FORGE_SOLID_OBJECTS;
  const platforms = isHighRidge ? HIGH_RIDGE_ONE_WAY_PLATFORMS : FORGE_ONE_WAY_PLATFORMS;
  const triggers = isHighRidge ? HIGH_RIDGE_TRIGGER_ZONES : FORGE_TRIGGER_ZONES;
  const spawn = getSpawnForLevel(levelId);
  const stations = getWorkstationsForLevel(levelId);

  const colliders: Collider[] = [
    ...solids.map((obj) => ({
      id: obj.id,
      category: 'solid_environment' as const,
      bounds: { x: obj.x, y: obj.y, width: obj.width, height: obj.height },
      solid: true,
      oneWayTop: false,
      enabled: true,
      label: obj.id,
    })),
    ...platforms.map((plat) => ({
      id: plat.id,
      category: 'solid_environment' as const,
      bounds: { x: plat.x, y: plat.y, width: plat.width, height: plat.height },
      solid: true,
      oneWayTop: true,
      enabled: true,
      label: plat.id,
    })),
    ...stations.map((station) => ({
      id: `equip:${station.id}`,
      category: 'interactive_equipment' as const,
      bounds: { x: station.x, y: station.y, width: station.width, height: station.height },
      solid: false,
      enabled: true,
      label: station.label,
    })),
    ...(isHighRidge
      ? [
          {
            id: 'decor:frost-casement',
            category: 'decorative' as const,
            bounds: { x: 964, y: 88, width: 184, height: 144 },
            solid: false,
            enabled: true,
            label: 'Frost-Covered Ridge Casement',
          },
          {
            id: 'decor:frozen-water-casks',
            category: 'decorative' as const,
            bounds: { x: 642, y: 492, width: 120, height: 102 },
            solid: false,
            enabled: true,
            label: 'Frozen Water Reservoir Casks',
          },
        ]
      : [
          {
            id: 'decor:window-casement',
            category: 'decorative' as const,
            bounds: { x: 968, y: 96, width: 164, height: 128 },
            solid: false,
            enabled: true,
            label: 'Twilight Casement',
          },
          {
            id: 'decor:wall-tool-rack',
            category: 'decorative' as const,
            bounds: { x: 856, y: 264, width: 74, height: 60 },
            solid: false,
            enabled: true,
            label: 'Smithing Tool Rack',
          },
        ]),
  ];

  return new CollisionManager(
    FORGE_ROOM_BOUNDS,
    colliders,
    triggers,
    spawn.x,
  );
}

export class CollisionSystem {
  public readonly manager: CollisionManager;

  constructor(manager: CollisionManager = createForgeCollisionManager()) {
    this.manager = manager;
  }

  public getBounds(): RoomBoundaries {
    return this.manager.getBounds();
  }

  public ensureSafePosition(
    centerX: number,
    feetY: number,
    width: number,
    height: number,
  ): { x: number; y: number } {
    return this.manager.ensureSafePosition(centerX, feetY, width, height);
  }

  public computeShadowSurfaceY(centerX: number, feetY: number, halfW: number): number {
    return this.manager.computeShadowSurfaceY(centerX, feetY, halfW);
  }

  public resolveStep(
    prevX: number,
    prevY: number,
    collider: MovingBodyState,
    dt: number,
    wasGrounded: boolean,
  ): CollisionResolution {
    return this.manager.stepBody(prevX, prevY, collider, dt, wasGrounded);
  }
}
