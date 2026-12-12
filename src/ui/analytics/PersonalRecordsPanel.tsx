import { PersonalRecordEntry } from '../../analytics/PlaythroughRecord';
import { PlayerAnalyticsSnapshot } from '../../analytics/PlayerAnalyticsCoordinator';

interface PersonalRecordsPanelProps {
  analytics: PlayerAnalyticsSnapshot;
}

function formatRecordDate(iso?: string): string {
  if (!iso) return 'Not yet achieved';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
}

export function PersonalRecordsPanel({ analytics }: PersonalRecordsPanelProps) {
  const pr = analytics.personalRecords;

  const cards: Array<{
    title: string;
    value: string;
    entry: PersonalRecordEntry<string | number> | null;
    note: string;
  }> = [
    {
      title: 'Highest Level 1 Score',
      value: pr.highestLevel1Score ? `${pr.highestLevel1Score.value} / 100` : 'Unavailable',
      entry: pr.highestLevel1Score,
      note: 'Foothill Forge 100-point rubric',
    },
    {
      title: 'Highest Level 2 Score',
      value: pr.highestLevel2Score ? `${pr.highestLevel2Score.value} / 100` : 'Unavailable',
      entry: pr.highestLevel2Score,
      note: 'High Ridge Hearth 100-point rubric',
    },
    {
      title: 'Highest Combined Campaign Score',
      value: pr.highestCombinedCampaignScore
        ? `${pr.highestCombinedCampaignScore.value} / 200`
        : 'Unavailable',
      entry: pr.highestCombinedCampaignScore,
      note: 'Best Level 1 + Best Level 2',
    },
    {
      title: 'Fastest Valid Level 1 Completion',
      value: pr.fastestLevel1Completion
        ? formatDuration(pr.fastestLevel1Completion.value)
        : 'Unavailable',
      entry: pr.fastestLevel1Completion,
      note: 'Active unpaused Foothill time',
    },
    {
      title: 'Fastest Valid Level 2 Completion',
      value: pr.fastestLevel2Completion
        ? formatDuration(pr.fastestLevel2Completion.value)
        : 'Unavailable',
      entry: pr.fastestLevel2Completion,
      note: 'Active unpaused High Ridge time',
    },
    {
      title: 'Lowest Elevation Measurement Error',
      value: pr.lowestElevationError
        ? `±${pr.lowestElevationError.value.toFixed(1)} m`
        : 'Unavailable',
      entry: pr.lowestElevationError,
      note: 'Submitted valid survey accuracy',
    },
    {
      title: 'Lowest Charcoal Consumption',
      value: pr.lowestCharcoalRatioPct
        ? `${pr.lowestCharcoalRatioPct.value.toFixed(1)}% of budget`
        : 'Unavailable',
      entry: pr.lowestCharcoalRatioPct,
      note: `L1: ${pr.lowestLevel1Charcoal ? `${pr.lowestLevel1Charcoal.value.toFixed(1)}/100 u` : '—'} · L2: ${pr.lowestLevel2Charcoal ? `${pr.lowestLevel2Charcoal.value.toFixed(1)}/80 u` : '—'}`,
    },
    {
      title: 'Lowest Water Consumption',
      value: pr.lowestWaterRatioPct
        ? `${pr.lowestWaterRatioPct.value.toFixed(1)}% of budget`
        : 'Unavailable',
      entry: pr.lowestWaterRatioPct,
      note: `L1: ${pr.lowestLevel1WaterMl ? `${Math.round(pr.lowestLevel1WaterMl.value)}/3750 mL` : '—'} · L2: ${pr.lowestLevel2WaterMl ? `${Math.round(pr.lowestLevel2WaterMl.value)}/3150 mL` : '—'}`,
    },
    {
      title: 'Best Mechanical Performance',
      value: pr.bestMechanicalPerformance
        ? pr.bestMechanicalPerformance.detail
        : 'Unavailable',
      entry: pr.bestMechanicalPerformance,
      note: 'Lowest jams & equipment stress events',
    },
    {
      title: 'Highest Scientific Accuracy',
      value: pr.highestScientificAccuracy
        ? pr.highestScientificAccuracy.detail
        : 'Unavailable',
      entry: pr.highestScientificAccuracy,
      note: 'Verified against level reference',
    },
    {
      title: 'Highest Star Rating',
      value: pr.highestStarRating ? pr.highestStarRating.detail : 'Unavailable',
      entry: pr.highestStarRating,
      note: 'Best single-level or campaign star total',
    },
    {
      title: 'Highest Mastery Title',
      value: pr.highestMasteryTitle ? pr.highestMasteryTitle.value : 'Unavailable',
      entry: pr.highestMasteryTitle,
      note: 'Overall campaign mastery classification',
    },
  ];

  const earnedCount = cards.filter((c) => c.entry !== null).length;

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">Records Set</div>
          <div className="font-mono-tabular text-xl font-bold text-amber-300 mt-0.5">
            {earnedCount} / {cards.length}
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">
            L1 Best Error
          </div>
          <div className="font-mono-tabular text-xl font-bold text-sky-300 mt-0.5">
            {pr.lowestLevel1ElevationError
              ? `±${pr.lowestLevel1ElevationError.value.toFixed(1)} m`
              : 'Unavailable'}
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">
            L2 Best Error
          </div>
          <div className="font-mono-tabular text-xl font-bold text-sky-300 mt-0.5">
            {pr.lowestLevel2ElevationError
              ? `±${pr.lowestLevel2ElevationError.value.toFixed(1)} m`
              : 'Unavailable'}
          </div>
        </div>
        <div className="border border-stone-800 bg-[#14100D] p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">
            Campaign Best
          </div>
          <div className="font-mono-tabular text-xl font-bold text-amber-200 mt-0.5">
            {pr.highestCombinedCampaignScore
              ? `${pr.highestCombinedCampaignScore.value}/200`
              : 'Incomplete'}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {cards.map((card) => (
          <article
            key={card.title}
            className={`border p-3.5 space-y-1.5 ${
              card.entry
                ? 'border-[#8C6239]/80 bg-[#15110E]'
                : 'border-stone-800 bg-[#120F0D] opacity-80'
            }`}
          >
            <div className="text-[10px] uppercase tracking-wider text-[#D48349] font-semibold">
              {card.title}
            </div>
            <div className="font-mono-tabular text-lg font-bold text-amber-100">
              {card.value}
            </div>
            <div className="text-[11px] text-stone-400">{card.note}</div>
            <div className="border-t border-stone-800/80 pt-1.5 flex items-center justify-between gap-2 text-[10px] font-mono-tabular text-stone-400">
              <span>{card.entry ? card.entry.levelName : 'No verified record'}</span>
              <span>{formatRecordDate(card.entry?.achievedAt)}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
