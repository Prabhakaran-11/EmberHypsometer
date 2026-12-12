import {
  AnalyticsFilterState,
  AnalyticsSortField,
  SortDirection,
} from '../../analytics/AnalyticsFilterController';
import { PlaythroughRecord, ValidatedExperimentRecord } from '../../analytics/PlaythroughRecord';
import { ElevationAccuracyCategory } from '../../elevation/ElevationState';
import { PLAYABLE_LEVELS } from '../../levels/levelRegistry';

interface AnalyticsFilterBarProps {
  filters: AnalyticsFilterState;
  history: readonly PlaythroughRecord[];
  experiments: readonly ValidatedExperimentRecord[];
  showPlaythroughFilter?: boolean;
  showExperimentFilter?: boolean;
  onChange: (next: AnalyticsFilterState) => void;
  onReset: () => void;
}

export function AnalyticsFilterBar({
  filters,
  history,
  experiments,
  showPlaythroughFilter = true,
  showExperimentFilter = false,
  onChange,
  onReset,
}: AnalyticsFilterBarProps) {
  return (
    <section
      aria-label="Analytics Filters and Sorting"
      className="border border-stone-800 bg-[#130F0C] p-3 space-y-2.5"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        <input
          type="search"
          value={filters.searchQuery}
          onChange={(e) => onChange({ ...filters, searchQuery: e.target.value })}
          placeholder="Search level, rank, experiment..."
          aria-label="Search records"
          className="px-2.5 py-1.5 bg-[#0D0B09] border border-stone-700 text-xs text-stone-100 placeholder:text-stone-500 focus:border-[#D48349] focus:outline-none"
        />

        <select
          value={filters.levelId}
          onChange={(e) => onChange({ ...filters, levelId: e.target.value })}
          aria-label="Filter by level"
          className="px-2.5 py-1.5 bg-[#0D0B09] border border-stone-700 text-xs text-stone-200 focus:border-[#D48349] focus:outline-none"
        >
          <option value="all">All Levels</option>
          {PLAYABLE_LEVELS.map((lvl) => (
            <option key={lvl.id} value={lvl.id}>
              {lvl.shortTitle}
            </option>
          ))}
        </select>

        <select
          value={filters.accuracyCategory}
          onChange={(e) =>
            onChange({
              ...filters,
              accuracyCategory: e.target.value as 'all' | ElevationAccuracyCategory,
            })
          }
          aria-label="Filter by scientific accuracy"
          className="px-2.5 py-1.5 bg-[#0D0B09] border border-stone-700 text-xs text-stone-200 focus:border-[#D48349] focus:outline-none"
        >
          <option value="all">All Accuracy Classes</option>
          <option value="excellent">Excellent</option>
          <option value="good">Good</option>
          <option value="acceptable">Acceptable</option>
          <option value="recalibration_required">Recalibration Required</option>
        </select>

        {showPlaythroughFilter && (
          <select
            value={filters.playthroughId}
            onChange={(e) => onChange({ ...filters, playthroughId: e.target.value })}
            aria-label="Filter by playthrough"
            className="px-2.5 py-1.5 bg-[#0D0B09] border border-stone-700 text-xs text-stone-200 focus:border-[#D48349] focus:outline-none"
          >
            <option value="all">All Playthroughs</option>
            {history.map((run, idx) => (
              <option key={run.playthroughId} value={run.playthroughId}>
                Run #{history.length - idx}: {run.levelName} ({run.score} pts)
              </option>
            ))}
          </select>
        )}

        {showExperimentFilter && (
          <select
            value={filters.experimentId}
            onChange={(e) => onChange({ ...filters, experimentId: e.target.value })}
            aria-label="Filter by experiment"
            className="px-2.5 py-1.5 bg-[#0D0B09] border border-stone-700 text-xs text-stone-200 focus:border-[#D48349] focus:outline-none"
          >
            <option value="all">All Experiments</option>
            {experiments.map((exp) => (
              <option key={exp.experimentKey} value={exp.experimentKey}>
                {exp.experimentName} ({exp.levelName})
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 items-center">
        <label className="flex items-center gap-1.5 text-[11px] text-stone-400">
          <span className="shrink-0">From:</span>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => onChange({ ...filters, dateFrom: e.target.value })}
            aria-label="Filter start date"
            className="w-full px-2 py-1 bg-[#0D0B09] border border-stone-700 text-xs text-stone-200 focus:border-[#D48349] focus:outline-none"
          />
        </label>

        <label className="flex items-center gap-1.5 text-[11px] text-stone-400">
          <span className="shrink-0">To:</span>
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => onChange({ ...filters, dateTo: e.target.value })}
            aria-label="Filter end date"
            className="w-full px-2 py-1 bg-[#0D0B09] border border-stone-700 text-xs text-stone-200 focus:border-[#D48349] focus:outline-none"
          />
        </label>

        <select
          value={filters.sortBy}
          onChange={(e) =>
            onChange({ ...filters, sortBy: e.target.value as AnalyticsSortField })
          }
          aria-label="Sort field"
          className="px-2.5 py-1.5 bg-[#0D0B09] border border-stone-700 text-xs text-stone-200 focus:border-[#D48349] focus:outline-none"
        >
          <option value="date">Sort by Date</option>
          <option value="score">Sort by Score</option>
          <option value="duration">Sort by Duration</option>
          <option value="error">Sort by Elevation Error</option>
        </select>

        <select
          value={filters.sortDirection}
          onChange={(e) =>
            onChange({ ...filters, sortDirection: e.target.value as SortDirection })
          }
          aria-label="Sort direction"
          className="px-2.5 py-1.5 bg-[#0D0B09] border border-stone-700 text-xs text-stone-200 focus:border-[#D48349] focus:outline-none"
        >
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>

        <button
          type="button"
          onClick={onReset}
          className="px-3 py-1.5 bg-[#1D1815] hover:bg-[#2A221D] border border-stone-700 text-xs font-semibold text-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          Reset Filters
        </button>
      </div>
    </section>
  );
}
