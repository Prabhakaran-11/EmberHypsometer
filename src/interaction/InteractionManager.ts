import { getWorkstationsForLevel } from '../levels/levelRegistry';
import { StationPlacement } from '../levels/levelTypes';
import {
  aabbIntersectsInclusive,
  BoundingBox,
  createBoundingBoxFromCenterBottom,
  distanceFromPointToBox,
} from '../physics/BoundingBox';
import {
  EquipmentArchetype,
  FutureMechanismBlueprint,
  Interactable,
  InteractionAttemptResult,
  InteractionState,
  InteractionZone,
  MechanismAvailability,
} from './InteractionTypes';

export interface PlayerInteractionBounds {
  x: number; // Center X
  y: number; // Feet Y
  width: number;
  height: number;
}

export interface ProximityEvaluation {
  focused: Interactable | null;
  eligible: Interactable[];
  nearestDistance: number | null;
  changed: boolean;
}

const STATION_METADATA: Record<
  string,
  {
    purpose: string;
    availability: MechanismAvailability;
    availabilityNote: string;
    archetype: EquipmentArchetype;
  }
> = {
  'cinder-hearth': {
    purpose: 'Primary coal-fired furnace generating controlled thermal heat (up to 1200°C).',
    availability: 'operational',
    availabilityNote: 'Operational — press E nearby to open Furnace Controls (Load, Ignite, Extinguish).',
    archetype: 'station',
  },
  'charcoal-storage': {
    purpose: 'Stores rationed forge charcoal gathered for furnace firing.',
    availability: 'operational',
    availabilityNote: 'Operational — press E nearby to collect charcoal into your inventory.',
    archetype: 'charcoal_draft',
  },
  'bellows-assembly': {
    purpose: 'Pumps pressurized airflow through the tuyere to regulate hearth draft and combustion.',
    availability: 'operational',
    availabilityNote: 'Operational — press E nearby to open Bellows Controls (Space to pump air).',
    archetype: 'control_lever',
  },
  'wind-shield-control': {
    purpose: 'Protective iron storm shutter shielding the furnace draft from freezing mountain gusts while keeping ventilation active.',
    availability: 'operational',
    availabilityNote: 'Operational — press E nearby to adjust the Furnace Wind Shield (0%–100%).',
    archetype: 'charcoal_draft',
  },
  'mountain-weather-station': {
    purpose: 'Measures alpine ambient temperature, mountain wind speed and direction, gust warnings, and snowfall intensity.',
    availability: 'operational',
    availabilityNote: 'Operational — press E nearby to inspect Mountain Weather Station diagnostics.',
    archetype: 'calibration_node',
  },
  'barometric-tubes': {
    purpose: 'Three vented glass columns heated by Cinder Hearth steam to measure pressure-dependent boiling.',
    availability: 'operational',
    availabilityNote: 'Operational — press E nearby to open Barometric Tube Controls (Valves, Water Refill, Boiling).',
    archetype: 'mechanical_valve',
  },
  'pressure-gauge': {
    purpose: 'Indicates manifold steam pressure along the overhead copper conduit.',
    availability: 'unavailable',
    availabilityNote: 'Inspectable manifold gauge — summit barometric survey proceeds in later phases.',
    archetype: 'calibration_node',
  },
  'hypsometer-instrument': {
    purpose: 'Precision two-point calibrated thermometer measuring boiling water equilibrium across barometric columns.',
    availability: 'operational',
    availabilityNote:
      'Operational — press E nearby to open Hypsometer Calibration Controls (Zero-Point, Scale, Measurements).',
    archetype: 'calibration_node',
  },
  'blacksmith-workbench': {
    purpose:
      'Scientific calculation station converting validated Hypsometer temperatures into atmospheric pressure, elevation estimates, uncertainty bounds, and journal records.',
    availability: 'operational',
    availabilityNote:
      'Operational — press E nearby to open the Elevation Calculation Station (Stages A–F & Scientific Journal).',
    archetype: 'station',
  },
  'coupled-gear-mechanism': {
    purpose: 'Transfers rotational torque between bronze gears and the overhead Bellows Assembly.',
    availability: 'operational',
    availabilityNote: 'Operational — press E nearby to open the Gear Control Panel and configure the transmission.',
    archetype: 'puzzle_ring',
  },
};

export interface StationInteractionMeta {
  purpose: string;
  availability: MechanismAvailability;
  availabilityNote: string;
  archetype: EquipmentArchetype;
}

export function getStationInteractionMeta(
  stationId: string | null,
  levelId?: string,
): StationInteractionMeta | null {
  if (!stationId) return null;
  const base = STATION_METADATA[stationId] ?? null;
  if (!base) return null;
  if (levelId === 'level-02-high-ridge-hearth' && stationId === 'charcoal-storage') {
    return {
      ...base,
      purpose: 'Stores rationed alpine forge charcoal (80 units max) gathered for mountain hearth firing.',
    };
  }
  return base;
}

function createZoneForStation(station: StationPlacement, levelId?: string): InteractionZone {
  const isHighRidge = levelId === 'level-02-high-ridge-hearth';

  if (station.id === 'wind-shield-control') {
    return {
      id: `zone:${station.id}`,
      interactableId: station.id,
      bounds: {
        x: station.x - 16,
        y: station.y - 12,
        width: station.width + 48,
        height: station.height + 92,
      },
      maxDistance: 72,
      anchor: { x: station.x + station.width * 0.55, y: station.y + station.height * 0.65 },
    };
  }

  if (station.id === 'mountain-weather-station') {
    return {
      id: `zone:${station.id}`,
      interactableId: station.id,
      bounds: {
        x: station.x - 24,
        y: station.y - 16,
        width: station.width + 32,
        height: station.height + 96,
      },
      maxDistance: 68,
      anchor: { x: station.x + station.width * 0.5, y: station.y + station.height * 0.65 },
    };
  }

  if (station.id === 'bellows-assembly') {
    return {
      id: `zone:${station.id}`,
      interactableId: station.id,
      bounds: {
        x: station.x - 24,
        y: station.y - 20,
        width: station.width + 48,
        height: station.height + 104,
      },
      maxDistance: 76,
      anchor: { x: station.x + station.width * 0.5, y: station.y + station.height * 0.58 },
    };
  }
  if (station.id === 'cinder-hearth') {
    return {
      id: `zone:${station.id}`,
      interactableId: station.id,
      bounds: {
        x: station.x - 16,
        y: station.y,
        width: station.width + 36,
        height: station.height + 12,
      },
      maxDistance: 52,
      anchor: { x: station.x + station.width * 0.52, y: station.y + station.height * 0.72 },
    };
  }
  if (station.id === 'coupled-gear-mechanism') {
    return {
      id: `zone:${station.id}`,
      interactableId: station.id,
      bounds: {
        x: station.x - 26,
        y: station.y - 16,
        width: station.width + 52,
        height: station.height + 50,
      },
      maxDistance: 56,
      anchor: { x: station.x + station.width * 0.5, y: station.y + station.height * 0.58 },
    };
  }
  if (station.id === 'barometric-tubes') {
    if (isHighRidge) {
      return {
        id: `zone:${station.id}`,
        interactableId: station.id,
        bounds: {
          x: station.x - 14,
          y: station.y - 16,
          width: station.width + 24,
          height: station.height + 92,
        },
        maxDistance: 68,
        anchor: { x: station.x + station.width * 0.5, y: station.y + station.height * 0.68 },
      };
    }
    return {
      id: `zone:${station.id}`,
      interactableId: station.id,
      bounds: {
        x: station.x - 16,
        y: station.y - 16,
        width: 694 - (station.x - 16),
        height: station.height + 92,
      },
      maxDistance: 68,
      anchor: { x: 626, y: station.y + station.height * 0.68 },
    };
  }
  if (station.id === 'pressure-gauge') {
    if (isHighRidge) {
      return {
        id: `zone:${station.id}`,
        interactableId: station.id,
        bounds: {
          x: station.x - 12,
          y: station.y - 16,
          width: station.width + 24,
          height: station.height + 84,
        },
        maxDistance: 68,
        anchor: { x: station.x + station.width * 0.5, y: station.y + station.height * 0.62 },
      };
    }
    return {
      id: `zone:${station.id}`,
      interactableId: station.id,
      bounds: {
        x: 758,
        y: station.y - 16,
        width: station.x + station.width + 26 - 758,
        height: station.height + 74,
      },
      maxDistance: 68,
      anchor: { x: 804, y: station.y + station.height * 0.62 },
    };
  }
  if (station.id === 'hypsometer-instrument') {
    if (isHighRidge) {
      return {
        id: `zone:${station.id}`,
        interactableId: station.id,
        bounds: {
          x: station.x - 14,
          y: station.y - 20,
          width: station.width + 24,
          height: station.height + 64,
        },
        maxDistance: 56,
        anchor: { x: station.x + station.width * 0.5, y: station.y + station.height * 0.65 },
      };
    }
    return {
      id: `zone:${station.id}`,
      interactableId: station.id,
      bounds: {
        x: 696,
        y: station.y - 20,
        width: 776 - 696,
        height: station.height + 64,
      },
      maxDistance: 56,
      anchor: { x: 730, y: station.y + station.height * 0.65 },
    };
  }
  if (station.id === 'blacksmith-workbench') {
    return {
      id: `zone:${station.id}`,
      interactableId: station.id,
      bounds: {
        x: station.x - 20,
        y: station.y - 12,
        width: station.width + 40,
        height: station.height + 24,
      },
      maxDistance: 56,
      anchor: {
        x: station.x + (isHighRidge ? 200 : 290),
        y: station.y + 88,
      },
    };
  }
  return {
    id: `zone:${station.id}`,
    interactableId: station.id,
    bounds: {
      x: station.x - 20,
      y: station.y - 12,
      width: station.width + 40,
      height: station.height + 24,
    },
    maxDistance: 52,
    anchor: { x: station.x + station.width * 0.5, y: station.y + station.height * 0.55 },
  };
}

export class InteractionManager {
  private readonly interactables: Interactable[] = [];
  private readonly playerBoxBuffer: BoundingBox = { x: 0, y: 0, width: 34, height: 136 };
  private readonly levelId: string;
  private eligibleNearby: Interactable[] = [];
  private focusedNearbyId: string | null = null;
  private nearestDistance: number | null = null;
  private manualSwitchActive = false;
  private interactingStationId: string | null = null;
  private interactingTimer = 0;

  constructor(registerDefaults = true, levelId = 'level-01-foothill-forge') {
    this.levelId = levelId;
    if (registerDefaults) {
      this.registerDefaultForgeStations();
    }
  }

  private registerDefaultForgeStations(): void {
    const stations = getWorkstationsForLevel(this.levelId);
    for (const station of stations) {
      const meta = getStationInteractionMeta(station.id, this.levelId) ?? {
        purpose: station.shortRole,
        availability: 'unavailable' as const,
        availabilityNote: station.plannedMechanicsNote,
        archetype: 'station' as const,
      };
      this.registerInteractable({
        id: station.id,
        name: station.label,
        shortRole: station.shortRole,
        purpose: meta.purpose,
        description: station.description,
        archetype: meta.archetype,
        zone: createZoneForStation(station, this.levelId),
        priority: station.priority,
        availability: meta.availability,
        availabilityNote: meta.availabilityNote,
        plannedPhaseNote: station.plannedMechanicsNote,
        state: 'idle',
      });
    }
  }

  public registerInteractable(item: Interactable): void {
    const idx = this.interactables.findIndex((existing) => existing.id === item.id);
    if (idx >= 0) {
      this.interactables[idx] = item;
    } else {
      this.interactables.push(item);
    }
  }

  /**
   * Reusable registration factory for future Phases 6–20 mechanisms:
   * puzzle rings, control levers, mechanical valves, calibration nodes, charcoal draft controls.
   */
  public registerFutureMechanismStub(blueprint: FutureMechanismBlueprint): Interactable {
    const item: Interactable = {
      id: blueprint.id,
      name: blueprint.name,
      shortRole: blueprint.shortRole,
      purpose: blueprint.purpose,
      description: blueprint.description,
      archetype: blueprint.archetype,
      zone: {
        id: `zone:${blueprint.id}`,
        interactableId: blueprint.id,
        bounds: { ...blueprint.bounds },
        maxDistance: blueprint.maxDistance ?? 52,
        anchor: {
          x: blueprint.bounds.x + blueprint.bounds.width * 0.5,
          y: blueprint.bounds.y + blueprint.bounds.height * 0.5,
        },
      },
      priority: blueprint.priority ?? 2,
      availability: blueprint.locked ? 'locked' : 'unavailable',
      availabilityNote: blueprint.locked
        ? 'Locked — prerequisites unlock in upcoming phases.'
        : 'Unavailable — mechanism activates in upcoming phases.',
      plannedPhaseNote: blueprint.plannedPhaseNote,
      state: blueprint.locked ? 'locked' : 'idle',
    };
    this.registerInteractable(item);
    return item;
  }

  public getAllInteractables(): readonly Interactable[] {
    return this.interactables;
  }

  public getInteractableById(id: string | null): Interactable | null {
    if (!id) return null;
    return this.interactables.find((item) => item.id === id) ?? null;
  }

  public evaluateProximity(player: PlayerInteractionBounds): ProximityEvaluation {
    createBoundingBoxFromCenterBottom(
      player.x,
      player.y,
      player.width,
      player.height,
      this.playerBoxBuffer,
    );

    const reachX = player.x;
    const reachY = player.y - player.height + player.height * 0.42;

    const scored: Array<{ item: Interactable; score: number; dist: number }> = [];

    for (let i = 0; i < this.interactables.length; i++) {
      const item = this.interactables[i];
      const zone = item.zone;
      const overlaps = aabbIntersectsInclusive(this.playerBoxBuffer, zone.bounds);
      const distToZone = distanceFromPointToBox(reachX, reachY, zone.bounds);

      if (!overlaps && distToZone > zone.maxDistance) continue;

      const anchorDist = Math.hypot(reachX - zone.anchor.x, reachY - zone.anchor.y);
      let score = anchorDist - item.priority * 6;
      if (item.availability === 'operational') {
        score -= 80;
      } else if (item.availability === 'unavailable') {
        score += 60;
      }

      if (
        player.y <= 512 &&
        (item.id === 'bellows-assembly' ||
          item.id === 'barometric-tubes' ||
          item.id === 'pressure-gauge' ||
          item.id === 'hypsometer-instrument')
      ) {
        score -= 95;
      }

      scored.push({ item, score, dist: Math.round(distToZone) });
    }

    scored.sort((a, b) => a.score - b.score);

    const prevFocusedId = this.focusedNearbyId;
    this.eligibleNearby = scored.map((entry) => entry.item);

    if (this.eligibleNearby.length === 0) {
      this.focusedNearbyId = null;
      this.nearestDistance = null;
      this.manualSwitchActive = false;
    } else {
      const stillInRange =
        this.manualSwitchActive &&
        this.focusedNearbyId !== null &&
        this.eligibleNearby.some((entry) => entry.id === this.focusedNearbyId);

      if (!stillInRange) {
        this.focusedNearbyId = this.eligibleNearby[0].id;
        this.manualSwitchActive = false;
      }

      const activeEntry = scored.find((entry) => entry.item.id === this.focusedNearbyId) ?? scored[0];
      this.nearestDistance = activeEntry.dist;
    }

    const focused = this.getInteractableById(this.focusedNearbyId);
    return {
      focused,
      eligible: this.eligibleNearby,
      nearestDistance: this.nearestDistance,
      changed: prevFocusedId !== this.focusedNearbyId,
    };
  }

  public cycleNearbyTarget(): Interactable | null {
    if (this.eligibleNearby.length <= 1) {
      return this.getInteractableById(this.focusedNearbyId);
    }
    const idx = this.eligibleNearby.findIndex((item) => item.id === this.focusedNearbyId);
    const nextIdx = (idx + 1) % this.eligibleNearby.length;
    const nextItem = this.eligibleNearby[nextIdx];
    this.focusedNearbyId = nextItem.id;
    this.manualSwitchActive = true;
    nextItem.onSelect?.();
    return nextItem;
  }

  public getFocusedNearby(): Interactable | null {
    return this.getInteractableById(this.focusedNearbyId);
  }

  public getEligibleNearby(): readonly Interactable[] {
    return this.eligibleNearby;
  }

  public getNearestDistance(): number | null {
    return this.nearestDistance;
  }

  public isStationInRange(stationId: string | null): boolean {
    if (!stationId) return false;
    return this.eligibleNearby.some((item) => item.id === stationId);
  }

  public stepTimers(dt: number): void {
    if (this.interactingTimer > 0) {
      this.interactingTimer = Math.max(0, this.interactingTimer - dt);
      if (this.interactingTimer === 0) {
        this.interactingStationId = null;
      }
    }
  }

  public syncStates(selectedStationId: string | null): void {
    for (let i = 0; i < this.interactables.length; i++) {
      const item = this.interactables[i];
      const inRange = this.eligibleNearby.some((e) => e.id === item.id);
      const isFocusedNearby = this.focusedNearbyId === item.id;
      const isSelected = selectedStationId === item.id;

      let nextState: InteractionState = 'idle';
      if (this.interactingStationId === item.id && this.interactingTimer > 0) {
        nextState = 'interacting';
      } else if (isSelected) {
        nextState = item.availability === 'locked' && inRange ? 'locked' : 'selected';
      } else if (isFocusedNearby || inRange) {
        nextState = item.availability === 'locked' ? 'locked' : 'nearby';
      } else if (item.availability === 'locked') {
        nextState = 'locked';
      } else {
        nextState = 'idle';
      }
      item.state = nextState;
    }
  }

  public attemptInspectNearby(): InteractionAttemptResult {
    const target = this.getInteractableById(this.focusedNearbyId);
    if (!target) {
      return {
        outcome: 'none',
        interactable: null,
        message: null,
      };
    }

    this.interactingStationId = target.id;
    this.interactingTimer = 0.45;
    target.onInspect?.();

    return {
      outcome: 'inspected',
      interactable: target,
      message: null,
    };
  }

  public attemptActivateMechanism(selectedStationId: string | null): InteractionAttemptResult {
    const targetId = selectedStationId ?? this.focusedNearbyId;
    const target = this.getInteractableById(targetId);

    if (!target) {
      return {
        outcome: 'none',
        interactable: null,
        message: 'No equipment nearby or selected — approach an apparatus and press E to inspect.',
      };
    }

    // Distance restriction: prevent physical mechanism activation when outside interaction range
    if (!this.isStationInRange(target.id)) {
      return {
        outcome: 'out_of_range',
        interactable: target,
        message: `Out of range — approach ${target.name} before attempting physical activation.`,
      };
    }

    this.interactingStationId = target.id;
    this.interactingTimer = 0.45;

    if (target.onActivate) {
      return target.onActivate();
    }

    if (target.availability === 'operational') {
      target.state = 'active';
      return {
        outcome: 'activated',
        interactable: target,
        message: null,
      };
    }

    if (target.availability === 'locked') {
      target.state = 'locked';
      return {
        outcome: 'locked',
        interactable: target,
        message: `${target.name}: ${target.availabilityNote}`,
      };
    }

    // Unfinished puzzle mechanisms must never be marked operational
    target.state = 'unavailable';
    return {
      outcome: 'unavailable',
      interactable: target,
      message: `${target.name}: ${target.availabilityNote}`,
    };
  }

  public reset(): void {
    this.eligibleNearby = [];
    this.focusedNearbyId = null;
    this.nearestDistance = null;
    this.manualSwitchActive = false;
    this.interactingStationId = null;
    this.interactingTimer = 0;
    this.syncStates(null);
  }
}
