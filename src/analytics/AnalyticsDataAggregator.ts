import { LEVEL_1_ID, LEVEL_2_ID } from '../progression/LevelProgressionManager';
import {
  AchievementRecord,
  GameCompletionSnapshot,
} from '../progression/LevelResult';
import {
  getLevelInitialCharcoalBudget,
  getLevelInitialWaterBudgetMl,
} from '../progression/AdvancedAchievementEvaluator';
import {
  LifetimeStatistics,
  PlaythroughRecord,
  ValidatedExperimentRecord,
} from './PlaythroughRecord';

export type ChartKind = 'bar' | 'grouped_bar' | 'stacked_bar' | 'line' | 'doughnut';

export interface ChartSeriesSpec {
  readonly key: string;
  readonly label: string;
  readonly color: string;
  readonly unit: string;
}

export interface ChartDatum {
  readonly label: string;
  readonly shortLabel?: string;
  readonly values: Readonly<Record<string, number | null>>;
  readonly note?: string;
}

export interface AnalyticsChartSpec {
  readonly id:
    | 'chart-01-level-performance'
    | 'chart-02-score-progression'
    | 'chart-03-elevation-error-trend'
    | 'chart-04-estimated-vs-reference'
    | 'chart-05-boiling-temp'
    | 'chart-06-pressure'
    | 'chart-07-charcoal'
    | 'chart-08-water'
    | 'chart-09-achievements'
    | 'chart-10-accuracy-distribution'
    | 'chart-11-mechanical'
    | 'chart-12-duration';
  readonly numberLabel: string;
  readonly title: string;
  readonly subtitle: string;
  readonly kind: ChartKind;
  readonly xAxisLabel: string;
  readonly yAxisLabel: string;
  readonly unit: string;
  readonly emptyMessage: string;
  readonly series: readonly ChartSeriesSpec[];
  readonly data: readonly ChartDatum[];
  readonly hasData: boolean;
  readonly minY?: number;
  readonly maxY?: number;
}

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

function roundHundredth(value: number): number {
  return Math.round(value * 100) / 100;
}

export class AnalyticsDataAggregator {
  public buildAllCharts(params: {
    history: readonly PlaythroughRecord[];
    experiments: readonly ValidatedExperimentRecord[];
    lifetime: LifetimeStatistics;
    achievements: readonly AchievementRecord[];
    gameCompletion: GameCompletionSnapshot;
  }): readonly AnalyticsChartSpec[] {
    const { history, experiments, lifetime, achievements, gameCompletion } = params;
    const chronologicalRuns = [...history].sort((a, b) =>
      a.completedAt.localeCompare(b.completedAt),
    );
    const validExps = experiments
      .filter((e) => e.passed)
      .sort((a, b) => a.recordedAtIso.localeCompare(b.recordedAtIso));

    const l1Best = gameCompletion.level1Best;
    const l2Best = gameCompletion.level2Best;

    // Chart 01 — Level Performance Comparison
    const l1Score = l1Best?.completed ? l1Best.bestScore : null;
    const l2Score = l2Best?.completed ? l2Best.bestScore : null;
    const chart01: AnalyticsChartSpec = {
      id: 'chart-01-level-performance',
      numberLabel: 'Chart 01',
      title: 'Level Performance Comparison',
      subtitle: 'Best verified playthrough score by forge level',
      kind: 'bar',
      xAxisLabel: 'Forge Level',
      yAxisLabel: 'Best Score (pts)',
      unit: 'pts',
      emptyMessage: 'Complete Level 1 or Level 2 to compare best scores.',
      series: [{ key: 'score', label: 'Best Score', color: '#E3A857', unit: 'pts' }],
      data: [
        { label: 'Foothill Forge', shortLabel: 'Level 1', values: { score: l1Score } },
        { label: 'High Ridge Hearth', shortLabel: 'Level 2', values: { score: l2Score } },
      ],
      hasData: l1Score !== null || l2Score !== null,
      minY: 0,
      maxY: 100,
    };

    // Chart 02 — Score Progression
    const chart02: AnalyticsChartSpec = {
      id: 'chart-02-score-progression',
      numberLabel: 'Chart 02',
      title: 'Score Progression',
      subtitle: 'Normalized 100-point score across completed playthroughs',
      kind: 'line',
      xAxisLabel: 'Playthrough Sequence',
      yAxisLabel: 'Score (pts)',
      unit: 'pts',
      emptyMessage: 'No completed playthroughs recorded yet.',
      series: [{ key: 'score', label: 'Run Score', color: '#F59E0B', unit: 'pts' }],
      data: chronologicalRuns.slice(-16).map((run, idx) => ({
        label: `Run #${idx + 1} · ${run.levelName}`,
        shortLabel: `#${idx + 1} (${run.levelId === LEVEL_2_ID ? 'L2' : 'L1'})`,
        values: { score: run.score },
        note: `${run.completedAt.slice(0, 10)} · ${run.stars}★`,
      })),
      hasData: chronologicalRuns.length > 0,
      minY: 0,
      maxY: 100,
    };

    // Chart 03 — Elevation Error Trend
    const chart03: AnalyticsChartSpec = {
      id: 'chart-03-elevation-error-trend',
      numberLabel: 'Chart 03',
      title: 'Elevation Error Trend',
      subtitle: 'Absolute measurement error across successive validated surveys',
      kind: 'line',
      xAxisLabel: 'Validated Survey Sequence',
      yAxisLabel: 'Absolute Error (m)',
      unit: 'm',
      emptyMessage: 'Submit validated elevation surveys to track accuracy trend.',
      series: [{ key: 'errorM', label: 'Absolute Error', color: '#38BDF8', unit: 'm' }],
      data: validExps.slice(-16).map((exp, idx) => ({
        label: `${exp.experimentName} (${exp.levelName})`,
        shortLabel: `E${idx + 1}`,
        values: { errorM: roundTenth(exp.absoluteErrorM) },
        note: exp.accuracyLabel,
      })),
      hasData: validExps.length > 0,
      minY: 0,
    };

    // Chart 04 — Estimated vs Reference Elevation (only from submitted validated records)
    const chart04: AnalyticsChartSpec = {
      id: 'chart-04-estimated-vs-reference',
      numberLabel: 'Chart 04',
      title: 'Estimated vs Reference Elevation',
      subtitle: 'Submitted elevation estimates compared against validated reference altitudes',
      kind: 'grouped_bar',
      xAxisLabel: 'Validated Surveys',
      yAxisLabel: 'Elevation (m)',
      unit: 'm',
      emptyMessage: 'No submitted validated elevation surveys available yet.',
      series: [
        { key: 'estimated', label: 'Estimated Elevation', color: '#D95B16', unit: 'm' },
        { key: 'reference', label: 'Reference Elevation', color: '#38BDF8', unit: 'm' },
      ],
      data: validExps.slice(-8).map((exp, idx) => ({
        label: `${exp.levelName} · ${exp.experimentName}`,
        shortLabel: `${exp.levelId === LEVEL_2_ID ? 'L2' : 'L1'} #${idx + 1}`,
        values: {
          estimated: roundTenth(exp.estimatedElevationM),
          reference: roundTenth(exp.referenceElevationM),
        },
        note: `Error ±${exp.absoluteErrorM.toFixed(1)} m`,
      })),
      hasData: validExps.length > 0,
      minY: 0,
    };

    // Chart 05 — Boiling Temperature Comparison
    const l1ValidExps = validExps.filter((e) => e.levelId === LEVEL_1_ID);
    const l2ValidExps = validExps.filter((e) => e.levelId === LEVEL_2_ID);
    const l1Temp =
      l1ValidExps.length > 0
        ? roundHundredth(
            l1ValidExps.reduce((s, e) => s + e.meanBoilingTempC, 0) / l1ValidExps.length,
          )
        : (l1Best?.bestMeanBoilingTempC ?? null);
    const l2Temp =
      l2ValidExps.length > 0
        ? roundHundredth(
            l2ValidExps.reduce((s, e) => s + e.meanBoilingTempC, 0) / l2ValidExps.length,
          )
        : (l2Best?.bestMeanBoilingTempC ?? null);

    const chart05: AnalyticsChartSpec = {
      id: 'chart-05-boiling-temp',
      numberLabel: 'Chart 05',
      title: 'Boiling Temperature Comparison',
      subtitle: 'Validated mean boiling points recorded at each altitude',
      kind: 'bar',
      xAxisLabel: 'Forge Location',
      yAxisLabel: 'Boiling Temp (°C)',
      unit: '°C',
      emptyMessage: 'Record validated boiling measurements in Level 1 or Level 2.',
      series: [{ key: 'tempC', label: 'Mean Boiling Point', color: '#EA6A22', unit: '°C' }],
      data: [
        { label: 'Foothill Forge', shortLabel: 'Level 1', values: { tempC: l1Temp } },
        { label: 'High Ridge Hearth', shortLabel: 'Level 2', values: { tempC: l2Temp } },
      ],
      hasData: l1Temp !== null || l2Temp !== null,
      minY: 80,
      maxY: 105,
    };

    // Chart 06 — Atmospheric Pressure Comparison
    const l1Press =
      l1ValidExps.length > 0
        ? roundHundredth(
            l1ValidExps.reduce((s, e) => s + e.calculatedPressureKpa, 0) / l1ValidExps.length,
          )
        : (l1Best?.bestCalculatedPressureKpa ?? null);
    const l2Press =
      l2ValidExps.length > 0
        ? roundHundredth(
            l2ValidExps.reduce((s, e) => s + e.calculatedPressureKpa, 0) / l2ValidExps.length,
          )
        : (l2Best?.bestCalculatedPressureKpa ?? null);

    const chart06: AnalyticsChartSpec = {
      id: 'chart-06-pressure',
      numberLabel: 'Chart 06',
      title: 'Atmospheric Pressure Comparison',
      subtitle: 'Antoine-derived atmospheric pressures from validated surveys',
      kind: 'bar',
      xAxisLabel: 'Forge Location',
      yAxisLabel: 'Pressure (kPa)',
      unit: 'kPa',
      emptyMessage: 'Submit a valid survey to compare calculated atmospheric pressures.',
      series: [{ key: 'pressureKpa', label: 'Calculated Pressure', color: '#60A5FA', unit: 'kPa' }],
      data: [
        { label: 'Foothill Forge', shortLabel: 'Level 1', values: { pressureKpa: l1Press } },
        { label: 'High Ridge Hearth', shortLabel: 'Level 2', values: { pressureKpa: l2Press } },
      ],
      hasData: l1Press !== null || l2Press !== null,
      minY: 50,
      maxY: 110,
    };

    // Chart 07 — Charcoal Utilization
    const l1CharcoalRun = chronologicalRuns
      .filter((r) => r.levelId === LEVEL_1_ID && r.charcoalConsumed !== null)
      .slice(-1)[0];
    const l2CharcoalRun = chronologicalRuns
      .filter((r) => r.levelId === LEVEL_2_ID && r.charcoalConsumed !== null)
      .slice(-1)[0];
    const l1BudgetC = getLevelInitialCharcoalBudget(LEVEL_1_ID);
    const l2BudgetC = getLevelInitialCharcoalBudget(LEVEL_2_ID);
    const l1UsedC = l1CharcoalRun?.charcoalConsumed ?? l1Best?.bestCharcoalConsumed ?? null;
    const l2UsedC = l2CharcoalRun?.charcoalConsumed ?? l2Best?.bestCharcoalConsumed ?? null;

    const chart07: AnalyticsChartSpec = {
      id: 'chart-07-charcoal',
      numberLabel: 'Chart 07',
      title: 'Charcoal Utilization',
      subtitle: 'Consumed vs remaining charcoal from latest tracked level runs',
      kind: 'stacked_bar',
      xAxisLabel: 'Level Budget',
      yAxisLabel: 'Charcoal (units)',
      unit: 'u',
      emptyMessage: 'Complete a tracked run to inspect charcoal utilization against budget.',
      series: [
        { key: 'consumed', label: 'Consumed', color: '#D95B16', unit: 'u' },
        { key: 'remaining', label: 'Remaining', color: '#57534E', unit: 'u' },
      ],
      data: [
        {
          label: `Foothill Forge (${l1BudgetC} u budget)`,
          shortLabel: 'Level 1',
          values: {
            consumed: l1UsedC !== null ? roundTenth(l1UsedC) : null,
            remaining: l1UsedC !== null ? roundTenth(Math.max(0, l1BudgetC - l1UsedC)) : null,
          },
        },
        {
          label: `High Ridge Hearth (${l2BudgetC} u budget)`,
          shortLabel: 'Level 2',
          values: {
            consumed: l2UsedC !== null ? roundTenth(l2UsedC) : null,
            remaining: l2UsedC !== null ? roundTenth(Math.max(0, l2BudgetC - l2UsedC)) : null,
          },
        },
      ],
      hasData: l1UsedC !== null || l2UsedC !== null,
      minY: 0,
      maxY: Math.max(l1BudgetC, l2BudgetC),
    };

    // Chart 08 — Water Utilization
    const l1WaterRun = chronologicalRuns
      .filter((r) => r.levelId === LEVEL_1_ID && r.waterConsumedMl !== null)
      .slice(-1)[0];
    const l2WaterRun = chronologicalRuns
      .filter((r) => r.levelId === LEVEL_2_ID && r.waterConsumedMl !== null)
      .slice(-1)[0];
    const l1BudgetW = getLevelInitialWaterBudgetMl(LEVEL_1_ID);
    const l2BudgetW = getLevelInitialWaterBudgetMl(LEVEL_2_ID);
    const l1UsedW = l1WaterRun?.waterConsumedMl ?? l1Best?.bestWaterConsumedMl ?? null;
    const l2UsedW = l2WaterRun?.waterConsumedMl ?? l2Best?.bestWaterConsumedMl ?? null;

    const chart08: AnalyticsChartSpec = {
      id: 'chart-08-water',
      numberLabel: 'Chart 08',
      title: 'Water Utilization',
      subtitle: 'Actual evaporated consumption vs remaining budget (no transfer double-counting)',
      kind: 'stacked_bar',
      xAxisLabel: 'Level Water Budget',
      yAxisLabel: 'Water (mL)',
      unit: 'mL',
      emptyMessage: 'Complete a tracked run to view water consumption vs budget.',
      series: [
        { key: 'consumed', label: 'Evaporated / Consumed', color: '#0284C7', unit: 'mL' },
        { key: 'remaining', label: 'Remaining', color: '#44403C', unit: 'mL' },
      ],
      data: [
        {
          label: `Foothill Forge (${l1BudgetW} mL budget)`,
          shortLabel: 'Level 1',
          values: {
            consumed: l1UsedW !== null ? Math.round(l1UsedW) : null,
            remaining: l1UsedW !== null ? Math.round(Math.max(0, l1BudgetW - l1UsedW)) : null,
          },
        },
        {
          label: `High Ridge Hearth (${l2BudgetW} mL budget)`,
          shortLabel: 'Level 2',
          values: {
            consumed: l2UsedW !== null ? Math.round(l2UsedW) : null,
            remaining: l2UsedW !== null ? Math.round(Math.max(0, l2BudgetW - l2UsedW)) : null,
          },
        },
      ],
      hasData: l1UsedW !== null || l2UsedW !== null,
      minY: 0,
      maxY: Math.max(l1BudgetW, l2BudgetW),
    };

    // Chart 09 — Achievement Completion
    const unlockedCount = achievements.filter((a) => a.unlocked).length;
    const lockedCount = Math.max(0, achievements.length - unlockedCount);
    const chart09: AnalyticsChartSpec = {
      id: 'chart-09-achievements',
      numberLabel: 'Chart 09',
      title: 'Achievement Completion',
      subtitle: 'Unlocked vs remaining achievements across all 30 accolades',
      kind: 'doughnut',
      xAxisLabel: 'Status',
      yAxisLabel: 'Achievements (count)',
      unit: 'ach',
      emptyMessage: 'No achievements registered.',
      series: [
        { key: 'unlocked', label: 'Unlocked', color: '#E3A857', unit: 'ach' },
        { key: 'locked', label: 'Locked', color: '#292524', unit: 'ach' },
      ],
      data: [
        { label: 'Unlocked', shortLabel: 'Unlocked', values: { count: unlockedCount } },
        { label: 'Locked', shortLabel: 'Locked', values: { count: lockedCount } },
      ],
      hasData: achievements.length > 0,
    };

    // Chart 10 — Scientific Accuracy Distribution
    const dist = lifetime.accuracyDistribution;
    const distTotal =
      dist.excellent + dist.good + dist.acceptable + dist.recalibration_required;
    const chart10: AnalyticsChartSpec = {
      id: 'chart-10-accuracy-distribution',
      numberLabel: 'Chart 10',
      title: 'Scientific Accuracy Distribution',
      subtitle: 'Classification counts across submitted elevation surveys',
      kind: 'bar',
      xAxisLabel: 'Accuracy Classification',
      yAxisLabel: 'Submissions (count)',
      unit: 'runs',
      emptyMessage: 'Submit elevation calculations to populate accuracy distribution.',
      series: [{ key: 'count', label: 'Submissions', color: '#10B981', unit: 'runs' }],
      data: [
        { label: 'Excellent', shortLabel: 'Excellent', values: { count: dist.excellent } },
        { label: 'Good', shortLabel: 'Good', values: { count: dist.good } },
        { label: 'Acceptable', shortLabel: 'Acceptable', values: { count: dist.acceptable } },
        {
          label: 'Recalibration Required',
          shortLabel: 'Rejected',
          values: { count: dist.recalibration_required },
        },
      ],
      hasData: distTotal > 0,
      minY: 0,
    };

    // Chart 11 — Mechanical Performance
    const mechTrackedRuns = chronologicalRuns.filter((r) => r.mechanicalFailures !== null);
    const chart11: AnalyticsChartSpec = {
      id: 'chart-11-mechanical',
      numberLabel: 'Chart 11',
      title: 'Mechanical Performance',
      subtitle: 'Gear jams, equipment stress events, and maintenance actions by run',
      kind: 'grouped_bar',
      xAxisLabel: 'Tracked Playthroughs',
      yAxisLabel: 'Events (count)',
      unit: 'events',
      emptyMessage: 'Complete a tracked playthrough to inspect mechanical event totals.',
      series: [
        { key: 'jams', label: 'Gear Jams', color: '#EF4444', unit: 'events' },
        { key: 'stress', label: 'Stress Events', color: '#F59E0B', unit: 'events' },
        { key: 'maintenance', label: 'Lubrication / Fixes', color: '#38BDF8', unit: 'events' },
      ],
      data: mechTrackedRuns.slice(-8).map((run, idx) => ({
        label: `Run #${idx + 1} · ${run.levelName}`,
        shortLabel: `#${idx + 1} (${run.levelId === LEVEL_2_ID ? 'L2' : 'L1'})`,
        values: {
          jams: run.mechanicalFailures ?? 0,
          stress: run.equipmentStressEvents ?? 0,
          maintenance: run.maintenanceApplications ?? 0,
        },
      })),
      hasData: mechTrackedRuns.length > 0,
      minY: 0,
    };

    // Chart 12 — Gameplay Duration
    const durationRuns = chronologicalRuns.filter((r) => r.activeDurationSeconds !== null);
    const chart12: AnalyticsChartSpec = {
      id: 'chart-12-duration',
      numberLabel: 'Chart 12',
      title: 'Gameplay Duration',
      subtitle: 'Active unpaused forge time across completed playthroughs',
      kind: 'bar',
      xAxisLabel: 'Playthrough',
      yAxisLabel: 'Duration (min)',
      unit: 'min',
      emptyMessage: 'Complete a tracked playthrough to compare active durations.',
      series: [{ key: 'minutes', label: 'Active Duration', color: '#C89B54', unit: 'min' }],
      data: durationRuns.slice(-10).map((run, idx) => ({
        label: `Run #${idx + 1} · ${run.levelName}`,
        shortLabel: `#${idx + 1} (${run.levelId === LEVEL_2_ID ? 'L2' : 'L1'})`,
        values: {
          minutes:
            run.activeDurationSeconds !== null
              ? roundHundredth(run.activeDurationSeconds / 60)
              : null,
        },
        note:
          run.activeDurationSeconds !== null
            ? `${Math.round(run.activeDurationSeconds)} s`
            : undefined,
      })),
      hasData: durationRuns.length > 0,
      minY: 0,
    };

    return [
      chart01,
      chart02,
      chart03,
      chart04,
      chart05,
      chart06,
      chart07,
      chart08,
      chart09,
      chart10,
      chart11,
      chart12,
    ];
  }
}
