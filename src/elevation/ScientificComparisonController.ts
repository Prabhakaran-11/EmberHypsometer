import { LEVEL_1_ID, LEVEL_2_ID } from '../progression/LevelProgressionManager';
import {
  ComparativeAnalysisSnapshot,
  ComparativeExperimentAnalyzer,
  LevelScientificSummaryRecord,
} from './ComparativeExperimentAnalyzer';
import { ScientificJournalEntry } from './ElevationState';

export interface PersistedComparisonState {
  readonly comparisonReviewed: boolean;
  readonly foothillSummary: LevelScientificSummaryRecord | null;
  readonly highRidgeSummary: LevelScientificSummaryRecord | null;
}

export function journalEntryToScientificSummary(
  entry: ScientificJournalEntry,
  fallbackLevelId: string,
): LevelScientificSummaryRecord | null {
  if (!entry.completed) {
    return null;
  }
  const levelId = entry.levelId || fallbackLevelId;
  const levelName =
    levelId === LEVEL_2_ID ? 'High Ridge Hearth' : 'Foothill Forge';
  const referenceElevationM =
    typeof entry.referenceElevationM === 'number' && Number.isFinite(entry.referenceElevationM)
      ? entry.referenceElevationM
      : entry.estimatedElevationM;
  const absoluteErrorM =
    typeof entry.absoluteErrorM === 'number' && Number.isFinite(entry.absoluteErrorM)
      ? entry.absoluteErrorM
      : Math.abs(entry.estimatedElevationM - referenceElevationM);

  return {
    levelId,
    levelName,
    experimentName: entry.experimentName,
    recordedAt:
      entry.recordedAtIso ?? `t+${Math.round(entry.recordedAtSeconds)}s`,
    meanBoilingTempC: entry.meanBoilingTempC,
    tempUncertaintyC: entry.uncertaintyC,
    calculatedPressureKpa: entry.estimatedPressureKpa,
    estimatedElevationM: entry.estimatedElevationM,
    minElevationM: entry.minElevationM,
    maxElevationM: entry.maxElevationM,
    elevationUncertaintyM: entry.approximateUncertaintyM,
    referenceElevationM,
    absoluteErrorM,
    accuracyCategory: entry.accuracyCategory,
    accuracyLabel: entry.accuracyLabel,
    charcoalConsumed:
      typeof entry.charcoalConsumed === 'number' && Number.isFinite(entry.charcoalConsumed)
        ? entry.charcoalConsumed
        : null,
    waterConsumedMl:
      typeof entry.waterConsumedMl === 'number' && Number.isFinite(entry.waterConsumedMl)
        ? entry.waterConsumedMl
        : null,
  };
}

/**
 * Coordinates cross-level comparative scientific analysis between Foothill Forge (Level 1)
 * and High Ridge Hearth (Level 2), tracking review completion for Objective 49 without
 * fabricating missing Level 1 records.
 */
export class ScientificComparisonController {
  private readonly analyzer: ComparativeExperimentAnalyzer;
  private foothillSummary: LevelScientificSummaryRecord | null = null;
  private highRidgeSummary: LevelScientificSummaryRecord | null = null;
  private comparisonReviewed = false;

  constructor() {
    this.analyzer = new ComparativeExperimentAnalyzer();
  }

  public setFoothillSummary(summary: LevelScientificSummaryRecord | null): void {
    this.foothillSummary = summary;
  }

  public setHighRidgeSummary(summary: LevelScientificSummaryRecord | null): void {
    this.highRidgeSummary = summary;
    if (!summary) {
      this.comparisonReviewed = false;
    }
  }

  public syncFromJournalEntries(
    entries: readonly ScientificJournalEntry[],
    fallbackLevelId: string,
  ): void {
    let latestFoothill: ScientificJournalEntry | null = null;
    let latestHighRidge: ScientificJournalEntry | null = null;

    for (const entry of entries) {
      if (!entry.completed) continue;
      const lvl = entry.levelId || fallbackLevelId;
      if (lvl === LEVEL_1_ID) {
        if (!latestFoothill || entry.entryNumber >= latestFoothill.entryNumber) {
          latestFoothill = entry;
        }
      } else if (lvl === LEVEL_2_ID) {
        if (!latestHighRidge || entry.entryNumber >= latestHighRidge.entryNumber) {
          latestHighRidge = entry;
        }
      }
    }

    if (latestFoothill) {
      this.foothillSummary = journalEntryToScientificSummary(latestFoothill, LEVEL_1_ID);
    }
    if (latestHighRidge) {
      this.highRidgeSummary = journalEntryToScientificSummary(latestHighRidge, LEVEL_2_ID);
    }
  }

  public isComparisonReviewed(): boolean {
    return this.comparisonReviewed;
  }

  public markComparisonReviewed(): { ok: boolean; reason: string | null } {
    if (!this.highRidgeSummary) {
      return {
        ok: false,
        reason:
          'Submit a valid High Ridge Hearth elevation survey before reviewing comparative scientific analysis.',
      };
    }
    this.comparisonReviewed = true;
    return { ok: true, reason: null };
  }

  public invalidateHighRidgeComparison(): void {
    this.comparisonReviewed = false;
  }

  public getSnapshot(): ComparativeAnalysisSnapshot {
    return this.analyzer.analyze({
      foothill: this.foothillSummary,
      highRidge: this.highRidgeSummary,
      comparisonReviewed: this.comparisonReviewed,
    });
  }

  public serialize(): PersistedComparisonState {
    return {
      comparisonReviewed: this.comparisonReviewed,
      foothillSummary: this.foothillSummary,
      highRidgeSummary: this.highRidgeSummary,
    };
  }

  public restore(state?: PersistedComparisonState): void {
    if (!state) {
      this.comparisonReviewed = false;
      this.foothillSummary = null;
      this.highRidgeSummary = null;
      return;
    }
    this.foothillSummary = state.foothillSummary ?? null;
    this.highRidgeSummary = state.highRidgeSummary ?? null;
    this.comparisonReviewed =
      Boolean(state.comparisonReviewed) && this.highRidgeSummary !== null;
  }

  public resetHighRidgeOnly(): void {
    this.highRidgeSummary = null;
    this.comparisonReviewed = false;
  }

  public resetAll(): void {
    this.foothillSummary = null;
    this.highRidgeSummary = null;
    this.comparisonReviewed = false;
  }
}
