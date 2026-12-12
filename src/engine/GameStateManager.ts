import { GameState } from './types';

const OVERLAY_STATES = new Set<GameState>([
  'HOW_TO_PLAY',
  'SETTINGS',
  'LEVEL_SELECT',
  'CONFIRM_NEW_GAME',
  'CONFIRM_EXIT',
  'GAME_ENDING',
  'FINAL_GAME_RESULTS',
  'FINAL_SCIENTIFIC_REPORT',
  'CREDITS',
]);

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

    if (OVERLAY_STATES.has(nextState)) {
      if (
        this.currentState === 'MAIN_MENU' ||
        this.currentState === 'PAUSED' ||
        this.currentState === 'FORGE_PREVIEW'
      ) {
        this.returnState = this.currentState === 'FORGE_PREVIEW' ? 'PAUSED' : this.currentState;
      }
    }

    this.currentState = nextState;
  }

  public closeOverlay(): GameState {
    if (OVERLAY_STATES.has(this.currentState)) {
      this.currentState = this.returnState;
    }
    return this.currentState;
  }

  public isSimulationPaused(): boolean {
    return (
      this.currentState === 'PAUSED' ||
      this.currentState === 'GAME_ENDING' ||
      this.currentState === 'FINAL_GAME_RESULTS' ||
      this.currentState === 'FINAL_SCIENTIFIC_REPORT' ||
      this.currentState === 'CREDITS'
    );
  }
}
