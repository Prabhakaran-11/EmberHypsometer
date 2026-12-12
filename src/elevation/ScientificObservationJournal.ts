import { isValidTubeId } from '../barometric/BarometricConfiguration';
import {
  DEFAULT_ELEVATION_CONFIG,
  ElevationConfig,
} from './ElevationConfiguration';
import {
  ElevationAccuracyCategory,
  getElevationAccuracyLabel,
  ScientificJournalEntry,
} from './ElevationState';

const VALID_CATEGORIES = new Set<ElevationAccuracyCategory>([
  'excellent',
  'good',
  'acceptable',
  'recalibration_required',
]);

/**
 * Bounded observation ledger storing completed elevation experiments for review
 * and comparison across calibration runs.
 */
export class ScientificObservationJournal {
  private readonly config: ElevationConfig;
  private entries: ScientificJournalEntry[] = [];
  private nextEntryNumber = 1;

  constructor(config: ElevationConfig = DEFAULT_ELEVATION_CONFIG) {
    this.config = config;
  }

  public addEntry(
    entry: Omit<ScientificJournalEntry, 'id' | 'entryNumber'>,
  ): ScientificJournalEntry {
    const entryNumber = this.nextEntryNumber;
    this.nextEntryNumber += 1;
    const levelPrefix = entry.levelId ? `${entry.levelId}-` : '';

    const record: ScientificJournalEntry = {
      ...entry,
      id: `${levelPrefix}obs-${entryNumber}`,
      experimentId: entry.experimentId ?? `${levelPrefix}exp-${entryNumber}`,
      entryNumber,
      tubeReadings: entry.tubeReadings.map((r) => ({ ...r })),
    };

    this.entries = [record, ...this.entries].slice(0, this.config.maxJournalEntries);
    return record;
  }

  public getEntries(): readonly ScientificJournalEntry[] {
    return this.entries.map((entry) => ({
      ...entry,
      tubeReadings: entry.tubeReadings.map((r) => ({ ...r })),
    }));
  }

  public getLatestEntry(): ScientificJournalEntry | null {
    return this.entries.length > 0 ? this.entries[0] : null;
  }

  public getCount(): number {
    return this.entries.length;
  }

  public restore(
    savedEntries: readonly ScientificJournalEntry[],
    options?: { rejectInvalidEntries?: boolean; fallbackLevelId?: string },
  ): void {
    const sanitized: ScientificJournalEntry[] = [];
    let maxNum = 0;

    for (const raw of savedEntries) {
      if (!raw || typeof raw !== 'object') continue;
      if (
        !Number.isFinite(raw.meanBoilingTempC) ||
        !Number.isFinite(raw.estimatedPressureKpa) ||
        !Number.isFinite(raw.estimatedPressureMmHg) ||
        !Number.isFinite(raw.estimatedElevationM) ||
        !Number.isFinite(raw.minElevationM) ||
        !Number.isFinite(raw.maxElevationM) ||
        !Number.isFinite(raw.approximateUncertaintyM)
      ) {
        continue;
      }

      const category: ElevationAccuracyCategory = VALID_CATEGORIES.has(
        raw.accuracyCategory,
      )
        ? raw.accuracyCategory
        : 'recalibration_required';

      const completed = Boolean(raw.completed) && category !== 'recalibration_required';
      if (options?.rejectInvalidEntries && !completed) {
        continue;
      }

      const entryNumber =
        Number.isFinite(raw.entryNumber) && raw.entryNumber > 0
          ? Math.round(raw.entryNumber)
          : sanitized.length + 1;
      maxNum = Math.max(maxNum, entryNumber);

      const readings = Array.isArray(raw.tubeReadings)
        ? raw.tubeReadings
            .filter(
              (r) =>
                r &&
                isValidTubeId(r.tubeId) &&
                Number.isFinite(r.correctedTempC),
            )
            .slice(0, 3)
            .map((r) => ({
              tubeId: r.tubeId,
              shortLabel: typeof r.shortLabel === 'string' ? r.shortLabel : r.tubeId.toUpperCase(),
              tubeName: typeof r.tubeName === 'string' ? r.tubeName : r.tubeId,
              correctedTempC: r.correctedTempC,
            }))
        : [];

      const minElev = Math.min(raw.minElevationM, raw.maxElevationM);
      const maxElev = Math.max(raw.minElevationM, raw.maxElevationM);
      const levelId =
        typeof raw.levelId === 'string' && raw.levelId.length > 0
          ? raw.levelId
          : options?.fallbackLevelId;

      sanitized.push({
        id: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : `obs-${entryNumber}`,
        entryNumber,
        levelId,
        experimentId:
          typeof raw.experimentId === 'string' && raw.experimentId.length > 0
            ? raw.experimentId
            : `${levelId ? `${levelId}-` : ''}exp-${entryNumber}`,
        experimentName:
          typeof raw.experimentName === 'string' && raw.experimentName.trim().length > 0
            ? raw.experimentName.trim().slice(0, 64)
            : this.config.defaultExperimentName,
        tubeReadings: readings,
        calibrationStatusLabel:
          typeof raw.calibrationStatusLabel === 'string'
            ? raw.calibrationStatusLabel
            : 'Two-Point Verified',
        meanBoilingTempC: raw.meanBoilingTempC,
        stdDevC: Number.isFinite(raw.stdDevC) ? Math.max(0, raw.stdDevC) : 0,
        uncertaintyC: Number.isFinite(raw.uncertaintyC)
          ? Math.max(0, raw.uncertaintyC)
          : 0.1,
        estimatedPressureKpa: raw.estimatedPressureKpa,
        estimatedPressureMmHg: raw.estimatedPressureMmHg,
        estimatedElevationM: raw.estimatedElevationM,
        minElevationM: minElev,
        maxElevationM: maxElev,
        approximateUncertaintyM: Math.max(0, raw.approximateUncertaintyM),
        referenceElevationM:
          typeof raw.referenceElevationM === 'number' && Number.isFinite(raw.referenceElevationM)
            ? raw.referenceElevationM
            : undefined,
        absoluteErrorM:
          typeof raw.absoluteErrorM === 'number' && Number.isFinite(raw.absoluteErrorM)
            ? Math.max(0, raw.absoluteErrorM)
            : undefined,
        accuracyCategory: category,
        accuracyLabel: getElevationAccuracyLabel(category),
        charcoalConsumed:
          typeof raw.charcoalConsumed === 'number' && Number.isFinite(raw.charcoalConsumed)
            ? Math.max(0, raw.charcoalConsumed)
            : raw.charcoalConsumed === null
              ? null
              : undefined,
        waterConsumedMl:
          typeof raw.waterConsumedMl === 'number' && Number.isFinite(raw.waterConsumedMl)
            ? Math.max(0, raw.waterConsumedMl)
            : raw.waterConsumedMl === null
              ? null
              : undefined,
        completed,
        recordedAtSeconds: Number.isFinite(raw.recordedAtSeconds)
          ? Math.max(0, raw.recordedAtSeconds)
          : 0,
        recordedAtIso:
          typeof raw.recordedAtIso === 'string' && raw.recordedAtIso.length > 0
            ? raw.recordedAtIso
            : undefined,
      });

      if (sanitized.length >= this.config.maxJournalEntries) {
        break;
      }
    }

    this.entries = sanitized;
    this.nextEntryNumber = Math.max(1, maxNum + 1);
  }

  public reset(): void {
    this.entries = [];
    this.nextEntryNumber = 1;
  }
}
