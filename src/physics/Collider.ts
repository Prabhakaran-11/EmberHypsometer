import { BoundingBox } from './BoundingBox';

export type CollisionCategory =
  | 'player'
  | 'solid_environment'
  | 'interactive_equipment'
  | 'decorative'
  | 'trigger_zone'
  | 'puzzle_mechanism';

export interface Collider {
  readonly id: string;
  readonly category: CollisionCategory;
  bounds: BoundingBox;
  solid: boolean;
  oneWayTop?: boolean;
  enabled: boolean;
  label?: string;
}
