import { HeatSystemSnapshot } from '../heat/HeatSystem';

interface FurnaceControlPanelProps {
  heat: HeatSystemSnapshot;
  isInRange: boolean;
  onLoadCharcoal: () => void;
  onIgniteFurnace: () => void;
  onExtinguishFurnace: () => void;
  onClose: () => void;
  onButtonHover: () => void;
}

const DIAL_CX = 110;
const DIAL_CY = 96;
const DIAL_RADIUS = 68;
const DIAL_START_DEG = 150;
const DIAL_SWEEP_DEG = 240;

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number): { x: number; y: number } {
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

function tempToAngle(tempC: number, minC: number, maxC: number): number {
  const span = Math.max(1, maxC - minC);
  const t = Math.max(0, Math.min(1, (tempC - minC) / span));
  return DIAL_START_DEG + t * DIAL_SWEEP_DEG;
}

export function FurnaceControlPanel({
  heat,
  isInRange,
  onLoadCharcoal,
  onIgniteFurnace,
  onExtinguishFurnace,
  onClose,
  onButtonHover,
}: FurnaceControlPanelProps) {
  const minC = heat.ambientTemperatureC;
  const maxC = heat.maxTemperatureC;

  const currentAngle = tempToAngle(heat.temperatureC, minC, maxC);
  const needleTip = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_RADIUS - 12, currentAngle);
  const needleTail = polarToCartesian(DIAL_CX, DIAL_CY, 14, currentAngle + 180);

  const optimalStartAngle = tempToAngle(800, minC, maxC);
  const optimalEndAngle = tempToAngle(1000, minC, maxC);
  const overheatStartAngle = tempToAngle(1000, minC, maxC);
  const maxAngle = tempToAngle(maxC, minC, maxC);
  const targetAngle = tempToAngle(heat.targetTemperatureC, minC, maxC);
  const targetInner = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_RADIUS - 13, targetAngle);
  const targetOuter = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_RADIUS + 4, targetAngle);

  const fuelPercent = Math.max(
    0,
    Math.min(100, (heat.furnaceFuel / Math.max(1, heat.furnaceFuelCapacity)) * 100),
  );

  const statusTextColor =
    heat.operatingState === 'overheating'
      ? 'text-red-400'
      : heat.operatingState === 'stable'
        ? 'text-amber-300'
        : heat.operatingState === 'heating' || heat.operatingState === 'igniting'
          ? 'text-[#F59E0B]'
          : heat.operatingState === 'fuel_depleted'
            ? 'text-orange-400'
            : 'text-stone-300';

  const statusNote = !isInRange
    ? 'Out of range — walk closer to Cinder Hearth to operate controls.'
    : heat.operatingState === 'overheating'
      ? 'Danger: Hearth exceeds 1000°C. Extinguish or let charcoal burn down.'
      : heat.canIgnite === false && !heat.isLit && heat.igniteDisabledReason
        ? heat.igniteDisabledReason
        : heat.canLoadCharcoal === false && heat.loadDisabledReason
          ? heat.loadDisabledReason
          : 'Balance charcoal loading to maintain steady 850°C hearth output.';

  const ticks = [Math.round(heat.ambientTemperatureC), 200, 500, 800, 1000, 1200];

  return (
    <aside
      role="dialog"
      aria-label="Cinder Hearth Furnace Controls"
      className="pointer-events-auto absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 w-[320px] sm:w-[366px] max-w-[calc(100%-1.5rem)] bg-forged-panel border border-[#8C6239]/85 p-4 sm:p-5 shadow-2xl space-y-3.5 animate-eh-panel"
    >
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D48349]" />

      {/* Header */}
      <header className="flex items-start justify-between gap-2 border-b border-stone-800 pb-2.5">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#D48349] font-semibold">
            Cinder Hearth
          </p>
          <h2 className="font-display text-lg font-bold text-stone-50 leading-tight">
            Furnace Controls
          </h2>
          <p className="text-xs text-stone-400 mt-0.5 flex flex-wrap items-center gap-1.5">
            <span className={`font-semibold ${statusTextColor}`}>{heat.operatingStateLabel}</span>
            <span aria-hidden="true" className="text-stone-600">·</span>
            <span>{heat.heatBandLabel}</span>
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

      {/* Analog & Digital Temperature Gauge */}
      <div className="bg-[#110E0C]/90 border border-[#8C6239]/55 px-3 py-2.5 flex flex-col items-center">
        <svg
          viewBox="0 0 220 156"
          className="w-full max-w-[230px] h-auto select-none"
          aria-hidden="true"
        >
          {/* Outer brass dial casing */}
          <circle
            cx={DIAL_CX}
            cy={DIAL_CY}
            r={DIAL_RADIUS + 11}
            fill="#171310"
            stroke="#8C6239"
            strokeWidth="2.5"
          />
          <circle
            cx={DIAL_CX}
            cy={DIAL_CY}
            r={DIAL_RADIUS + 6}
            fill="#0E0B09"
            stroke="#3C2B1E"
            strokeWidth="1"
          />

          {/* Base gauge arc */}
          <path
            d={describeArc(DIAL_CX, DIAL_CY, DIAL_RADIUS, DIAL_START_DEG, maxAngle)}
            fill="none"
            stroke="#342A23"
            strokeWidth="7"
            strokeLinecap="butt"
          />

          {/* Optimal 800-1000C arc */}
          <path
            d={describeArc(DIAL_CX, DIAL_CY, DIAL_RADIUS, optimalStartAngle, optimalEndAngle)}
            fill="none"
            stroke="#D97706"
            strokeWidth="7"
          />

          {/* Overheat >1000C arc */}
          <path
            d={describeArc(DIAL_CX, DIAL_CY, DIAL_RADIUS, overheatStartAngle, maxAngle)}
            fill="none"
            stroke="#DC2626"
            strokeWidth="7"
          />

          {/* Active temperature progress arc */}
          {heat.temperatureC > minC + 1 && (
            <path
              d={describeArc(DIAL_CX, DIAL_CY, DIAL_RADIUS - 7, DIAL_START_DEG, currentAngle)}
              fill="none"
              stroke={
                heat.operatingState === 'overheating'
                  ? '#EF4444'
                  : heat.temperatureC >= 800
                    ? '#FBBF24'
                    : '#EA580C'
              }
              strokeWidth="3.5"
            />
          )}

          {/* Tick marks & numeric scale */}
          {ticks.map((tickTemp) => {
            const ang = tempToAngle(tickTemp, minC, maxC);
            const inner = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_RADIUS - 11, ang);
            const outer = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_RADIUS + 2, ang);
            const labelPos = polarToCartesian(DIAL_CX, DIAL_CY, DIAL_RADIUS - 22, ang);
            return (
              <g key={tickTemp}>
                <line
                  x1={inner.x}
                  y1={inner.y}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={tickTemp >= 1000 ? '#FCA5A5' : '#D6C4AE'}
                  strokeWidth="1.5"
                />
                <text
                  x={labelPos.x}
                  y={labelPos.y + 3}
                  textAnchor="middle"
                  fill={tickTemp >= 1000 ? '#F87171' : '#A89F95'}
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tickTemp}
                </text>
              </g>
            );
          })}

          {/* 850C Target Calibration Marker */}
          <line
            x1={targetInner.x}
            y1={targetInner.y}
            x2={targetOuter.x}
            y2={targetOuter.y}
            stroke="#FDE68A"
            strokeWidth="2.4"
          />

          {/* Gauge Needle */}
          <line
            x1={needleTail.x}
            y1={needleTail.y}
            x2={needleTip.x}
            y2={needleTip.y}
            stroke={heat.operatingState === 'overheating' ? '#FCA5A5' : '#FBBF24'}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx={DIAL_CX} cy={DIAL_CY} r="6.5" fill="#B86B35" stroke="#FDE68A" strokeWidth="1.2" />
        </svg>

        <div className="w-full flex items-baseline justify-between pt-1 border-t border-stone-800/80">
          <div>
            <span className="font-mono-tabular text-2xl font-bold text-stone-50">
              {Math.round(heat.temperatureC)}°C
            </span>
            <span className="ml-2 text-[11px] text-stone-400">
              Target {heat.targetTemperatureC}°C
            </span>
          </div>
          <span
            className={`font-mono-tabular text-xs font-medium ${
              heat.netHeatRateCPerSec > 0.2
                ? 'text-amber-300'
                : heat.netHeatRateCPerSec < -0.2
                  ? 'text-stone-400'
                  : 'text-stone-300'
            }`}
          >
            {heat.netHeatRateCPerSec >= 0 ? '+' : ''}
            {heat.netHeatRateCPerSec.toFixed(1)} °C/s
          </span>
        </div>
      </div>

      {/* Fuel & Inventory Capacity */}
      <div className="space-y-1.5 bg-[#120F0D] border border-stone-800 p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-stone-300 font-medium">Furnace Fuel Hopper</span>
          <span className="font-mono-tabular text-amber-200 font-semibold">
            {heat.furnaceFuel.toFixed(1)} / {heat.furnaceFuelCapacity} units
          </span>
        </div>
        <div className="h-2 w-full bg-stone-900 border border-stone-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#B86B35] to-[#F59E0B] transition-all duration-150"
            style={{ width: `${fuelPercent}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-stone-400 pt-0.5">
          <span>
            Carried Charcoal:{' '}
            <strong className="font-mono-tabular text-stone-200">
              {heat.playerCharcoal} / {heat.playerCharcoalCapacity}
            </strong>
          </span>
          <span>
            Storage:{' '}
            <strong className="font-mono-tabular text-stone-200">
              {heat.storageCharcoal} / {heat.storageCharcoalCapacity}
            </strong>
          </span>
        </div>
      </div>

      {/* Furnace Action Buttons */}
      <div className="grid grid-cols-1 gap-2">
        <button
          type="button"
          disabled={!isInRange || !heat.canLoadCharcoal}
          onClick={(e) => {
            e.currentTarget.blur();
            onLoadCharcoal();
          }}
          onMouseEnter={onButtonHover}
          className="w-full min-h-[40px] px-3.5 py-2 bg-[#261D17] hover:bg-[#34271F] disabled:bg-[#171412] disabled:text-stone-500 disabled:border-stone-800 disabled:cursor-not-allowed border border-[#8C6239]/85 text-amber-200 text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          Load Charcoal (+10 units)
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!isInRange || !heat.canIgnite}
            onClick={(e) => {
              e.currentTarget.blur();
              onIgniteFurnace();
            }}
            onMouseEnter={onButtonHover}
            className="min-h-[40px] px-3 py-2 bg-[#D95B16] hover:bg-[#EA6A22] disabled:bg-[#211B18] disabled:text-stone-500 disabled:border disabled:border-stone-800 disabled:cursor-not-allowed text-stone-950 text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Ignite Furnace
          </button>

          <button
            type="button"
            disabled={!isInRange || !heat.canExtinguish}
            onClick={(e) => {
              e.currentTarget.blur();
              onExtinguishFurnace();
            }}
            onMouseEnter={onButtonHover}
            className="min-h-[40px] px-3 py-2 bg-[#1D1714] hover:bg-[#2C221D] disabled:bg-[#161311] disabled:text-stone-500 disabled:border-stone-800 disabled:cursor-not-allowed border border-stone-700 hover:border-[#B86B35]/75 text-stone-200 text-xs sm:text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Extinguish Furnace
          </button>
        </div>
      </div>

      {/* Contextual Guidance / Disabled Explanation */}
      <p
        className={`text-xs leading-snug ${
          heat.operatingState === 'overheating' || !isInRange
            ? 'text-red-300'
            : 'text-stone-400'
        }`}
      >
        {statusNote}
      </p>
    </aside>
  );
}
