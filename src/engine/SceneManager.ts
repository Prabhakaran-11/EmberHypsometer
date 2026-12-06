import { BaseScene, SceneUpdateContext } from '../scenes/BaseScene';
import { Renderer } from '../rendering/Renderer';
import { SceneId } from './types';

export class SceneManager {
  private readonly scenes: Map<SceneId, BaseScene> = new Map();
  private activeScene: BaseScene | null = null;
  private activeSceneId: SceneId = 'menu-preview';

  public register(id: SceneId, scene: BaseScene): void {
    this.scenes.set(id, scene);
  }

  public switchTo(id: SceneId): void {
    const nextScene = this.scenes.get(id);
    if (!nextScene) {
      throw new Error(`Scene "${id}" is not registered in SceneManager.`);
    }
    if (this.activeScene === nextScene) {
      return;
    }

    this.activeScene?.onExit();
    this.activeScene = nextScene;
    this.activeSceneId = id;
    this.activeScene.onEnter();
  }

  public getActiveSceneId(): SceneId {
    return this.activeSceneId;
  }

  public update(context: SceneUpdateContext): void {
    this.activeScene?.update(context);
  }

  public render(renderer: Renderer): void {
    this.activeScene?.render(renderer);
  }

  public destroy(): void {
    this.activeScene?.onExit();
    this.activeScene = null;
    this.scenes.clear();
  }
}
