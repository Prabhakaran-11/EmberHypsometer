import { LEVEL_1_ID, LEVEL_2_ID } from '../progression/LevelProgressionManager';
import {
  GameCompletionSnapshot,
  OverallMasteryTitle,
} from '../progression/LevelResult';
import {
  PersonalRecordEntry,
  PersonalRecordsState,
  PlaythroughRecord,
} from './PlaythroughRecord';

const MASTERY_RANK_ORDER: Readonly<Record<OverallMasteryTitle, number>> = {
  'Forge Explorer': 1,
  'Mountain Scholar': 2,
  'Distinguished Artificer': 3,
  'Master Hypsometrist': 4,
  'Grand Master of Ember': 5,
};

function createEmptyPersonalRecords(): PersonalRecordsState {
  return {
    highestLevel1Score: null,
    highestLevel2Score: null,
    highestCombinedCampaignScore: null,
    fastestLevel1Completion: null,
    fastestLevel2Completion: null,
    lowestElevationError: null,
    lowestLevel1ElevationError: null,
    lowestLevel2ElevationError: null,
    lowestLevel1Charcoal: null,
    lowestLevel2Charcoal: null,
    lowestCharcoalRatioPct: null,
    lowestLevel1WaterMl: null,
    lowestLevel2WaterMl: null,
    lowestWaterRatioPct: null,
    bestMechanicalPerformance: null,
    highestScientificAccuracy: null,
    highestStarRating: null,
    highestMasteryTitle: null,
  };
}

function isBetterHigher(
  current: PersonalRecordEntry<number> | null,
  candidate: number | null,
): boolean {
  if (candidate === null || !Number.isFinite(candidate)) return false;
  return current === null || candidate > current.value;
}

function isBetterLower(
  current: PersonalRecordEntry<number> | null,
  candidate: number | null,
): boolean {
  if (candidate === null || !Number.isFinite(candidate) || candidate < 0) return false;
  return current === null || candidate < current.value;
}

function formatDurationShort(seconds: number): string {
  const rounded = Math.max(0, Math.round(seconds));
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

/**
 * Tracks personal best records across legitimate completed runs and campaigns.
 * Never lets incomplete or invalid playthroughs replace legitimate records, and
 * compares resource metrics against each level's respective budget.
 */
export class PersonalRecordManager {
  private records: PersonalRecordsState = createEmptyPersonalRecords();

  public getRecords(): PersonalRecordsState {
    return { ...this.records };
  }

  public evaluatePlaythrough(record: PlaythroughRecord): void {
    if (
      !Number.isFinite(record.score) ||
      record.score < 0 ||
      record.score > 100 ||
      record.accuracyCategory === 'recalibration_required'
    ) {
      return;
    }

    const next: { -readonly [K in keyof PersonalRecordsState]: PersonalRecordsState[K] } = {
      ...this.records,
    };

    if (record.levelId === LEVEL_1_ID) {
      if (isBetterHigher(next.highestLevel1Score, record.score)) {
        next.highestLevel1Score = {
          value: record.score,
          levelId: record.levelId,
          levelName: record.levelName,
          achievedAt: record.completedAt,
          detail: `${record.score}/100 · ${record.stars}★ (${record.rankTitle})`,
          playthroughId: record.playthroughId,
        };
      }
      if (
        record.activeDurationSeconds !== null &&
        record.activeDurationSeconds > 0 &&
        isBetterLower(next.fastestLevel1Completion, record.activeDurationSeconds)
      ) {
        next.fastestLevel1Completion = {
          value: Math.round(record.activeDurationSeconds * 10) / 10,
          levelId: record.levelId,
          levelName: record.levelName,
          achievedAt: record.completedAt,
          detail: `${formatDurationShort(record.activeDurationSeconds)} (${record.score}/100)`,
          playthroughId: record.playthroughId,
        };
      }
      if (isBetterLower(next.lowestLevel1ElevationError, record.elevationErrorM)) {
        next.lowestLevel1ElevationError = {
          value: record.elevationErrorM,
          levelId: record.levelId,
          levelName: record.levelName,
          achievedAt: record.completedAt,
          detail: `±${record.elevationErrorM.toFixed(1)} m (${record.accuracyLabel})`,
          playthroughId: record.playthroughId,
        };
      }
      if (isBetterLower(next.lowestLevel1Charcoal, record.charcoalConsumed)) {
        next.lowestLevel1Charcoal = {
          value: record.charcoalConsumed!,
          levelId: record.levelId,
          levelName: record.levelName,
          achievedAt: record.completedAt,
          detail: `${record.charcoalConsumed!.toFixed(1)} / ${record.initialCharcoalBudget} units`,
          playthroughId: record.playthroughId,
        };
      }
      if (isBetterLower(next.lowestLevel1WaterMl, record.waterConsumedMl)) {
        next.lowestLevel1WaterMl = {
          value: record.waterConsumedMl!,
          levelId: record.levelId,
          levelName: record.levelName,
          achievedAt: record.completedAt,
          detail: `${Math.round(record.waterConsumedMl!)} / ${record.initialWaterBudgetMl} mL`,
          playthroughId: record.playthroughId,
        };
      }
    }

    if (record.levelId === LEVEL_2_ID) {
      if (isBetterHigher(next.highestLevel2Score, record.score)) {
        next.highestLevel2Score = {
          value: record.score,
          levelId: record.levelId,
          levelName: record.levelName,
          achievedAt: record.completedAt,
          detail: `${record.score}/100 · ${record.stars}★ (${record.rankTitle})`,
          playthroughId: record.playthroughId,
        };
      }
      if (
        record.activeDurationSeconds !== null &&
        record.activeDurationSeconds > 0 &&
        isBetterLower(next.fastestLevel2Completion, record.activeDurationSeconds)
      ) {
        next.fastestLevel2Completion = {
          value: Math.round(record.activeDurationSeconds * 10) / 10,
          levelId: record.levelId,
          levelName: record.levelName,
          achievedAt: record.completedAt,
          detail: `${formatDurationShort(record.activeDurationSeconds)} (${record.score}/100)`,
          playthroughId: record.playthroughId,
        };
      }
      if (isBetterLower(next.lowestLevel2ElevationError, record.elevationErrorM)) {
        next.lowestLevel2ElevationError = {
          value: record.elevationErrorM,
          levelId: record.levelId,
          levelName: record.levelName,
          achievedAt: record.completedAt,
          detail: `±${record.elevationErrorM.toFixed(1)} m (${record.accuracyLabel})`,
          playthroughId: record.playthroughId,
        };
      }
      if (isBetterLower(next.lowestLevel2Charcoal, record.charcoalConsumed)) {
        next.lowestLevel2Charcoal = {
          value: record.charcoalConsumed!,
          levelId: record.levelId,
          levelName: record.levelName,
          achievedAt: record.completedAt,
          detail: `${record.charcoalConsumed!.toFixed(1)} / ${record.initialCharcoalBudget} units`,
          playthroughId: record.playthroughId,
        };
      }
      if (isBetterLower(next.lowestLevel2WaterMl, record.waterConsumedMl)) {
        next.lowestLevel2WaterMl = {
          value: record.waterConsumedMl!,
          levelId: record.levelId,
          levelName: record.levelName,
          achievedAt: record.completedAt,
          detail: `${Math.round(record.waterConsumedMl!)} / ${record.initialWaterBudgetMl} mL`,
          playthroughId: record.playthroughId,
        };
      }
    }

    if (isBetterLower(next.lowestElevationError, record.elevationErrorM)) {
      next.lowestElevationError = {
        value: record.elevationErrorM,
        levelId: record.levelId,
        levelName: record.levelName,
        achievedAt: record.completedAt,
        detail: `±${record.elevationErrorM.toFixed(1)} m (${record.accuracyLabel})`,
        playthroughId: record.playthroughId,
      };
      next.highestScientificAccuracy = {
        value: record.elevationErrorM,
        levelId: record.levelId,
        levelName: record.levelName,
        achievedAt: record.completedAt,
        detail: `${record.accuracyLabel} (±${record.elevationErrorM.toFixed(1)} m)`,
        playthroughId: record.playthroughId,
      };
    }

    if (record.charcoalConsumed !== null && record.initialCharcoalBudget > 0) {
      const ratioPct =
        Math.round((record.charcoalConsumed / record.initialCharcoalBudget) * 1000) / 10;
      if (isBetterLower(next.lowestCharcoalRatioPct, ratioPct)) {
        next.lowestCharcoalRatioPct = {
          value: ratioPct,
          levelId: record.levelId,
          levelName: record.levelName,
          achievedAt: record.completedAt,
          detail: `${ratioPct.toFixed(1)}% of budget (${record.charcoalConsumed.toFixed(1)}/${record.initialCharcoalBudget} u)`,
          playthroughId: record.playthroughId,
        };
      }
    }

    if (record.waterConsumedMl !== null && record.initialWaterBudgetMl > 0) {
      const ratioPct =
        Math.round((record.waterConsumedMl / record.initialWaterBudgetMl) * 1000) / 10;
      if (isBetterLower(next.lowestWaterRatioPct, ratioPct)) {
        next.lowestWaterRatioPct = {
          value: ratioPct,
          levelId: record.levelId,
          levelName: record.levelName,
          achievedAt: record.completedAt,
          detail: `${ratioPct.toFixed(1)}% of budget (${Math.round(record.waterConsumedMl)}/${record.initialWaterBudgetMl} mL)`,
          playthroughId: record.playthroughId,
        };
      }
    }

    if (record.mechanicalFailures !== null) {
      const stressPenalty = record.equipmentStressEvents ?? 0;
      const compositeFaults = record.mechanicalFailures * 100 + stressPenalty;
      if (isBetterLower(next.bestMechanicalPerformance, compositeFaults)) {
        next.bestMechanicalPerformance = {
          value: compositeFaults,
          levelId: record.levelId,
          levelName: record.levelName,
          achievedAt: record.completedAt,
          detail: `${record.mechanicalFailures} jams · ${stressPenalty} stress events`,
          playthroughId: record.playthroughId,
        };
      }
    }

    if (isBetterHigher(next.highestStarRating, record.stars)) {
      next.highestStarRating = {
        value: record.stars,
        levelId: record.levelId,
        levelName: record.levelName,
        achievedAt: record.completedAt,
        detail: `${record.stars}★ — ${record.rankTitle}`,
        playthroughId: record.playthroughId,
      };
    }

    this.records = next;
  }

  public evaluateGameCompletion(snapshot: GameCompletionSnapshot): void {
    if (!snapshot.gameCompleted) {
      return;
    }

    const next: { -readonly [K in keyof PersonalRecordsState]: PersonalRecordsState[K] } = {
      ...this.records,
    };

    const achievedAt =
      snapshot.level2Best?.lastCompletedAt ??
      snapshot.firstCompletedAt ??
      new Date().toISOString();

    if (
      snapshot.bestOverallScore !== null &&
      isBetterHigher(next.highestCombinedCampaignScore, snapshot.bestOverallScore)
    ) {
      next.highestCombinedCampaignScore = {
        value: snapshot.bestOverallScore,
        levelId: 'campaign',
        levelName: 'Full Campaign (Levels 1–2)',
        achievedAt,
        detail: `${snapshot.bestOverallScore}/200 (${snapshot.totalStarsEarned}/${snapshot.maxTotalStars}★)`,
      };
    }

    if (snapshot.totalStarsEarned > (next.highestStarRating?.value ?? 0)) {
      next.highestStarRating = {
        value: snapshot.totalStarsEarned,
        levelId: 'campaign',
        levelName: 'Full Campaign (Levels 1–2)',
        achievedAt,
        detail: `${snapshot.totalStarsEarned}/${snapshot.maxTotalStars}★ Combined`,
      };
    }

    const mastery = snapshot.bestMasteryTitle ?? snapshot.masteryTitle;
    if (mastery) {
      const prevRank = next.highestMasteryTitle
        ? (MASTERY_RANK_ORDER[next.highestMasteryTitle.value] ?? 0)
        : 0;
      const newRank = MASTERY_RANK_ORDER[mastery] ?? 0;
      if (newRank > prevRank) {
        next.highestMasteryTitle = {
          value: mastery,
          levelId: 'campaign',
          levelName: 'Full Campaign (Levels 1–2)',
          achievedAt,
          detail: `${snapshot.bestOverallScore ?? snapshot.combinedScore ?? 0}/200`,
        };
      }
    }

    this.records = next;
  }

  public serialize(): PersonalRecordsState {
    return this.getRecords();
  }

  public restore(saved?: Partial<PersonalRecordsState> | null): void {
    const empty = createEmptyPersonalRecords();
    if (!saved || typeof saved !== 'object') {
      this.records = empty;
      return;
    }
    const cleanNumEntry = (
      entry: PersonalRecordEntry<number> | null | undefined,
    ): PersonalRecordEntry<number> | null => {
      if (
        !entry ||
        typeof entry !== 'object' ||
        typeof entry.value !== 'number' ||
        !Number.isFinite(entry.value) ||
        typeof entry.levelId !== 'string' ||
        typeof entry.levelName !== 'string' ||
        typeof entry.achievedAt !== 'string'
      ) {
        return null;
      }
      return {
        value: entry.value,
        levelId: entry.levelId,
        levelName: entry.levelName,
        achievedAt: entry.achievedAt,
        detail: typeof entry.detail === 'string' ? entry.detail : String(entry.value),
        playthroughId: typeof entry.playthroughId === 'string' ? entry.playthroughId : undefined,
      };
    };

    const rawMastery = saved.highestMasteryTitle;
    const cleanMastery =
      rawMastery &&
      typeof rawMastery === 'object' &&
      typeof rawMastery.value === 'string' &&
      rawMastery.value in MASTERY_RANK_ORDER &&
      typeof rawMastery.achievedAt === 'string'
        ? {
            value: rawMastery.value as OverallMasteryTitle,
            levelId: typeof rawMastery.levelId === 'string' ? rawMastery.levelId : 'campaign',
            levelName:
              typeof rawMastery.levelName === 'string'
                ? rawMastery.levelName
                : 'Full Campaign (Levels 1–2)',
            achievedAt: rawMastery.achievedAt,
            detail: typeof rawMastery.detail === 'string' ? rawMastery.detail : rawMastery.value,
          }
        : null;

    this.records = {
      highestLevel1Score: cleanNumEntry(saved.highestLevel1Score),
      highestLevel2Score: cleanNumEntry(saved.highestLevel2Score),
      highestCombinedCampaignScore: cleanNumEntry(saved.highestCombinedCampaignScore),
      fastestLevel1Completion: cleanNumEntry(saved.fastestLevel1Completion),
      fastestLevel2Completion: cleanNumEntry(saved.fastestLevel2Completion),
      lowestElevationError: cleanNumEntry(saved.lowestElevationError),
      lowestLevel1ElevationError: cleanNumEntry(saved.lowestLevel1ElevationError),
      lowestLevel2ElevationError: cleanNumEntry(saved.lowestLevel2ElevationError),
      lowestLevel1Charcoal: cleanNumEntry(saved.lowestLevel1Charcoal),
      lowestLevel2Charcoal: cleanNumEntry(saved.lowestLevel2Charcoal),
      lowestCharcoalRatioPct: cleanNumEntry(saved.lowestCharcoalRatioPct),
      lowestLevel1WaterMl: cleanNumEntry(saved.lowestLevel1WaterMl),
      lowestLevel2WaterMl: cleanNumEntry(saved.lowestLevel2WaterMl),
      lowestWaterRatioPct: cleanNumEntry(saved.lowestWaterRatioPct),
      bestMechanicalPerformance: cleanNumEntry(saved.bestMechanicalPerformance),
      highestScientificAccuracy: cleanNumEntry(saved.highestScientificAccuracy),
      highestStarRating: cleanNumEntry(saved.highestStarRating),
      highestMasteryTitle: cleanMastery,
    };
  }

  public reset(): void {
    this.records = createEmptyPersonalRecords();
  }
}
