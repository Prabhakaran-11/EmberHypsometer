import {
  ComparativeAnalysisSnapshot,
  LevelScientificSummaryRecord,
} from '../elevation/ComparativeExperimentAnalyzer';
import { ScientificJournalEntry } from '../elevation/ElevationState';
import { PLAYABLE_LEVELS } from '../levels/levelRegistry';
import {
  GameCompletionSnapshot,
  LevelBestResult,
  LevelCompletionResult,
} from './LevelResult';

const LEVEL_1_ID = PLAYABLE_LEVELS[0].id;
const LEVEL_2_ID = PLAYABLE_LEVELS[1].id;

export interface SiteReportRecord {
  readonly levelId: string;
  readonly siteName: string;
  readonly regionSubtitle: string;
  readonly available: boolean;
  readonly completedAt: string | null;
  readonly meanBoilingTempC: number | null;
  readonly tempUncertaintyC: number | null;
  readonly calculatedPressureKpa: number | null;
  readonly estimatedElevationM: number | null;
  readonly referenceElevationM: number | null;
  readonly elevationErrorM: number | null;
  readonly minElevationM: number | null;
  readonly maxElevationM: number | null;
  readonly approximateUncertaintyM: number | null;
  readonly accuracyLabel: string | null;
  readonly calibrationStatusLabel: string | null;
  readonly score: number | null;
  readonly stars: number | null;
  readonly rankTitle: string | null;
  readonly charcoalConsumed: number | null;
  readonly waterConsumedMl: number | null;
  readonly maintenanceApplications: number | null;
  readonly activeDurationSeconds: number | null;
  readonly dataSourceNote: string;
}

export interface ScientificConclusionItem {
  readonly id: string;
  readonly title: string;
  readonly body: string;
}

export interface FinalScientificReportData {
  readonly reportTitle: string;
  readonly generatedAtIso: string;
  readonly foothill: SiteReportRecord;
  readonly highRidge: SiteReportRecord;
  readonly comparativeReady: boolean;
  readonly deltaBoilingTempC: number | null;
  readonly deltaPressureKpa: number | null;
  readonly deltaEstimatedElevationM: number | null;
  readonly deltaReferenceElevationM: number | null;
  readonly boilingDropPerKmC: number | null;
  readonly pressureDropPerKmKpa: number | null;
  readonly scientificConclusions: readonly ScientificConclusionItem[];
  readonly gameCompletion: GameCompletionSnapshot;
}

const SCIENTIFIC_CONCLUSIONS: readonly ScientificConclusionItem[] = [
  {
    id: 'pressure-altitude',
    title: 'Atmospheric Pressure Decreases with Altitude',
    body: 'Ascending from the Foothill Forge into the High Ridge Hearth leaves a smaller column of overlying air, lowering local atmospheric pressure markedly.',
  },
  {
    id: 'boiling-pressure',
    title: 'Boiling Point Drops Under Lower Pressure',
    body: 'Water boils when its saturated vapor pressure equals ambient atmospheric pressure. At reduced mountain pressure, equilibrium is reached well below 100°C.',
  },
  {
    id: 'hypsometry-principle',
    title: 'Hypsometry Measures Elevation via Boiling Temperature',
    body: 'Converting a calibrated boiling-point observation through the Antoine vapor-pressure relation and barometric altitude equation yields site elevation without direct triangulation.',
  },
  {
    id: 'calibration-accuracy',
    title: 'Two-Point Calibration Removes Systematic Error',
    body: 'Verifying certified 0°C and 100°C references corrects zero offset and scale drift—especially critical after cold-start alpine drift—preventing hundreds of meters of altitude bias.',
  },
  {
    id: 'environment-stability',
    title: 'Environmental Control Protects Thermal Equilibrium',
    body: 'Wind shielding, steady bellows airflow, and compound-drive maintenance prevent convective cooling spikes so barometric tubes reach steady boiling with finite fuel and water.',
  },
  {
    id: 'repeat-uncertainty',
    title: 'Repeated Observations Quantify & Reduce Uncertainty',
    body: 'Averaging three independent barometric tubes dampens sensor noise and establishes realistic elevation uncertainty bounds (±m) rather than overstating point precision.',
  },
];

function buildSiteRecord(params: {
  levelId: string;
  siteName: string;
  regionSubtitle: string;
  best: LevelBestResult | null;
  latest: LevelCompletionResult | null;
  summary: LevelScientificSummaryRecord | null;
  journalEntry: ScientificJournalEntry | null;
}): SiteReportRecord {
  const { best, latest, summary, journalEntry } = params;
  const available = Boolean(
    (best && best.completed) || latest || summary || journalEntry,
  );

  if (!available) {
    return {
      levelId: params.levelId,
      siteName: params.siteName,
      regionSubtitle: params.regionSubtitle,
      available: false,
      completedAt: null,
      meanBoilingTempC: null,
      tempUncertaintyC: null,
      calculatedPressureKpa: null,
      estimatedElevationM: null,
      referenceElevationM: null,
      elevationErrorM: null,
      minElevationM: null,
      maxElevationM: null,
      approximateUncertaintyM: null,
      accuracyLabel: null,
      calibrationStatusLabel: null,
      score: null,
      stars: null,
      rankTitle: null,
      charcoalConsumed: null,
      waterConsumedMl: null,
      maintenanceApplications: null,
      activeDurationSeconds: null,
      dataSourceNote: 'No completed experiment recorded for this station yet.',
    };
  }

  const meanBoilingTempC =
    journalEntry?.meanBoilingTempC ??
    summary?.meanBoilingTempC ??
    best?.bestMeanBoilingTempC ??
    null;

  const tempUncertaintyC =
    journalEntry?.uncertaintyC ??
    summary?.tempUncertaintyC ??
    best?.bestTempUncertaintyC ??
    null;

  const calculatedPressureKpa =
    journalEntry?.estimatedPressureKpa ??
    summary?.calculatedPressureKpa ??
    best?.bestCalculatedPressureKpa ??
    null;

  const estimatedElevationM =
    journalEntry?.estimatedElevationM ??
    summary?.estimatedElevationM ??
    latest?.estimatedElevationM ??
    best?.bestEstimatedElevationM ??
    null;

  const referenceElevationM =
    journalEntry?.referenceElevationM ??
    summary?.referenceElevationM ??
    latest?.referenceElevationM ??
    best?.bestReferenceElevationM ??
    null;

  const elevationErrorM =
    journalEntry?.absoluteErrorM ??
    summary?.absoluteErrorM ??
    latest?.elevationErrorM ??
    best?.bestElevationErrorM ??
    null;

  const minElevationM =
    journalEntry?.minElevationM ??
    summary?.minElevationM ??
    best?.bestMinElevationM ??
    null;

  const maxElevationM =
    journalEntry?.maxElevationM ??
    summary?.maxElevationM ??
    best?.bestMaxElevationM ??
    null;

  const approximateUncertaintyM =
    journalEntry?.approximateUncertaintyM ??
    summary?.elevationUncertaintyM ??
    best?.bestElevationUncertaintyM ??
    null;

  const accuracyLabel =
    journalEntry?.accuracyLabel ??
    summary?.accuracyLabel ??
    latest?.accuracyLabel ??
    best?.bestAccuracyLabel ??
    null;

  const calibrationStatusLabel =
    journalEntry?.calibrationStatusLabel ??
    (available ? 'Certified Two-Point Calibration (0°C & 100°C)' : null);

  const charcoalConsumed =
    latest?.metrics.totalCharcoalConsumed ??
    journalEntry?.charcoalConsumed ??
    summary?.charcoalConsumed ??
    best?.bestCharcoalConsumed ??
    null;

  const waterConsumedMl =
    latest?.metrics.totalWaterConsumedMl ??
    journalEntry?.waterConsumedMl ??
    summary?.waterConsumedMl ??
    best?.bestWaterConsumedMl ??
    null;

  const maintenanceApplications =
    latest?.metrics.maintenanceApplications ??
    best?.bestMaintenanceUsed ??
    null;

  const activeDurationSeconds =
    latest?.metrics.activeDurationSeconds ??
    best?.bestActiveDurationSeconds ??
    null;

  return {
    levelId: params.levelId,
    siteName: params.siteName,
    regionSubtitle: params.regionSubtitle,
    available: true,
    completedAt:
      best?.lastCompletedAt ??
      latest?.completedAt ??
      journalEntry?.recordedAtIso ??
      summary?.recordedAt ??
      null,
    meanBoilingTempC,
    tempUncertaintyC,
    calculatedPressureKpa,
    estimatedElevationM,
    referenceElevationM,
    elevationErrorM,
    minElevationM,
    maxElevationM,
    approximateUncertaintyM,
    accuracyLabel,
    calibrationStatusLabel,
    score: best?.bestScore ?? latest?.scoreBreakdown.normalizedScore ?? null,
    stars: best?.bestStars ?? latest?.stars ?? null,
    rankTitle: best?.bestRankTitle ?? latest?.rankTitle ?? null,
    charcoalConsumed,
    waterConsumedMl,
    maintenanceApplications,
    activeDurationSeconds,
    dataSourceNote: journalEntry
      ? `Journal Entry #${journalEntry.entryNumber} (${journalEntry.experimentName})`
      : summary
        ? `Recorded Survey (${summary.experimentName})`
        : 'Verified Level Completion Record',
  };
}

export class FinalScientificReportGenerator {
  public generate(params: {
    comparative: ComparativeAnalysisSnapshot;
    level1Best: LevelBestResult | null;
    level2Best: LevelBestResult | null;
    latestLevel1Result: LevelCompletionResult | null;
    latestLevel2Result: LevelCompletionResult | null;
    level1JournalEntry: ScientificJournalEntry | null;
    level2JournalEntry: ScientificJournalEntry | null;
    gameCompletion: GameCompletionSnapshot;
  }): FinalScientificReportData {
    const foothill = buildSiteRecord({
      levelId: LEVEL_1_ID,
      siteName: 'Foothill Forge',
      regionSubtitle: 'Level 1 — Valley Outpost',
      best: params.level1Best,
      latest: params.latestLevel1Result,
      summary: params.comparative.foothill,
      journalEntry: params.level1JournalEntry,
    });

    const highRidge = buildSiteRecord({
      levelId: LEVEL_2_ID,
      siteName: 'High Ridge Hearth',
      regionSubtitle: 'Level 2 — Alpine Summit Station',
      best: params.level2Best,
      latest: params.latestLevel2Result,
      summary: params.comparative.highRidge,
      journalEntry: params.level2JournalEntry,
    });

    const comparativeReady =
      foothill.available &&
      highRidge.available &&
      foothill.meanBoilingTempC !== null &&
      highRidge.meanBoilingTempC !== null &&
      foothill.calculatedPressureKpa !== null &&
      highRidge.calculatedPressureKpa !== null &&
      foothill.estimatedElevationM !== null &&
      highRidge.estimatedElevationM !== null;

    const deltaBoilingTempC =
      foothill.meanBoilingTempC !== null && highRidge.meanBoilingTempC !== null
        ? highRidge.meanBoilingTempC - foothill.meanBoilingTempC
        : null;

    const deltaPressureKpa =
      foothill.calculatedPressureKpa !== null && highRidge.calculatedPressureKpa !== null
        ? highRidge.calculatedPressureKpa - foothill.calculatedPressureKpa
        : null;

    const deltaEstimatedElevationM =
      foothill.estimatedElevationM !== null && highRidge.estimatedElevationM !== null
        ? highRidge.estimatedElevationM - foothill.estimatedElevationM
        : null;

    const deltaReferenceElevationM =
      foothill.referenceElevationM !== null && highRidge.referenceElevationM !== null
        ? highRidge.referenceElevationM - foothill.referenceElevationM
        : null;

    const elevDeltaKm =
      deltaEstimatedElevationM !== null && Math.abs(deltaEstimatedElevationM) > 10
        ? deltaEstimatedElevationM / 1000
        : null;

    const boilingDropPerKmC =
      elevDeltaKm !== null && deltaBoilingTempC !== null
        ? deltaBoilingTempC / elevDeltaKm
        : null;

    const pressureDropPerKmKpa =
      elevDeltaKm !== null && deltaPressureKpa !== null
        ? deltaPressureKpa / elevDeltaKm
        : null;

    return {
      reportTitle: 'Ember Hypsometer — Comparative Altitude & Boiling Point Survey',
      generatedAtIso: new Date().toISOString(),
      foothill,
      highRidge,
      comparativeReady,
      deltaBoilingTempC,
      deltaPressureKpa,
      deltaEstimatedElevationM,
      deltaReferenceElevationM,
      boilingDropPerKmC,
      pressureDropPerKmKpa,
      scientificConclusions: SCIENTIFIC_CONCLUSIONS,
      gameCompletion: params.gameCompletion,
    };
  }
}
