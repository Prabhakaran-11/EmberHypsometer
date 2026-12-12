import { clamp } from '../utils/math';
import {
  LevelBestResult,
  LevelCompletionResult,
  OverallMasteryTitle,
} from './LevelResult';
import { evaluateOverallMastery } from './MasteryTitleRegistry';

export interface OverallPerformanceSummary {
  readonly combinedScore: number | null;
  readonly maxCombinedScore: 200;
  readonly overallPercentage: number | null;
  readonly totalStarsEarned: number;
  readonly maxTotalStars: 6;
  readonly totalCompletedObjectives: number;
  readonly maxTotalObjectives: 110;
  readonly totalActiveDurationSeconds: number | null;
  readonly combinedCharcoalConsumed: number | null;
  readonly combinedWaterConsumedMl: number | null;
  readonly masteryTitle: OverallMasteryTitle | null;
  readonly masterySummary: string | null;
}

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

function resolveFinite(
  primary: number | null | undefined,
  fallback: number | null | undefined,
): number | null {
  if (typeof primary === 'number' && Number.isFinite(primary)) {
    return primary;
  }
  if (typeof fallback === 'number' && Number.isFinite(fallback)) {
    return fallback;
  }
  return null;
}

export class OverallPerformanceAnalyzer {
  public analyze(params: {
    gameCompleted: boolean;
    level1Best: LevelBestResult | null;
    level2Best: LevelBestResult | null;
    latestLevel1Result: LevelCompletionResult | null;
    latestLevel2Result: LevelCompletionResult | null;
  }): OverallPerformanceSummary {
    const l1Stars = params.level1Best?.completed ? params.level1Best.bestStars : 0;
    const l2Stars = params.level2Best?.completed ? params.level2Best.bestStars : 0;
    const totalStarsEarned = clamp(l1Stars + l2Stars, 0, 6);

    const l1Objectives = params.level1Best?.completed
      ? (params.level1Best.bestCompletedObjectives ?? 50)
      : 0;
    const l2Objectives = params.level2Best?.completed
      ? (params.level2Best.bestCompletedObjectives ?? 60)
      : 0;
    const totalCompletedObjectives = clamp(l1Objectives + l2Objectives, 0, 110);

    if (!params.gameCompleted || !params.level1Best || !params.level2Best) {
      return {
        combinedScore: null,
        maxCombinedScore: 200,
        overallPercentage: null,
        totalStarsEarned,
        maxTotalStars: 6,
        totalCompletedObjectives,
        maxTotalObjectives: 110,
        totalActiveDurationSeconds: null,
        combinedCharcoalConsumed: null,
        combinedWaterConsumedMl: null,
        masteryTitle: null,
        masterySummary: null,
      };
    }

    const l1Score = clamp(Math.round(params.level1Best.bestScore), 0, 100);
    const l2Score = clamp(Math.round(params.level2Best.bestScore), 0, 100);
    const combinedScore = clamp(l1Score + l2Score, 0, 200);
    const overallPercentage = roundTenth((combinedScore / 200) * 100);
    const mastery = evaluateOverallMastery(overallPercentage);

    // Combine resource & time totals ONLY when BOTH levels have authentic numeric values
    const l1Time = resolveFinite(
      params.level1Best.bestActiveDurationSeconds,
      params.latestLevel1Result?.metrics.activeDurationSeconds,
    );
    const l2Time = resolveFinite(
      params.level2Best.bestActiveDurationSeconds,
      params.latestLevel2Result?.metrics.activeDurationSeconds,
    );
    const totalActiveDurationSeconds =
      l1Time !== null && l2Time !== null ? roundTenth(l1Time + l2Time) : null;

    const l1Charcoal = resolveFinite(
      params.level1Best.bestCharcoalConsumed,
      params.latestLevel1Result?.metrics.totalCharcoalConsumed,
    );
    const l2Charcoal = resolveFinite(
      params.level2Best.bestCharcoalConsumed,
      params.latestLevel2Result?.metrics.totalCharcoalConsumed,
    );
    const combinedCharcoalConsumed =
      l1Charcoal !== null && l2Charcoal !== null ? roundTenth(l1Charcoal + l2Charcoal) : null;

    const l1Water = resolveFinite(
      params.level1Best.bestWaterConsumedMl,
      params.latestLevel1Result?.metrics.totalWaterConsumedMl,
    );
    const l2Water = resolveFinite(
      params.level2Best.bestWaterConsumedMl,
      params.latestLevel2Result?.metrics.totalWaterConsumedMl,
    );
    const combinedWaterConsumedMl =
      l1Water !== null && l2Water !== null ? Math.round(l1Water + l2Water) : null;

    return {
      combinedScore,
      maxCombinedScore: 200,
      overallPercentage,
      totalStarsEarned,
      maxTotalStars: 6,
      totalCompletedObjectives,
      maxTotalObjectives: 110,
      totalActiveDurationSeconds,
      combinedCharcoalConsumed,
      combinedWaterConsumedMl,
      masteryTitle: mastery.title,
      masterySummary: mastery.summary,
    };
  }
}
