import { BarometricSimulationSnapshot } from '../barometric/BarometricSimulation';
import { ElevationCalculationSnapshot } from '../elevation/ElevationState';
import { HeatSystemSnapshot } from '../heat/HeatSystem';
import { HypsometerSnapshot } from '../hypsometer/HypsometerState';
import { InputManager } from '../input/InputManager';
import { InteractionAttemptResult } from '../interaction/InteractionTypes';
import { MechanicalSimulationSnapshot } from '../mechanics/MechanicalSimulation';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { Renderer } from '../rendering/Renderer';
import { ParticleDensity } from '../utils/storage';

export interface SceneUpdateContext {
  dt: number;
  input: InputManager;
  physics: PhysicsWorld;
  particleDensity: ParticleDensity;
  reducedMotion: boolean;
  activeLevelId: string;
  canControlPlayer?: boolean;
  blockGameplayInput?: boolean;
  selectedStationId?: string | null;
  heatSnapshot?: HeatSystemSnapshot;
  mechanicalSnapshot?: MechanicalSimulationSnapshot;
  barometricSnapshot?: BarometricSimulationSnapshot;
  hypsometerSnapshot?: HypsometerSnapshot;
  elevationSnapshot?: ElevationCalculationSnapshot;
  debugEnabled?: boolean;
  fps?: number;
  onStationHover?: (stationId: string | null) => void;
  onStationSelect?: (stationId: string | null) => void;
  onNearbyStationsUpdate?: (
    focusedId: string | null,
    eligibleIds: string[],
    nearestDistance: number | null,
  ) => void;
  onPlayerInspect?: (stationId: string) => void;
  onPlayerActivateAttempt?: (result: InteractionAttemptResult) => void;
  onPlayerCycleNearby?: (focusedId: string | null) => void;
  onPlayerFootstep?: () => void;
  onPlayerJump?: () => void;
  onPlayerLand?: () => void;
  onEmberStir?: () => void;
}

export interface BaseScene {
  readonly id: string;
  onEnter(): void;
  onExit(): void;
  update(context: SceneUpdateContext): void;
  render(renderer: Renderer): void;
}
