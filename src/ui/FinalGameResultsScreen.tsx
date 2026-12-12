import { LEVEL_1_ID, LEVEL_2_ID } from '../progression/LevelProgressionManager';
import { LevelBestResult, LevelCompletionSnapshot } from '../progression/LevelResult';
import { OverallMasteryDisplay } from './OverallMasteryDisplay';

interface FinalGameResultsScreenProps {
  levelCompletion: LevelCompletionSnapshot;
  reducedMotion: boolean;
  onOpenFinalScientificReport: () => void;
  onWatchEnding: () => void;
  onReplayLevel1: () => void;
  onReplayLevel2: () => void;
  onOpenCredits: () => void;
  onReturnToMenu: () => void;
  onClose: () => void;
  onButtonHover: () => void;
}

function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) {
    return 'Unavailable';
  }
  const totalSec = Math.max(0, Math.round(seconds));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return `${hours}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function renderLevelSummaryCard(params: {
  orderLabel: string;
  siteName: string;
  subtitle: string;
  best: LevelBestResult | null;
  accentClass: string;
  replayLabel: string;
  onReplay: () => void;
  onButtonHover: () => void;
}) {
  const { best } = params;
  return (
    <div className="bg-[#14110E] border border-[#8C6239]/75 p-4 flex flex-col justify-between gap-3">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-stone-800 pb-2">
          <div>
            <span className={`font-mono-tabular text-[10px] uppercase tracking-[0.2em] font-bold ${params.accentClass}`}>
              {params.orderLabel}
            </span>
            <h4 className="font-display text-base sm:text-lg font-bold text-amber-50">
              {params.siteName}
            </h4>
            <p className="text-[11px] text-stone-400">{params.subtitle}</p>
          </div>
          {best ? (
            <div className="text-right font-mono-tabular">
              <div className="text-amber-300 text-sm font-bold tracking-wider">
                {'★'.repeat(best.bestStars)}
                <span className="text-stone-600">{'☆'.repeat(3 - best.bestStars)}</span>
              </div>
              <div className="text-xs text-stone-200 font-semibold">{best.bestScore} / 100</div>
            </div>
          ) : (
            <span className="font-mono-tabular text-[11px] text-stone-500">Not Completed</span>
          )}
        </div>

        {best ? (
          <div className="grid grid-cols-2 gap-2 font-mono-tabular text-xs">
            <div className="bg-[#0E0C0A] border border-stone-800 p-2">
              <span className="block text-[10px] uppercase text-stone-400">Best Rank</span>
              <strong className="text-amber-200">{best.bestRankTitle}</strong>
            </div>
            <div className="bg-[#0E0C0A] border border-stone-800 p-2">
              <span className="block text-[10px] uppercase text-stone-400">Elevation Error</span>
              <strong className="text-emerald-300">
                {best.bestElevationErrorM !== null
                  ? `±${best.bestElevationErrorM.toFixed(1)} m`
                  : 'Unavailable'}
              </strong>
            </div>
            <div className="bg-[#0E0C0A] border border-stone-800 p-2">
              <span className="block text-[10px] uppercase text-stone-400">Accuracy Grade</span>
              <strong className="text-stone-100">{best.bestAccuracyLabel ?? 'Verified'}</strong>
            </div>
            <div className="bg-[#0E0C0A] border border-stone-800 p-2">
              <span className="block text-[10px] uppercase text-stone-400">Active Time</span>
              <strong className="text-stone-100">
                {formatDuration(best.bestActiveDurationSeconds ?? null)}
              </strong>
            </div>
            <div className="bg-[#0E0C0A] border border-stone-800 p-2">
              <span className="block text-[10px] uppercase text-stone-400">Charcoal Used</span>
              <strong className="text-stone-200">
                {best.bestCharcoalConsumed !== null && best.bestCharcoalConsumed !== undefined
                  ? `${best.bestCharcoalConsumed.toFixed(1)} u`
                  : 'Unavailable'}
              </strong>
            </div>
            <div className="bg-[#0E0C0A] border border-stone-800 p-2">
              <span className="block text-[10px] uppercase text-stone-400">Water Used</span>
              <strong className="text-stone-200">
                {best.bestWaterConsumedMl !== null && best.bestWaterConsumedMl !== undefined
                  ? `${Math.round(best.bestWaterConsumedMl)} mL`
                  : 'Unavailable'}
              </strong>
            </div>
          </div>
        ) : (
          <p className="text-xs text-stone-400 py-2">
            Complete this station to record verified scientific and efficiency metrics.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-stone-800 pt-2.5">
        <span className="font-mono-tabular text-[11px] text-stone-400">
          {best
            ? `Completions: ${best.completionCount}`
            : 'Status: Pending'}
        </span>
        <button
          type="button"
          onClick={params.onReplay}
          onMouseEnter={params.onButtonHover}
          className="min-h-[36px] px-3.5 py-1.5 bg-[#1F1812] hover:bg-[#2E231A] border border-[#B86B35]/80 text-amber-200 text-xs font-semibold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          {params.replayLabel}
        </button>
      </div>
    </div>
  );
}

export function FinalGameResultsScreen({
  levelCompletion,
  reducedMotion,
  onOpenFinalScientificReport,
  onWatchEnding,
  onReplayLevel1,
  onReplayLevel2,
  onOpenCredits,
  onReturnToMenu,
  onClose,
  onButtonHover,
}: FinalGameResultsScreenProps) {
  const gameCompletion = levelCompletion.gameCompletion;
  const level1Best = gameCompletion.level1Best ?? levelCompletion.bestLevelResults[LEVEL_1_ID] ?? null;
  const level2Best = gameCompletion.level2Best ?? levelCompletion.bestLevelResults[LEVEL_2_ID] ?? null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="final-game-results-title"
      className={`pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#070605]/92 p-3 sm:p-5 ${
        reducedMotion ? '' : 'animate-eh-fade'
      }`}
    >
      <div
        className={`relative w-full max-w-5xl max-h-full overflow-y-auto bg-gradient-to-b from-[#1D1610] via-[#130F0C] to-[#0B0907] border-2 border-[#E3A857] shadow-[0_28px_90px_rgba(0,0,0,0.95)] p-4 sm:p-6 space-y-5 ${
          reducedMotion ? '' : 'animate-eh-panel'
        }`}
      >
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-4 h-4 border-t-2 border-l-2 border-[#F59E0B]" />
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-4 h-4 border-t-2 border-r-2 border-[#F59E0B]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-4 h-4 border-b-2 border-l-2 border-[#F59E0B]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-4 h-4 border-b-2 border-r-2 border-[#F59E0B]" />

        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#8C6239]/70 pb-4">
          <div className="space-y-1">
            <p className="font-mono-tabular text-xs uppercase tracking-[0.26em] text-[#F59E0B] font-bold">
              {gameCompletion.gameCompleted
                ? 'Ember Hypsometer · Complete Expedition Ledger'
                : 'Ember Hypsometer · Expedition Progress Summary'}
            </p>
            <h2
              id="final-game-results-title"
              className="font-display text-2xl sm:text-3xl font-bold text-amber-50 tracking-wide"
            >
              Final Game Results
            </h2>
            <p className="text-xs sm:text-sm text-stone-300">
              Combined mastery across Foothill Forge and High Ridge Hearth—authentic scores, resource totals, and permanent honors.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            onMouseEnter={onButtonHover}
            className="min-h-[38px] px-4 py-1.5 bg-[#1D1713] hover:bg-[#2B221B] border border-stone-700 hover:border-[#D48349] text-stone-200 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Close
          </button>
        </header>

        {/* Overall Mastery Display */}
        <OverallMasteryDisplay gameCompletion={gameCompletion} />

        {/* Level 1 & Level 2 Side-by-Side Summaries */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {renderLevelSummaryCard({
            orderLabel: 'Level 01 · Valley Station',
            siteName: 'Foothill Forge',
            subtitle: '50 Objectives · The Forge Master\'s Trial',
            best: level1Best,
            accentClass: 'text-[#E3A857]',
            replayLabel: 'Replay Level 1',
            onReplay: onReplayLevel1,
            onButtonHover,
          })}
          {renderLevelSummaryCard({
            orderLabel: 'Level 02 · Alpine Summit',
            siteName: 'High Ridge Hearth',
            subtitle: '60 Objectives · The Summit Master\'s Trial',
            best: level2Best,
            accentClass: 'text-sky-300',
            replayLabel: 'Replay Level 2',
            onReplay: onReplayLevel2,
            onButtonHover,
          })}
        </div>

        {/* Combined Expedition Totals (Honest null handling) */}
        <section className="bg-[#EFE0BE] text-[#2A1C11] border-2 border-[#7A542E] p-3.5 sm:p-4 space-y-2 shadow-inner">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8C6239]/45 pb-1.5">
            <h3 className="font-display text-sm font-bold text-[#3B2512]">
              Combined Expedition Resource &amp; Time Totals
            </h3>
            <span className="font-mono-tabular text-[11px] text-[#5C4026]">
              Aggregated only from verified station records
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono-tabular">
            <div className="border border-[#9C784E] bg-[#E6D3AA] p-2.5">
              <span className="block text-[10px] uppercase tracking-wider text-[#5C4026] font-semibold">
                Total Active Duration
              </span>
              <strong className="text-base font-bold text-[#1F140A]">
                {formatDuration(gameCompletion.totalActiveDurationSeconds)}
              </strong>
            </div>
            <div className="border border-[#9C784E] bg-[#E6D3AA] p-2.5">
              <span className="block text-[10px] uppercase tracking-wider text-[#5C4026] font-semibold">
                Combined Charcoal Consumed
              </span>
              <strong className="text-base font-bold text-[#1F140A]">
                {gameCompletion.combinedCharcoalConsumed !== null
                  ? `${gameCompletion.combinedCharcoalConsumed.toFixed(1)} units`
                  : 'Unavailable'}
              </strong>
            </div>
            <div className="border border-[#9C784E] bg-[#E6D3AA] p-2.5">
              <span className="block text-[10px] uppercase tracking-wider text-[#5C4026] font-semibold">
                Combined Water Consumed
              </span>
              <strong className="text-base font-bold text-[#1F140A]">
                {gameCompletion.combinedWaterConsumedMl !== null
                  ? `${Math.round(gameCompletion.combinedWaterConsumedMl)} mL`
                  : 'Unavailable'}
              </strong>
            </div>
          </div>
        </section>

        {/* Full 20-Achievement Gallery */}
        <section className="bg-[#120E0B] border border-[#8C6239]/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-2">
            <h3 className="font-display text-sm sm:text-base font-bold text-amber-200">
              Artificer &amp; Scientist Honors ({levelCompletion.unlockedAchievementCount}/
              {levelCompletion.totalAchievementCount})
            </h3>
            <span className="font-mono-tabular text-[11px] text-stone-400">
              Permanent Across Replays
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 max-h-60 overflow-y-auto pr-1">
            {levelCompletion.achievements.map((ach) => (
              <div
                key={ach.id}
                className={`border p-2.5 flex items-start gap-2.5 ${
                  ach.unlocked
                    ? 'border-[#C88A4B]/75 bg-[#1D150E]'
                    : 'border-stone-800/90 bg-[#0F0C0A] opacity-60'
                }`}
              >
                <div
                  className={`shrink-0 w-7 h-7 border flex items-center justify-center font-mono-tabular text-[11px] font-bold ${
                    ach.unlocked
                      ? 'border-[#E3A857] bg-[#362311] text-amber-200'
                      : 'border-stone-700 bg-stone-900 text-stone-500'
                  }`}
                >
                  {ach.badgeSymbol}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-xs font-bold text-stone-100 leading-tight">
                    {ach.title}
                  </div>
                  <p className="text-[11px] text-stone-400 leading-snug mt-0.5">
                    {ach.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Action Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#8C6239]/60 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onWatchEnding}
              onMouseEnter={onButtonHover}
              className="min-h-[40px] px-4 py-2 bg-[#17202A] hover:bg-[#223040] border border-sky-600/75 text-sky-200 text-xs font-semibold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Watch Ending Sequence
            </button>
            <button
              type="button"
              onClick={onOpenCredits}
              onMouseEnter={onButtonHover}
              className="min-h-[40px] px-4 py-2 bg-[#1A1512] hover:bg-[#261E19] border border-stone-700 hover:border-[#B86B35]/75 text-stone-200 text-xs font-semibold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Credits
            </button>
            <button
              type="button"
              onClick={onReturnToMenu}
              onMouseEnter={onButtonHover}
              className="min-h-[40px] px-4 py-2 bg-[#151210] hover:bg-[#221B16] border border-stone-800 text-stone-300 text-xs font-semibold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Main Menu
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenFinalScientificReport}
            onMouseEnter={onButtonHover}
            className="min-h-[44px] px-6 py-2.5 bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px border border-[#F59E0B] text-stone-950 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Open Final Scientific Report
          </button>
        </footer>
      </div>
    </div>
  );
}
