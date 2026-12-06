import { FORGE_WORKSTATIONS } from './levelRegistry';
import { StationPlacement } from './levelTypes';

export interface PlayerBoundsForInteraction {
  x: number; // Center X
  y: number; // Feet Y
  width: number;
  height: number;
}

export interface ProximityResult {
  station: StationPlacement | null;
  inRangeIds: string[];
}

interface InteractionZone {
  station: StationPlacement;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  anchorX: number;
  anchorY: number;
}

const INTERACTION_ZONES: InteractionZone[] = FORGE_WORKSTATIONS.map((station) => {
  if (station.id === 'bellows-assembly') {
    // Extend downward slightly to encompass the hanging pull-chain reachable from the charcoal bin
    return {
      station,
      minX: station.x - 28,
      maxX: station.x + station.width + 26,
      minY: station.y - 20,
      maxY: station.y + station.height + 76,
      anchorX: station.x + station.width * 0.5,
      anchorY: station.y + station.height * 0.58,
    };
  }
  if (station.id === 'cinder-hearth') {
    return {
      station,
      minX: station.x - 16,
      maxX: station.x + station.width + 26,
      minY: station.y,
      maxY: station.y + station.height + 12,
      anchorX: station.x + station.width * 0.56,
      anchorY: station.y + station.height * 0.72,
    };
  }
  if (station.id === 'coupled-gear-mechanism') {
    return {
      station,
      minX: station.x - 32,
      maxX: station.x + station.width + 32,
      minY: station.y - 16,
      maxY: station.y + station.height + 34,
      anchorX: station.x + station.width * 0.48,
      anchorY: station.y + station.height * 0.58,
    };
  }
  if (station.id === 'barometric-tubes') {
    return {
      station,
      minX: station.x - 16,
      maxX: 678,
      minY: station.y - 16,
      maxY: station.y + station.height + 24,
      anchorX: 615,
      anchorY: station.y + station.height * 0.62,
    };
  }
  if (station.id === 'pressure-gauge') {
    return {
      station,
      minX: 758,
      maxX: station.x + station.width + 26,
      minY: station.y - 16,
      maxY: station.y + station.height + 58,
      anchorX: 804,
      anchorY: station.y + station.height * 0.62,
    };
  }
  if (station.id === 'hypsometer-instrument') {
    return {
      station,
      minX: 674,
      maxX: 766,
      minY: station.y - 20,
      maxY: station.y + station.height + 12,
      anchorX: 722,
      anchorY: station.y + station.height * 0.58,
    };
  }
  return {
    station,
    minX: station.x - 20,
    maxX: station.x + station.width + 20,
    minY: station.y - 12,
    maxY: station.y + station.height + 12,
    anchorX: station.x + station.width * 0.5,
    anchorY: station.y + station.height * 0.55,
  };
});

export class InteractionSystem {
  public findNearbyStation(player: PlayerBoundsForInteraction): ProximityResult {
    const playerLeft = player.x - player.width * 0.5;
    const playerRight = player.x + player.width * 0.5;
    const playerTop = player.y - player.height;
    const playerBottom = player.y;

    // Upper-torso/hand reach point drives natural selection when standing on the floor vs elevated platforms
    const reachX = player.x;
    const reachY = playerTop + player.height * 0.42;

    const candidates: Array<{ station: StationPlacement; score: number }> = [];

    for (const zone of INTERACTION_ZONES) {
      const overlapsX = playerRight >= zone.minX && playerLeft <= zone.maxX;
      const overlapsY = playerBottom >= zone.minY && playerTop <= zone.maxY;
      if (!overlapsX || !overlapsY) continue;

      const dx = reachX - zone.anchorX;
      const dy = reachY - zone.anchorY;
      let dist = Math.hypot(dx, dy);

      // Prioritize upper-wall apparatus when the player climbs onto the charcoal bunker or workbench
      if (
        player.y <= 512 &&
        (zone.station.id === 'bellows-assembly' ||
          zone.station.id === 'barometric-tubes' ||
          zone.station.id === 'pressure-gauge' ||
          zone.station.id === 'hypsometer-instrument')
      ) {
        dist -= 95;
      }

      candidates.push({ station: zone.station, score: dist });
    }

    if (candidates.length === 0) {
      return { station: null, inRangeIds: [] };
    }

    candidates.sort((a, b) => a.score - b.score);
    return {
      station: candidates[0].station,
      inRangeIds: candidates.map((c) => c.station.id),
    };
  }
}
