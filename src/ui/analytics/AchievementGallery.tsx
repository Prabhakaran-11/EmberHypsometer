import { useMemo, useState } from 'react';
import {
  AnalyticsFilterController,
  AnalyticsFilterState,
  createDefaultAnalyticsFilterState,
} from '../../analytics/AnalyticsFilterController';
import { CSVExportService } from '../../analytics/CSVExportService';
import { PlayerAnalyticsSnapshot } from '../../analytics/PlayerAnalyticsCoordinator';
import {
  ACHIEVEMENT_CATEGORY_LABELS,
  ACHIEVEMENT_CATEGORY_ORDER,
  ACHIEVEMENT_RARITY_LABELS,
  ACHIEVEMENT_RARITY_ORDER,
} from '../../progression/AchievementRegistry';
import { AdvancedAchievementEvaluator } from '../../progression/AdvancedAchievementEvaluator';
import {
  AchievementCategory,
  AchievementRarity,
  AchievementRecord,
  GameCompletionSnapshot,
} from '../../progression/LevelResult';
import { AchievementCard } from './AchievementCard';

interface AchievementGalleryProps {
  achievements: readonly AchievementRecord[];
  analytics: PlayerAnalyticsSnapshot;
  gameCompletion: GameCompletionSnapshot;
  onOpenAnalytics: () => void;
  onClose: () => void;
  onButtonHover: () => void;
}

const filterController = new AnalyticsFilterController();
const evaluator = new AdvancedAchievementEvaluator();
const csvExporter = new CSVExportService();

export function AchievementGallery({
  achievements,
  analytics,
  gameCompletion,
  onOpenAnalytics,
  onClose,
  onButtonHover,
}: AchievementGalleryProps) {
  const [filters, setFilters] = useState<AnalyticsFilterState>(createDefaultAnalyticsFilterState);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const unlockedCount = useMemo(
    () => achievements.filter((a) => a.unlocked).length,
    [achievements],
  );
  const completionPct =
    achievements.length > 0 ? Math.round((unlockedCount / achievements.length) * 100) : 0;

  const filtered = useMemo(
    () => filterController.filterAchievements(achievements, filters),
    [achievements, filters],
  );

  const handleExportCsv = () => {
    const ok = csvExporter.downloadAchievements(analytics.profile.displayName, achievements);
    setExportNotice(
      ok
        ? 'Downloaded achievement records CSV.'
        : 'CSV export requires a browser download context.',
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievement-gallery-title"
      className="absolute inset-0 z-25 flex items-center justify-center bg-[#090807]/88 p-3 sm:p-6 animate-eh-fade"
    >
      <div className="relative w-full max-w-6xl bg-forged-panel border border-[#8C6239]/85 p-4 sm:p-6 shadow-2xl flex flex-col max-h-full animate-eh-panel">
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D48349]/80" />

        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 pb-4 shrink-0">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#D48349] font-semibold">
              Hall of Accolades · {analytics.profile.displayName}
            </p>
            <h2
              id="achievement-gallery-title"
              className="font-display text-2xl font-bold text-stone-50 mt-0.5"
            >
              Achievement Gallery
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              onMouseEnter={onButtonHover}
              className="min-h-[38px] px-3 py-1.5 bg-[#1D1813] hover:bg-[#2A221A] border border-[#8C6239]/80 text-amber-200 text-xs font-semibold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={onOpenAnalytics}
              onMouseEnter={onButtonHover}
              className="min-h-[38px] px-3 py-1.5 bg-[#161F29] hover:bg-[#212E3D] border border-sky-600/75 text-sky-200 text-xs font-semibold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Analytics Dashboard
            </button>
            <button
              type="button"
              onClick={onClose}
              onMouseEnter={onButtonHover}
              className="min-h-[38px] px-4 py-1.5 bg-[#1D1815] hover:bg-[#2A221D] border border-stone-700 hover:border-[#B86B35]/70 text-stone-200 text-sm font-medium cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Back
            </button>
          </div>
        </header>

        {/* Summary KPI Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-b border-stone-800/80 shrink-0">
          <div className="border border-stone-800 bg-[#14100D] p-3">
            <div className="text-[10px] uppercase tracking-wider text-stone-400">Unlocked</div>
            <div className="font-mono-tabular text-xl font-bold text-amber-300 mt-0.5">
              {unlockedCount} / {achievements.length}
            </div>
          </div>
          <div className="border border-stone-800 bg-[#14100D] p-3">
            <div className="text-[10px] uppercase tracking-wider text-stone-400">Completion</div>
            <div className="font-mono-tabular text-xl font-bold text-stone-100 mt-0.5">
              {completionPct}%
            </div>
          </div>
          <div className="border border-stone-800 bg-[#14100D] p-3">
            <div className="text-[10px] uppercase tracking-wider text-stone-400">
              Legendary / Epic
            </div>
            <div className="font-mono-tabular text-xl font-bold text-purple-300 mt-0.5">
              {
                achievements.filter(
                  (a) => a.unlocked && (a.rarity === 'epic' || a.rarity === 'legendary'),
                ).length
              }{' '}
              /{' '}
              {achievements.filter((a) => a.rarity === 'epic' || a.rarity === 'legendary').length}
            </div>
          </div>
          <div className="border border-stone-800 bg-[#14100D] p-3">
            <div className="text-[10px] uppercase tracking-wider text-stone-400">Showing</div>
            <div className="font-mono-tabular text-xl font-bold text-sky-300 mt-0.5">
              {filtered.length} matching
            </div>
          </div>
        </section>

        {/* Filter & Search Bar */}
        <section
          aria-label="Achievement Filters"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 py-3 border-b border-stone-800/80 shrink-0"
        >
          <input
            type="search"
            value={filters.searchQuery}
            onChange={(e) => setFilters((f) => ({ ...f, searchQuery: e.target.value }))}
            placeholder="Search accolades or rules..."
            aria-label="Search achievements"
            className="px-3 py-2 bg-[#110E0C] border border-stone-700 text-xs text-stone-100 placeholder:text-stone-500 focus:border-[#D48349] focus:outline-none"
          />

          <select
            value={filters.achievementCategory}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                achievementCategory: e.target.value as 'all' | AchievementCategory,
              }))
            }
            aria-label="Filter by category"
            className="px-2.5 py-2 bg-[#110E0C] border border-stone-700 text-xs text-stone-200 focus:border-[#D48349] focus:outline-none"
          >
            <option value="all">All Categories</option>
            {ACHIEVEMENT_CATEGORY_ORDER.map((cat) => (
              <option key={cat} value={cat}>
                {ACHIEVEMENT_CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>

          <select
            value={filters.achievementRarity}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                achievementRarity: e.target.value as 'all' | AchievementRarity,
              }))
            }
            aria-label="Filter by rarity"
            className="px-2.5 py-2 bg-[#110E0C] border border-stone-700 text-xs text-stone-200 focus:border-[#D48349] focus:outline-none"
          >
            <option value="all">All Rarities</option>
            {ACHIEVEMENT_RARITY_ORDER.map((rar) => (
              <option key={rar} value={rar}>
                {ACHIEVEMENT_RARITY_LABELS[rar]}
              </option>
            ))}
          </select>

          <select
            value={filters.achievementStatus}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                achievementStatus: e.target.value as 'all' | 'unlocked' | 'locked',
              }))
            }
            aria-label="Filter by unlock status"
            className="px-2.5 py-2 bg-[#110E0C] border border-stone-700 text-xs text-stone-200 focus:border-[#D48349] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="unlocked">Unlocked Only</option>
            <option value="locked">Locked Only</option>
          </select>

          <button
            type="button"
            onClick={() => setFilters(createDefaultAnalyticsFilterState())}
            onMouseEnter={onButtonHover}
            className="px-3 py-2 bg-[#1D1815] hover:bg-[#2A221D] border border-stone-700 text-xs font-semibold text-stone-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Reset Filters
          </button>
        </section>

        {exportNotice && (
          <p role="status" className="text-xs text-amber-300 pt-2 shrink-0">
            {exportNotice}
          </p>
        )}

        <div className="flex-1 overflow-y-auto pt-3 pr-1">
          {filtered.length === 0 ? (
            <div className="border border-dashed border-stone-800 bg-[#120F0D] p-8 text-center text-xs text-stone-400">
              No achievements match the active filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map((ach) => (
                <AchievementCard
                  key={ach.id}
                  achievement={ach}
                  progress={evaluator.getProgressForAchievement(ach, {
                    lifetime: analytics.lifetime,
                    history: analytics.history,
                    experiments: analytics.validatedExperiments,
                    gameCompletion,
                  })}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
