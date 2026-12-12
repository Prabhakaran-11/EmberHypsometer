import { useState } from 'react';
import { PLAYABLE_LEVELS } from '../levels/levelRegistry';
import { ACHIEVEMENT_REGISTRY } from '../progression/AchievementRegistry';
import { LEVEL_1_ID, LEVEL_2_ID } from '../progression/LevelProgressionManager';
import { GameCompletionSnapshot } from '../progression/LevelResult';
import { SaveData } from '../utils/storage';

interface LevelSelectModalProps {
  saveData: SaveData | null;
  gameCompletion: GameCompletionSnapshot;
  onSelectLevel: (levelId: string) => void;
  onOpenFinalGameResults: () => void;
  onOpenFinalScientificReport: () => void;
  onClose: () => void;
  onButtonHover: () => void;
}

export function LevelSelectModal({
  saveData,
  gameCompletion,
  onSelectLevel,
  onOpenFinalGameResults,
  onOpenFinalScientificReport,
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

        {gameCompletion.gameCompleted && (
          <div className="border border-[#E3A857]/80 bg-gradient-to-r from-[#241A10] via-[#19130E] to-[#131820] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#F59E0B] font-bold">
                Ember Hypsometer · Journey Complete
              </div>
              <div className="font-display text-sm sm:text-base font-bold text-amber-100">
                {gameCompletion.masteryTitle ?? 'Forge Explorer'} ·{' '}
                <span className="font-mono-tabular text-amber-300">
                  {gameCompletion.totalStarsEarned}/{gameCompletion.maxTotalStars}★ ({gameCompletion.combinedScore ?? 0}/{gameCompletion.maxCombinedScore})
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenFinalScientificReport}
                onMouseEnter={onButtonHover}
                className="min-h-[36px] px-3 py-1.5 bg-[#1D1813] hover:bg-[#2B221A] border border-[#8C6239]/80 text-amber-200 text-xs font-semibold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Scientific Report
              </button>
              <button
                type="button"
                onClick={onOpenFinalGameResults}
                onMouseEnter={onButtonHover}
                className="min-h-[36px] px-3.5 py-1.5 bg-[#D95B16] hover:bg-[#EA6A22] text-stone-950 text-xs font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Final Results
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {PLAYABLE_LEVELS.map((level) => {
            const isLevel1 = level.order === 1;
            const isCompleted = completedIds.includes(level.id);
            const isUnlocked =
              isLevel1 ||
              (completedIds.includes(LEVEL_1_ID) && unlockedIds.includes(level.id));
            const best = bestResults[level.id] ?? null;

            const imgFailed = Boolean(failedImages[level.id]);
            const levelSavedState =
              saveData?.levelStates?.[level.id]?.heatState ??
              (saveData?.currentLevelId === level.id ? saveData?.heatState : undefined);
            const levelElevationSolved = Boolean(levelSavedState?.elevationState?.puzzleSolved);
            const hideTarget =
              (level.id === LEVEL_1_ID || level.id === LEVEL_2_ID) &&
              !levelElevationSolved &&
              !isCompleted;
            const elevationText = hideTarget
              ? 'Surveyed in Forge'
              : `${Math.round(level.elevationMeters)} m`;
            const boilingText = hideTarget
              ? 'Measured in Forge'
              : `${level.ambientBoilingPointC.toFixed(1)} °C`;

            const statusLabel = isCompleted
              ? 'Completed'
              : isUnlocked
                ? 'Available'
                : 'Locked · Complete Level 1 first';

            const canLaunch = isUnlocked;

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
                        ? `Replay Level ${level.order}`
                        : isLevel1
                          ? 'Enter Forge'
                          : 'Enter High Ridge'
                      : 'Locked'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <footer className="flex items-center justify-between gap-4 border-t border-stone-800 pt-3 text-xs text-stone-400">
          <span>
            {gameCompletion.gameCompleted
              ? 'Both expeditions are complete. Replay either Foothill Forge or High Ridge Hearth independently to improve your star rating and score without overwriting the other station.'
              : "Complete The Forge Master's Trial in Level 1 (Foothill Forge) to unlock High Ridge Hearth, where sub-zero winds, compound gearwork, and high-altitude hypsometry await."}
          </span>
        </footer>
      </div>
    </div>
  );
}
