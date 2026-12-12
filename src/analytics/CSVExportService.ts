import { AchievementRecord } from '../progression/LevelResult';
import {
  PersonalRecordsState,
  PlaythroughRecord,
  ValidatedExperimentRecord,
} from './PlaythroughRecord';

const FORMULA_INJECTION_PREFIX = /^[=+\-@\t\r]/;

/**
 * Escapes any CSV cell value and neutralizes spreadsheet formula injection
 * (`=`, `+`, `-`, `@`, `\t`, `\r`) on non-numeric text values.
 */
export function formatSafeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) {
    return '""';
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return '""';
    }
    return String(value);
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false';
  }

  let text = String(value);
  // Protect spreadsheets against formula injection even after leading spaces
  const trimmedStart = text.trimStart();
  if (FORMULA_INJECTION_PREFIX.test(text) || FORMULA_INJECTION_PREFIX.test(trimmedStart)) {
    text = `'${text}`;
  }
  const escaped = text.replace(/"/g, '""');
  return `"${escaped}"`;
}

function buildCsvDocument(headers: readonly string[], rows: readonly (readonly (string | number | boolean | null | undefined)[])[]): string {
  const headerLine = headers.map((h) => formatSafeCsvCell(h)).join(',');
  const dataLines = rows.map((row) => row.map((cell) => formatSafeCsvCell(cell)).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}

function triggerBrowserCsvDownload(filename: string, csvContent: string): boolean {
  if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return false;
  }
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

function todaySlug(): string {
  return new Date().toISOString().slice(0, 10);
}

export class CSVExportService {
  public buildGameplayHistoryCsv(
    playerName: string,
    records: readonly PlaythroughRecord[],
  ): string {
    const headers = [
      'Player Name',
      'Playthrough ID',
      'Level ID',
      'Level Name',
      'Challenge',
      'Completed At (ISO)',
      'Active Duration (s)',
      'Score (pts)',
      'Star Rating',
      'Rank Title',
      'Accuracy Classification',
      'Estimated Elevation (m)',
      'Reference Elevation (m)',
      'Absolute Error (m)',
      'Charcoal Consumed (units)',
      'Water Consumed (mL)',
      'Mechanical Failures (count)',
      'Overheating Events (count)',
      'Hints Used (count)',
      'Achievements Unlocked During Run',
    ];
    const rows = records.map((r) => [
      playerName,
      r.playthroughId,
      r.levelId,
      r.levelName,
      r.challengeName,
      r.completedAt,
      r.activeDurationSeconds,
      r.score,
      r.stars,
      r.rankTitle,
      r.accuracyLabel,
      r.estimatedElevationM,
      r.referenceElevationM,
      r.elevationErrorM,
      r.charcoalConsumed,
      r.waterConsumedMl,
      r.mechanicalFailures,
      r.overheatingEvents,
      r.hintsUsed,
      r.achievementsUnlockedDuringRun.join(' | '),
    ]);
    return buildCsvDocument(headers, rows);
  }

  public buildScientificExperimentsCsv(
    playerName: string,
    experiments: readonly ValidatedExperimentRecord[],
  ): string {
    const headers = [
      'Player Name',
      'Experiment ID',
      'Experiment Name',
      'Level Name',
      'Recorded At (ISO)',
      'Tube A (°C)',
      'Tube B (°C)',
      'Tube C (°C)',
      'Mean Boiling Temp (°C)',
      'Min Temp (°C)',
      'Max Temp (°C)',
      'Temp Range (°C)',
      'Std Dev (°C)',
      'Temp Uncertainty (±°C)',
      'Calculated Pressure (kPa)',
      'Estimated Elevation (m)',
      'Reference Elevation (m)',
      'Absolute Error (m)',
      'Accuracy Classification',
      'Elevation Uncertainty Low (m)',
      'Elevation Uncertainty High (m)',
    ];
    const rows = experiments.map((e) => {
      const tubeMap = new Map(e.tubeReadings.map((t) => [t.tubeId, t.correctedTempC]));
      return [
        playerName,
        e.experimentId,
        e.experimentName,
        e.levelName,
        e.recordedAtIso,
        tubeMap.get('tube-left') ?? null,
        tubeMap.get('tube-center') ?? null,
        tubeMap.get('tube-right') ?? null,
        e.meanBoilingTempC,
        e.minTempC,
        e.maxTempC,
        e.tempRangeC,
        e.stdDevC,
        e.uncertaintyC,
        e.calculatedPressureKpa,
        e.estimatedElevationM,
        e.referenceElevationM,
        e.absoluteErrorM,
        e.accuracyLabel,
        e.minElevationM,
        e.maxElevationM,
      ];
    });
    return buildCsvDocument(headers, rows);
  }

  public buildAchievementsCsv(
    playerName: string,
    achievements: readonly AchievementRecord[],
  ): string {
    const headers = [
      'Player Name',
      'Achievement ID',
      'Title',
      'Category',
      'Rarity',
      'Status',
      'Description',
      'Unlock Requirement',
      'Unlocked At (ISO)',
      'Unlocked At Active Time (s)',
    ];
    const rows = achievements.map((a) => [
      playerName,
      a.id,
      a.title,
      a.category,
      a.rarity,
      a.unlocked ? 'Unlocked' : 'Locked',
      a.description,
      a.requirement,
      a.unlockedAtIso ?? '',
      a.unlockedAtSeconds,
    ]);
    return buildCsvDocument(headers, rows);
  }

  public buildPersonalRecordsCsv(
    playerName: string,
    records: PersonalRecordsState,
  ): string {
    const headers = [
      'Player Name',
      'Record Name',
      'Value',
      'Unit',
      'Associated Level',
      'Achieved At (ISO)',
      'Detail',
    ];
    const entries: Array<[string, string | number | null, string, string, string, string]> = [
      [
        'Highest Level 1 Score',
        records.highestLevel1Score?.value ?? null,
        'pts',
        records.highestLevel1Score?.levelName ?? '',
        records.highestLevel1Score?.achievedAt ?? '',
        records.highestLevel1Score?.detail ?? 'Unavailable',
      ],
      [
        'Highest Level 2 Score',
        records.highestLevel2Score?.value ?? null,
        'pts',
        records.highestLevel2Score?.levelName ?? '',
        records.highestLevel2Score?.achievedAt ?? '',
        records.highestLevel2Score?.detail ?? 'Unavailable',
      ],
      [
        'Highest Combined Campaign Score',
        records.highestCombinedCampaignScore?.value ?? null,
        'pts',
        records.highestCombinedCampaignScore?.levelName ?? '',
        records.highestCombinedCampaignScore?.achievedAt ?? '',
        records.highestCombinedCampaignScore?.detail ?? 'Unavailable',
      ],
      [
        'Fastest Level 1 Completion',
        records.fastestLevel1Completion?.value ?? null,
        's',
        records.fastestLevel1Completion?.levelName ?? '',
        records.fastestLevel1Completion?.achievedAt ?? '',
        records.fastestLevel1Completion?.detail ?? 'Unavailable',
      ],
      [
        'Fastest Level 2 Completion',
        records.fastestLevel2Completion?.value ?? null,
        's',
        records.fastestLevel2Completion?.levelName ?? '',
        records.fastestLevel2Completion?.achievedAt ?? '',
        records.fastestLevel2Completion?.detail ?? 'Unavailable',
      ],
      [
        'Lowest Elevation Measurement Error',
        records.lowestElevationError?.value ?? null,
        'm',
        records.lowestElevationError?.levelName ?? '',
        records.lowestElevationError?.achievedAt ?? '',
        records.lowestElevationError?.detail ?? 'Unavailable',
      ],
      [
        'Lowest Level 1 Charcoal Consumption',
        records.lowestLevel1Charcoal?.value ?? null,
        'units',
        records.lowestLevel1Charcoal?.levelName ?? '',
        records.lowestLevel1Charcoal?.achievedAt ?? '',
        records.lowestLevel1Charcoal?.detail ?? 'Unavailable',
      ],
      [
        'Lowest Level 2 Charcoal Consumption',
        records.lowestLevel2Charcoal?.value ?? null,
        'units',
        records.lowestLevel2Charcoal?.levelName ?? '',
        records.lowestLevel2Charcoal?.achievedAt ?? '',
        records.lowestLevel2Charcoal?.detail ?? 'Unavailable',
      ],
      [
        'Lowest Level 1 Water Consumption',
        records.lowestLevel1WaterMl?.value ?? null,
        'mL',
        records.lowestLevel1WaterMl?.levelName ?? '',
        records.lowestLevel1WaterMl?.achievedAt ?? '',
        records.lowestLevel1WaterMl?.detail ?? 'Unavailable',
      ],
      [
        'Lowest Level 2 Water Consumption',
        records.lowestLevel2WaterMl?.value ?? null,
        'mL',
        records.lowestLevel2WaterMl?.levelName ?? '',
        records.lowestLevel2WaterMl?.achievedAt ?? '',
        records.lowestLevel2WaterMl?.detail ?? 'Unavailable',
      ],
      [
        'Best Mechanical Performance (Composite Faults)',
        records.bestMechanicalPerformance?.value ?? null,
        'score',
        records.bestMechanicalPerformance?.levelName ?? '',
        records.bestMechanicalPerformance?.achievedAt ?? '',
        records.bestMechanicalPerformance?.detail ?? 'Unavailable',
      ],
      [
        'Highest Star Rating',
        records.highestStarRating?.value ?? null,
        'stars',
        records.highestStarRating?.levelName ?? '',
        records.highestStarRating?.achievedAt ?? '',
        records.highestStarRating?.detail ?? 'Unavailable',
      ],
      [
        'Highest Mastery Title',
        records.highestMasteryTitle?.value ?? null,
        'title',
        records.highestMasteryTitle?.levelName ?? '',
        records.highestMasteryTitle?.achievedAt ?? '',
        records.highestMasteryTitle?.detail ?? 'Unavailable',
      ],
    ];
    const rows = entries.map(([name, val, unit, lvl, at, detail]) => [
      playerName,
      name,
      val,
      unit,
      lvl,
      at,
      detail,
    ]);
    return buildCsvDocument(headers, rows);
  }

  public downloadGameplayHistory(playerName: string, records: readonly PlaythroughRecord[]): boolean {
    if (records.length === 0) return false;
    return triggerBrowserCsvDownload(
      `ember-hypsometer-gameplay-history-${todaySlug()}.csv`,
      this.buildGameplayHistoryCsv(playerName, records),
    );
  }

  public downloadScientificExperiments(
    playerName: string,
    experiments: readonly ValidatedExperimentRecord[],
  ): boolean {
    if (experiments.length === 0) return false;
    return triggerBrowserCsvDownload(
      `ember-hypsometer-scientific-experiments-${todaySlug()}.csv`,
      this.buildScientificExperimentsCsv(playerName, experiments),
    );
  }

  public downloadAchievements(
    playerName: string,
    achievements: readonly AchievementRecord[],
  ): boolean {
    return triggerBrowserCsvDownload(
      `ember-hypsometer-achievements-${todaySlug()}.csv`,
      this.buildAchievementsCsv(playerName, achievements),
    );
  }

  public downloadPersonalRecords(playerName: string, records: PersonalRecordsState): boolean {
    return triggerBrowserCsvDownload(
      `ember-hypsometer-personal-records-${todaySlug()}.csv`,
      this.buildPersonalRecordsCsv(playerName, records),
    );
  }
}
