import { GameCompletionSnapshot } from '../progression/LevelResult';
import { MASTERY_TITLE_TIERS } from '../progression/MasteryTitleRegistry';

interface OverallMasteryDisplayProps {
  gameCompletion: GameCompletionSnapshot;
  compact?: boolean;
}

export function OverallMasteryDisplay({
  gameCompletion,
  compact = false,
}: OverallMasteryDisplayProps) {
  const starCount = Math.max(0, Math.min(gameCompletion.maxTotalStars, gameCompletion.totalStarsEarned));
  const titleText = gameCompletion.masteryTitle ?? 'Expedition In Progress';
  const scoreDisplay =
    gameCompletion.combinedScore !== null ? String(gameCompletion.combinedScore) : '—';
  const pctDisplay =
    gameCompletion.overallPercentage !== null
      ? `(${gameCompletion.overallPercentage.toFixed(1)}%)`
      : '';

  const formatTierRange = (minPct: number): string => {
    if (minPct >= 90) return '90–100%';
    if (minPct >= 80) return '80–89%';
    if (minPct >= 70) return '70–79%';
    if (minPct >= 60) return '60–69%';
    return '<60%';
  };

  return (
    <div className="bg-gradient-to-b from-[#1E1712] via-[#14100C] to-[#0E0B09] border-2 border-[#C88A4B]/85 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#8C6239]/60 pb-3.5">
        <div className="space-y-1">
          <p className="font-mono-tabular text-[11px] uppercase tracking-[0.24em] text-[#E3A857] font-bold">
            {gameCompletion.gameCompleted
              ? 'Complete Expedition Mastery Seal'
              : 'Combined Expedition Progress'}
          </p>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-amber-50 tracking-wide">
            {titleText}
          </h3>
          {gameCompletion.masterySummary && !compact && (
            <p className="text-xs text-stone-300 max-w-xl leading-relaxed">
              {gameCompletion.masterySummary}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono-tabular">
          <div className="px-3 py-2 border border-[#E3A857]/80 bg-[#231910] text-center">
            <span className="block text-[10px] uppercase tracking-wider text-stone-400">
              Combined Score
            </span>
            <strong className="text-lg sm:text-xl font-bold text-amber-300">
              {scoreDisplay}
            </strong>
            <span className="text-xs text-stone-400">
              {' '}
              / {gameCompletion.maxCombinedScore} {pctDisplay}
            </span>
          </div>

          <div className="px-3 py-2 border border-[#E3A857]/80 bg-[#231910] text-center">
            <span className="block text-[10px] uppercase tracking-wider text-stone-400">
              Total Stars
            </span>
            <strong
              className="text-lg sm:text-xl font-bold text-amber-300 tracking-wider"
              aria-label={`${starCount} out of ${gameCompletion.maxTotalStars} stars`}
            >
              {'★'.repeat(starCount)}
              <span className="text-stone-600">
                {'☆'.repeat(Math.max(0, gameCompletion.maxTotalStars - starCount))}
              </span>
            </strong>
            <span className="block text-[10px] text-stone-400">
              {starCount} / {gameCompletion.maxTotalStars} Stars
            </span>
          </div>

          <div className="px-3 py-2 border border-stone-700 bg-[#17120E] text-center">
            <span className="block text-[10px] uppercase tracking-wider text-stone-400">
              Objectives
            </span>
            <strong className="text-lg sm:text-xl font-bold text-emerald-300">
              {gameCompletion.totalCompletedObjectives}
            </strong>
            <span className="text-xs text-stone-400">
              {' '}
              / {gameCompletion.maxTotalObjectives}
            </span>
          </div>
        </div>
      </div>

      {!compact && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono-tabular text-stone-400">
            <span className="uppercase tracking-wider font-semibold text-[#D48349]">
              Mastery Rank Scale
            </span>
            <span>
              {gameCompletion.firstCompletedAt
                ? `First Completed: ${new Date(gameCompletion.firstCompletedAt).toLocaleDateString()}`
                : 'Complete both expeditions to earn your seal'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5">
            {MASTERY_TITLE_TIERS.map((tier) => {
              const isActive =
                gameCompletion.gameCompleted && gameCompletion.masteryTitle === tier.title;
              return (
                <div
                  key={tier.title}
                  className={`border px-2.5 py-2 text-xs ${
                    isActive
                      ? 'border-[#F59E0B] bg-[#2D1F11] text-amber-100'
                      : 'border-stone-800 bg-[#120E0B] text-stone-400'
                  }`}
                >
                  <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#D48349]">
                    {formatTierRange(tier.minPercentage)}
                  </div>
                  <div className="font-display font-bold text-xs mt-0.5 leading-snug">
                    {tier.title}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
