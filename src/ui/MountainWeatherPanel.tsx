import { WindDirection } from '../environment/EnvironmentConfiguration';
import { EnvironmentStateSnapshot } from '../environment/EnvironmentState';

interface MountainWeatherPanelProps {
  environment: EnvironmentStateSnapshot;
  isInRange: boolean;
  onClose: () => void;
  onButtonHover: () => void;
}

function getWindDirectionDegrees(dir: WindDirection): number {
  switch (dir) {
    case 'N':
      return 0;
    case 'NE':
      return 45;
    case 'W':
      return 270;
    case 'NW':
    default:
      return 315;
  }
}

function getWindDescriptor(windPct: number, gustActive: boolean): string {
  if (gustActive) return 'Alpine Ridge Gust';
  if (windPct >= 65) return 'Strong Gale';
  if (windPct >= 45) return 'Brisk Mountain Wind';
  if (windPct >= 25) return 'Steady Ridge Breeze';
  return 'Calm High-Peak Air';
}

export function MountainWeatherPanel({
  environment,
  isInRange,
  onClose,
  onButtonHover,
}: MountainWeatherPanelProps) {
  const windDeg = getWindDirectionDegrees(environment.windDirection);
  const descriptor = getWindDescriptor(environment.windIntensityPct, environment.gustActive);
  const snowPct = Math.round(environment.snowfallIntensity * 100);
  const shieldedPct = Math.round(100 - environment.effectiveWindExposurePct);

  return (
    <aside
      role="dialog"
      aria-label="Mountain Weather Station Telemetry"
      className="pointer-events-auto absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 w-[330px] sm:w-[376px] max-w-[calc(100%-1.5rem)] bg-[#0E1623]/95 border border-sky-500/65 p-4 sm:p-5 shadow-2xl space-y-3.5 animate-eh-panel"
    >
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-sky-400" />
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-sky-400" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-sky-400" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-sky-400" />

      <header className="flex items-start justify-between gap-2 border-b border-slate-700/80 pb-2.5">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.18em] text-sky-300 font-semibold">
            Alpine Telemetry Rig
          </p>
          <h2 className="font-display text-lg font-bold text-slate-50 leading-tight">
            Mountain Weather Station
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
            <span className={environment.gustActive ? 'text-amber-300 font-semibold' : 'text-sky-200 font-medium'}>
              {descriptor}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onClose();
          }}
          onMouseEnter={onButtonHover}
          className="min-h-[34px] px-2.5 py-1 bg-[#142033] hover:bg-[#1D2D46] border border-slate-600 text-slate-200 hover:text-white text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
        >
          Close
        </button>
      </header>

      {/* Wind Vane Compass & Telemetry */}
      <div className="bg-[#0A101A] border border-sky-500/40 p-3 flex items-center gap-4">
        <svg viewBox="0 0 96 96" className="w-20 h-20 shrink-0 select-none" aria-hidden="true">
          <circle cx="48" cy="48" r="42" fill="#0F1826" stroke="#38BDF8" strokeOpacity="0.5" strokeWidth="2" />
          <circle cx="48" cy="48" r="34" fill="none" stroke="#334155" strokeDasharray="3 3" strokeWidth="1" />
          <text x="48" y="16" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="JetBrains Mono, monospace">N</text>
          <text x="82" y="51" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="JetBrains Mono, monospace">E</text>
          <text x="48" y="86" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="JetBrains Mono, monospace">S</text>
          <text x="14" y="51" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="JetBrains Mono, monospace">W</text>

          <g transform={`translate(48 48) rotate(${windDeg})`}>
            <line x1="0" y1="22" x2="0" y2="-24" stroke="#D48349" strokeWidth="2.6" strokeLinecap="round" />
            <polygon points="0,-30 -5,-18 5,-18" fill={environment.gustActive ? '#FBBF24' : '#38BDF8'} />
            <circle cx="0" cy="0" r="4" fill="#E2E8F0" />
          </g>
        </svg>

        <div className="flex-1 min-w-0 space-y-1.5 text-xs">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-slate-400">Wind Intensity</span>
            <strong className={`font-mono-tabular text-base font-bold ${environment.gustActive ? 'text-amber-300' : 'text-sky-200'}`}>
              {Math.round(environment.windIntensityPct)}% ({environment.windSpeedMps.toFixed(1)} m/s)
            </strong>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-slate-400">Direction</span>
            <strong className="font-mono-tabular text-slate-100">
              {environment.windDirection} · {windDeg}°
            </strong>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-slate-400">Ambient Air</span>
            <strong className="font-mono-tabular text-sky-300">
              {Math.round(environment.ambientTemperatureC)}°C
            </strong>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-slate-400">Snowfall</span>
            <strong className="font-mono-tabular text-slate-200">{snowPct}% ({environment.snowfallLabel})</strong>
          </div>
        </div>
      </div>

      {/* Heat Loss & Gust Forecast */}
      <div className="bg-[#0B121D] border border-slate-700/80 p-3 space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-slate-300 font-medium">Effective Heat-Loss Multiplier</span>
          <span className="font-mono-tabular font-bold text-amber-300">
            {environment.environmentalHeatLossMultiplier.toFixed(2)}×
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Wind Shield Attenuation</span>
          <span className="font-mono-tabular text-sky-300">
            {shieldedPct}% sheltered
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Gust State</span>
          <span className={`font-mono-tabular ${environment.gustActive ? 'text-amber-300 font-semibold' : 'text-slate-300'}`}>
            {environment.gustActive
              ? `Active (${environment.gustRemainingSeconds.toFixed(1)}s)`
              : `Next squall in ~${Math.ceil(environment.timeUntilNextGustSeconds)}s`}
          </span>
        </div>
      </div>

      {/* Scientific Secrecy Notice */}
      <p className="text-[11px] leading-relaxed text-slate-400 border-t border-slate-800 pt-2">
        {isInRange
          ? 'Barometric pressure and ridge altitude remain unsurveyed on this mast — determine them experimentally inside the hearth workshop.'
          : 'Remote telemetry preview — approach the Mountain Weather Station to inspect sensors up close.'}
      </p>
    </aside>
  );
}
