import { PerformanceMetrics, ScoreBreakdown } from '../progression/LevelResult';

interface PerformanceSummaryProps {
  metrics: PerformanceMetrics;
  scoreBreakdown: ScoreBreakdown;
}

function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) {
    return 'Unavailable';
  }
  const totalSec = Math.max(0, Math.round(seconds));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatCount(value: number | null, suffix = ''): string {
  if (value === null || !Number.isFinite(value)) {
    return 'Unavailable';
  }
  return `${Math.round(value)}${suffix}`;
}

function formatFloat(value: number | null, decimals = 1, suffix = ''): string {
  if (value === null || !Number.isFinite(value)) {
    return 'Unavailable';
  }
  return `${value.toFixed(decimals)}${suffix}`;
}

export function PerformanceSummary({
  metrics,
  scoreBreakdown,
}: PerformanceSummaryProps) {
  const statItems: Array<{ label: string; value: string; accent?: string }> = [
    {
      label: 'Active Duration',
      value: formatDuration(metrics.activeDurationSeconds),
      accent: 'text-amber-200',
    },
    {
      label: 'Elevation Error',
      value:
        metrics.elevationErrorM !== null
          ? `±${metrics.elevationErrorM.toFixed(1)} m`
          : 'Unavailable',
      accent:
        metrics.elevationErrorM !== null && metrics.elevationErrorM <= 50
          ? 'text-emerald-300'
          : 'text-amber-300',
    },
    {
      label: 'Charcoal Collected',
      value: formatCount(metrics.totalCharcoalCollected, ' u'),
    },
    {
      label: 'Charcoal Consumed',
      value: formatFloat(metrics.totalCharcoalConsumed, 1, ' u'),
    },
    {
      label: 'Remaining Charcoal',
      value: `${metrics.remainingCharcoal.toFixed(1)} u`,
    },
    {
      label: 'Water Consumed',
      value: formatCount(metrics.totalWaterConsumedMl, ' mL'),
    },
    {
      label: 'Remaining Water',
      value: `${Math.round(metrics.remainingWaterMl)} mL`,
    },
    {
      label: 'Overheat Events',
      value: formatCount(metrics.furnaceOverheatEvents),
      accent:
        metrics.furnaceOverheatEvents === 0
          ? 'text-emerald-300'
          : metrics.furnaceOverheatEvents !== null && metrics.furnaceOverheatEvents > 0
            ? 'text-orange-300'
            : undefined,
    },
    {
      label: 'Gear Fault Events',
      value: formatCount(metrics.gearFailureEvents),
      accent:
        metrics.gearFailureEvents === 0
          ? 'text-emerald-300'
          : metrics.gearFailureEvents !== null && metrics.gearFailureEvents > 0
            ? 'text-orange-300'
            : undefined,
    },
    {
      label: 'Invalid Readings',
      value: formatCount(metrics.invalidMeasurementAttempts),
    },
    {
      label: 'Calibration Attempts',
      value: formatCount(metrics.calibrationAttempts),
    },
    {
      label: 'Hints / Objectives',
      value: `${metrics.hintsUsed} hints · ${metrics.completedObjectivesCount}/${metrics.totalObjectivesCount}`,
    },
  ];

  const hasAlpineMetrics =
    metrics.equipmentStressEvents !== undefined ||
    metrics.maintenanceApplications !== undefined ||
    metrics.environmentalStabilityRatingPct !== undefined;

  if (hasAlpineMetrics) {
    statItems.push(
      {
        label: 'Equipment Stress',
        value: formatCount(metrics.equipmentStressEvents ?? null),
        accent:
          metrics.equipmentStressEvents === 0
            ? 'text-emerald-300'
            : metrics.equipmentStressEvents !== null &&
                metrics.equipmentStressEvents !== undefined &&
                metrics.equipmentStressEvents > 0
              ? 'text-orange-300'
              : undefined,
      },
      {
        label: 'Maintenance Used',
        value: formatCount(metrics.maintenanceApplications ?? null, ' uses'),
      },
      {
        label: 'Env. Stability',
        value: formatCount(metrics.environmentalStabilityRatingPct ?? null, '%'),
        accent:
          metrics.environmentalStabilityRatingPct !== null &&
          metrics.environmentalStabilityRatingPct !== undefined &&
          metrics.environmentalStabilityRatingPct >= 80
            ? 'text-emerald-300'
            : undefined,
      },
    );
  }

  return (
    <div className="space-y-3">
      {/* Category Score Breakdown */}
      <div className="bg-[#15100C] border border-[#8C6239]/75 p-3 sm:p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-2">
          <div>
            <h3 className="font-display text-sm font-bold text-amber-200">
              Performance Score Breakdown
            </h3>
            <p className="text-[11px] text-stone-400">
              {scoreBreakdown.partialNormalizationApplied
                ? `Migrated pre-v0.12.0 save: normalized across ${scoreBreakdown.rawAvailableMaxPoints} available rubric points.`
                : 'Evaluated across scientific precision, resource conservation, equipment care, objectives, and active time.'}
            </p>
          </div>
          <div className="px-3 py-1 border border-[#E3A857]/80 bg-[#23180F] font-mono-tabular">
            <span className="text-lg font-bold text-amber-300">
              {scoreBreakdown.normalizedScore}
            </span>
            <span className="text-xs text-stone-400"> / {scoreBreakdown.maxScore}</span>
          </div>
        </div>

        {scoreBreakdown.partialNormalizationApplied && (
          <div className="px-2.5 py-1.5 border border-amber-600/50 bg-amber-950/30 text-[11px] text-amber-200">
            Unavailable (Pre-v0.12.0 Save): historical counters from before Phase 12 are marked unavailable rather than estimated; your score is fairly scaled from verifiable categories.
          </div>
        )}

        <div className="space-y-2">
          {scoreBreakdown.categories.map((cat) => {
            const pct =
              cat.available && cat.earnedPoints !== null
                ? Math.max(0, Math.min(100, (cat.earnedPoints / Math.max(1, cat.maxPoints)) * 100))
                : 0;
            return (
              <div key={cat.key} className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-stone-200">{cat.label}</span>
                  <span className="font-mono-tabular text-stone-300">
                    {cat.available && cat.earnedPoints !== null ? (
                      <>
                        <strong className="text-amber-300">{cat.earnedPoints}</strong> / {cat.maxPoints} pts
                      </>
                    ) : (
                      <span className="text-stone-400">Unavailable (/{cat.maxPoints})</span>
                    )}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-stone-950 border border-stone-800 overflow-hidden">
                  <div
                    className={`h-full ${
                      !cat.available
                        ? 'bg-stone-700/40'
                        : pct >= 85
                          ? 'bg-emerald-400'
                          : pct >= 60
                            ? 'bg-[#E3A857]'
                            : 'bg-orange-500'
                    }`}
                    style={{ width: `${cat.available ? pct : 0}%` }}
                  />
                </div>
                <p className="text-[11px] text-stone-400 leading-snug">{cat.detail}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Authoritative Operational Metrics Ledger */}
      <div className="bg-[#EFE0BE] text-[#2A1C11] border-2 border-[#7A542E] p-3 sm:p-4 space-y-2 shadow-inner">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8C6239]/45 pb-1.5">
          <h3 className="font-display text-sm font-bold text-[#3B2512]">
            Forge Telemetry &amp; Resource Ledger
          </h3>
          <span className="font-mono-tabular text-[11px] text-[#5C4026]">
            {metrics.migratedPartialStats ? 'Partial Legacy Record' : 'Authoritative Run Record'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {statItems.map((item) => (
            <div
              key={item.label}
              className="border border-[#9C784E] bg-[#E6D3AA] px-2.5 py-1.5"
            >
              <span className="block text-[10px] uppercase tracking-wider text-[#5C4026] font-semibold">
                {item.label}
              </span>
              <strong
                className={`font-mono-tabular text-xs sm:text-sm font-bold ${
                  item.value === 'Unavailable'
                    ? 'text-[#6D5236]'
                    : item.accent
                      ? 'text-[#214E34]'
                      : 'text-[#1F140A]'
                }`}
              >
                {item.value}
              </strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
