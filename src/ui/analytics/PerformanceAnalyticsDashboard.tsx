import { useMemo, useState } from 'react';
import { PlayerAnalyticsSnapshot } from '../../analytics/PlayerAnalyticsCoordinator';
import {
  ACHIEVEMENT_CATEGORY_LABELS,
  ACHIEVEMENT_CATEGORY_ORDER,
  ACHIEVEMENT_RARITY_LABELS,
  ACHIEVEMENT_RARITY_ORDER,
} from '../../progression/AchievementRegistry';
import {
  AchievementRecord,
  GameCompletionSnapshot,
  PerformanceMetrics,
} from '../../progression/LevelResult';
import { AnalyticsChart } from './AnalyticsChart';
import { DataExportPanel } from './DataExportPanel';
import { GameplayHistoryPanel } from './GameplayHistoryPanel';
import { PersonalRecordsPanel } from './PersonalRecordsPanel';
import { PlayerProfilePanel } from './PlayerProfilePanel';
import { ScientificAnalyticsPanel } from './ScientificAnalyticsPanel';

export type AnalyticsSectionTab =
  | 'overview'
  | 'levels'
  | 'scientific'
  | 'resources'
  | 'mechanical'
  | 'history'
  | 'records'
  | 'achievements';

const SECTION_TABS: readonly { id: AnalyticsSectionTab; label: string; num: string }[] = [
  { id: 'overview', label: 'Player Overview', num: '01' },
  { id: 'levels', label: 'Level Performance', num: '02' },
  { id: 'scientific', label: 'Scientific Analytics', num: '03' },
  { id: 'resources', label: 'Resource Management', num: '04' },
  { id: 'mechanical', label: 'Mechanical Performance', num: '05' },
  { id: 'history', label: 'Gameplay History', num: '06' },
  { id: 'records', label: 'Personal Records', num: '07' },
  { id: 'achievements', label: 'Achievement Analytics', num: '08' },
];

interface PerformanceAnalyticsDashboardProps {
  analytics: PlayerAnalyticsSnapshot;
  achievements: readonly AchievementRecord[];
  currentRunMetrics: PerformanceMetrics;
  currentLevelName: string;
  gameCompletion: GameCompletionSnapshot;
  reducedMotion: boolean;
  onSaveDisplayName: (name: string) => void;
  onRequestResetAll: () => void;
  onOpenAchievementGallery: () => void;
  onClose: () => void;
  onButtonHover: () => void;
}

export function PerformanceAnalyticsDashboard({
  analytics,
  achievements,
  currentRunMetrics,
  currentLevelName,
  gameCompletion,
  reducedMotion,
  onSaveDisplayName,
  onRequestResetAll,
  onOpenAchievementGallery,
  onClose,
  onButtonHover,
}: PerformanceAnalyticsDashboardProps) {
  const [activeTab, setActiveTab] = useState<AnalyticsSectionTab>('overview');

  const chartMap = useMemo(
    () => new Map(analytics.charts.map((c) => [c.id, c])),
    [analytics.charts],
  );

  const unlockedAchCount = achievements.filter((a) => a.unlocked).length;

  const renderOverview = () => (
    <div className="space-y-4">
      <PlayerProfilePanel
        analytics={analytics}
        currentRunMetrics={currentRunMetrics}
        currentLevelName={currentLevelName}
        unlockedAchievementsCount={unlockedAchCount}
        totalAchievementsCount={achievements.length}
        gameCompletion={gameCompletion}
        onSaveDisplayName={onSaveDisplayName}
        onRequestResetAll={onRequestResetAll}
      />

      {/* Deterministic Rule-Based Feedback */}
      <section className="border border-[#8C6239]/75 bg-[#15110E] p-4 space-y-2.5">
        <header>
          <p className="text-[10px] uppercase tracking-[0.18em] text-[#D48349] font-semibold">
            Rule-Based Diagnostics
          </p>
          <h3 className="font-display text-sm font-bold text-stone-100">
            Performance Feedback
          </h3>
        </header>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {analytics.feedback.map((item) => {
            const toneClass =
              item.tone === 'positive'
                ? 'border-emerald-700/70 bg-emerald-950/25 text-emerald-200'
                : item.tone === 'warning'
                  ? 'border-red-700/70 bg-red-950/25 text-red-200'
                  : item.tone === 'advisory'
                    ? 'border-amber-700/70 bg-amber-950/25 text-amber-200'
                    : 'border-stone-800 bg-[#120F0D] text-stone-300';
            return (
              <div key={item.id} className={`border p-3 space-y-1 ${toneClass}`}>
                <div className="text-[10px] font-mono-tabular uppercase tracking-wider opacity-85">
                  {item.category}
                </div>
                <div className="text-xs font-semibold">{item.message}</div>
                <div className="text-[11px] opacity-85">{item.metricDetail}</div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {chartMap.get('chart-02-score-progression') && (
          <AnalyticsChart
            chart={chartMap.get('chart-02-score-progression')!}
            reducedMotion={reducedMotion}
          />
        )}
        {chartMap.get('chart-12-duration') && (
          <AnalyticsChart
            chart={chartMap.get('chart-12-duration')!}
            reducedMotion={reducedMotion}
          />
        )}
      </div>
    </div>
  );

  const renderLevelPerformance = () => (
    <div className="space-y-4">
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">
            Level 1 Best
          </div>
          <div className="font-mono-tabular text-xl font-bold text-amber-300 mt-0.5">
            {gameCompletion.level1Best ? `${gameCompletion.level1Best.bestScore}/100` : 'Unfinished'}
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">
            Level 2 Best
          </div>
          <div className="font-mono-tabular text-xl font-bold text-amber-300 mt-0.5">
            {gameCompletion.level2Best ? `${gameCompletion.level2Best.bestScore}/100` : 'Unfinished'}
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">
            Combined Campaign
          </div>
          <div className="font-mono-tabular text-xl font-bold text-stone-100 mt-0.5">
            {gameCompletion.combinedScore !== null
              ? `${gameCompletion.combinedScore}/200`
              : 'Incomplete'}
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">
            Stars Earned
          </div>
          <div className="font-mono-tabular text-xl font-bold text-amber-200 mt-0.5">
            {gameCompletion.totalStarsEarned}/{gameCompletion.maxTotalStars}★
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {chartMap.get('chart-01-level-performance') && (
          <AnalyticsChart
            chart={chartMap.get('chart-01-level-performance')!}
            reducedMotion={reducedMotion}
          />
        )}
        {chartMap.get('chart-02-score-progression') && (
          <AnalyticsChart
            chart={chartMap.get('chart-02-score-progression')!}
            reducedMotion={reducedMotion}
          />
        )}
        {chartMap.get('chart-12-duration') && (
          <AnalyticsChart
            chart={chartMap.get('chart-12-duration')!}
            reducedMotion={reducedMotion}
          />
        )}
      </div>
    </div>
  );

  const renderResources = () => {
    const { lifetime } = analytics;
    return (
      <div className="space-y-4">
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="border border-stone-800 bg-[#14100D] p-3">
            <div className="text-[10px] uppercase tracking-wider text-stone-400">
              Lifetime Charcoal
            </div>
            <div className="font-mono-tabular text-xl font-bold text-amber-300 mt-0.5">
              {lifetime.charcoalTrackedPlaythroughs > 0
                ? `${lifetime.lifetimeCharcoalConsumed.toFixed(1)} u`
                : 'Unavailable'}
            </div>
          </div>
          <div className="border border-stone-800 bg-[#14100D] p-3">
            <div className="text-[10px] uppercase tracking-wider text-stone-400">
              Lifetime Water
            </div>
            <div className="font-mono-tabular text-xl font-bold text-sky-300 mt-0.5">
              {lifetime.waterTrackedPlaythroughs > 0
                ? `${Math.round(lifetime.lifetimeWaterConsumedMl)} mL`
                : 'Unavailable'}
            </div>
          </div>
          <div className="border border-stone-800 bg-[#14100D] p-3">
            <div className="text-[10px] uppercase tracking-wider text-stone-400">
              Best Charcoal Ratio
            </div>
            <div className="font-mono-tabular text-xl font-bold text-emerald-300 mt-0.5">
              {analytics.personalRecords.lowestCharcoalRatioPct
                ? `${analytics.personalRecords.lowestCharcoalRatioPct.value.toFixed(1)}%`
                : 'Unavailable'}
            </div>
          </div>
          <div className="border border-stone-800 bg-[#14100D] p-3">
            <div className="text-[10px] uppercase tracking-wider text-stone-400">
              Best Water Ratio
            </div>
            <div className="font-mono-tabular text-xl font-bold text-emerald-300 mt-0.5">
              {analytics.personalRecords.lowestWaterRatioPct
                ? `${analytics.personalRecords.lowestWaterRatioPct.value.toFixed(1)}%`
                : 'Unavailable'}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {chartMap.get('chart-07-charcoal') && (
            <AnalyticsChart
              chart={chartMap.get('chart-07-charcoal')!}
              reducedMotion={reducedMotion}
            />
          )}
          {chartMap.get('chart-08-water') && (
            <AnalyticsChart
              chart={chartMap.get('chart-08-water')!}
              reducedMotion={reducedMotion}
            />
          )}
        </div>
      </div>
    );
  };

  const renderMechanical = () => {
    const { lifetime } = analytics;
    return (
      <div className="space-y-4">
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="border border-stone-800 bg-[#14100D] p-3">
            <div className="text-[10px] uppercase tracking-wider text-stone-400">Gear Jams</div>
            <div className="font-mono-tabular text-xl font-bold text-red-300 mt-0.5">
              {lifetime.mechanicalTrackedPlaythroughs > 0
                ? lifetime.totalMechanicalFailures
                : 'Unavailable'}
            </div>
          </div>
          <div className="border border-stone-800 bg-[#14100D] p-3">
            <div className="text-[10px] uppercase tracking-wider text-stone-400">
              Stress Events
            </div>
            <div className="font-mono-tabular text-xl font-bold text-amber-300 mt-0.5">
              {lifetime.mechanicalTrackedPlaythroughs > 0
                ? lifetime.totalEquipmentStressEvents
                : 'Unavailable'}
            </div>
          </div>
          <div className="border border-stone-800 bg-[#14100D] p-3">
            <div className="text-[10px] uppercase tracking-wider text-stone-400">
              Lubrication Uses
            </div>
            <div className="font-mono-tabular text-xl font-bold text-sky-300 mt-0.5">
              {lifetime.mechanicalTrackedPlaythroughs > 0
                ? lifetime.totalMaintenanceApplications
                : 'Unavailable'}
            </div>
          </div>
          <div className="border border-stone-800 bg-[#14100D] p-3">
            <div className="text-[10px] uppercase tracking-wider text-stone-400">
              Overheating Events
            </div>
            <div className="font-mono-tabular text-xl font-bold text-orange-300 mt-0.5">
              {lifetime.overheatTrackedPlaythroughs > 0
                ? lifetime.totalOverheatingEvents
                : 'Unavailable'}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4">
          {chartMap.get('chart-11-mechanical') && (
            <AnalyticsChart
              chart={chartMap.get('chart-11-mechanical')!}
              reducedMotion={reducedMotion}
            />
          )}
        </div>
      </div>
    );
  };

  const renderAchievementAnalytics = () => (
    <div className="space-y-4">
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">Unlocked</div>
          <div className="font-mono-tabular text-xl font-bold text-amber-300 mt-0.5">
            {unlockedAchCount} / {achievements.length}
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">Completion</div>
          <div className="font-mono-tabular text-xl font-bold text-stone-100 mt-0.5">
            {achievements.length > 0
              ? `${Math.round((unlockedAchCount / achievements.length) * 100)}%`
              : '0%'}
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">Legendary</div>
          <div className="font-mono-tabular text-xl font-bold text-amber-200 mt-0.5">
            {achievements.filter((a) => a.rarity === 'legendary' && a.unlocked).length} /{' '}
            {achievements.filter((a) => a.rarity === 'legendary').length}
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3 flex items-center justify-center">
          <button
            type="button"
            onClick={onOpenAchievementGallery}
            onMouseEnter={onButtonHover}
            className="w-full py-2 px-3 bg-[#D95B16] hover:bg-[#EA6A22] text-stone-950 text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            Open Full Gallery
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {chartMap.get('chart-09-achievements') && (
          <AnalyticsChart
            chart={chartMap.get('chart-09-achievements')!}
            reducedMotion={reducedMotion}
          />
        )}

        <section className="border border-[#8C6239]/70 bg-[#14100D] p-4 space-y-3">
          <h4 className="font-display text-sm font-bold text-stone-100">
            Category &amp; Designed Rarity Breakdown
          </h4>
          <div className="space-y-1.5 text-xs">
            {ACHIEVEMENT_CATEGORY_ORDER.map((cat) => {
              const total = achievements.filter((a) => a.category === cat).length;
              const unlocked = achievements.filter(
                (a) => a.category === cat && a.unlocked,
              ).length;
              return (
                <div key={cat} className="flex items-center justify-between gap-2">
                  <span className="text-stone-300">{ACHIEVEMENT_CATEGORY_LABELS[cat]}</span>
                  <span className="font-mono-tabular text-amber-300">
                    {unlocked}/{total}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="border-t border-stone-800 pt-2.5 space-y-1.5 text-xs">
            {ACHIEVEMENT_RARITY_ORDER.map((rar) => {
              const total = achievements.filter((a) => a.rarity === rar).length;
              const unlocked = achievements.filter((a) => a.rarity === rar && a.unlocked).length;
              return (
                <div key={rar} className="flex items-center justify-between gap-2">
                  <span className="text-stone-400">{ACHIEVEMENT_RARITY_LABELS[rar]}</span>
                  <span className="font-mono-tabular text-stone-200">
                    {unlocked}/{total}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="analytics-dashboard-title"
      className="print-report-root absolute inset-0 z-25 flex items-center justify-center bg-[#090807]/90 p-3 sm:p-5 animate-eh-fade"
    >
      <div className="relative w-full max-w-6xl bg-forged-panel border border-[#8C6239]/85 p-4 sm:p-6 shadow-2xl flex flex-col max-h-full animate-eh-panel">
        <span aria-hidden="true" className="no-print pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="no-print pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="no-print pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="no-print pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D48349]/80" />

        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 pb-3.5 shrink-0">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#D48349] font-semibold">
              Scientific Observation Chamber · {analytics.profile.displayName}
            </p>
            <h2
              id="analytics-dashboard-title"
              className="font-display text-2xl font-bold text-stone-50 mt-0.5"
            >
              Performance Analytics
            </h2>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenAchievementGallery}
              onMouseEnter={onButtonHover}
              className="min-h-[38px] px-3 py-1.5 bg-[#1D1813] hover:bg-[#2A221A] border border-[#8C6239]/80 text-amber-200 text-xs font-semibold uppercase tracking-wider cursor-pointer whitespace-nowrap"
            >
              Achievements ({unlockedAchCount}/{achievements.length})
            </button>
            <button
              type="button"
              onClick={onClose}
              onMouseEnter={onButtonHover}
              className="min-h-[38px] px-4 py-1.5 bg-[#1D1815] hover:bg-[#2A221D] border border-stone-700 hover:border-[#B86B35]/70 text-stone-200 text-sm font-medium cursor-pointer whitespace-nowrap"
            >
              Back
            </button>
          </div>
        </header>

        {/* 8-Section Navigation Tabs */}
        <nav
          aria-label="Analytics Sections"
          className="no-print flex flex-wrap gap-1.5 py-3 border-b border-stone-800/80 shrink-0"
        >
          {SECTION_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                onMouseEnter={onButtonHover}
                aria-current={active ? 'page' : undefined}
                className={`px-2.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                  active
                    ? 'bg-[#D95B16] border-[#FFB347]/60 text-stone-950'
                    : 'bg-[#171310] border-stone-800 hover:border-[#B86B35]/70 text-stone-300 hover:text-stone-100'
                }`}
              >
                <span className="font-mono-tabular opacity-75 mr-1">{tab.num}.</span>
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex-1 overflow-y-auto py-4 pr-1 space-y-4">
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'levels' && renderLevelPerformance()}
          {activeTab === 'scientific' && (
            <ScientificAnalyticsPanel analytics={analytics} reducedMotion={reducedMotion} />
          )}
          {activeTab === 'resources' && renderResources()}
          {activeTab === 'mechanical' && renderMechanical()}
          {activeTab === 'history' && <GameplayHistoryPanel analytics={analytics} />}
          {activeTab === 'records' && <PersonalRecordsPanel analytics={analytics} />}
          {activeTab === 'achievements' && renderAchievementAnalytics()}

          <DataExportPanel
            analytics={analytics}
            achievements={achievements}
            onButtonHover={onButtonHover}
          />
        </div>
      </div>
    </div>
  );
}
