import { BoundingBox, Point2D } from '../physics/BoundingBox';

export type InteractionState =
  | 'idle'
  | 'nearby'
  | 'selected'
  | 'interacting'
  | 'active'
  | 'locked'
  | 'unavailable'
  | 'completed';

export type EquipmentArchetype =
  | 'station'
  | 'puzzle_ring'
  | 'control_lever'
  | 'mechanical_valve'
  | 'calibration_node'
  | 'charcoal_draft';

export type MechanismAvailability = 'unavailable' | 'locked' | 'operational';

export interface InteractionZone {
  readonly id: string;
  readonly interactableId: string;
  readonly bounds: BoundingBox;
  readonly maxDistance: number;
  readonly anchor: Point2D;
}

export interface InteractionAttemptResult {
  outcome: 'inspected' | 'activated' | 'locked' | 'unavailable' | 'out_of_range' | 'none';
  interactable: Interactable | null;
  message: string | null;
}

export interface Interactable {
  readonly id: string;
  readonly name: string;
  readonly shortRole: string;
  readonly purpose: string;
  readonly description: string;
  readonly archetype: EquipmentArchetype;
  readonly zone: InteractionZone;
  readonly priority: number;
  availability: MechanismAvailability;
  availabilityNote: string;
  readonly plannedPhaseNote: string;
  state: InteractionState;
  onSelect?: () => void;
  onInspect?: () => void;
  onActivate?: () => InteractionAttemptResult;
}

export interface FutureMechanismBlueprint {
  readonly id: string;
  readonly name: string;
  readonly shortRole: string;
  readonly purpose: string;
  readonly description: string;
  readonly archetype: Exclude<EquipmentArchetype, 'station'>;
  readonly bounds: BoundingBox;
  readonly maxDistance?: number;
  readonly priority?: number;
  readonly locked?: boolean;
  readonly plannedPhaseNote: string;
}
