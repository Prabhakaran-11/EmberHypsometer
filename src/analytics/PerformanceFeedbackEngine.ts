import {
  LifetimeStatistics,
  PlaythroughRecord,
  ValidatedExperimentRecord,
} from './PlaythroughRecord';

export type FeedbackTone = 'positive' | 'advisory' | 'warning' | 'neutral';

export interface PerformanceFeedbackItem {
  readonly id: string;
  readonly category: 'Scientific' | 'Thermal' | 'Mechanical' | 'Resources' | 'General';
  readonly tone: FeedbackTone;
  readonly message: string;
  readonly metricDetail: string;
}

/**
 * Deterministic, rule-based performance feedback derived strictly from
 * actual persisted gameplay statistics.
 */
export class PerformanceFeedbackEngine {
  public generateFeedback(params: {
    lifetime: LifetimeStatistics;
    history: readonly PlaythroughRecord[];
    experiments: readonly ValidatedExperimentRecord[];
  }): PerformanceFeedbackItem[] {
    const { lifetime, history, experiments } = params;
    const items: PerformanceFeedbackItem[] = [];

    if (history.length === 0 && experiments.length === 0) {
      return [
        {
          id: 'empty-baseline',
          category: 'General',
          tone: 'neutral',
          message:
            'Complete a forge playthrough or submit a validated elevation survey to unlock rule-based performance diagnostics.',
          metricDetail: 'No completed playthroughs recorded yet.',
        },
      ];
    }

    const validExps = experiments.filter((e) => e.passed);
    if (validExps.length > 0) {
      const avgError =
        validExps.reduce((sum, e) => sum + e.absoluteErrorM, 0) / validExps.length;
      if (avgError <= 75) {
        items.push({
          id: 'scientific-excellent',
          category: 'Scientific',
          tone: 'positive',
          message: 'Excellent scientific accuracy.',
          metricDetail: `Average validated elevation error is ±${avgError.toFixed(1)} m across ${validExps.length} survey(s).`,
        });
      } else if (avgError > 150) {
        items.push({
          id: 'scientific-recalibrate',
          category: 'Scientific',
          tone: 'warning',
          message: 'Improve hypsometer calibration before recording measurements.',
          metricDetail: `Average elevation error is ±${avgError.toFixed(1)} m; tighten 0.0°C & 100.0°C reference checks and wait for thermal lag.`,
        });
      }
    }

    if (lifetime.accuracyDistribution.recalibration_required > 0) {
      items.push({
        id: 'scientific-rejected-runs',
        category: 'Scientific',
        tone: 'advisory',
        message: 'Improve hypsometer calibration before recording measurements.',
        metricDetail: `${lifetime.accuracyDistribution.recalibration_required} submitted measurement set(s) required recalibration.`,
      });
    }

    // Charcoal & water utilization across tracked runs
    const charcoalTracked = history.filter(
      (r) => r.charcoalConsumed !== null && r.initialCharcoalBudget > 0,
    );
    const waterTracked = history.filter(
      (r) => r.waterConsumedMl !== null && r.initialWaterBudgetMl > 0,
    );

    let charcoalEfficient = false;
    let waterEfficient = false;

    if (charcoalTracked.length > 0) {
      const avgCharcoalRatio =
        charcoalTracked.reduce(
          (sum, r) => sum + r.charcoalConsumed! / r.initialCharcoalBudget,
          0,
        ) / charcoalTracked.length;
      if (avgCharcoalRatio > 0.78) {
        items.push({
          id: 'charcoal-high',
          category: 'Resources',
          tone: 'advisory',
          message: 'Reduce unnecessary charcoal consumption.',
          metricDetail: `Average charcoal usage is ${(avgCharcoalRatio * 100).toFixed(1)}% of level budget; target 60–80% Optimal airflow.`,
        });
      } else if (avgCharcoalRatio <= 0.68) {
        charcoalEfficient = true;
      }
    }

    if (waterTracked.length > 0) {
      const avgWaterRatio =
        waterTracked.reduce(
          (sum, r) => sum + r.waterConsumedMl! / r.initialWaterBudgetMl,
          0,
        ) / waterTracked.length;
      if (avgWaterRatio > 0.45) {
        items.push({
          id: 'water-high',
          category: 'Resources',
          tone: 'advisory',
          message: 'Improve water resource efficiency.',
          metricDetail: `Average water evaporation is ${(avgWaterRatio * 100).toFixed(1)}% of budget; lower heat valves once tubes reach boiling.`,
        });
      } else if (avgWaterRatio <= 0.35) {
        waterEfficient = true;
      }
    }

    if (charcoalEfficient && waterEfficient) {
      items.push({
        id: 'resources-excellent',
        category: 'Resources',
        tone: 'positive',
        message: 'Excellent overall resource management.',
        metricDetail: 'Both charcoal burn and water evaporation remain well below level budgets.',
      });
    }

    if (lifetime.overheatTrackedPlaythroughs > 0 && lifetime.totalOverheatingEvents > 0) {
      items.push({
        id: 'thermal-overheat',
        category: 'Thermal',
        tone: 'warning',
        message: 'Maintain stable furnace temperature.',
        metricDetail: `${lifetime.totalOverheatingEvents} overheating event(s) above 1000°C recorded across ${lifetime.overheatTrackedPlaythroughs} tracked run(s).`,
      });
    } else if (lifetime.overheatTrackedPlaythroughs > 0 && lifetime.totalOverheatingEvents === 0) {
      items.push({
        id: 'thermal-stable',
        category: 'Thermal',
        tone: 'positive',
        message: 'Maintain stable furnace temperature — zero overheating events recorded.',
        metricDetail: `0 overheating excursions across ${lifetime.overheatTrackedPlaythroughs} tracked playthrough(s).`,
      });
    }

    if (lifetime.mechanicalTrackedPlaythroughs > 0) {
      if (lifetime.totalMechanicalFailures > 0) {
        items.push({
          id: 'mech-failures',
          category: 'Mechanical',
          tone: 'warning',
          message: 'Improve mechanical transmission stability.',
          metricDetail: `${lifetime.totalMechanicalFailures} gear jam/failure event(s) recorded.`,
        });
        if (lifetime.totalMaintenanceApplications === 0) {
          items.push({
            id: 'mech-maintenance',
            category: 'Mechanical',
            tone: 'advisory',
            message: 'Apply equipment maintenance when necessary.',
            metricDetail: 'Lubricate high-ridge bearings before stress reaches Critical or Jammed thresholds.',
          });
        }
      } else if (lifetime.totalEquipmentStressEvents > 2) {
        items.push({
          id: 'mech-stress',
          category: 'Mechanical',
          tone: 'advisory',
          message: 'Apply equipment maintenance when necessary.',
          metricDetail: `${lifetime.totalEquipmentStressEvents} high-stress mechanical alerts recorded without a full jam.`,
        });
      }
    }

    if (lifetime.hintsTrackedPlaythroughs > 0) {
      const avgHints = lifetime.totalHintsUsed / lifetime.hintsTrackedPlaythroughs;
      if (avgHints >= 2.5) {
        items.push({
          id: 'hints-high',
          category: 'General',
          tone: 'advisory',
          message: 'Reduce unnecessary hints.',
          metricDetail: `Averaging ${avgHints.toFixed(1)} hints per tracked playthrough.`,
        });
      }
    }

    return items;
  }
}
