import { EnvironmentStateSnapshot } from '../environment/EnvironmentState';

interface WindShieldControlPanelProps {
  environment: EnvironmentStateSnapshot;
  isInRange: boolean;
  onSetWindShieldPosition: (pct: number) => void;
  onClose: () => void;
  onButtonHover: () => void;
}

export function WindShieldControlPanel({
  environment,
  isInRange,
  onSetWindShieldPosition,
  onClose,
  onButtonHover,
}: WindShieldControlPanelProps) {
  const closedPct = Math.round(environment.windShieldPositionPct);
  const exposurePct = Math.round(environment.effectiveWindExposurePct);
  const effectiveShieldPct = Math.max(0, 100 - exposurePct);
  const stepValue = (delta: number): void => {
    onSetWindShieldPosition(Math.max(0, Math.min(100, closedPct + delta)));
  };

  return (
    <aside
      role="dialog"
      aria-label="Wind Shield Control Panel"
      className="pointer-events-auto absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 w-[330px] sm:w-[376px] max-w-[calc(100%-1.5rem)] bg-[#101722]/95 border border-[#8C6239]/85 p-4 sm:p-5 shadow-2xl space-y-3.5 animate-eh-panel"
    >
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D48349]" />

      <header className="flex items-start justify-between gap-2 border-b border-slate-700/80 pb-2.5">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#D48349] font-semibold">
            Hearth Wind Baffle
          </p>
          <h2 className="font-display text-lg font-bold text-slate-50 leading-tight">
            Wind Shield Shutter
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {closedPct >= 60
              ? 'High Wind Attenuation'
              : closedPct >= 25
                ? 'Moderate Draft Baffle'
                : 'Exposed to Ridge Winds'}
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onClose();
          }}
          onMouseEnter={onButtonHover}
          className="min-h-[34px] px-2.5 py-1 bg-[#18212F] hover:bg-[#232F42] border border-slate-600 text-slate-200 hover:text-white text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          Close
        </button>
      </header>

      {/* Shutter Aperture Schematic */}
      <div className="bg-[#0A101A] border border-slate-700/80 p-3 flex items-center gap-4">
        <svg viewBox="0 0 88 96" className="w-20 h-22 shrink-0 select-none" aria-hidden="true">
          <rect x="10" y="6" width="68" height="84" fill="#070B12" stroke="#475569" strokeWidth="2" />
          {/* Ventilation floor open slot */}
          <rect x="14" y="74" width="60" height="12" fill="#1E3A5F" fillOpacity="0.45" />
          {/* Sliding iron shutter */}
          <rect
            x="14"
            y="10"
            width="60"
            height={10 + (effectiveShieldPct / 100) * 56}
            fill="#334155"
            stroke="#D48349"
            strokeWidth="1.5"
          />
          <line
            x1="12"
            y1={20 + (effectiveShieldPct / 100) * 56}
            x2="76"
            y2={20 + (effectiveShieldPct / 100) * 56}
            stroke="#F59E0B"
            strokeWidth="2.5"
          />
        </svg>

        <div className="flex-1 min-w-0 space-y-1.5 text-xs">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-slate-400">Shutter Setting</span>
            <strong className="font-mono-tabular text-base font-bold text-amber-300">
              {closedPct}%
            </strong>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-slate-400">Wind Exposure</span>
            <strong className="font-mono-tabular text-sky-200">{exposurePct}%</strong>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-slate-400">Safety Vent Floor</span>
            <strong className="font-mono-tabular text-emerald-300">
              {Math.round(environment.minVentilationPct)}% Min
            </strong>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-slate-400">Heat-Loss Mult</span>
            <strong className="font-mono-tabular text-slate-100">
              {environment.environmentalHeatLossMultiplier.toFixed(2)}×
            </strong>
          </div>
        </div>
      </div>

      {/* Shutter Controls (5% steps, 0..100% with automatic 15% vent clearance) */}
      <div className="bg-[#0D1420] border border-slate-700/80 p-3 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="wind-shield-slider" className="text-slate-200 font-medium">
            Close Wind Shield
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!isInRange || closedPct <= 0}
              onClick={() => stepValue(-5)}
              onMouseEnter={onButtonHover}
              className="px-2 py-0.5 bg-[#18212F] hover:bg-[#243247] disabled:opacity-45 border border-slate-600 text-xs font-mono-tabular text-slate-200 cursor-pointer disabled:cursor-not-allowed"
            >
              -5%
            </button>
            <button
              type="button"
              disabled={!isInRange || closedPct >= 100}
              onClick={() => stepValue(5)}
              onMouseEnter={onButtonHover}
              className="px-2 py-0.5 bg-[#18212F] hover:bg-[#243247] disabled:opacity-45 border border-slate-600 text-xs font-mono-tabular text-slate-200 cursor-pointer disabled:cursor-not-allowed"
            >
              +5%
            </button>
          </div>
        </div>

        <input
          id="wind-shield-slider"
          type="range"
          min={0}
          max={100}
          step={5}
          value={closedPct}
          disabled={!isInRange}
          onChange={(e) => onSetWindShieldPosition(Number(e.target.value))}
          className="w-full accent-[#D95B16] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        />

        <div className="grid grid-cols-5 gap-1">
          {[0, 25, 50, 75, 100].map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={!isInRange}
              onClick={() => onSetWindShieldPosition(preset)}
              onMouseEnter={onButtonHover}
              className={`min-h-[30px] text-[11px] font-mono-tabular border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                closedPct === preset
                  ? 'bg-[#D95B16]/25 border-[#D95B16] text-amber-200 font-bold'
                  : 'bg-[#151D2B] border-slate-700 text-slate-300 hover:border-[#D48349]'
              }`}
            >
              {preset}%
            </button>
          ))}
        </div>
      </div>

      <p className={`text-xs leading-snug ${isInRange ? 'text-slate-400' : 'text-orange-300'}`}>
        {isInRange
          ? 'A 15% safety ventilation stop preserves hearth draft even when fully closed, protecting fuel conservation during heavy ridge gusts.'
          : 'Out of reach — step next to the Wind Shield shutter beside the furnace to adjust baffle plates.'}
      </p>
    </aside>
  );
}
