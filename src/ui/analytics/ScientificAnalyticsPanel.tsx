import { useMemo, useState } from 'react';
import { AnalyticsChartSpec } from '../../analytics/AnalyticsDataAggregator';
import {
  AnalyticsFilterController,
  AnalyticsFilterState,
  createDefaultAnalyticsFilterState,
} from '../../analytics/AnalyticsFilterController';
import { PlayerAnalyticsSnapshot } from '../../analytics/PlayerAnalyticsCoordinator';
import { AnalyticsChart } from './AnalyticsChart';
import { AnalyticsFilterBar } from './AnalyticsFilterBar';

interface ScientificAnalyticsPanelProps {
  analytics: PlayerAnalyticsSnapshot;
  reducedMotion: boolean;
}

const filterController = new AnalyticsFilterController();

export function ScientificAnalyticsPanel({
  analytics,
  reducedMotion,
}: ScientificAnalyticsPanelProps) {
  const [filters, setFilters] = useState<AnalyticsFilterState>(createDefaultAnalyticsFilterState);

  const sciCharts = useMemo(
    () =>
      analytics.charts.filter((c): c is AnalyticsChartSpec =>
        [
          'chart-03-elevation-error-trend',
          'chart-04-estimated-vs-reference',
          'chart-05-boiling-temp',
          'chart-06-pressure',
          'chart-10-accuracy-distribution',
        ].includes(c.id),
      ),
    [analytics.charts],
  );

  const filteredExperiments = useMemo(
    () => filterController.filterAndSortExperiments(analytics.validatedExperiments, filters),
    [analytics.validatedExperiments, filters],
  );

  const { scientificSummary } = analytics;
  const comp = scientificSummary.comparative;

  return (
    <div className="space-y-4">
      {/* KPI Header */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">
            Validated Surveys
          </div>
          <div className="font-mono-tabular text-xl font-bold text-sky-300 mt-0.5">
            {scientificSummary.totalExperiments}
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">Best Error</div>
          <div className="font-mono-tabular text-xl font-bold text-emerald-300 mt-0.5">
            {scientificSummary.bestErrorM !== null
              ? `±${scientificSummary.bestErrorM.toFixed(1)} m`
              : 'Unavailable'}
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">Mean Error</div>
          <div className="font-mono-tabular text-xl font-bold text-amber-200 mt-0.5">
            {scientificSummary.averageErrorM !== null
              ? `±${scientificSummary.averageErrorM.toFixed(1)} m`
              : 'Unavailable'}
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">
            Cross-Level Delta
          </div>
          <div className="font-mono-tabular text-xl font-bold text-stone-100 mt-0.5">
            {comp.deltas.boilingTempDeltaC !== null
              ? `${comp.deltas.boilingTempDeltaC.toFixed(2)}°C`
              : 'Need L1 + L2'}
          </div>
        </div>
      </section>

      {/* Physics Relationship Explanation */}
      <section className="border border-[#8C6239]/70 bg-[#19140E] p-4 space-y-2">
        <h3 className="font-display text-sm font-bold text-amber-200">
          {scientificSummary.physicsExplanation.title}
        </h3>
        <p className="text-xs text-stone-300 leading-relaxed">
          {scientificSummary.physicsExplanation.antoineSummary}
        </p>
        <p className="text-xs text-stone-300 leading-relaxed">
          {scientificSummary.physicsExplanation.isaSummary}
        </p>
        <p className="text-xs text-sky-300 leading-relaxed">
          {scientificSummary.physicsExplanation.alpineContrastSummary}
        </p>
      </section>

      {/* Comparative Foothill vs High Ridge Card */}
      {comp.foothill || comp.highRidge ? (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="border border-stone-800 bg-[#14100D] p-3.5 space-y-1.5">
            <div className="text-[10px] uppercase tracking-[0.16em] text-[#D48349] font-semibold">
              Level 1 · Foothill Forge
            </div>
            {comp.foothill ? (
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                <dt className="text-stone-400">Boiling Point</dt>
                <dd className="font-mono-tabular text-right text-stone-100">
                  {comp.foothill.meanBoilingTempC.toFixed(2)} °C
                </dd>
                <dt className="text-stone-400">Pressure</dt>
                <dd className="font-mono-tabular text-right text-sky-300">
                  {comp.foothill.calculatedPressureKpa.toFixed(2)} kPa
                </dd>
                <dt className="text-stone-400">Est. / Ref Elevation</dt>
                <dd className="font-mono-tabular text-right text-amber-200">
                  {Math.round(comp.foothill.estimatedElevationM)} /{' '}
                  {Math.round(comp.foothill.referenceElevationM)} m
                </dd>
              </dl>
            ) : (
              <p className="text-xs text-stone-400">No validated Level 1 survey logged yet.</p>
            )}
          </div>

          <div className="border border-stone-800 bg-[#14100D] p-3.5 space-y-1.5">
            <div className="text-[10px] uppercase tracking-[0.16em] text-sky-400 font-semibold">
              Level 2 · High Ridge Hearth
            </div>
            {comp.highRidge ? (
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                <dt className="text-stone-400">Boiling Point</dt>
                <dd className="font-mono-tabular text-right text-stone-100">
                  {comp.highRidge.meanBoilingTempC.toFixed(2)} °C
                </dd>
                <dt className="text-stone-400">Pressure</dt>
                <dd className="font-mono-tabular text-right text-sky-300">
                  {comp.highRidge.calculatedPressureKpa.toFixed(2)} kPa
                </dd>
                <dt className="text-stone-400">Est. / Ref Elevation</dt>
                <dd className="font-mono-tabular text-right text-amber-200">
                  {Math.round(comp.highRidge.estimatedElevationM)} /{' '}
                  {Math.round(comp.highRidge.referenceElevationM)} m
                </dd>
              </dl>
            ) : (
              <p className="text-xs text-stone-400">No validated Level 2 survey logged yet.</p>
            )}
          </div>
        </section>
      ) : null}

      {/* Scientific Charts (Charts 03, 04, 05, 06, 10) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {sciCharts.map((chart) => (
          <AnalyticsChart key={chart.id} chart={chart} reducedMotion={reducedMotion} />
        ))}
      </div>

      {/* Detailed Experiment Ledger */}
      <AnalyticsFilterBar
        filters={filters}
        history={analytics.history}
        experiments={analytics.validatedExperiments}
        showPlaythroughFilter={false}
        showExperimentFilter
        onChange={setFilters}
        onReset={() => setFilters(createDefaultAnalyticsFilterState())}
      />

      {filteredExperiments.length === 0 ? (
        <div className="border border-dashed border-stone-800 bg-[#120F0D] p-6 text-center text-xs text-stone-400">
          No validated scientific experiments match the current filter criteria.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredExperiments.map((exp) => (
            <article
              key={exp.experimentKey}
              className="border border-[#8C6239]/70 bg-[#15110E] p-4 space-y-2.5"
            >
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-2">
                <div>
                  <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#D48349]">
                    {exp.experimentId} · {exp.levelName}
                  </span>
                  <h4 className="font-display text-sm font-bold text-amber-100">
                    {exp.experimentName}
                  </h4>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono-tabular">
                  <span className="px-2 py-0.5 border border-emerald-700/70 bg-emerald-950/40 text-emerald-300">
                    {exp.accuracyLabel} (±{exp.absoluteErrorM.toFixed(1)} m)
                  </span>
                  <span className="text-stone-400">{exp.recordedAtIso.slice(0, 10)}</span>
                </div>
              </header>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
                <div className="bg-[#100D0B] border border-stone-800 p-2">
                  <div className="text-[10px] text-stone-400">Mean Boiling</div>
                  <div className="font-mono-tabular text-stone-100 font-semibold">
                    {exp.meanBoilingTempC.toFixed(2)} °C
                  </div>
                </div>
                <div className="bg-[#100D0B] border border-stone-800 p-2">
                  <div className="text-[10px] text-stone-400">Min / Max / Range</div>
                  <div className="font-mono-tabular text-stone-100">
                    {exp.minTempC.toFixed(1)}–{exp.maxTempC.toFixed(1)}°C ({exp.tempRangeC.toFixed(2)})
                  </div>
                </div>
                <div className="bg-[#100D0B] border border-stone-800 p-2">
                  <div className="text-[10px] text-stone-400">StdDev / Unc</div>
                  <div className="font-mono-tabular text-stone-100">
                    {exp.stdDevC.toFixed(3)} / ±{exp.uncertaintyC.toFixed(2)} °C
                  </div>
                </div>
                <div className="bg-[#100D0B] border border-stone-800 p-2">
                  <div className="text-[10px] text-stone-400">Pressure</div>
                  <div className="font-mono-tabular text-sky-300 font-semibold">
                    {exp.calculatedPressureKpa.toFixed(2)} kPa
                  </div>
                </div>
                <div className="bg-[#100D0B] border border-stone-800 p-2">
                  <div className="text-[10px] text-stone-400">Est. / Ref Elev</div>
                  <div className="font-mono-tabular text-amber-200 font-semibold">
                    {exp.estimatedElevationM.toFixed(1)} / {exp.referenceElevationM.toFixed(1)} m
                  </div>
                </div>
                <div className="bg-[#100D0B] border border-stone-800 p-2">
                  <div className="text-[10px] text-stone-400">Uncertainty Bounds</div>
                  <div className="font-mono-tabular text-stone-200">
                    {Math.round(exp.minElevationM)}–{Math.round(exp.maxElevationM)} m
                  </div>
                </div>
              </div>

              {exp.tubeReadings.length > 0 && (
                <div className="flex flex-wrap gap-2 text-[11px] font-mono-tabular text-stone-300">
                  {exp.tubeReadings.map((tube) => (
                    <span
                      key={tube.tubeId}
                      className="px-2 py-0.5 bg-[#1B1510] border border-stone-800"
                    >
                      {tube.shortLabel}: {tube.correctedTempC.toFixed(2)} °C
                    </span>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
