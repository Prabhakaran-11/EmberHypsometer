import { InputManager } from '../input/InputManager';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { Renderer } from '../rendering/Renderer';

export interface SceneUpdateContext {
  dt: number;
  input: InputManager;
  physics: PhysicsWorld;
  reducedParticles: boolean;
  onEmberStir?: () => void;
}

export interface BaseScene {
  readonly id: string;
  onEnter(): void;
  onExit(): void;
  update(context: SceneUpdateContext): void;
  render(renderer: Renderer): void;
}
