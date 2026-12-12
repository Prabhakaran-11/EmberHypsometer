import { useEffect } from 'react';
import {
  ACHIEVEMENT_CATEGORY_LABELS,
  ACHIEVEMENT_RARITY_LABELS,
} from '../progression/AchievementRegistry';
import { UnlockedAchievementEvent } from '../progression/LevelResult';

interface AchievementNotificationProps {
  achievement: UnlockedAchievementEvent;
  reducedMotion: boolean;
  onDismiss: () => void;
}

export function AchievementNotification({
  achievement,
  reducedMotion,
  onDismiss,
}: AchievementNotificationProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 5000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [achievement.id, onDismiss]);

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label={`Achievement unlocked: ${achievement.title}`}
      className={`pointer-events-auto relative w-full max-w-sm bg-gradient-to-br from-[#261B12] via-[#17110C] to-[#100B08] border-2 border-[#E3A857] p-3 shadow-[0_14px_40px_rgba(0,0,0,0.85)] flex items-start gap-3 ${
        reducedMotion ? '' : 'animate-eh-panel'
      }`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 left-1 w-2.5 h-2.5 border-t border-l border-[#F59E0B]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 right-1 w-2.5 h-2.5 border-b border-r border-[#F59E0B]"
      />

      {/* Brass Seal Badge */}
      <div className="shrink-0 w-10 h-10 bg-[#3B2613] border border-[#E3A857] flex items-center justify-center font-mono-tabular text-sm font-bold text-amber-200 shadow-inner">
        {achievement.badgeSymbol}
      </div>

      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#F59E0B] font-bold">
            Achievement Unlocked
          </p>
          <span className="font-mono-tabular text-[10px] uppercase tracking-wider px-1.5 py-0.5 border border-[#8C6239]/70 bg-[#1F1711] text-amber-200">
            {ACHIEVEMENT_RARITY_LABELS[achievement.rarity]}
          </span>
        </div>
        <h3 className="font-display text-sm font-bold text-amber-50 truncate">
          {achievement.title}
        </h3>
        <p className="text-xs text-stone-300 leading-snug">{achievement.description}</p>
        <p className="text-[10px] text-stone-400">
          {ACHIEVEMENT_CATEGORY_LABELS[achievement.category]}
        </p>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss achievement notification"
        className="shrink-0 px-1.5 py-0.5 text-xs text-stone-400 hover:text-amber-200 border border-transparent hover:border-[#8C6239]/70 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
      >
        ×
      </button>
    </aside>
  );
}
