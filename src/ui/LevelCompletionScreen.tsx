import { LevelCompletionResult } from '../progression/LevelResult';
import { PerformanceSummary } from './PerformanceSummary';
import { StarRatingDisplay } from './StarRatingDisplay';

interface LevelCompletionScreenProps {
  result: LevelCompletionResult;
  unlockedAchievementCount: number;
  totalAchievementCount: number;
  level2Notice: string;
  reducedMotion: boolean;
  onContinueToLevelSelect: () => void;
  onReplayLevel: () => void;
  onViewJournal: () => void;
  onReturnToMenu: () => void;
  onClose: () => void;
  onStarReveal: (starIndex: number) => void;
  onButtonHover: () => void;
}

export function LevelCompletionScreen({
  result,
  unlockedAchievementCount,
  totalAchievementCount,
  level2Notice,
  reducedMotion,
  onContinueToLevelSelect,
  onReplayLevel,
  onViewJournal,
  onReturnToMenu,
  onClose,
  onStarReveal,
  onButtonHover,
}: LevelCompletionScreenProps) {
  const newUnlockSet = new Set(result.newlyUnlockedAchievementIds);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-completion-title"
      className={`pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#090706]/88 p-3 sm:p-5 ${
        reducedMotion ? '' : 'animate-eh-fade'
      }`}
    >
      <div
        className={`relative w-full max-w-5xl max-h-full overflow-y-auto bg-gradient-to-b from-[#231912] via-[#16100C] to-[#0E0A08] border-2 border-[#C88A4B] shadow-[0_28px_90px_rgba(0,0,0,0.92)] p-4 sm:p-6 space-y-5 ${
          reducedMotion ? '' : 'animate-eh-panel'
        }`}
      >
        {/* Subtle forge ember ambient glow */}
        {!reducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-amber-500/10 via-orange-600/5 to-transparent"
          />
        )}

        {/* Engraved brass corner plates */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1.5 left-1.5 w-4 h-4 border-t-2 border-l-2 border-[#E3A857]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1.5 right-1.5 w-4 h-4 border-t-2 border-r-2 border-[#E3A857]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1.5 left-1.5 w-4 h-4 border-b-2 border-l-2 border-[#E3A857]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1.5 right-1.5 w-4 h-4 border-b-2 border-r-2 border-[#E3A857]"
        />

        {/* Ceremonial Header */}
        <header className="relative flex flex-wrap items-start justify-between gap-3 border-b border-[#8C6239]/70 pb-4">
          <div className="space-y-1">
            <p className="font-mono-tabular text-xs uppercase tracking-[0.26em] text-[#F59E0B] font-bold">
              Level Complete · {result.challengeName}
            </p>
            <h2
              id="level-completion-title"
              className="font-display text-2xl sm:text-3xl font-bold text-amber-50 tracking-wide"
            >
              {result.levelName} Mastered
            </h2>
            <p className="text-xs sm:text-sm text-stone-300">
              All furnace, airflow, gear transmission, barometric boiling, hypsometer calibration, and ISA elevation systems verified.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            onMouseEnter={onButtonHover}
            className="min-h-[36px] px-3 py-1 bg-[#1B1511] hover:bg-[#291E18] border border-stone-700 hover:border-[#D48349] text-stone-200 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Inspect Forge
          </button>
        </header>

        {/* Hero Evaluation Strip: Stars + Score + Elevation Survey Result */}
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-5 bg-[#120D09] border border-[#8C6239]/75 p-4 flex flex-col items-center justify-center text-center space-y-2">
            <StarRatingDisplay
              stars={result.stars}
              rankTitle={result.rankTitle}
              reducedMotion={reducedMotion}
              onStarReveal={onStarReveal}
            />
            <div className="font-mono-tabular text-xs text-stone-300 pt-1">
              Final Trial Score:{' '}
              <strong className="text-amber-300 text-sm">
                {result.scoreBreakdown.normalizedScore} / 100
              </strong>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#EFE0BE] text-[#2A1C11] border-2 border-[#7A542E] p-4 flex flex-col justify-between gap-3 shadow-inner">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8C6239]/45 pb-2">
              <div>
                <span className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#5C4026] font-bold block">
                  Official Barometric Altitude Survey
                </span>
                <h3 className="font-display text-base font-bold text-[#3B2512]">
                  Foothill Forge Verification Seal
                </h3>
              </div>
              <span className="px-2.5 py-1 border border-[#3B6E4C] bg-[#D8E7D2] text-[#1D482B] font-mono-tabular text-xs font-bold">
                {result.accuracyLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono-tabular">
              <div className="border border-[#9C784E] bg-[#E6D3AA] p-2.5">
                <span className="text-[11px] text-[#5C4026] block">Your Elevation</span>
                <strong className="text-lg font-bold text-[#7C1D13]">
                  {result.estimatedElevationM.toFixed(1)} m
                </strong>
              </div>
              <div className="border border-[#9C784E] bg-[#E6D3AA] p-2.5">
                <span className="text-[11px] text-[#5C4026] block">Reference Altitude</span>
                <strong className="text-lg font-bold text-[#1F140A]">
                  {result.referenceElevationM.toFixed(1)} m
                </strong>
              </div>
              <div className="border border-[#9C784E] bg-[#E6D3AA] p-2.5">
                <span className="text-[11px] text-[#5C4026] block">Absolute Error</span>
                <strong className="text-lg font-bold text-[#1D482B]">
                  ±{result.elevationErrorM.toFixed(1)} m
                </strong>
              </div>
            </div>

            <p className="text-xs text-[#4B3420] leading-snug">
              Derived purely from calibrated boiling-point measurements via the Antoine vapor-pressure correlation and Standard Atmosphere hypsometric law.
            </p>
          </div>
        </div>

        {/* Performance Breakdown & Resource Telemetry */}
        <PerformanceSummary
          metrics={result.metrics}
          scoreBreakdown={result.scoreBreakdown}
        />

        {/* Achievements & Level 2 Unlock Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Achievements Earned */}
          <div className="lg:col-span-7 bg-[#15100C] border border-[#8C6239]/70 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-1.5">
              <h3 className="font-display text-sm font-bold text-amber-200">
                Artificer Achievements ({unlockedAchievementCount}/{totalAchievementCount})
              </h3>
              <span className="font-mono-tabular text-[11px] text-stone-400">
                Permanent Honors
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
              {result.unlockedAchievements.map((ach) => {
                const isNew = newUnlockSet.has(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`border p-2 flex items-start gap-2.5 ${
                      ach.unlocked
                        ? isNew
                          ? 'border-[#E3A857] bg-[#261A0E]'
                          : 'border-emerald-700/60 bg-[#121913]'
                        : 'border-stone-800 bg-[#100D0B] opacity-60'
                    }`}
                  >
                    <div
                      className={`shrink-0 w-8 h-8 border flex items-center justify-center font-mono-tabular text-xs font-bold ${
                        ach.unlocked
                          ? 'border-[#E3A857]/80 bg-[#352312] text-amber-200'
                          : 'border-stone-700 bg-[#191512] text-stone-500'
                      }`}
                    >
                      {ach.badgeSymbol}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-xs font-bold text-stone-100 truncate">
                          {ach.title}
                        </span>
                        {isNew && (
                          <span className="font-mono-tabular text-[9px] uppercase px-1 py-0.5 bg-[#D95B16] text-stone-950 font-bold">
                            New
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-stone-400 leading-snug">
                        {ach.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Level 2 Unlock Banner */}
          <div className="lg:col-span-5 bg-gradient-to-br from-[#231910] via-[#17110C] to-[#110C09] border-2 border-[#D48349]/80 p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="inline-block px-2 py-0.5 border border-emerald-500/70 bg-emerald-950/50 text-emerald-200 font-mono-tabular text-[11px] font-bold uppercase tracking-wider">
                Expedition Unlocked
              </div>
              <h3 className="font-display text-lg font-bold text-amber-100">
                Level 02: {result.nextLevelName}
              </h3>
              <p className="text-xs text-stone-300 leading-relaxed">
                With Foothill Forge certified, the alpine route to <strong className="text-amber-200">High Ridge Hearth</strong> (2,400 m elevation · ~92°C boiling point) is now open on your Expedition Dispatch map.
              </p>
            </div>

            <div className="border border-amber-500/50 bg-[#20160D] px-3 py-2 text-xs text-amber-200">
              <strong className="font-mono-tabular uppercase tracking-wider block text-[10px] text-amber-300">
                Development Milestone Notice
              </strong>
              <span>{level2Notice}</span>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#8C6239]/60 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onReplayLevel}
              onMouseEnter={onButtonHover}
              className="min-h-[42px] px-4 py-2 bg-[#1D1815] hover:bg-[#2A221D] border border-stone-700 hover:border-[#B86B35]/75 text-stone-200 text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Replay Level 1
            </button>
            <button
              type="button"
              onClick={onViewJournal}
              onMouseEnter={onButtonHover}
              className="min-h-[42px] px-4 py-2 bg-[#1D1815] hover:bg-[#2A221D] border border-[#8C6239]/75 text-amber-200 text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              View Scientific Journal
            </button>
            <button
              type="button"
              onClick={onReturnToMenu}
              onMouseEnter={onButtonHover}
              className="min-h-[42px] px-4 py-2 bg-[#161311] hover:bg-[#241A15] border border-stone-800 text-stone-300 text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Return to Main Menu
            </button>
          </div>

          <button
            type="button"
            onClick={onContinueToLevelSelect}
            onMouseEnter={onButtonHover}
            className="min-h-[44px] px-6 py-2.5 bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px border border-[#F59E0B] text-stone-950 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Continue to Level Selection
          </button>
        </footer>
      </div>
    </div>
  );
}
