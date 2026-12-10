import { MechanicalSimulationSnapshot } from '../mechanics/MechanicalSimulation';

interface EquipmentMaintenancePanelProps {
  mechanics: MechanicalSimulationSnapshot;
  isInRange: boolean;
  onInspectCondition: () => void;
  onApplyLubricant: () => void;
  onClearJam: () => void;
  onButtonHover: () => void;
}

function getConditionToneClass(condition: MechanicalSimulationSnapshot['condition']['condition']): string {
  switch (condition) {
    case 'Normal':
      return 'text-emerald-300 border-emerald-500/60 bg-[#101C15]';
    case 'Under Load':
      return 'text-amber-300 border-amber-500/65 bg-[#1D1810]';
    case 'High Stress':
      return 'text-orange-300 border-orange-500/75 bg-[#24160F]';
    case 'Critical':
      return 'text-red-300 border-red-500/80 bg-[#291210]';
    case 'Jammed':
      return 'text-red-200 border-red-400 bg-[#32100E]';
  }
}

export function EquipmentMaintenancePanel({
  mechanics,
  isInRange,
  onInspectCondition,
  onApplyLubricant,
  onClearJam,
  onButtonHover,
}: EquipmentMaintenancePanelProps) {
  const { condition, stress, maintenance, load, driveRunning } = mechanics;
  const stressWidthPct = Math.max(0, Math.min(100, stress.stressPct));
  const lubeWidthPct = Math.max(0, Math.min(100, maintenance.lubricationQualityPct));
  const warmupPct = Math.max(0, Math.min(100, stress.coldWarmupProgress * 100));

  const canLubricate = isInRange && maintenance.canApplyLubricant;
  const canClearJam = isInRange && condition.isJammed && !driveRunning;

  return (
    <section
      aria-label="Equipment Condition and Maintenance"
      className="bg-[#120F0D] border border-[#8C6239]/75 p-2.5 space-y-2 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-1.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] uppercase tracking-[0.16em] text-[#D48349] font-semibold">
            Condition &amp; Maintenance
          </span>
          <span
            className={`px-2 py-0.5 border font-mono-tabular text-[11px] font-semibold ${getConditionToneClass(condition.condition)}`}
          >
            {condition.condition}
          </span>
        </div>
        <span className="font-mono-tabular text-[11px] text-stone-300">
          Lubricant: <strong className="text-amber-200">{maintenance.lubricantRemaining}</strong>/
          {maintenance.lubricantCapacity}
        </span>
      </div>

      {/* Stress, Lubrication & Cold-Start Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono-tabular text-[11px]">
        <div className="space-y-1">
          <div className="flex justify-between text-stone-300">
            <span>Mech Stress</span>
            <strong
              className={
                stress.stressPct >= 75
                  ? 'text-red-400'
                  : stress.stressPct >= 50
                    ? 'text-orange-300'
                    : 'text-amber-200'
              }
            >
              {Math.round(stress.stressPct)}%
            </strong>
          </div>
          <div className="h-1.5 w-full bg-stone-900 border border-stone-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                stress.stressPct >= 75
                  ? 'bg-red-500'
                  : stress.stressPct >= 50
                    ? 'bg-orange-400'
                    : 'bg-amber-400'
              }`}
              style={{ width: `${stressWidthPct}%` }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-stone-300">
            <span>Lubrication</span>
            <strong className="text-sky-300">
              {Math.round(maintenance.lubricationQualityPct)}%
            </strong>
          </div>
          <div className="h-1.5 w-full bg-stone-900 border border-stone-800 overflow-hidden">
            <div
              className="h-full bg-sky-400 transition-all duration-150"
              style={{ width: `${lubeWidthPct}%` }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-stone-300">
            <span>Cold Warmup</span>
            <strong className="text-stone-200">{Math.round(warmupPct)}%</strong>
          </div>
          <div className="h-1.5 w-full bg-stone-900 border border-stone-800 overflow-hidden">
            <div
              className="h-full bg-[#D48349] transition-all duration-150"
              style={{ width: `${warmupPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Diagnostic Factors */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-tabular text-stone-400">
        <span>
          Load: <strong className="text-stone-200">{Math.round(load.loadPct)}%</strong> ({load.loadLabel})
        </span>
        <span>·</span>
        <span>
          Cold Drag: <strong className="text-sky-200">{Math.round(load.coldFrictionPenaltyPct)}%</strong>
        </span>
        <span>·</span>
        <span>
          Wind Drag: <strong className="text-stone-200">{Math.round(load.windResistancePct)}%</strong>
        </span>
        {maintenance.jamsClearedCount > 0 && (
          <>
            <span>·</span>
            <span>Jams Cleared: {maintenance.jamsClearedCount}</span>
          </>
        )}
      </div>

      <p className="text-[11px] text-stone-300 leading-snug bg-[#0D0B0A] border border-stone-800/80 px-2 py-1.5">
        {condition.diagnosticSummary}
      </p>

      {/* Maintenance Action Buttons */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          disabled={!isInRange}
          onClick={(e) => {
            e.currentTarget.blur();
            onInspectCondition();
          }}
          onMouseEnter={onButtonHover}
          className="min-h-[34px] px-2 py-1 bg-[#1A1512] hover:bg-[#261E19] border border-stone-700 disabled:opacity-45 disabled:cursor-not-allowed text-stone-200 text-[11px] font-medium cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          {maintenance.conditionInspected ? 'Re-Inspect' : 'Inspect Condition'}
        </button>

        <button
          type="button"
          disabled={!canLubricate}
          onClick={(e) => {
            e.currentTarget.blur();
            onApplyLubricant();
          }}
          onMouseEnter={onButtonHover}
          title={
            maintenance.lubricantRemaining <= 0
              ? 'All 5 discrete lubricant charges used; warm up gently without overspeed.'
              : 'Apply one discrete lubricant charge to reduce cold friction and stress.'
          }
          className="min-h-[34px] px-2 py-1 bg-[#17212B] hover:bg-[#1E2C3A] border border-sky-500/65 disabled:opacity-45 disabled:cursor-not-allowed text-sky-200 text-[11px] font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          Lubricate ({maintenance.lubricantRemaining}/5)
        </button>

        <button
          type="button"
          disabled={!canClearJam}
          onClick={(e) => {
            e.currentTarget.blur();
            onClearJam();
          }}
          onMouseEnter={onButtonHover}
          title={
            !condition.isJammed
              ? 'No mechanical seizure jam is active.'
              : driveRunning
                ? 'Stop Transmission before clearing the jam.'
                : 'Clear recoverable seizure jam and restore safe torque headroom.'
          }
          className={`min-h-[34px] px-2 py-1 border text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
            canClearJam
              ? 'bg-[#D95B16] hover:bg-[#EA6A22] border-amber-300 text-stone-950 cursor-pointer'
              : 'bg-[#171311] border-stone-800 text-stone-500 opacity-65 cursor-not-allowed'
          }`}
        >
          Clear Jam
        </button>
      </div>

      {condition.isJammed && driveRunning && (
        <p className="text-[11px] text-amber-300">
          Stop Transmission first, fix any invalid gear layout or apply lubricant, then click Clear Jam.
        </p>
      )}
    </section>
  );
}
