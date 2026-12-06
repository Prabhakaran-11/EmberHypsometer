import { useState } from 'react';
import { PLAYABLE_LEVELS } from '../levels/levelRegistry';
import { ACHIEVEMENT_REGISTRY } from '../progression/AchievementRegistry';
import { LEVEL_2_COMING_SOON_NOTICE } from '../progression/LevelProgressionManager';
import { SaveData } from '../utils/storage';

interface LevelSelectModalProps {
  saveData: SaveData | null;
  onSelectLevel: (levelId: string) => void;
  onClose: () => void;
  onButtonHover: () => void;
}

export function LevelSelectModal({
  saveData,
  onSelectLevel,
  onClose,
  onButtonHover,
}: LevelSelectModalProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const progression = saveData?.progressionState;
  const completedIds = progression?.completedLevelIds ?? saveData?.completedLevelIds ?? [];
  const unlockedIds = progression?.unlockedLevelIds ?? [PLAYABLE_LEVELS[0].id];
  const bestResults = progression?.bestLevelResults ?? {};
  const unlockedAchCount = progression?.unlockedAchievements?.length ?? 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-select-title"
      className="absolute inset-0 z-20 flex items-center justify-center bg-[#090807]/84 p-4 sm:p-6 animate-eh-fade"
    >
      <div className="relative w-full max-w-4xl bg-forged-panel border border-[#8C6239]/80 p-5 sm:p-7 shadow-2xl space-y-5 max-h-full overflow-y-auto animate-eh-panel">
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D48349]/80" />

        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-800 pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#D48349] font-semibold">
              Expedition Dispatch
            </p>
            <h2 id="level-select-title" className="font-display text-2xl font-bold text-stone-50 mt-1">
              Level Selection
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {unlockedAchCount > 0 && (
              <span className="font-mono-tabular text-xs px-2.5 py-1 border border-[#8C6239]/70 bg-[#1B140E] text-amber-200">
                Achievements: {unlockedAchCount}/{ACHIEVEMENT_REGISTRY.length}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              onMouseEnter={onButtonHover}
              className="min-h-[40px] px-4 py-2 bg-[#1D1815] hover:bg-[#2A221D] border border-stone-700 hover:border-[#B86B35]/70 text-stone-200 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Back
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {PLAYABLE_LEVELS.map((level) => {
            const isLevel1 = level.order === 1;
            const isCompleted = completedIds.includes(level.id);
            const isUnlocked =
              isLevel1 ||
              (completedIds.includes(PLAYABLE_LEVELS[0].id) && unlockedIds.includes(level.id));
            const best = bestResults[level.id] ?? null;
            const isPlayableNow = isLevel1;

            const imgFailed = Boolean(failedImages[level.id]);
            const foothillSolved = Boolean(saveData?.heatState?.elevationState?.puzzleSolved);
            const hideFoothillTarget = level.id === 'level-01-foothill-forge' && !foothillSolved && !isCompleted;
            const elevationText = hideFoothillTarget
              ? 'Surveyed in Forge'
              : `${level.elevationMeters} m`;
            const boilingText = hideFoothillTarget
              ? 'Measured in Forge'
              : `${level.ambientBoilingPointC} °C`;

            const statusLabel = isCompleted
              ? 'Completed'
              : isUnlocked
                ? isPlayableNow
                  ? 'Available'
                  : 'Unlocked · Coming Soon'
                : 'Locked · Complete Level 1 first';

            const canLaunch = isUnlocked && isPlayableNow;

            return (
              <article
                key={level.id}
                className={`border flex flex-col justify-between transition-colors duration-150 ${
                  isUnlocked
                    ? 'border-[#8C6239]/65 bg-[#171310]'
                    : 'border-stone-800 bg-[#12100E]/85 opacity-85'
                }`}
              >
                <div>
                  <div className="relative aspect-video w-full bg-[#0D0C0B] overflow-hidden border-b border-stone-800">
                    {level.previewImageUrl && !imgFailed ? (
                      <img
                        src={level.previewImageUrl}
                        alt={`${level.shortTitle} forge preview`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [level.id]: true }))
                        }
                        className={`w-full h-full object-cover ${
                          isUnlocked ? 'brightness-95' : 'grayscale brightness-50'
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#231914] via-[#151210] to-[#0B0A09] p-4 text-center">
                        <span className="font-display text-lg text-amber-300/80">
                          {level.shortTitle}
                        </span>
                        <span className="font-mono-tabular text-xs text-stone-400 mt-1">
                          {elevationText} · {boilingText}
                        </span>
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#171310] via-transparent to-black/35"
                    />
                    {best && (
                      <div className="absolute top-2.5 right-2.5 px-2.5 py-1 bg-[#120D09]/92 border border-[#E3A857] font-mono-tabular text-xs font-bold text-amber-300">
                        {'★'.repeat(best.bestStars)}
                        {'☆'.repeat(3 - best.bestStars)} · {best.bestScore}/100
                      </div>
                    )}
                  </div>

                  <div className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-stone-400">
                      <span className="font-mono-tabular text-amber-400 font-medium">
                        Level 0{level.order}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Difficulty: {level.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{elevationText}</span>
                    </div>

                    <h3 className="font-display text-xl font-bold text-stone-50">
                      {level.shortTitle}
                    </h3>

                    <p className="text-xs sm:text-sm leading-relaxed text-stone-300">
                      {level.description}
                    </p>

                    {best && (
                      <div className="border border-[#8C6239]/60 bg-[#120E0B] p-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-amber-200">
                            Best Rank: {best.bestRankTitle}
                          </span>
                          <span className="font-mono-tabular text-emerald-300 font-semibold">
                            {best.bestScore}/100
                          </span>
                        </div>
                        <div className="font-mono-tabular text-[11px] text-stone-400 flex flex-wrap gap-x-2">
                          <span>Accuracy: {best.bestAccuracyLabel ?? 'Verified'}</span>
                          {best.bestElevationErrorM !== null && (
                            <span>· Best Error: ±{best.bestElevationErrorM.toFixed(1)} m</span>
                          )}
                        </div>
                      </div>
                    )}

                    {!isLevel1 && isUnlocked && (
                      <div className="border border-amber-500/55 bg-[#20160D] px-3 py-2 text-xs text-amber-200">
                        <strong className="font-mono-tabular uppercase tracking-wider block text-[10px] text-amber-300">
                          Coming in the Next Development Phase
                        </strong>
                        <span>{LEVEL_2_COMING_SOON_NOTICE}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-2 border-t border-stone-800/80 flex items-center justify-between gap-3">
                  <span
                    className={`text-xs font-medium ${
                      isCompleted
                        ? 'text-emerald-400'
                        : isUnlocked
                          ? 'text-amber-300'
                          : 'text-stone-500'
                    }`}
                  >
                    {statusLabel}
                  </span>

                  <button
                    type="button"
                    disabled={!canLaunch}
                    onClick={() => {
                      if (canLaunch) onSelectLevel(level.id);
                    }}
                    onMouseEnter={canLaunch ? onButtonHover : undefined}
                    className={`min-h-[40px] px-4 py-2 text-xs font-semibold tracking-wider uppercase transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                      canLaunch
                        ? 'bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px text-stone-950 cursor-pointer'
                        : 'bg-[#1A1715] border border-stone-800 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    {canLaunch
                      ? isCompleted
                        ? 'Replay Level 1'
                        : 'Enter Forge'
                      : isUnlocked
                        ? 'Coming Soon'
                        : 'Locked'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <footer className="flex items-center justify-between gap-4 border-t border-stone-800 pt-3 text-xs text-stone-400">
          <span>
            Complete The Forge Master&apos;s Trial in Level 1 (Foothill Forge) to earn your star rating, unlock achievements, and open the High Ridge Hearth route for the next development phase.
          </span>
        </footer>
      </div>
    </div>
  );
}
