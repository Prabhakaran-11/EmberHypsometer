import { EnvironmentStateSnapshot } from '../environment/EnvironmentState';

interface EnvironmentStatusHUDProps {
  environment: EnvironmentStateSnapshot;
  essentialResourcesExhausted: boolean;
  onRestartLevel: () => void;
  onButtonHover: () => void;
}

export function EnvironmentStatusHUD({
  environment,
  essentialResourcesExhausted,
  onRestartLevel,
  onButtonHover,
}: EnvironmentStatusHUDProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="bg-[#0D1624]/92 border border-sky-500/55 px-3 py-1 text-xs text-slate-200 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-tabular">
        <span className="text-sky-300 font-semibold">
          Ambient {Math.round(environment.ambientTemperatureC)}°C
        </span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className={environment.gustActive ? 'text-amber-300 font-semibold' : 'text-slate-200'}>
          Wind {Math.round(environment.windIntensityPct)}% {environment.windDirection}
        </span>
        {environment.gustActive && (
          <>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-amber-300 uppercase tracking-wider font-bold">
              Gust ({environment.gustRemainingSeconds.toFixed(0)}s)
            </span>
          </>
        )}
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="text-slate-300">
          Shield <strong className="text-sky-200">{Math.round(environment.windShieldPositionPct)}%</strong>
        </span>
        <span aria-hidden="true" className="text-slate-600">·</span>
        <span className="text-slate-300">
          Loss <strong className="text-amber-200">{environment.environmentalHeatLossMultiplier.toFixed(2)}×</strong>
        </span>
      </div>

      {essentialResourcesExhausted && (
        <div
          role="alert"
          className="pointer-events-auto bg-[#2A1210]/95 border border-red-500/80 px-3 py-1 text-xs text-red-100 flex items-center gap-2.5"
        >
          <span className="font-semibold">Essential resources exhausted</span>
          <button
            type="button"
            onClick={onRestartLevel}
            onMouseEnter={onButtonHover}
            className="px-2.5 py-0.5 bg-[#D95B16] hover:bg-[#EA6A22] text-stone-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
          >
            Restart Level
          </button>
        </div>
      )}
    </div>
  );
}
