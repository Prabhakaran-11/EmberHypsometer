import { useState } from 'react';
import { CSVExportService } from '../../analytics/CSVExportService';
import { PlayerAnalyticsSnapshot } from '../../analytics/PlayerAnalyticsCoordinator';
import { AchievementRecord } from '../../progression/LevelResult';

interface DataExportPanelProps {
  analytics: PlayerAnalyticsSnapshot;
  achievements: readonly AchievementRecord[];
  onButtonHover: () => void;
}

const csvService = new CSVExportService();

export function DataExportPanel({
  analytics,
  achievements,
  onButtonHover,
}: DataExportPanelProps) {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const playerName = analytics.profile.displayName;

  const notifyExport = (ok: boolean, label: string, emptyHint: string) => {
    setStatusMessage(ok ? `Exported ${label} CSV.` : emptyHint);
  };

  return (
    <section
      aria-label="Local CSV Export and Print Summary"
      className="no-print border border-[#8C6239]/75 bg-[#14100D] p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
    >
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D48349]">
          Local Data Export &amp; Print Ledger
        </h3>
        <p className="text-[11px] text-stone-400 mt-0.5">
          Formula-injection-safe CSV downloads generated locally in your browser from verified records.
        </p>
        {statusMessage && (
          <p role="status" className="text-xs text-amber-300 mt-1">
            {statusMessage}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            notifyExport(
              csvService.downloadGameplayHistory(playerName, analytics.history),
              'Gameplay History',
              'No completed playthrough records available to export.',
            )
          }
          onMouseEnter={onButtonHover}
          className="px-3 py-1.5 bg-[#1D1813] hover:bg-[#2A221A] border border-stone-700 hover:border-[#D48349] text-stone-200 text-[11px] font-semibold uppercase tracking-wider cursor-pointer"
        >
          History CSV ({analytics.history.length})
        </button>

        <button
          type="button"
          onClick={() =>
            notifyExport(
              csvService.downloadScientificExperiments(
                playerName,
                analytics.validatedExperiments,
              ),
              'Scientific Experiments',
              'No validated scientific experiments available to export.',
            )
          }
          onMouseEnter={onButtonHover}
          className="px-3 py-1.5 bg-[#1D1813] hover:bg-[#2A221A] border border-stone-700 hover:border-[#D48349] text-stone-200 text-[11px] font-semibold uppercase tracking-wider cursor-pointer"
        >
          Experiments CSV ({analytics.validatedExperiments.length})
        </button>

        <button
          type="button"
          onClick={() =>
            notifyExport(
              csvService.downloadAchievements(playerName, achievements),
              'Achievements',
              'CSV download unavailable.',
            )
          }
          onMouseEnter={onButtonHover}
          className="px-3 py-1.5 bg-[#1D1813] hover:bg-[#2A221A] border border-stone-700 hover:border-[#D48349] text-stone-200 text-[11px] font-semibold uppercase tracking-wider cursor-pointer"
        >
          Achievements CSV
        </button>

        <button
          type="button"
          onClick={() =>
            notifyExport(
              csvService.downloadPersonalRecords(playerName, analytics.personalRecords),
              'Personal Records',
              'CSV download unavailable.',
            )
          }
          onMouseEnter={onButtonHover}
          className="px-3 py-1.5 bg-[#1D1813] hover:bg-[#2A221A] border border-stone-700 hover:border-[#D48349] text-stone-200 text-[11px] font-semibold uppercase tracking-wider cursor-pointer"
        >
          Records CSV
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          onMouseEnter={onButtonHover}
          className="px-3 py-1.5 bg-[#D95B16] hover:bg-[#EA6A22] text-stone-950 text-[11px] font-bold uppercase tracking-wider cursor-pointer"
        >
          Print Summary
        </button>
      </div>
    </section>
  );
}
