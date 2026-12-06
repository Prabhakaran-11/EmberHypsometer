import { InputManager } from '../input/InputManager';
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
  onStationHover?: (stationId: string | null) => void;
  onStationSelect?: (stationId: string | null) => void;
  onEmberStir?: () => void;
}

export interface BaseScene {
  readonly id: string;
  onEnter(): void;
  onExit(): void;
  update(context: SceneUpdateContext): void;
  render(renderer: Renderer): void;
}
