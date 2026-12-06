import { HeatSystemSnapshot } from '../heat/HeatSystem';

interface BellowsControlPanelProps {
  heat: HeatSystemSnapshot;
  isInRange: boolean;
  reducedMotion: boolean;
  onPumpBellows: () => void;
  onSetDraftOpening: (nextPct: number) => void;
  onClose: () => void;
  onButtonHover: () => void;
}

const DIAL_CX = 78;
const DIAL_CY = 70;
const DIAL_RADIUS = 48;
const DIAL_START_DEG = 150;
const DIAL_SWEEP_DEG = 240;

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number,
): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  radius: number,
  startDeg: number,
  endDeg: number,
): string {
  const start = polarToCartesian(cx, cy, radius, startDeg);
  const end = polarToCartesian(cx, cy, radius, endDeg);
  const largeArcFlag = endDeg - startDeg <= 180 ? 0 : 1;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function pctToAngle(pct: number): number {
  const t = Math.max(0, Math.min(1, pct / 100));
  return DIAL_START_DEG + t * DIAL_SWEEP_DEG;
}

export function BellowsControlPanel({
  heat,
  isInRange,
  reducedMotion,
  onPumpBellows,
  onSetDraftOpening,
  onClose,
  onButtonHover,
}: BellowsControlPanelProps) {
  const currentAngle = pctToAngle(heat.effectiveAirflowPct);
  const needleTip = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_RADIUS - 9, currentAngle);
  const needleTail = polarToCartesian(DIAL_CX, DIAL_CY, 10, currentAngle + 180);

  const optimalStart = pctToAngle(60);
  const optimalEnd = pctToAngle(80);
  const excessiveStart = pctToAngle(80);
  const maxAngle = pctToAngle(100);

  const compression = Math.max(0, Math.min(1, heat.bellowsCompressionRatio));
  const bagBottomY = 92 - compression * 28;
  const handleTiltDeg = -14 + compression * 28;
  const damperAngleDeg = ((100 - heat.draftOpeningPct) / 100) * 78;
  const pressurePct = Math.round(heat.normalizedAirPressure * 100);
  const cooldownPct =
    heat.pumpCooldownDuration > 0
      ? Math.max(0, Math.min(100, (heat.pumpCooldownRemaining / heat.pumpCooldownDuration) * 100))
      : 0;

  const bandToneClass =
    heat.airflowBand === 'excessive'
      ? 'text-red-400'
      : heat.airflowBand === 'optimal'
        ? 'text-amber-300'
        : heat.airflowBand === 'insufficient'
          ? 'text-orange-400'
          : 'text-stone-200';

  const statusNote = !isInRange
    ? 'Out of range — jump onto Charcoal Storage beneath the Bellows Assembly.'
    : heat.bellowsAutomated
      ? 'Gear-Driven Automation Active — bellows pumping is driven automatically by the Coupled Gear Mechanism. Adjust Draft Vent (0–100%) to fine-tune hearth airflow.'
      : heat.draftOpeningPct <= 5
        ? 'Draft vent closed — open draft damper to restore airflow to the hearth.'
        : heat.airflowBand === 'excessive'
          ? 'Excessive airflow (>80%) — rapid charcoal waste and overheating risk.'
          : heat.airflowBand === 'insufficient'
            ? 'Insufficient airflow (<20%) — open draft or pump bellows for stronger fire.'
            : heat.airflowBand === 'optimal'
              ? 'Optimal 60–80% zone — best heat generated per unit of charcoal.'
              : 'Pump steadily (Space) and tune Draft Vent (0–100%) to hold 60–80% Optimal airflow.';

  return (
    <aside
      role="dialog"
      aria-label="Bellows Assembly Controls"
      className="pointer-events-auto absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 w-[332px] sm:w-[382px] max-w-[calc(100%-1.5rem)] max-h-[80vh] overflow-y-auto bg-forged-panel border border-[#8C6239]/85 p-4 shadow-2xl space-y-3 animate-eh-panel"
    >
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D48349]" />

      {/* Header */}
      <header className="flex items-start justify-between gap-2 border-b border-stone-800 pb-2">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#D48349] font-semibold">
            Bellows Assembly
          </p>
          <h2 className="font-display text-lg font-bold text-stone-50 leading-tight">
            Bellows &amp; Draft Controls
          </h2>
          <p className="text-xs text-stone-400 mt-0.5 flex flex-wrap items-center gap-1.5">
            <span className={`font-semibold ${bandToneClass}`}>{heat.airflowBandLabel}</span>
            <span aria-hidden="true" className="text-stone-600">·</span>
            <span>{heat.bellowsPhaseLabel}</span>
            <span aria-hidden="true" className="text-stone-600">·</span>
            <span className="font-mono-tabular text-stone-300">{heat.pumpCount} pumps</span>
          </p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onClose();
          }}
          onMouseEnter={onButtonHover}
          className="min-h-[34px] px-2.5 py-1 bg-[#1B1714] hover:bg-[#27201C] border border-stone-700 text-stone-300 hover:text-stone-100 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          Close
        </button>
      </header>

      {heat.bellowsAutomated && (
        <div
          role="status"
          className="bg-[#1C1710] border border-amber-400/75 px-3 py-1.5 text-xs flex items-center justify-between gap-2 text-amber-200"
        >
          <span className="font-semibold">Gear-Driven Automation Active</span>
          <span className="font-mono-tabular text-[11px] text-amber-100">
            Manual Pump Locked
          </span>
        </div>
      )}

      {/* Mechanical Bellows Diagram + Analog Airflow Dial */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Animated SVG Mechanical Bellows Schematic */}
        <div className="bg-[#110E0C]/90 border border-[#8C6239]/55 p-2 flex flex-col items-center justify-between">
          <svg viewBox="0 0 156 116" className="w-full h-auto select-none" aria-hidden="true">
            {/* Fixed upper oak board */}
            <rect x="34" y="20" width="96" height="8" fill="#5D3A24" stroke="#8C6239" strokeWidth="1" />
            {/* Tuyere duct to left + Damper vane */}
            <path d="M 36 38 L 16 38 L 16 98" fill="none" stroke="#4D423A" strokeWidth="8" strokeLinejoin="round" />
            {heat.draftOpeningPct > 4 && (
              <path
                d="M 36 38 L 16 38 L 16 98"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="3"
                strokeOpacity={Math.min(0.85, 0.18 + heat.ductPulse * 0.65)}
              />
            )}
            <g transform={`translate(16, 72) rotate(${damperAngleDeg})`}>
              <rect x="-2" y="-8" width="4" height="16" fill="#D48349" />
            </g>

            {/* Pleated leather chamber */}
            <polygon
              points={`36,34 126,28 126,${bagBottomY} 36,${bagBottomY - 12}`}
              fill="#281A13"
              stroke="#8C6239"
              strokeWidth="2"
            />
            {[56, 78, 100].map((px) => (
              <line
                key={px}
                x1={px}
                y1={32}
                x2={px}
                y2={bagBottomY - 6}
                stroke="#4A382E"
                strokeWidth="1.4"
              />
            ))}

            {/* Lower compression plate */}
            <rect
              x="34"
              y={bagBottomY - 12}
              width="94"
              height="10"
              fill="#7A5232"
              stroke="#B86B35"
              strokeWidth="1"
            />

            {/* Pivoting pump handle lever & connecting rod */}
            <g
              transform={`translate(132, 18) rotate(${handleTiltDeg})`}
              style={reducedMotion ? undefined : { transition: 'transform 90ms linear' }}
            >
              <rect x="-32" y="-3" width="46" height="6" fill="#5A4B41" />
              <rect x="6" y="-4" width="14" height="8" fill="#8C6239" />
              <circle cx="0" cy="0" r="4" fill="#D48349" />
              {heat.bellowsAutomated && (
                <circle cx="0" cy="0" r="7" fill="none" stroke="#FBBF24" strokeWidth="1.5" strokeDasharray="3 2" />
              )}
            </g>
            <line
              x1={110}
              y1={18 + Math.sin((handleTiltDeg * Math.PI) / 180) * -18}
              x2={122}
              y2={bagBottomY - 4}
              stroke="#9C8F82"
              strokeWidth="2"
            />
          </svg>
          <span className="font-mono-tabular text-[11px] text-stone-400">
            Chamber {Math.round((1 - compression) * 100)}% Open
          </span>
        </div>

        {/* Analog Airflow Gauge (0-100%) */}
        <div className="bg-[#110E0C]/90 border border-[#8C6239]/55 p-2 flex flex-col items-center justify-between">
          <svg viewBox="0 0 156 116" className="w-full h-auto select-none" aria-hidden="true">
            <circle cx={DIAL_CX} cy={DIAL_CY} r={DIAL_RADIUS + 8} fill="#171310" stroke="#8C6239" strokeWidth="2" />
            <circle cx={DIAL_CX} cy={DIAL_CY} r={DIAL_RADIUS + 4} fill="#0E0B09" stroke="#3C2B1E" strokeWidth="1" />
            <path d={describeArc(DIAL_CX, DIAL_CY, DIAL_RADIUS, DIAL_START_DEG, maxAngle)} fill="none" stroke="#342A23" strokeWidth="6" />
            <path d={describeArc(DIAL_CX, DIAL_CY, DIAL_RADIUS, optimalStart, optimalEnd)} fill="none" stroke="#D97706" strokeWidth="6" />
            <path d={describeArc(DIAL_CX, DIAL_CY, DIAL_RADIUS, excessiveStart, maxAngle)} fill="none" stroke="#DC2626" strokeWidth="6" />
            {heat.effectiveAirflowPct > 0.5 && (
              <path
                d={describeArc(DIAL_CX, DIAL_CY, DIAL_RADIUS - 6, DIAL_START_DEG, currentAngle)}
                fill="none"
                stroke={
                  heat.airflowBand === 'excessive'
                    ? '#EF4444'
                    : heat.airflowBand === 'optimal'
                      ? '#FBBF24'
                      : '#EA580C'
                }
                strokeWidth="3"
              />
            )}
            {[0, 20, 40, 60, 80, 100].map((tick) => {
              const ang = pctToAngle(tick);
              const p1 = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_RADIUS - 8, ang);
              const p2 = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_RADIUS + 1, ang);
              return (
                <line
                  key={tick}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={tick >= 80 ? '#FCA5A5' : '#D6C4AE'}
                  strokeWidth="1.2"
                />
              );
            })}
            <line
              x1={needleTail.x}
              y1={needleTail.y}
              x2={needleTip.x}
              y2={needleTip.y}
              stroke={heat.airflowBand === 'excessive' ? '#FCA5A5' : '#FBBF24'}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx={DIAL_CX} cy={DIAL_CY} r="5" fill="#B86B35" stroke="#FDE68A" strokeWidth="1" />
          </svg>
          <div className="font-mono-tabular text-center leading-tight">
            <span className={`text-base font-bold ${bandToneClass}`}>
              {Math.round(heat.effectiveAirflowPct)}%
            </span>
            <span className="text-[11px] text-stone-400 ml-1.5">Effective</span>
          </div>
        </div>
      </div>

      {/* Live Airflow, Combustion & Fuel Metrics */}
      <div className="grid grid-cols-2 gap-2 bg-[#120F0D] border border-stone-800 p-2.5 text-xs">
        <div>
          <span className="text-stone-400 block text-[11px]">Combustion Efficiency</span>
          <strong className="font-mono-tabular text-amber-200">
            {heat.combustionEfficiency.toFixed(2)}×
          </strong>
          <span className="text-[11px] text-stone-500 ml-1.5">
            (Idx {heat.charcoalEfficiencyIndex.toFixed(2)})
          </span>
        </div>
        <div>
          <span className="text-stone-400 block text-[11px]">Charcoal Burn Rate</span>
          <strong className="font-mono-tabular text-stone-100">
            {heat.fuelConsumptionRatePerSec.toFixed(2)} u/s
          </strong>
          <span className="text-[11px] text-stone-500 ml-1.5">
            ({heat.fuelConsumptionMultiplier.toFixed(2)}×)
          </span>
        </div>
        <div>
          <span className="text-stone-400 block text-[11px]">Bellows Output</span>
          <strong className="font-mono-tabular text-stone-100">
            {Math.round(heat.generatedAirflowPct)}%
          </strong>
          <span className="text-[11px] text-stone-500 ml-1.5">
            × {heat.draftOpeningPct}% draft
          </span>
        </div>
        <div>
          <span className="text-stone-400 block text-[11px]">Furnace Temperature</span>
          <strong className="font-mono-tabular text-amber-300">
            {Math.round(heat.temperatureC)}°C
          </strong>
          <span className="text-[11px] text-stone-500 ml-1.5">
            {heat.operatingStateLabel}
          </span>
        </div>
      </div>

      {/* Normalized Workshop Air Pressure Bar */}
      <div className="space-y-1 bg-[#120F0D] border border-stone-800 px-2.5 py-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-stone-400">Normalized Workshop Air Pressure</span>
          <span className="font-mono-tabular text-stone-200 font-semibold">{pressurePct}%</span>
        </div>
        <div className="h-1.5 w-full bg-stone-900 border border-stone-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#8C6239] to-[#F59E0B] transition-all duration-100"
            style={{ width: `${pressurePct}%` }}
          />
        </div>
      </div>

      {/* Draft Vent Opening Control */}
      <div className="space-y-1.5 bg-[#120F0D] border border-stone-800 p-2.5">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="draft-vent-slider" className="text-stone-200 font-medium">
            Furnace Draft Vent Opening
          </label>
          <span className="font-mono-tabular text-amber-200 font-semibold">
            {heat.draftOpeningPct}%
          </span>
        </div>
        <input
          id="draft-vent-slider"
          type="range"
          min={0}
          max={100}
          step={1}
          disabled={!isInRange}
          value={heat.draftOpeningPct}
          onChange={(e) => onSetDraftOpening(Number(e.target.value))}
          onMouseUp={(e) => e.currentTarget.blur()}
          onTouchEnd={(e) => e.currentTarget.blur()}
          className="w-full accent-[#D95B16] cursor-pointer disabled:cursor-not-allowed"
        />
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { label: '0% Closed', val: 0 },
            { label: '50% Half', val: 50 },
            { label: '100% Open', val: 100 },
          ].map((preset) => (
            <button
              key={preset.val}
              type="button"
              disabled={!isInRange}
              onClick={(e) => {
                e.currentTarget.blur();
                onSetDraftOpening(preset.val);
              }}
              onMouseEnter={onButtonHover}
              className={`min-h-[30px] px-2 py-1 border text-[11px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                heat.draftOpeningPct === preset.val
                  ? 'bg-[#2B1F17] border-[#D48349] text-amber-200'
                  : 'bg-[#191512] hover:bg-[#241D18] border-stone-700 text-stone-300'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Pump Bellows Button */}
      <button
        type="button"
        disabled={!isInRange || !heat.canPumpBellows}
        onClick={(e) => {
          e.currentTarget.blur();
          onPumpBellows();
        }}
        onMouseEnter={onButtonHover}
        className="relative w-full min-h-[42px] px-4 py-2 bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px disabled:bg-[#211B18] disabled:text-stone-400 disabled:border disabled:border-stone-800 disabled:cursor-not-allowed text-stone-950 text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
      >
        {heat.pumpCooldownRemaining > 0 && !heat.bellowsAutomated && (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 bg-[#D48349]/20"
            style={{ width: `${cooldownPct}%` }}
          />
        )}
        <span className="relative">
          {heat.bellowsAutomated
            ? 'Gear-Driven Automation Active'
            : heat.pumpCooldownRemaining > 0
              ? `Resetting Bellows (${heat.pumpCooldownRemaining.toFixed(1)}s)`
              : 'Pump Bellows (Space)'}
        </span>
      </button>

      {/* Contextual Guidance */}
      <p
        className={`text-xs leading-snug ${
          heat.airflowBand === 'excessive' || !isInRange
            ? 'text-red-300'
            : heat.airflowBand === 'optimal'
              ? 'text-amber-200'
              : 'text-stone-400'
        }`}
      >
        {statusNote}
      </p>
    </aside>
  );
}
