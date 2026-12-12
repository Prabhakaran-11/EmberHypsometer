import { TubeId, TubeOperatingState } from '../barometric/BarometricConfiguration';
import { BarometricSimulationSnapshot } from '../barometric/BarometricSimulation';
import { BarometricTubeSnapshot } from '../barometric/BarometricTube';
import { MountainBoilingExperimentSnapshot } from '../barometric/MountainExperimentValidator';
import { HeatSystemSnapshot } from '../heat/HeatSystem';

interface BarometricTubeControlPanelProps {
  barometric: BarometricSimulationSnapshot;
  heat: HeatSystemSnapshot;
  mountainExperiment?: MountainBoilingExperimentSnapshot;
  isInRange: boolean;
  hideReferenceValues?: boolean;
  reducedMotion: boolean;
  onSelectTube: (tubeId: TubeId) => void;
  onSetValve: (tubeId: TubeId, nextPct: number) => void;
  onRefillTube: (tubeId: TubeId) => void;
  onRecordMeasurement: (tubeId: TubeId) => void;
  onClose: () => void;
  onButtonHover: () => void;
}

function getTubeStateTone(state: TubeOperatingState): string {
  switch (state) {
    case 'boiling':
      return 'text-amber-300 border-amber-400/75 bg-amber-950/35';
    case 'near_boiling':
      return 'text-orange-300 border-orange-400/70 bg-orange-950/30';
    case 'heating':
      return 'text-[#F59E0B] border-[#D48349]/70 bg-[#23160D]';
    case 'low_water':
      return 'text-orange-300 border-orange-500/80 bg-orange-950/45';
    case 'empty':
      return 'text-red-300 border-red-500/80 bg-red-950/45';
    case 'cooling':
      return 'text-sky-300 border-sky-500/60 bg-sky-950/30';
    case 'cold':
    default:
      return 'text-stone-300 border-stone-600/75 bg-[#181411]';
  }
}

function getWaterFillGradient(tempC: number, boilingC: number): { top: string; bottom: string } {
  const ratio = Math.max(0, Math.min(1, (tempC - 25) / Math.max(1, boilingC - 25)));
  if (ratio >= 0.94) {
    return { top: '#FDE68A', bottom: '#D97706' };
  }
  if (ratio >= 0.72) {
    return { top: '#FBBF24', bottom: '#B45309' };
  }
  if (ratio >= 0.4) {
    return { top: '#38BDF8', bottom: '#1D4ED8' };
  }
  return { top: '#60A5FA', bottom: '#1E3A8A' };
}

export function BarometricTubeControlPanel({
  barometric,
  heat,
  mountainExperiment,
  isInRange,
  hideReferenceValues = false,
  reducedMotion,
  onSelectTube,
  onSetValve,
  onRefillTube,
  onRecordMeasurement,
  onClose,
  onButtonHover,
}: BarometricTubeControlPanelProps) {
  const holdPercent = Math.max(
    0,
    Math.min(
      100,
      (barometric.stableBoilingHoldSeconds /
        Math.max(1, barometric.stableBoilingHoldDurationSeconds)) *
        100,
    ),
  );
  const reservoirPercent = Math.max(
    0,
    Math.min(100, (barometric.reservoirMl / Math.max(1, barometric.initialReservoirMl)) * 100),
  );

  // Pressure dial angle mapped over 50..110 kPa arc (parked when unsurveyed)
  const pressureNorm = hideReferenceValues
    ? 0.5
    : Math.max(0, Math.min(1, (barometric.atmosphericPressureKpa - 50) / 60));
  const needleAngleDeg = -135 + pressureNorm * 270;

  return (
    <section
      role="dialog"
      aria-label="Barometric Tube Control Panel"
      className="pointer-events-auto self-center w-full max-w-4xl bg-forged-panel border border-[#8C6239]/85 shadow-2xl p-4 sm:p-5 relative z-20 max-h-[calc(100vh-132px)] overflow-y-auto"
    >
      {/* Forged brass corner brackets */}
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D48349]" />

      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 pb-3">
        <div>
          <p className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#D48349] font-semibold">
            {mountainExperiment?.applicable
              ? 'Vented Vapor Columns · High-Altitude Apparatus'
              : 'Vented Vapor Columns · Phase 9 Apparatus'}
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold text-stone-50">
            {mountainExperiment?.applicable
              ? 'Barometric Tubes — The Mountain Boiling Experiment'
              : 'Barometric Tube Apparatus'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mountainExperiment?.applicable && (
            <div className="px-2.5 py-1 border border-sky-700/75 bg-sky-950/35 text-xs font-mono-tabular text-sky-200">
              Alpine Loss {heat.environment.environmentalHeatLossMultiplier.toFixed(2)}×
            </div>
          )}
          <div className="px-2.5 py-1 border border-stone-700 bg-[#15110F] text-xs font-mono-tabular">
            <span className="text-stone-400">Boiling </span>
            <strong className={barometric.allTubesBoiling ? 'text-amber-300' : 'text-stone-100'}>
              {barometric.boilingTubeCount}/3
            </strong>
          </div>
          <div className="px-2.5 py-1 border border-stone-700 bg-[#15110F] text-xs font-mono-tabular">
            <span className="text-stone-400">Readings </span>
            <strong className={barometric.allMeasurementsRecorded ? 'text-amber-300' : 'text-stone-100'}>
              {barometric.validMeasurementsCount}/3
            </strong>
          </div>
          <button
            type="button"
            onClick={() => onClose()}
            onMouseEnter={onButtonHover}
            className="min-h-[36px] px-3 py-1 bg-[#1B1714] hover:bg-[#27201C] border border-stone-700 hover:border-[#D48349]/75 text-stone-200 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Close
          </button>
        </div>
      </header>

      {/* Level 2 Mountain Boiling Experiment Checklist */}
      {mountainExperiment?.applicable && (
        <div className="mt-3 bg-[#11161C] border border-sky-800/65 p-2.5 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-tabular text-[11px] uppercase tracking-wider font-semibold text-sky-200">
              The Mountain Boiling Experiment (
              {mountainExperiment.conditions.filter((c) => c.met).length}/
              {mountainExperiment.conditions.length})
            </span>
            <span
              className={`text-[11px] ${
                mountainExperiment.experimentCompleted
                  ? 'text-emerald-300 font-semibold'
                  : 'text-amber-200'
              }`}
            >
              {mountainExperiment.experimentCompleted
                ? 'All 3 Tubes Boiled 20s & Recorded'
                : mountainExperiment.blockingReason}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
            {mountainExperiment.conditions.map((cond) => (
              <div
                key={cond.id}
                title={`${cond.label}: ${cond.detail}`}
                className={`px-2 py-1 border text-[10px] ${
                  cond.met
                    ? 'border-emerald-700/65 bg-emerald-950/35 text-emerald-200'
                    : 'border-stone-800 bg-[#151210] text-stone-400'
                }`}
              >
                <div className="truncate font-semibold">{cond.label}</div>
                <div className="font-mono-tabular text-[10px] opacity-85 truncate">
                  {cond.detail}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Instrument Telemetry Strip: Atmospheric Pressure Dial, Reservoir, Furnace Supply, Stability Timer */}
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* Atmospheric Pressure Gauge */}
        <div className="bg-[#120E0C] border border-[#8C6239]/55 p-2.5 flex items-center gap-3">
          <svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true" className="shrink-0">
            <circle cx="27" cy="27" r="24" fill="#181310" stroke="#8C6239" strokeWidth="3" />
            <circle cx="27" cy="27" r="19" fill="none" stroke="#44403C" strokeWidth="1" strokeDasharray="3 3" />
            <g transform={`translate(27 27) rotate(${needleAngleDeg})`}>
              <line x1="0" y1="3" x2="0" y2="-17" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
            </g>
            <circle cx="27" cy="27" r="3.5" fill="#D48349" />
          </svg>
          <div className="min-w-0">
            <p className="text-[11px] text-stone-400 uppercase tracking-wider">Atm Pressure</p>
            <p className="font-mono-tabular text-sm font-bold text-stone-100">
              {hideReferenceValues
                ? 'Unsurveyed'
                : `${barometric.atmosphericPressureKpa.toFixed(2)} kPa`}
            </p>
            <p className="font-mono-tabular text-[11px] text-amber-300">
              {hideReferenceValues
                ? 'T_bp measured in assay'
                : (
                  <>
                    T<sub>bp</sub> = {barometric.theoreticalBoilingPointC.toFixed(1)}°C
                  </>
                )}
            </p>
          </div>
        </div>

        {/* Water Reservoir */}
        <div className="bg-[#120E0C] border border-[#8C6239]/55 p-2.5 flex flex-col justify-between">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] text-stone-400 uppercase tracking-wider">Reservoir</span>
            <span className="font-mono-tabular text-xs font-bold text-sky-300">
              {Math.round(barometric.reservoirMl)} / {barometric.initialReservoirMl} mL
            </span>
          </div>
          <div className="w-full h-2.5 bg-stone-950 border border-stone-700 overflow-hidden my-1.5">
            <div
              className="h-full bg-sky-500 transition-all duration-150"
              style={{ width: `${reservoirPercent}%` }}
            />
          </div>
          <p className="font-mono-tabular text-[11px] text-stone-400">
            Refill: {barometric.refillBatchMl} mL · Vaporized: {Math.round(barometric.totalEvaporatedMl)} mL
          </p>
        </div>

        {/* Cinder Hearth Thermal Supply */}
        <div className="bg-[#120E0C] border border-[#8C6239]/55 p-2.5 flex flex-col justify-between">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] text-stone-400 uppercase tracking-wider">Furnace Supply</span>
            <span
              className={`font-mono-tabular text-sm font-bold ${
                barometric.furnaceHeatSufficient ? 'text-amber-300' : 'text-orange-400'
              }`}
            >
              {Math.round(heat.temperatureC)}°C
            </span>
          </div>
          <p className="text-xs text-stone-300">
            {heat.isLit ? heat.operatingStateLabel : 'Hearth Unlit'} · Eff {heat.thermalEfficiency.toFixed(2)}×
          </p>
          <p
            className={`text-[11px] font-medium ${
              barometric.furnaceHeatSufficient ? 'text-amber-200' : 'text-orange-300'
            }`}
          >
            {barometric.furnaceHeatSufficient
              ? 'Sufficient heat to sustain boiling'
              : 'Increase hearth temp to boil'}
          </p>
        </div>

        {/* 15s Consecutive Stable Boiling Timer */}
        <div className="bg-[#120E0C] border border-[#8C6239]/55 p-2.5 flex flex-col justify-between">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] text-stone-400 uppercase tracking-wider">Stable Hold</span>
            <span className="font-mono-tabular text-xs font-bold text-amber-300">
              {barometric.stableBoilingHoldSeconds.toFixed(1)} / {barometric.stableBoilingHoldDurationSeconds.toFixed(1)}s
            </span>
          </div>
          <div className="w-full h-2.5 bg-stone-950 border border-stone-700 overflow-hidden my-1.5">
            <div
              className={`h-full transition-all duration-100 ${
                barometric.holdRequirementMet ? 'bg-amber-300' : 'bg-[#D95B16]'
              }`}
              style={{ width: `${holdPercent}%` }}
            />
          </div>
          <p className="text-[11px] text-stone-400">
            {barometric.holdRequirementMet
              ? 'Stability verified — record all 3 tubes'
              : 'Keep all 3 columns boiling consecutively'}
          </p>
        </div>
      </div>

      {/* Contextual Notice / Out-of-Range Banner */}
      {(!isInRange || barometric.activeStatusNotice) && (
        <div
          role="status"
          className={`mt-2.5 px-3 py-1.5 border text-xs flex flex-wrap items-center justify-between gap-2 ${
            !isInRange
              ? 'border-orange-500/70 bg-orange-950/35 text-orange-200'
              : barometric.anyEmpty
                ? 'border-red-500/75 bg-red-950/40 text-red-200'
                : barometric.anyLowWater || !barometric.furnaceHeatSufficient
                  ? 'border-orange-500/70 bg-[#22150D] text-amber-100'
                  : 'border-[#8C6239]/65 bg-[#191511] text-amber-200'
          }`}
        >
          <span>
            {!isInRange
              ? 'Out of physical reach — step near the Barometric Tubes to adjust valves, refill, or record readings.'
              : barometric.activeStatusNotice}
          </span>
        </div>
      )}

      {/* Three Independent Barometric Glass Tubes */}
      <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
        {barometric.tubes.map((tube, idx) => (
          <TubeColumnCard
            key={tube.id}
            tube={tube}
            index={idx}
            isSelected={tube.id === barometric.selectedTubeId}
            isInRange={isInRange}
            reservoirMl={barometric.reservoirMl}
            refillBatchMl={barometric.refillBatchMl}
            reducedMotion={reducedMotion}
            onSelect={() => onSelectTube(tube.id)}
            onSetValve={(pct) => onSetValve(tube.id, pct)}
            onRefill={() => onRefillTube(tube.id)}
            onRecord={() => onRecordMeasurement(tube.id)}
            onButtonHover={onButtonHover}
          />
        ))}
      </div>
    </section>
  );
}

interface TubeColumnCardProps {
  tube: BarometricTubeSnapshot;
  index: number;
  isSelected: boolean;
  isInRange: boolean;
  reservoirMl: number;
  refillBatchMl: number;
  reducedMotion: boolean;
  onSelect: () => void;
  onSetValve: (nextPct: number) => void;
  onRefill: () => void;
  onRecord: () => void;
  onButtonHover: () => void;
}

function TubeColumnCard({
  tube,
  index,
  isSelected,
  isInRange,
  reservoirMl,
  refillBatchMl,
  reducedMotion,
  onSelect,
  onSetValve,
  onRefill,
  onRecord,
  onButtonHover,
}: TubeColumnCardProps) {
  const { top, bottom } = getWaterFillGradient(tube.temperatureC, tube.boilingPointC);
  const waterHeightPx = Math.max(0, Math.min(138, tube.fillRatio * 138));
  const waterTopY = 160 - waterHeightPx;
  const lowMarkY = 160 - (80 / tube.maxCapacityMl) * 138;
  const mercuryHeight = Math.max(
    6,
    Math.min(116, ((tube.temperatureC - 20) / Math.max(1, 105 - 20)) * 116),
  );
  const canRefill = isInRange && tube.waterMl < tube.maxCapacityMl - 0.01 && reservoirMl > 0.01;
  const canRecord = isInRange && !tube.isEmpty && tube.isBoiling;

  return (
    <article
      className={`border p-3 flex flex-col gap-2.5 transition-colors duration-150 ${
        isSelected
          ? 'bg-[#1A1410] border-[#D48349]'
          : 'bg-[#13100E] border-stone-800 hover:border-[#8C6239]/70'
      }`}
    >
      {/* Card Title + Status Badge */}
      <div className="flex items-start justify-between gap-2 border-b border-stone-800/90 pb-2">
        <button
          type="button"
          onClick={onSelect}
          onMouseEnter={onButtonHover}
          className="text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          <span className="font-display text-sm font-bold text-stone-100 block">
            Tube {tube.shortLabel}
          </span>
          <span className="text-[11px] text-stone-400">
            {isSelected ? 'Focused Column' : 'Click to focus'}
          </span>
        </button>

        <span
          className={`px-2 py-0.5 border text-[11px] font-semibold tracking-wide whitespace-nowrap ${getTubeStateTone(
            tube.operatingState,
          )}`}
        >
          {tube.operatingStateLabel}
        </span>
      </div>

      {/* Glass Tube + Individual Thermometer Graphic */}
      <div className="flex items-center justify-between gap-2 bg-[#0E0B0A] border border-stone-800/80 px-3 py-2">
        <svg
          width="112"
          height="182"
          viewBox="0 0 112 182"
          aria-label={`Tube ${tube.shortLabel} glass water column and thermometer`}
          className="shrink-0"
        >
          <defs>
            <linearGradient id={`tube-water-${tube.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={top} stopOpacity="0.92" />
              <stop offset="100%" stopColor={bottom} stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* Steam wisps escaping atmospheric vent */}
          {tube.steamIntensity > 0.08 && (
            <g opacity={Math.min(0.85, tube.steamIntensity)}>
              <circle
                cx="42"
                cy="10"
                r={3 + tube.steamIntensity * 2.5}
                fill="#E2E8F0"
                opacity="0.45"
                className={reducedMotion ? undefined : 'animate-pulse'}
              />
              <circle
                cx="48"
                cy="5"
                r={2.5 + tube.steamIntensity * 2}
                fill="#F8FAFC"
                opacity="0.32"
              />
            </g>
          )}

          {/* Top & bottom brass fittings */}
          <rect x="24" y="16" width="38" height="6" fill="#B86B35" stroke="#8C6239" strokeWidth="1" />
          <rect x="24" y="160" width="38" height="7" fill="#B86B35" stroke="#8C6239" strokeWidth="1" />

          {/* Copper supply pipe beneath heat valve */}
          <rect x="39" y="167" width="8" height="12" fill="#8C6239" />

          {/* Glass column interior */}
          <rect x="28" y="22" width="30" height="138" fill="#0B0908" stroke="#57534E" strokeWidth="1.5" />

          {/* Water fill */}
          {waterHeightPx > 0.5 && (
            <rect
              x="29.5"
              y={waterTopY}
              width="27"
              height={waterHeightPx}
              fill={`url(#tube-water-${tube.id})`}
            />
          )}

          {/* Boiling bubbles */}
          {tube.bubbleIntensity > 0.1 && (
            <g fill="#FEF3C7" opacity={0.78}>
              {[0, 1, 2, 3].map((b) => {
                const bx = 34 + ((b * 7 + index * 3) % 18);
                const by = Math.max(
                  waterTopY + 4,
                  155 - ((b * 26 + (reducedMotion ? 0 : 12)) % Math.max(12, waterHeightPx - 6)),
                );
                return <circle key={b} cx={bx} cy={by} r={b % 2 === 0 ? 1.8 : 1.3} />;
              })}
            </g>
          )}

          {/* Low water engraved mark */}
          <line
            x1="28"
            y1={lowMarkY}
            x2="37"
            y2={lowMarkY}
            stroke={tube.isLowWater || tube.isEmpty ? '#EF4444' : '#D48349'}
            strokeWidth="1.5"
          />

          {/* Engraved mL graduations */}
          {[0.25, 0.5, 0.75].map((ratio) => {
            const gy = 160 - ratio * 138;
            return (
              <line
                key={ratio}
                x1="49"
                y1={gy}
                x2="57"
                y2={gy}
                stroke="rgba(231, 185, 138, 0.45)"
                strokeWidth="1"
              />
            );
          })}

          {/* Glass specular highlight */}
          <rect x="31" y="25" width="3" height="132" fill="rgba(255,255,255,0.12)" />

          {/* Individual Thermometer alongside glass column */}
          <rect x="82" y="26" width="8" height="122" fill="#1C1917" stroke="#78716C" strokeWidth="1.2" />
          <rect
            x="83.5"
            y={148 - mercuryHeight}
            width="5"
            height={mercuryHeight}
            fill={tube.isBoiling ? '#F59E0B' : '#EF4444'}
          />
          <circle cx="86" cy="153" r="6.5" fill={tube.isBoiling ? '#F59E0B' : '#DC2626'} stroke="#78716C" strokeWidth="1.2" />
          {/* Boiling point target tick on thermometer */}
          <line x1="76" y1="38" x2="94" y2="38" stroke="#FBBF24" strokeWidth="1.2" strokeDasharray="2 1" />
        </svg>

        {/* Digital Readouts */}
        <div className="flex-1 min-w-0 space-y-2 text-xs">
          <div>
            <span className="text-[11px] text-stone-400 block">Temperature</span>
            <strong
              className={`font-mono-tabular text-base font-bold ${
                tube.isBoiling ? 'text-amber-300' : 'text-stone-100'
              }`}
            >
              {tube.temperatureC.toFixed(1)}°C
            </strong>
            <span className="font-mono-tabular text-[11px] text-stone-400 block">
              {tube.netTempRateCPerSec >= 0 ? '+' : ''}
              {tube.netTempRateCPerSec.toFixed(1)} °C/s
            </span>
          </div>

          <div>
            <span className="text-[11px] text-stone-400 block">Water Level</span>
            <strong
              className={`font-mono-tabular text-sm font-bold ${
                tube.isEmpty
                  ? 'text-red-400'
                  : tube.isLowWater
                    ? 'text-orange-300'
                    : 'text-sky-300'
              }`}
            >
              {Math.round(tube.waterMl)} / {tube.maxCapacityMl} mL
            </strong>
            <span className="font-mono-tabular text-[11px] text-stone-400 block">
              Evap {tube.evaporationRateMlPerSec.toFixed(2)} mL/s
            </span>
          </div>

          <div>
            <span className="text-[11px] text-stone-400 block">Steam Output</span>
            <strong className="font-mono-tabular text-xs font-semibold text-stone-200">
              {Math.round(tube.steamIntensity * 100)}%{' '}
              {tube.isHeatIsolated ? '· Heat Isolated' : ''}
            </strong>
          </div>
        </div>
      </div>

      {/* Heat Control Valve */}
      <div className="bg-[#110D0B] border border-stone-800/90 p-2.5 space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <label htmlFor={`valve-slider-${tube.id}`} className="text-stone-300 font-medium">
            Heat Control Valve
          </label>
          <span className="font-mono-tabular font-bold text-amber-300">{tube.valvePct}%</span>
        </div>
        <input
          id={`valve-slider-${tube.id}`}
          type="range"
          min={0}
          max={100}
          step={5}
          value={tube.valvePct}
          disabled={!isInRange}
          onChange={(e) => onSetValve(Number(e.target.value))}
          className="w-full accent-[#D95B16] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        />
        <div className="grid grid-cols-4 gap-1">
          {[0, 50, 75, 100].map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={!isInRange}
              onClick={() => onSetValve(preset)}
              onMouseEnter={onButtonHover}
              className={`min-h-[28px] px-1 text-[11px] font-mono-tabular border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                tube.valvePct === preset
                  ? 'bg-[#D95B16]/25 border-[#D95B16] text-amber-200 font-bold'
                  : 'bg-[#191411] border-stone-700 text-stone-300 hover:border-[#B86B35]'
              }`}
            >
              {preset}%
            </button>
          ))}
        </div>
      </div>

      {/* Refill & Measurement Recording Actions */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={!canRefill}
          onClick={onRefill}
          onMouseEnter={onButtonHover}
          className="min-h-[36px] px-2 py-1.5 bg-[#13212E] hover:bg-[#193044] disabled:bg-[#141312] border border-sky-700/75 disabled:border-stone-800 text-sky-200 disabled:text-stone-500 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          +{refillBatchMl} mL Refill
        </button>

        <button
          type="button"
          disabled={!canRecord}
          onClick={onRecord}
          onMouseEnter={onButtonHover}
          className={`min-h-[36px] px-2 py-1.5 border text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
            tube.recordedValid
              ? 'bg-[#1F2912] border-amber-400/80 text-amber-200 hover:bg-[#2A3718]'
              : canRecord
                ? 'bg-[#D95B16] hover:bg-[#EA6A22] border-[#F59E0B] text-stone-950'
                : 'bg-[#141312] border-stone-800 text-stone-500'
          }`}
        >
          {tube.recordedValid && tube.recordedTempC !== null
            ? `Recorded ${tube.recordedTempC.toFixed(1)}°C`
            : 'Record Reading'}
        </button>
      </div>
    </article>
  );
}
