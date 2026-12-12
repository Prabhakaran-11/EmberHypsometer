import { useMemo, useState } from 'react';
import {
  AnalyticsFilterController,
  AnalyticsFilterState,
  createDefaultAnalyticsFilterState,
} from '../../analytics/AnalyticsFilterController';
import { PlayerAnalyticsSnapshot } from '../../analytics/PlayerAnalyticsCoordinator';
import { AnalyticsFilterBar } from './AnalyticsFilterBar';

interface GameplayHistoryPanelProps {
  analytics: PlayerAnalyticsSnapshot;
}

const filterController = new AnalyticsFilterController();

function formatSeconds(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return 'Unavailable';
  const s = Math.max(0, Math.round(val));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
}

export function GameplayHistoryPanel({ analytics }: GameplayHistoryPanelProps) {
  const [filters, setFilters] = useState<AnalyticsFilterState>(createDefaultAnalyticsFilterState);

  const filteredRuns = useMemo(
    () => filterController.filterAndSortHistory(analytics.history, filters),
    [analytics.history, filters],
  );

  const avgScore =
    filteredRuns.length > 0
      ? Math.round(filteredRuns.reduce((s, r) => s + r.score, 0) / filteredRuns.length)
      : null;

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">
            Stored Runs (Max 50)
          </div>
          <div className="font-mono-tabular text-xl font-bold text-amber-300 mt-0.5">
            {analytics.history.length} / 50
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">
            Lifetime Total
          </div>
          <div className="font-mono-tabular text-xl font-bold text-stone-100 mt-0.5">
            {analytics.lifetime.totalCompletedPlaythroughs}
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">
            Filtered Average
          </div>
          <div className="font-mono-tabular text-xl font-bold text-sky-300 mt-0.5">
            {avgScore !== null ? `${avgScore} / 100` : 'Unavailable'}
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">Matching</div>
          <div className="font-mono-tabular text-xl font-bold text-stone-100 mt-0.5">
            {filteredRuns.length}
          </div>
        </div>
      </section>

      <AnalyticsFilterBar
        filters={filters}
        history={analytics.history}
        experiments={analytics.validatedExperiments}
        showPlaythroughFilter
        onChange={setFilters}
        onReset={() => setFilters(createDefaultAnalyticsFilterState())}
      />

      {filteredRuns.length === 0 ? (
        <div className="border border-dashed border-stone-800 bg-[#120F0D] p-8 text-center text-xs text-stone-400">
          {analytics.history.length === 0
            ? 'No completed playthroughs have been recorded yet. Finish Foothill Forge or High Ridge Hearth to populate history.'
            : 'No playthrough records match the selected filters.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRuns.map((run) => (
            <article
              key={run.playthroughId}
              className="border border-[#8C6239]/70 bg-[#14100D] p-4 space-y-2.5"
            >
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-2">
                <div>
                  <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#D48349]">
                    {run.playthroughId} · {run.challengeName}
                  </span>
                  <h4 className="font-display text-sm font-bold text-amber-100">
                    {run.levelName} — {run.score}/100 ({run.stars}★ {run.rankTitle})
                  </h4>
                </div>
                <div className="text-xs font-mono-tabular text-stone-400">
                  {new Date(run.completedAt).toLocaleString()}
                </div>
              </header>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
                <div className="bg-[#100D0B] border border-stone-800 p-2">
                  <div className="text-[10px] text-stone-400">Duration</div>
                  <div className="font-mono-tabular text-stone-100">
                    {formatSeconds(run.activeDurationSeconds)}
                  </div>
                </div>
                <div className="bg-[#100D0B] border border-stone-800 p-2">
                  <div className="text-[10px] text-stone-400">Elevation (Est/Ref)</div>
                  <div className="font-mono-tabular text-amber-200">
                    {Math.round(run.estimatedElevationM)} / {Math.round(run.referenceElevationM)} m
                  </div>
                </div>
                <div className="bg-[#100D0B] border border-stone-800 p-2">
                  <div className="text-[10px] text-stone-400">Error / Class</div>
                  <div className="font-mono-tabular text-sky-300">
                    ±{run.elevationErrorM.toFixed(1)} m ({run.accuracyLabel})
                  </div>
                </div>
                <div className="bg-[#100D0B] border border-stone-800 p-2">
                  <div className="text-[10px] text-stone-400">Charcoal / Water</div>
                  <div className="font-mono-tabular text-stone-100">
                    {run.charcoalConsumed !== null ? `${run.charcoalConsumed.toFixed(1)}u` : 'N/A'}{' '}
                    /{' '}
                    {run.waterConsumedMl !== null ? `${Math.round(run.waterConsumedMl)}mL` : 'N/A'}
                  </div>
                </div>
                <div className="bg-[#100D0B] border border-stone-800 p-2">
                  <div className="text-[10px] text-stone-400">Jams / Overheats</div>
                  <div className="font-mono-tabular text-stone-100">
                    {run.mechanicalFailures ?? 'N/A'} / {run.overheatingEvents ?? 'N/A'}
                  </div>
                </div>
                <div className="bg-[#100D0B] border border-stone-800 p-2">
                  <div className="text-[10px] text-stone-400">Hints Used</div>
                  <div className="font-mono-tabular text-stone-100">
                    {run.hintsUsed ?? 'Unavailable'}
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-stone-400">
                <span className="text-stone-300 font-semibold">Achievements Earned in Run:</span>{' '}
                {run.achievementsUnlockedDuringRun.length > 0
                  ? run.achievementsUnlockedDuringRun.join(', ')
                  : 'None newly unlocked'}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
