import { useEffect, useState } from 'react';
import { PlayerAnalyticsSnapshot } from '../../analytics/PlayerAnalyticsCoordinator';
import { MAX_PLAYER_DISPLAY_NAME_LENGTH } from '../../analytics/PlayerProfileState';
import {
  GameCompletionSnapshot,
  PerformanceMetrics,
} from '../../progression/LevelResult';

interface PlayerProfilePanelProps {
  analytics: PlayerAnalyticsSnapshot;
  currentRunMetrics: PerformanceMetrics;
  currentLevelName: string;
  unlockedAchievementsCount: number;
  totalAchievementsCount: number;
  gameCompletion: GameCompletionSnapshot;
  onSaveDisplayName: (name: string) => void;
  onRequestResetAll: () => void;
}

function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return 'Unavailable';
  const rounded = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(rounded / 3600);
  const mins = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function PlayerProfilePanel({
  analytics,
  currentRunMetrics,
  currentLevelName,
  unlockedAchievementsCount,
  totalAchievementsCount,
  gameCompletion,
  onSaveDisplayName,
  onRequestResetAll,
}: PlayerProfilePanelProps) {
  const [nameInput, setNameInput] = useState(analytics.profile.displayName);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setNameInput(analytics.profile.displayName);
  }, [analytics.profile.displayName]);

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    onSaveDisplayName(nameInput);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const { lifetime, personalRecords } = analytics;
  const createdDate = new Date(analytics.profile.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="space-y-4">
      {/* Profile Identity Card */}
      <section className="border border-[#8C6239]/80 bg-[#15110E] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[10px] uppercase tracking-[0.2em] text-[#D48349] font-semibold">
            Artificer Profile · Created {createdDate}
          </div>
          <h3 className="font-display text-lg font-bold text-amber-100">
            {analytics.profile.displayName}
          </h3>
          <p className="text-xs text-stone-400">
            Highest Mastery:{' '}
            <span className="text-amber-300 font-semibold">
              {personalRecords.highestMasteryTitle?.value ??
                gameCompletion.bestMasteryTitle ??
                'Unranked (Complete Campaign)'}
            </span>
          </p>
        </div>

        <form onSubmit={handleSave} className="flex flex-wrap items-center gap-2">
          <label htmlFor="player-display-name" className="sr-only">
            Player Display Name
          </label>
          <input
            id="player-display-name"
            type="text"
            maxLength={MAX_PLAYER_DISPLAY_NAME_LENGTH}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            className="px-3 py-1.5 bg-[#0D0B09] border border-stone-700 text-xs text-stone-100 focus:border-[#D48349] focus:outline-none"
            placeholder="Artificer Name"
          />
          <button
            type="submit"
            className="px-3 py-1.5 bg-[#D95B16] hover:bg-[#EA6A22] text-stone-950 text-xs font-bold uppercase tracking-wider cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Save Name
          </button>
          <button
            type="button"
            onClick={onRequestResetAll}
            className="px-3 py-1.5 bg-[#26120E] hover:bg-[#3A1913] border border-red-800/70 text-red-200 text-xs font-semibold uppercase tracking-wider cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Reset All Player Data
          </button>
          {savedNotice && (
            <span role="status" className="text-xs text-emerald-300 font-medium">
              Saved
            </span>
          )}
        </form>
      </section>

      {/* Three Distinct Stat Columns: Lifetime vs Current Playthrough vs Personal Bests */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 1. Lifetime Statistics */}
        <section className="border border-stone-800 bg-[#13100D] p-4 space-y-2.5">
          <header className="border-b border-stone-800 pb-2">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#D48349] font-semibold">
              Cumulative Career
            </p>
            <h4 className="font-display text-sm font-bold text-stone-100">Lifetime Statistics</h4>
          </header>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Active Gameplay Duration</dt>
              <dd className="font-mono-tabular text-stone-100">
                {lifetime.durationTrackedPlaythroughs > 0
                  ? formatDuration(lifetime.totalActiveDurationSeconds)
                  : 'No tracked runs'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Completed Playthroughs</dt>
              <dd className="font-mono-tabular text-stone-100">{lifetime.totalCompletedPlaythroughs}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Completed Campaigns</dt>
              <dd className="font-mono-tabular text-stone-100">{lifetime.totalCompletedCampaigns}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Objectives Completed (Cumulative)</dt>
              <dd className="font-mono-tabular text-stone-100">{lifetime.totalObjectivesCompleted}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Valid Scientific Experiments</dt>
              <dd className="font-mono-tabular text-sky-300">{lifetime.totalValidExperiments}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Achievements Unlocked</dt>
              <dd className="font-mono-tabular text-amber-300">
                {unlockedAchievementsCount}/{totalAchievementsCount}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Total Stars Earned (Best)</dt>
              <dd className="font-mono-tabular text-amber-300">
                {gameCompletion.totalStarsEarned}/{gameCompletion.maxTotalStars}★
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Lifetime Charcoal Consumed</dt>
              <dd className="font-mono-tabular text-stone-100">
                {lifetime.charcoalTrackedPlaythroughs > 0
                  ? `${lifetime.lifetimeCharcoalConsumed.toFixed(1)} u`
                  : 'Unavailable'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Lifetime Water Consumed</dt>
              <dd className="font-mono-tabular text-stone-100">
                {lifetime.waterTrackedPlaythroughs > 0
                  ? `${Math.round(lifetime.lifetimeWaterConsumedMl)} mL`
                  : 'Unavailable'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Mechanical Failures / Jams</dt>
              <dd className="font-mono-tabular text-stone-100">
                {lifetime.mechanicalTrackedPlaythroughs > 0
                  ? lifetime.totalMechanicalFailures
                  : 'Unavailable'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Overheating Events</dt>
              <dd className="font-mono-tabular text-stone-100">
                {lifetime.overheatTrackedPlaythroughs > 0
                  ? lifetime.totalOverheatingEvents
                  : 'Unavailable'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Hints Used</dt>
              <dd className="font-mono-tabular text-stone-100">
                {lifetime.hintsTrackedPlaythroughs > 0 ? lifetime.totalHintsUsed : 'Unavailable'}
              </dd>
            </div>
          </dl>
        </section>

        {/* 2. Current Playthrough */}
        <section className="border border-stone-800 bg-[#13100D] p-4 space-y-2.5">
          <header className="border-b border-stone-800 pb-2">
            <p className="text-[10px] uppercase tracking-[0.18em] text-sky-400 font-semibold">
              Active Session · {currentLevelName}
            </p>
            <h4 className="font-display text-sm font-bold text-stone-100">Current Playthrough</h4>
          </header>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Session Active Time</dt>
              <dd className="font-mono-tabular text-stone-100">
                {formatDuration(currentRunMetrics.activeDurationSeconds)}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Session Objectives</dt>
              <dd className="font-mono-tabular text-stone-100">
                {currentRunMetrics.completedObjectivesCount}/{currentRunMetrics.totalObjectivesCount}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Charcoal Consumed</dt>
              <dd className="font-mono-tabular text-stone-100">
                {currentRunMetrics.totalCharcoalConsumed !== null
                  ? `${currentRunMetrics.totalCharcoalConsumed.toFixed(1)} u`
                  : 'Unavailable'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Water Consumed</dt>
              <dd className="font-mono-tabular text-stone-100">
                {currentRunMetrics.totalWaterConsumedMl !== null
                  ? `${Math.round(currentRunMetrics.totalWaterConsumedMl)} mL`
                  : 'Unavailable'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Current Elevation Error</dt>
              <dd className="font-mono-tabular text-sky-300">
                {currentRunMetrics.elevationErrorM !== null
                  ? `±${currentRunMetrics.elevationErrorM.toFixed(1)} m`
                  : 'Not submitted'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Overheating Events</dt>
              <dd className="font-mono-tabular text-stone-100">
                {currentRunMetrics.furnaceOverheatEvents ?? 'Unavailable'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Gear Failures</dt>
              <dd className="font-mono-tabular text-stone-100">
                {currentRunMetrics.gearFailureEvents ?? 'Unavailable'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Hints Used</dt>
              <dd className="font-mono-tabular text-stone-100">
                {currentRunMetrics.migratedPartialStats ? 'Unavailable' : currentRunMetrics.hintsUsed}
              </dd>
            </div>
          </dl>
        </section>

        {/* 3. Personal Best Highlights */}
        <section className="border border-stone-800 bg-[#13100D] p-4 space-y-2.5">
          <header className="border-b border-stone-800 pb-2">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#E3A857] font-semibold">
              Verified Benchmarks
            </p>
            <h4 className="font-display text-sm font-bold text-stone-100">Personal Best Records</h4>
          </header>
          <dl className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Best Level 1 Score</dt>
              <dd className="font-mono-tabular text-amber-300">
                {personalRecords.highestLevel1Score
                  ? `${personalRecords.highestLevel1Score.value}/100`
                  : 'Not completed'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Best Level 2 Score</dt>
              <dd className="font-mono-tabular text-amber-300">
                {personalRecords.highestLevel2Score
                  ? `${personalRecords.highestLevel2Score.value}/100`
                  : 'Not completed'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Combined Best Campaign</dt>
              <dd className="font-mono-tabular text-amber-200">
                {personalRecords.highestCombinedCampaignScore
                  ? `${personalRecords.highestCombinedCampaignScore.value}/200`
                  : 'Incomplete'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Most Accurate Elevation</dt>
              <dd className="font-mono-tabular text-emerald-300">
                {personalRecords.lowestElevationError
                  ? `±${personalRecords.lowestElevationError.value.toFixed(1)} m`
                  : 'Not recorded'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Fastest Level 1</dt>
              <dd className="font-mono-tabular text-stone-100">
                {personalRecords.fastestLevel1Completion
                  ? formatDuration(personalRecords.fastestLevel1Completion.value)
                  : 'Unavailable'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-stone-400">Fastest Level 2</dt>
              <dd className="font-mono-tabular text-stone-100">
                {personalRecords.fastestLevel2Completion
                  ? formatDuration(personalRecords.fastestLevel2Completion.value)
                  : 'Unavailable'}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
