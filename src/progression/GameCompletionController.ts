import {
  GameCompletionSnapshot,
  LevelBestResult,
  LevelCompletionResult,
  OverallMasteryTitle,
} from './LevelResult';
import { GameCompletionValidator } from './GameCompletionValidator';
import { evaluateOverallMastery } from './MasteryTitleRegistry';
import { OverallPerformanceAnalyzer } from './OverallPerformanceAnalyzer';

export interface PersistedGameCompletionState {
  readonly gameCompleted: boolean;
  readonly firstCompletedAt: string | null;
  readonly endingWatched: boolean;
  readonly endingViewCount: number;
  readonly bestOverallScore: number | null;
  readonly bestOverallPercentage: number | null;
  readonly bestMasteryTitle: OverallMasteryTitle | null;
}

export interface GameCompletionEvaluationOutcome {
  readonly gameCompleted: boolean;
  readonly newlyCompleted: boolean;
  readonly shouldAutoPlayEnding: boolean;
  readonly snapshot: GameCompletionSnapshot;
}

export class GameCompletionController {
  public readonly validator: GameCompletionValidator;
  public readonly analyzer: OverallPerformanceAnalyzer;

  private gameCompleted = false;
  private firstCompletedAt: string | null = null;
  private endingWatched = false;
  private endingViewCount = 0;
  private bestOverallScore: number | null = null;
  private bestOverallPercentage: number | null = null;
  private bestMasteryTitle: OverallMasteryTitle | null = null;

  constructor() {
    this.validator = new GameCompletionValidator();
    this.analyzer = new OverallPerformanceAnalyzer();
  }

  public isGameCompleted(): boolean {
    return this.gameCompleted;
  }

  public hasWatchedEnding(): boolean {
    return this.endingWatched;
  }

  public markEndingWatched(): void {
    this.endingWatched = true;
    this.endingViewCount += 1;
  }

  public evaluateAndRecord(params: {
    completedLevelIds: ReadonlySet<string>;
    level1Best: LevelBestResult | null;
    level2Best: LevelBestResult | null;
    latestLevel1Result: LevelCompletionResult | null;
    latestLevel2Result: LevelCompletionResult | null;
    completedAt?: string;
  }): GameCompletionEvaluationOutcome {
    const validation = this.validator.validate({
      completedLevelIds: params.completedLevelIds,
      level1Best: params.level1Best,
      level2Best: params.level2Best,
      latestLevel1Result: params.latestLevel1Result,
      latestLevel2Result: params.latestLevel2Result,
    });

    let newlyCompleted = false;
    if (validation.valid) {
      if (!this.gameCompleted) {
        this.gameCompleted = true;
        this.firstCompletedAt = params.completedAt ?? new Date().toISOString();
        newlyCompleted = true;
      }
      const summary = this.analyzer.analyze({
        gameCompleted: true,
        level1Best: params.level1Best,
        level2Best: params.level2Best,
        latestLevel1Result: params.latestLevel1Result,
        latestLevel2Result: params.latestLevel2Result,
      });
      if (summary.combinedScore !== null && summary.overallPercentage !== null) {
        if (this.bestOverallScore === null || summary.combinedScore >= this.bestOverallScore) {
          this.bestOverallScore = summary.combinedScore;
          this.bestOverallPercentage = summary.overallPercentage;
          this.bestMasteryTitle = evaluateOverallMastery(summary.overallPercentage).title;
        }
      }
    }

    const snapshot = this.getSnapshot(params);
    return {
      gameCompleted: this.gameCompleted,
      newlyCompleted,
      shouldAutoPlayEnding: this.gameCompleted && !this.endingWatched,
      snapshot,
    };
  }

  public getSnapshot(params: {
    completedLevelIds: ReadonlySet<string>;
    level1Best: LevelBestResult | null;
    level2Best: LevelBestResult | null;
    latestLevel1Result: LevelCompletionResult | null;
    latestLevel2Result: LevelCompletionResult | null;
  }): GameCompletionSnapshot {
    const validation = this.validator.validate({
      completedLevelIds: params.completedLevelIds,
      level1Best: params.level1Best,
      level2Best: params.level2Best,
      latestLevel1Result: params.latestLevel1Result,
      latestLevel2Result: params.latestLevel2Result,
    });
    const verifiedComplete = this.gameCompleted && validation.valid;
    const summary = this.analyzer.analyze({
      gameCompleted: verifiedComplete,
      level1Best: params.level1Best,
      level2Best: params.level2Best,
      latestLevel1Result: params.latestLevel1Result,
      latestLevel2Result: params.latestLevel2Result,
    });

    return {
      gameCompleted: verifiedComplete,
      firstCompletedAt: verifiedComplete ? this.firstCompletedAt : null,
      endingWatched: verifiedComplete ? this.endingWatched : false,
      endingViewCount: verifiedComplete ? this.endingViewCount : 0,
      combinedScore: summary.combinedScore,
      maxCombinedScore: 200,
      overallPercentage: summary.overallPercentage,
      totalStarsEarned: summary.totalStarsEarned,
      maxTotalStars: 6,
      totalCompletedObjectives: summary.totalCompletedObjectives,
      maxTotalObjectives: 110,
      totalActiveDurationSeconds: summary.totalActiveDurationSeconds,
      combinedCharcoalConsumed: summary.combinedCharcoalConsumed,
      combinedWaterConsumedMl: summary.combinedWaterConsumedMl,
      masteryTitle: summary.masteryTitle,
      masterySummary: summary.masterySummary,
      bestOverallScore: verifiedComplete
        ? Math.max(this.bestOverallScore ?? 0, summary.combinedScore ?? 0)
        : null,
      bestOverallPercentage: verifiedComplete
        ? Math.max(this.bestOverallPercentage ?? 0, summary.overallPercentage ?? 0)
        : null,
      bestMasteryTitle: verifiedComplete
        ? (this.bestMasteryTitle ?? summary.masteryTitle)
        : null,
      level1Best: params.level1Best,
      level2Best: params.level2Best,
      latestLevel1Result: params.latestLevel1Result,
      latestLevel2Result: params.latestLevel2Result,
    };
  }

  public resetAll(): void {
    this.gameCompleted = false;
    this.firstCompletedAt = null;
    this.endingWatched = false;
    this.endingViewCount = 0;
    this.bestOverallScore = null;
    this.bestOverallPercentage = null;
    this.bestMasteryTitle = null;
  }

  public serialize(): PersistedGameCompletionState {
    return {
      gameCompleted: this.gameCompleted,
      firstCompletedAt: this.firstCompletedAt,
      endingWatched: this.endingWatched,
      endingViewCount: this.endingViewCount,
      bestOverallScore: this.bestOverallScore,
      bestOverallPercentage: this.bestOverallPercentage,
      bestMasteryTitle: this.bestMasteryTitle,
    };
  }

  /**
   * Restores saved completion state while strictly re-validating against
   * authoritative Level 1 and Level 2 completion records and recalculating
   * derived overall score and mastery title.
   */
  public restore(params: {
    saved?: PersistedGameCompletionState;
    completedLevelIds: ReadonlySet<string>;
    level1Best: LevelBestResult | null;
    level2Best: LevelBestResult | null;
    latestLevel1Result: LevelCompletionResult | null;
    latestLevel2Result: LevelCompletionResult | null;
  }): void {
    this.resetAll();

    const validation = this.validator.validate({
      completedLevelIds: params.completedLevelIds,
      level1Best: params.level1Best,
      level2Best: params.level2Best,
      latestLevel1Result: params.latestLevel1Result,
      latestLevel2Result: params.latestLevel2Result,
    });

    if (!validation.valid) {
      // Reject tampered or inconsistent gameCompleted flags when underlying records are absent
      return;
    }

    const summary = this.analyzer.analyze({
      gameCompleted: true,
      level1Best: params.level1Best,
      level2Best: params.level2Best,
      latestLevel1Result: params.latestLevel1Result,
      latestLevel2Result: params.latestLevel2Result,
    });

    this.gameCompleted = true;
    this.firstCompletedAt =
      params.saved?.firstCompletedAt ??
      params.level2Best?.lastCompletedAt ??
      params.latestLevel2Result?.completedAt ??
      new Date().toISOString();
    this.endingWatched = Boolean(params.saved?.endingWatched);
    this.endingViewCount = Math.max(
      this.endingWatched ? 1 : 0,
      Math.floor(params.saved?.endingViewCount ?? 0),
    );
    this.bestOverallScore = summary.combinedScore;
    this.bestOverallPercentage = summary.overallPercentage;
    this.bestMasteryTitle = summary.masteryTitle;
  }
}
