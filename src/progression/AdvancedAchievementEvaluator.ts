import {
  LifetimeStatistics,
  PlaythroughRecord,
  ValidatedExperimentRecord,
} from '../analytics/PlaythroughRecord';
import { getLevelResourceProfile } from '../levels/LevelResourceConfiguration';
import { LEVEL_1_ID, LEVEL_2_ID } from './LevelProgressionManager';
import {
  AchievementId,
  AchievementRecord,
  GameCompletionSnapshot,
} from './LevelResult';

export interface AchievementProgressInfo {
  readonly current: number;
  readonly target: number;
  readonly label: string;
  readonly pct: number;
}

export interface AdvancedAchievementEvaluationContext {
  readonly playthrough?: PlaythroughRecord;
  readonly experiment?: ValidatedExperimentRecord;
  readonly lifetime: LifetimeStatistics;
  readonly history: readonly PlaythroughRecord[];
  readonly experiments: readonly ValidatedExperimentRecord[];
  readonly gameCompletion: GameCompletionSnapshot;
}

export function getLevelInitialCharcoalBudget(levelId: string): number {
  return getLevelResourceProfile(levelId).heat.charcoalStorageCapacity;
}

export function getLevelInitialWaterBudgetMl(levelId: string): number {
  const baro = getLevelResourceProfile(levelId).barometric;
  return baro.initialReservoirMl + baro.initialTubeWaterMl * 3;
}

/**
 * Evaluates Phase 17 achievements (21-30) strictly from authoritative
 * completion records, validated scientific experiments, and non-null metrics.
 * Missing historical statistics (null / migratedPartialStats) are never
 * treated as zero failures or zero resource consumption.
 */
export class AdvancedAchievementEvaluator {
  public evaluateEligibleIds(ctx: AdvancedAchievementEvaluationContext): AchievementId[] {
    const unlocked: AchievementId[] = [];
    const { playthrough, experiment, lifetime, history, experiments, gameCompletion } = ctx;

    // 21. Charcoal Strategist (<= 70% of level initial charcoal budget)
    if (
      playthrough &&
      !playthrough.migratedFromLegacy &&
      playthrough.charcoalConsumed !== null &&
      Number.isFinite(playthrough.charcoalConsumed) &&
      playthrough.initialCharcoalBudget > 0 &&
      playthrough.charcoalConsumed <= playthrough.initialCharcoalBudget * 0.7 + 1e-6
    ) {
      unlocked.push('charcoal-strategist');
    }

    // 22. Water Guardian (valid experiment with <= 30% of level initial water budget)
    const expCheck = experiment && experiment.passed ? experiment : null;
    if (
      expCheck &&
      expCheck.waterConsumedMl !== null &&
      Number.isFinite(expCheck.waterConsumedMl)
    ) {
      const budget = getLevelInitialWaterBudgetMl(expCheck.levelId);
      if (budget > 0 && expCheck.waterConsumedMl <= budget * 0.3 + 1e-6) {
        unlocked.push('water-guardian');
      }
    } else if (
      playthrough &&
      !playthrough.migratedFromLegacy &&
      playthrough.accuracyCategory !== 'recalibration_required' &&
      playthrough.waterConsumedMl !== null &&
      Number.isFinite(playthrough.waterConsumedMl) &&
      playthrough.initialWaterBudgetMl > 0 &&
      playthrough.waterConsumedMl <= playthrough.initialWaterBudgetMl * 0.3 + 1e-6
    ) {
      unlocked.push('water-guardian');
    }

    // 23. Mechanical Perfection (complete Level 2 with 0 recorded gear jams)
    if (
      playthrough &&
      !playthrough.migratedFromLegacy &&
      playthrough.levelId === LEVEL_2_ID &&
      playthrough.mechanicalFailures !== null &&
      Number.isFinite(playthrough.mechanicalFailures) &&
      playthrough.mechanicalFailures === 0
    ) {
      unlocked.push('mechanical-perfection');
    }

    // 24. Thermal Guardian (complete a level with 0 overheating events)
    if (
      playthrough &&
      !playthrough.migratedFromLegacy &&
      playthrough.overheatingEvents !== null &&
      Number.isFinite(playthrough.overheatingEvents) &&
      playthrough.overheatingEvents === 0
    ) {
      unlocked.push('thermal-guardian');
    }

    // 25. Silent Scholar (complete a level with 0 hints used)
    if (
      playthrough &&
      !playthrough.migratedFromLegacy &&
      playthrough.hintsUsed !== null &&
      Number.isFinite(playthrough.hintsUsed) &&
      playthrough.hintsUsed === 0
    ) {
      unlocked.push('silent-scholar');
    }

    // 26. Precision Master (valid elevation estimate <= 25 m error)
    if (
      expCheck &&
      Number.isFinite(expCheck.absoluteErrorM) &&
      expCheck.absoluteErrorM <= 25 + 1e-6
    ) {
      unlocked.push('precision-master');
    } else if (
      playthrough &&
      playthrough.accuracyCategory !== 'recalibration_required' &&
      Number.isFinite(playthrough.elevationErrorM) &&
      playthrough.elevationErrorM <= 25 + 1e-6
    ) {
      unlocked.push('precision-master');
    } else if (
      (gameCompletion.level1Best?.bestElevationErrorM !== null &&
        gameCompletion.level1Best?.bestElevationErrorM !== undefined &&
        gameCompletion.level1Best.bestElevationErrorM <= 25 + 1e-6) ||
      (gameCompletion.level2Best?.bestElevationErrorM !== null &&
        gameCompletion.level2Best?.bestElevationErrorM !== undefined &&
        gameCompletion.level2Best.bestElevationErrorM <= 25 + 1e-6)
    ) {
      unlocked.push('precision-master');
    }

    // 27. Scientific Veteran (5 distinct validated scientific experiments)
    const distinctValidExpCount = Math.max(
      lifetime.totalValidExperiments,
      experiments.filter((e) => e.passed).length,
    );
    if (distinctValidExpCount >= 5) {
      unlocked.push('scientific-veteran');
    }

    // 28. Forge Veteran (5 legitimate level playthroughs)
    const completedRunsCount = Math.max(
      lifetime.totalCompletedPlaythroughs,
      history.length,
    );
    if (completedRunsCount >= 5) {
      unlocked.push('forge-veteran');
    }

    // 29. Double Excellence (Excellent accuracy in both Level 1 and Level 2)
    const hasL1Excellent =
      gameCompletion.level1Best?.bestAccuracyLabel === 'Excellent' ||
      gameCompletion.latestLevel1Result?.accuracyCategory === 'excellent' ||
      history.some((r) => r.levelId === LEVEL_1_ID && r.accuracyCategory === 'excellent') ||
      experiments.some((e) => e.levelId === LEVEL_1_ID && e.passed && e.accuracyCategory === 'excellent');
    const hasL2Excellent =
      gameCompletion.level2Best?.bestAccuracyLabel === 'Excellent' ||
      gameCompletion.latestLevel2Result?.accuracyCategory === 'excellent' ||
      history.some((r) => r.levelId === LEVEL_2_ID && r.accuracyCategory === 'excellent') ||
      experiments.some((e) => e.levelId === LEVEL_2_ID && e.passed && e.accuracyCategory === 'excellent');

    if (
      gameCompletion.level1Best?.completed &&
      gameCompletion.level2Best?.completed &&
      hasL1Excellent &&
      hasL2Excellent
    ) {
      unlocked.push('double-excellence');
    }

    // 30. Legendary Artificer (combined best campaign score >= 190/200)
    const combinedBest = gameCompletion.bestOverallScore ?? gameCompletion.combinedScore ?? 0;
    if (gameCompletion.gameCompleted && combinedBest >= 190) {
      unlocked.push('legendary-artificer');
    }

    return unlocked;
  }

  public getProgressForAchievement(
    record: AchievementRecord,
    ctx: {
      lifetime: LifetimeStatistics;
      history: readonly PlaythroughRecord[];
      experiments: readonly ValidatedExperimentRecord[];
      gameCompletion: GameCompletionSnapshot;
    },
  ): AchievementProgressInfo {
    if (record.unlocked) {
      const target = record.targetCount ?? 1;
      return {
        current: target,
        target,
        label: target > 1 ? `${target}/${target}` : 'Completed',
        pct: 100,
      };
    }

    const { lifetime, history, experiments, gameCompletion } = ctx;
    switch (record.id) {
      case 'grand-master-of-ember': {
        const stars = gameCompletion.totalStarsEarned;
        return {
          current: stars,
          target: 6,
          label: `${stars}/6★`,
          pct: Math.min(100, Math.round((stars / 6) * 100)),
        };
      }
      case 'scientific-veteran': {
        const count = Math.min(5, Math.max(lifetime.totalValidExperiments, experiments.filter((e) => e.passed).length));
        return {
          current: count,
          target: 5,
          label: `${count}/5 experiments`,
          pct: Math.round((count / 5) * 100),
        };
      }
      case 'forge-veteran': {
        const count = Math.min(5, Math.max(lifetime.totalCompletedPlaythroughs, history.length));
        return {
          current: count,
          target: 5,
          label: `${count}/5 playthroughs`,
          pct: Math.round((count / 5) * 100),
        };
      }
      case 'double-excellence': {
        const l1 =
          gameCompletion.level1Best?.bestAccuracyLabel === 'Excellent' ||
          history.some((r) => r.levelId === LEVEL_1_ID && r.accuracyCategory === 'excellent')
            ? 1
            : 0;
        const l2 =
          gameCompletion.level2Best?.bestAccuracyLabel === 'Excellent' ||
          history.some((r) => r.levelId === LEVEL_2_ID && r.accuracyCategory === 'excellent')
            ? 1
            : 0;
        const sum = l1 + l2;
        return {
          current: sum,
          target: 2,
          label: `${sum}/2 levels Excellent`,
          pct: Math.round((sum / 2) * 100),
        };
      }
      case 'legendary-artificer': {
        const score = Math.min(190, gameCompletion.bestOverallScore ?? gameCompletion.combinedScore ?? 0);
        return {
          current: score,
          target: 190,
          label: `${score}/190 pts`,
          pct: Math.round((score / 190) * 100),
        };
      }
      default:
        return {
          current: 0,
          target: 1,
          label: 'Locked',
          pct: 0,
        };
    }
  }
}
