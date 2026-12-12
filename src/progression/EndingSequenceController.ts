export type EndingSceneKey =
  | 'mountain_furnace'
  | 'brass_gears_snow'
  | 'rising_steam_peaks'
  | 'calibrated_hypsometer'
  | 'journal_elevation';

export interface EndingSceneDefinition {
  readonly index: number;
  readonly key: EndingSceneKey;
  readonly chapterLabel: string;
  readonly title: string;
  readonly caption: string;
  readonly durationMs: number;
}

export const ENDING_CLOSING_QUOTE =
  'Through heat, balance and precision, even the tallest mountain reveals its height.';

export const ENDING_SCENES: readonly EndingSceneDefinition[] = [
  {
    index: 0,
    key: 'mountain_furnace',
    chapterLabel: 'Scene I of V',
    title: 'The Glowing Mountain Furnace',
    caption:
      'High above the treeline, steady charcoal embers hold back the alpine frost inside the stone hearth.',
    durationMs: 4200,
  },
  {
    index: 1,
    key: 'brass_gears_snow',
    chapterLabel: 'Scene II of V',
    title: 'Turning Brass Gears in Snow',
    caption:
      'Compound brass wheels turn in measured harmony, driving rhythmic bellows through the mountain wind.',
    durationMs: 4200,
  },
  {
    index: 2,
    key: 'rising_steam_peaks',
    chapterLabel: 'Scene III of V',
    title: 'Rising Steam Against Alpine Peaks',
    caption:
      'Silver vapor lifts from three steady barometric tubes, boiling softly in the thin high-ridge air.',
    durationMs: 4200,
  },
  {
    index: 3,
    key: 'calibrated_hypsometer',
    chapterLabel: 'Scene IV of V',
    title: 'Calibrated Hypsometer Reading',
    caption:
      'Anchored to certified ice and steam standards, the fine brass column settles on a true boiling equilibrium.',
    durationMs: 4200,
  },
  {
    index: 4,
    key: 'journal_elevation',
    chapterLabel: 'Scene V of V',
    title: 'Elevation Recorded in the Scientific Journal',
    caption:
      'From valley hearth to alpine ridge, pressure and temperature align in ink—the height of the mountain is known.',
    durationMs: 5200,
  },
];

export interface EndingSequenceSnapshot {
  readonly currentSceneIndex: number;
  readonly totalScenes: number;
  readonly currentScene: EndingSceneDefinition;
  readonly isFirstScene: boolean;
  readonly isLastScene: boolean;
  readonly completed: boolean;
  readonly closingQuote: string;
}

export class EndingSequenceController {
  private currentIndex = 0;
  private completed = false;

  public getSnapshot(): EndingSequenceSnapshot {
    const safeIndex = Math.max(0, Math.min(this.currentIndex, ENDING_SCENES.length - 1));
    return {
      currentSceneIndex: safeIndex,
      totalScenes: ENDING_SCENES.length,
      currentScene: ENDING_SCENES[safeIndex],
      isFirstScene: safeIndex === 0,
      isLastScene: safeIndex === ENDING_SCENES.length - 1,
      completed: this.completed,
      closingQuote: ENDING_CLOSING_QUOTE,
    };
  }

  public nextScene(): EndingSequenceSnapshot {
    if (this.currentIndex < ENDING_SCENES.length - 1) {
      this.currentIndex += 1;
    } else {
      this.completed = true;
    }
    return this.getSnapshot();
  }

  public prevScene(): EndingSequenceSnapshot {
    if (this.currentIndex > 0) {
      this.currentIndex -= 1;
    }
    return this.getSnapshot();
  }

  public goToScene(index: number): EndingSequenceSnapshot {
    this.currentIndex = Math.max(0, Math.min(Math.floor(index), ENDING_SCENES.length - 1));
    return this.getSnapshot();
  }

  public skipToFinish(): EndingSequenceSnapshot {
    this.currentIndex = ENDING_SCENES.length - 1;
    this.completed = true;
    return this.getSnapshot();
  }

  public reset(): EndingSequenceSnapshot {
    this.currentIndex = 0;
    this.completed = false;
    return this.getSnapshot();
  }
}
