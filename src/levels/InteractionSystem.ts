import { InteractionManager } from '../interaction/InteractionManager';
import { getStationById } from './levelRegistry';
import { StationPlacement } from './levelTypes';

export interface PlayerBoundsForInteraction {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ProximityResult {
  station: StationPlacement | null;
  inRangeIds: string[];
}

export class InteractionSystem {
  private readonly manager = new InteractionManager(true);

  public findNearbyStation(player: PlayerBoundsForInteraction): ProximityResult {
    const evaluation = this.manager.evaluateProximity(player);
    return {
      station: getStationById(evaluation.focused?.id ?? null),
      inRangeIds: evaluation.eligible.map((item) => item.id),
    };
  }
}
