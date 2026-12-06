import { GameState } from './types';

export class GameStateManager {
  private currentState: GameState = 'MAIN_MENU';
  private returnState: GameState = 'MAIN_MENU';

  public getState(): GameState {
    return this.currentState;
  }

  public getReturnState(): GameState {
    return this.returnState;
  }

  public setState(nextState: GameState): void {
    if (nextState === this.currentState) return;

    if (nextState === 'HOW_TO_PLAY' || nextState === 'SETTINGS') {
      if (this.currentState === 'MAIN_MENU' || this.currentState === 'PAUSED' || this.currentState === 'FORGE_PREVIEW') {
        this.returnState = this.currentState === 'FORGE_PREVIEW' ? 'PAUSED' : this.currentState;
      }
    }

    this.currentState = nextState;
  }

  public closeOverlay(): GameState {
    if (this.currentState === 'HOW_TO_PLAY' || this.currentState === 'SETTINGS') {
      this.currentState = this.returnState;
    }
    return this.currentState;
  }

  public isSimulationPaused(): boolean {
    return this.currentState === 'PAUSED';
  }
}
