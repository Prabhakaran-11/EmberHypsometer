import {
  ACHIEVEMENT_CATEGORY_LABELS,
  ACHIEVEMENT_RARITY_LABELS,
} from '../../progression/AchievementRegistry';
import { AchievementProgressInfo } from '../../progression/AdvancedAchievementEvaluator';
import { AchievementRarity, AchievementRecord } from '../../progression/LevelResult';

interface AchievementCardProps {
  achievement: AchievementRecord;
  progress: AchievementProgressInfo;
}

const RARITY_STYLES: Readonly<Record<AchievementRarity, string>> = {
  common: 'border-stone-600/80 bg-[#1B1815] text-stone-300',
  uncommon: 'border-emerald-700/75 bg-emerald-950/35 text-emerald-300',
  rare: 'border-sky-600/80 bg-sky-950/35 text-sky-300',
  epic: 'border-purple-500/80 bg-purple-950/35 text-purple-300',
  legendary: 'border-[#E3A857] bg-[#36220E] text-amber-200',
};

function formatUnlockDate(record: AchievementRecord): string {
  if (!record.unlocked) return 'Locked';
  if (record.unlockedAtIso) {
    const parsed = new Date(record.unlockedAtIso);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    }
  }
  if (record.unlockedAtSeconds !== null) {
    return `Unlocked at ${Math.round(record.unlockedAtSeconds)}s active`;
  }
  return 'Unlocked (Legacy Record)';
}

export function AchievementCard({ achievement, progress }: AchievementCardProps) {
  return (
    <article
      className={`border p-3.5 space-y-2.5 transition-colors ${
        achievement.unlocked
          ? 'border-[#E3A857]/85 bg-gradient-to-br from-[#241A11] to-[#130F0C]'
          : 'border-stone-800 bg-[#120F0D]/90 opacity-85'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`shrink-0 w-11 h-11 border flex items-center justify-center font-mono-tabular text-xs font-bold ${
            achievement.unlocked
              ? 'bg-[#3B2613] border-[#E3A857] text-amber-200'
              : 'bg-[#191512] border-stone-700 text-stone-500'
          }`}
        >
          {achievement.badgeSymbol}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <h3
              className={`font-display text-sm font-bold ${
                achievement.unlocked ? 'text-amber-100' : 'text-stone-300'
              }`}
            >
              {achievement.title}
            </h3>
            <span
              className={`font-mono-tabular text-[10px] uppercase tracking-wider px-1.5 py-0.5 border ${RARITY_STYLES[achievement.rarity]}`}
            >
              {ACHIEVEMENT_RARITY_LABELS[achievement.rarity]}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[10px] font-mono-tabular">
            <span className="text-[#D48349]">
              {ACHIEVEMENT_CATEGORY_LABELS[achievement.category]}
            </span>
            <span className="text-stone-600">·</span>
            <span className={achievement.unlocked ? 'text-emerald-300' : 'text-stone-400'}>
              {formatUnlockDate(achievement)}
            </span>
          </div>
        </div>
      </div>

      <p className="text-xs text-stone-300 leading-relaxed">{achievement.description}</p>

      <div className="border-t border-stone-800/80 pt-2 space-y-1.5">
        <div className="text-[11px] text-stone-400">
          <span className="text-stone-300 font-semibold">Requirement:</span>{' '}
          {achievement.requirement}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] font-mono-tabular">
            <span className="text-stone-400">Progress</span>
            <span className={achievement.unlocked ? 'text-amber-300' : 'text-stone-400'}>
              {progress.label} ({progress.pct}%)
            </span>
          </div>
          <div className="h-1.5 bg-[#0C0A09] border border-stone-800 overflow-hidden">
            <div
              className={`h-full ${achievement.unlocked ? 'bg-[#E3A857]' : 'bg-[#8C6239]'}`}
              style={{ width: `${progress.pct}%` }}
            />
          </div>
        </div>
      </div>
    </article>
  );
}
