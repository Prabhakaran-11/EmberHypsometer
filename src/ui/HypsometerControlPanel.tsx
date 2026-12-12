import { BarometricSimulationSnapshot } from '../barometric/BarometricSimulation';
import {
  CERTIFIED_REFERENCE_STANDARDS,
  DEFAULT_HYPSOMETER_CONFIG,
  HypsometerProbeSource,
  ReferenceStandardId,
} from '../hypsometer/HypsometerConfiguration';
import { HypsometerSnapshot } from '../hypsometer/HypsometerState';

interface HypsometerControlPanelProps {
  hypsometer: HypsometerSnapshot;
  barometric: BarometricSimulationSnapshot;
  isInRange: boolean;
  reducedMotion: boolean;
  onStabilizeHypsometer: () => void;
  onSelectSource: (source: HypsometerProbeSource) => void;
  onAdjustOffset: (nextOffsetC: number) => void;
  onAdjustScale: (nextScaleFactor: number) => void;
  onVerifyReference: (id: ReferenceStandardId) => void;
  onConfirmCalibration: () => void;
  onRecordMeasurement: () => void;
  onCompleteAnalysis: () => void;
  onResetCalibration: () => void;
  onRequestHint: () => void;
  onClose: () => void;
  onButtonHover: () => void;
}

function getCalibrationBadgeTone(snapshot: HypsometerSnapshot): string {
  if (snapshot.analysisCompleted) {
    return 'text-emerald-300 border-emerald-500/75 bg-emerald-950/35';
  }
  if (snapshot.calibrationConfirmed) {
    return 'text-amber-300 border-amber-400/75 bg-amber-950/35';
  }
  if (snapshot.calibrationStatus === 'invalidated') {
    return 'text-red-300 border-red-500/80 bg-red-950/40';
  }
  if (snapshot.calibrationStatus === 'verified') {
    return 'text-amber-200 border-[#D48349] bg-[#24180F]';
  }
  if (snapshot.calibrationStatus === 'partial') {
    return 'text-orange-300 border-orange-400/70 bg-orange-950/30';
  }
  return 'text-stone-300 border-stone-600/80 bg-[#171310]';
}

export function HypsometerControlPanel({
  hypsometer,
  barometric,
  isInRange,
  reducedMotion,
  onStabilizeHypsometer,
  onSelectSource,
  onAdjustOffset,
  onAdjustScale,
  onVerifyReference,
  onConfirmCalibration,
  onRecordMeasurement,
  onCompleteAnalysis,
  onResetCalibration,
  onRequestHint,
  onClose,
  onButtonHover,
}: HypsometerControlPanelProps) {
  const responsePercent = Math.max(
    0,
    Math.min(
      100,
      (hypsometer.responseElapsedSeconds / Math.max(0.1, hypsometer.responseDurationSeconds)) * 100,
    ),
  );
  const stabilityPercent = Math.max(
    0,
    Math.min(
      100,
      (hypsometer.stabilityHoldSeconds / Math.max(0.1, hypsometer.requiredStabilitySeconds)) * 100,
    ),
  );
  const coldWarmupPercent = Math.max(
    0,
    Math.min(
      100,
      (hypsometer.coldDrift.elapsedWarmupSeconds /
        Math.max(0.1, hypsometer.coldDrift.requiredWarmupSeconds)) *
        100,
    ),
  );
  const calTolC = hypsometer.acceptableCalibrationErrorC;

  // Map -10°C..110°C onto -130..+130 degrees on the analog brass dial
  const correctedNorm = Math.max(0, Math.min(1, (hypsometer.correctedReadingC + 10) / 120));
  const rawNorm = Math.max(0, Math.min(1, (hypsometer.rawReadingC + 10) / 120));
  const correctedNeedleDeg = -130 + correctedNorm * 260;
  const rawNeedleDeg = -130 + rawNorm * 260;

  // Calibration screw visual slot angles
  const offsetScrewDeg = hypsometer.estimatedOffsetC * 32;
  const scaleScrewDeg = (hypsometer.estimatedScaleFactor - 1.0) * 1800;

  // Mercury stem height
  const mercuryFillHeight = Math.max(
    4,
    Math.min(78, ((hypsometer.correctedReadingC + 5) / 115) * 78),
  );

  const activeReferenceId: ReferenceStandardId | null =
    hypsometer.activeSource === 'ref-a' || hypsometer.activeSource === 'ref-b'
      ? hypsometer.activeSource
      : null;

  const canVerifyActiveRef =
    isInRange &&
    activeReferenceId !== null &&
    hypsometer.isResponseSettled &&
    Boolean(hypsometer.activeSourceWithinCalibrationTolerance);

  const canConfirmCal = isInRange && hypsometer.canConfirmCalibration;
  const canRecordTube = isInRange && hypsometer.canRecordActiveTube;
  const canComplete = isInRange && hypsometer.canCompleteAnalysis;

  const isSourceRecorded = (tubeId: string): boolean =>
    hypsometer.recordedMeasurements.some((m) => m.tubeId === tubeId);

  return (
    <section
      role="dialog"
      aria-label="Hypsometer Calibration Control Panel"
      className="pointer-events-auto self-center w-full max-w-5xl bg-forged-panel border border-[#8C6239]/85 shadow-2xl p-4 sm:p-5 relative z-20 max-h-[calc(100vh-132px)] overflow-y-auto"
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
            {hypsometer.coldDrift.enabled
              ? 'High-Altitude Two-Point Calibration · Phase 15'
              : 'Two-Point Calibration · Phase 10 Apparatus'}
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold text-stone-50">
            {hypsometer.coldDrift.enabled
              ? 'Brass Hypsometer — Precision in the Cold'
              : 'Brass Hypsometer & Precision Thermometer'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className={`px-2.5 py-1 border text-xs font-semibold ${getCalibrationBadgeTone(hypsometer)}`}>
            {hypsometer.calibrationConfirmed
              ? hypsometer.analysisCompleted
                ? 'Analysis Verified'
                : 'Calibration Confirmed'
              : hypsometer.calibrationStatusLabel}
          </div>
          <div className="px-2.5 py-1 border border-stone-700 bg-[#15110F] text-xs font-mono-tabular">
            <span className="text-stone-400">Recorded </span>
            <strong className={hypsometer.allThreeTubesRecorded ? 'text-amber-300' : 'text-stone-100'}>
              {hypsometer.recordedCount}/3
            </strong>
          </div>
          <button
            type="button"
            disabled={!isInRange}
            onClick={onRequestHint}
            onMouseEnter={onButtonHover}
            className="min-h-[34px] px-3 py-1 bg-[#1B1714] hover:bg-[#27201C] disabled:opacity-45 border border-stone-700 hover:border-[#D48349]/75 text-amber-200 text-xs font-medium cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Hint ({hypsometer.hintLevel}/{hypsometer.maxHints})
          </button>
          <button
            type="button"
            disabled={!isInRange}
            onClick={onResetCalibration}
            onMouseEnter={onButtonHover}
            className="min-h-[34px] px-3 py-1 bg-[#1B1714] hover:bg-[#27201C] disabled:opacity-45 border border-stone-700 hover:border-red-500/65 text-stone-300 text-xs font-medium cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onClose}
            onMouseEnter={onButtonHover}
            className="min-h-[34px] px-3 py-1 bg-[#1B1714] hover:bg-[#27201C] border border-stone-700 hover:border-[#D48349]/75 text-stone-200 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Close
          </button>
        </div>
      </header>

      {/* Level 2 Cold-Start Thermal Stabilization Card */}
      {hypsometer.coldDrift.enabled && (
        <div
          className={`mt-2.5 p-2.5 border flex flex-wrap items-center justify-between gap-3 text-xs ${
            hypsometer.coldDrift.isStabilized
              ? 'bg-emerald-950/25 border-emerald-700/65 text-emerald-200'
              : 'bg-[#111820] border-sky-700/75 text-sky-100'
          }`}
        >
          <div className="space-y-1 flex-1 min-w-[240px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-tabular text-[11px] uppercase tracking-wider font-bold text-sky-300">
                Cold-Start Sensor Stabilization (−10°C Alpine Air)
              </span>
              <span className="font-mono-tabular text-[11px] px-1.5 py-0.5 border border-stone-700 bg-[#14110F] text-stone-200">
                Cold Drift: {hypsometer.coldDrift.activeDriftC >= 0 ? '+' : ''}
                {hypsometer.coldDrift.activeDriftC.toFixed(2)}°C
              </span>
              <span className="font-mono-tabular text-[11px] text-stone-300">
                Response: {hypsometer.responseDurationSeconds.toFixed(1)}s · Noise: ±
                {hypsometer.measurementNoiseAmplitudeC.toFixed(2)}°C
              </span>
            </div>
            <div className="w-full h-2 bg-stone-950 border border-stone-700 overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  hypsometer.coldDrift.isStabilized ? 'bg-emerald-400' : 'bg-sky-400'
                }`}
                style={{ width: `${coldWarmupPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-stone-300">
              {hypsometer.coldDrift.isStabilized
                ? 'Sensor block thermally stabilized. Cold-start drift cleared; proceed with certified 0°C and 100°C calibration.'
                : hypsometer.coldDrift.warmingActive
                  ? `Warming alpine sensor housing... ${hypsometer.coldDrift.elapsedWarmupSeconds.toFixed(1)} / ${hypsometer.coldDrift.requiredWarmupSeconds.toFixed(1)}s`
                  : 'Sub-zero mountain air introduces cold-start drift. Stabilize the instrument housing before calibrating.'}
            </p>
          </div>
          <button
            type="button"
            disabled={
              !isInRange ||
              hypsometer.coldDrift.isStabilized ||
              hypsometer.coldDrift.warmingActive
            }
            onClick={onStabilizeHypsometer}
            onMouseEnter={onButtonHover}
            className={`min-h-[36px] px-4 py-1.5 border text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 ${
              hypsometer.coldDrift.isStabilized
                ? 'border-emerald-600/75 bg-emerald-950/50 text-emerald-200 cursor-default'
                : hypsometer.coldDrift.warmingActive
                  ? 'border-sky-600/75 bg-sky-950/50 text-sky-200 cursor-default'
                  : isInRange
                    ? 'bg-[#0284C7] hover:bg-[#0EA5E9] border-sky-300 text-stone-950 cursor-pointer'
                    : 'bg-[#151210] border-stone-800 text-stone-500 cursor-not-allowed'
            } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
          >
            {hypsometer.coldDrift.isStabilized
              ? 'Thermally Stabilized'
              : hypsometer.coldDrift.warmingActive
                ? 'Stabilizing...'
                : 'Stabilize Instrument'}
          </button>
        </div>
      )}

      {/* Status / Range Warning Banner */}
      {(!isInRange || hypsometer.activeStatusNotice) && (
        <div
          role="status"
          className={`mt-2.5 px-3 py-1.5 border text-xs flex flex-wrap items-center justify-between gap-2 ${
            !isInRange || hypsometer.calibrationStatus === 'invalidated'
              ? 'border-orange-500/75 bg-orange-950/35 text-orange-200'
              : hypsometer.puzzleSolved
                ? 'border-emerald-500/75 bg-emerald-950/35 text-emerald-200'
                : 'border-[#8C6239]/70 bg-[#181310] text-amber-100'
          }`}
        >
          <span>
            {!isInRange
              ? 'Out of physical reach — step near the Hypsometer Instrument on the workbench to calibrate or record.'
              : hypsometer.activeStatusNotice}
          </span>
        </div>
      )}

      {/* Optional Progressive Hint */}
      {hypsometer.currentHintText && (
        <div className="mt-2 px-3 py-2 border border-amber-500/50 bg-[#1B150E] text-xs text-amber-200">
          <strong className="font-mono-tabular uppercase tracking-wider text-amber-300 mr-2">
            Hint {hypsometer.hintLevel}:
          </strong>
          <span>{hypsometer.currentHintText}</span>
        </div>
      )}

      {/* Main Layout */}
      <div className="mt-3 grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left Instrument Column: Brass Hypsometer + Precision Analog Dial + Live Readouts */}
        <div className="lg:col-span-4 bg-[#120E0C] border border-[#8C6239]/60 p-3 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2 border-b border-stone-800 pb-2">
            <span className="text-[11px] uppercase tracking-wider text-stone-400">
              Active Probe Source
            </span>
            <span className="font-mono-tabular text-xs font-bold text-amber-300 truncate">
              {hypsometer.activeSourceLabel}
            </span>
          </div>

          {/* Brass Hypsometer & Precision Dial SVG */}
          <div className="flex items-center justify-center bg-[#0B0908] border border-stone-800/90 py-2 px-2">
            <svg
              width="250"
              height="180"
              viewBox="0 0 250 180"
              aria-label="Brass Hypsometer instrument with precision analog dial and calibration screws"
            >
              {/* Brass bench baseplate */}
              <rect x="14" y="156" width="222" height="10" fill="#6F4A27" stroke="#A67442" strokeWidth="1" />
              <rect x="24" y="150" width="202" height="6" fill="#B86B35" />

              {/* Vertical Brass Hypsometer Column + Mercury Stem */}
              <rect x="38" y="28" width="26" height="108" fill="#181310" stroke="#A67442" strokeWidth="1.5" />
              <rect x="44" y="34" width="14" height="94" fill="#090807" stroke="#57534E" strokeWidth="1" />
              <rect
                x="46"
                y={124 - mercuryFillHeight}
                width="10"
                height={mercuryFillHeight}
                fill={hypsometer.calibrationConfirmed ? '#FBBF24' : '#EA580C'}
              />
              <circle
                cx="51"
                cy="132"
                r="7.5"
                fill={hypsometer.calibrationConfirmed ? '#F59E0B' : '#DC2626'}
                stroke="#D48349"
                strokeWidth="1.4"
              />
              {/* Vernier scale ticks */}
              {[0, 1, 2, 3, 4, 5, 6, 7].map((tick) => {
                const ty = 40 + tick * 11;
                return (
                  <line
                    key={tick}
                    x1="56"
                    y1={ty}
                    x2="63"
                    y2={ty}
                    stroke="#E7B98A"
                    strokeWidth="1"
                    opacity="0.65"
                  />
                );
              })}
              {/* Condenser cap & probe line */}
              <rect x="33" y="20" width="36" height="8" fill="#B86B35" stroke="#D48349" strokeWidth="1" />
              <path
                d="M51 20 L51 11 L156 11 L156 26"
                fill="none"
                stroke="#B86B35"
                strokeWidth="3"
              />

              {/* Analog Precision Dial Gauge */}
              <circle cx="156" cy="82" r="54" fill="#14100E" stroke="#B86B35" strokeWidth="4" />
              <circle cx="156" cy="82" r="46" fill="#0D0B0A" stroke="#57534E" strokeWidth="1" />
              {/* Dial graduation ticks (-10 to 110°C) */}
              {Array.from({ length: 13 }).map((_, idx) => {
                const deg = -130 + (idx / 12) * 260;
                const rad = ((deg - 90) * Math.PI) / 180;
                const x1 = 156 + Math.cos(rad) * 38;
                const y1 = 82 + Math.sin(rad) * 38;
                const x2 = 156 + Math.cos(rad) * 44;
                const y2 = 82 + Math.sin(rad) * 44;
                return (
                  <line
                    key={idx}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={idx === 1 || idx === 11 ? '#FBBF24' : '#A8A29E'}
                    strokeWidth={idx % 2 === 0 ? '1.8' : '1'}
                  />
                );
              })}
              {/* Ghost needle for Raw Uncorrected Reading */}
              <g
                transform={`translate(156 82) rotate(${rawNeedleDeg})`}
                style={reducedMotion ? undefined : { transition: 'transform 120ms linear' }}
              >
                <line
                  x1="0"
                  y1="4"
                  x2="0"
                  y2="-33"
                  stroke="#78716C"
                  strokeWidth="1.5"
                  strokeDasharray="2 2"
                />
              </g>
              {/* Primary needle for Corrected Reading */}
              <g
                transform={`translate(156 82) rotate(${correctedNeedleDeg})`}
                style={reducedMotion ? undefined : { transition: 'transform 120ms linear' }}
              >
                <line
                  x1="0"
                  y1="8"
                  x2="0"
                  y2="-38"
                  stroke={hypsometer.calibrationConfirmed ? '#FBBF24' : '#F97316'}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </g>
              <circle cx="156" cy="82" r="4.5" fill="#D48349" />
              <text
                x="156"
                y="112"
                textAnchor="middle"
                fill="#D6D3D1"
                fontSize="8"
                fontFamily="monospace"
              >
                {hypsometer.correctedReadingC.toFixed(1)}°C
              </text>

              {/* Zero-Point & Scale Calibration Screws */}
              <g transform={`translate(122 142) rotate(${offsetScrewDeg})`}>
                <circle cx="0" cy="0" r="8" fill="#8C6239" stroke="#E7B98A" strokeWidth="1.2" />
                <line x1="-5" y1="0" x2="5" y2="0" stroke="#181310" strokeWidth="2" />
              </g>
              <text x="122" y="164" textAnchor="middle" fill="#A8A29E" fontSize="7" fontFamily="monospace">
                ZERO
              </text>

              <g transform={`translate(190 142) rotate(${scaleScrewDeg})`}>
                <circle cx="0" cy="0" r="8" fill="#8C6239" stroke="#E7B98A" strokeWidth="1.2" />
                <line x1="-5" y1="0" x2="5" y2="0" stroke="#181310" strokeWidth="2" />
              </g>
              <text x="190" y="164" textAnchor="middle" fill="#A8A29E" fontSize="7" fontFamily="monospace">
                SCALE
              </text>
            </svg>
          </div>

          {/* Digital Raw vs Corrected Telemetry */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-[#0E0B0A] border border-stone-800 p-2">
              <span className="text-[11px] text-stone-400 block">Raw Reading</span>
              <strong className="font-mono-tabular text-base font-bold text-stone-200">
                {hypsometer.rawReadingC.toFixed(1)}°C
              </strong>
              <span className="font-mono-tabular text-[11px] text-stone-500 block">
                Noise {hypsometer.currentNoiseC >= 0 ? '+' : ''}
                {hypsometer.currentNoiseC.toFixed(2)}°C
              </span>
            </div>

            <div className="bg-[#0E0B0A] border border-stone-800 p-2">
              <span className="text-[11px] text-stone-400 block">Corrected</span>
              <strong
                className={`font-mono-tabular text-base font-bold ${
                  hypsometer.calibrationConfirmed
                    ? 'text-amber-300'
                    : hypsometer.activeSourceWithinCalibrationTolerance
                      ? 'text-emerald-300'
                      : 'text-orange-300'
                }`}
              >
                {hypsometer.correctedReadingC.toFixed(1)}°C
              </strong>
              <span className="font-mono-tabular text-[11px] text-stone-400 block">
                {hypsometer.calibrationErrorOnActiveRefC !== null
                  ? `Err ${hypsometer.calibrationErrorOnActiveRefC >= 0 ? '+' : ''}${hypsometer.calibrationErrorOnActiveRefC.toFixed(2)}°C`
                  : `Res ±${DEFAULT_HYPSOMETER_CONFIG.displayResolutionC.toFixed(1)}°C`}
              </span>
            </div>
          </div>

          {/* Instrument Response Time (3s) & Tube Stability Hold (5s) */}
          <div className="space-y-2 bg-[#0E0B0A] border border-stone-800 p-2.5 text-xs">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-400 text-[11px]">Response Lag</span>
                <span
                  className={`font-mono-tabular font-semibold ${
                    hypsometer.isResponseSettled ? 'text-amber-300' : 'text-orange-300'
                  }`}
                >
                  {hypsometer.isResponseSettled
                    ? 'Settled'
                    : `${hypsometer.responseElapsedSeconds.toFixed(1)}/${hypsometer.responseDurationSeconds.toFixed(1)}s`}
                </span>
              </div>
              <div className="w-full h-1.5 bg-stone-950 border border-stone-800 mt-1 overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    hypsometer.isResponseSettled ? 'bg-amber-400' : 'bg-[#D95B16]'
                  }`}
                  style={{ width: `${responsePercent}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-400 text-[11px]">
                  {hypsometer.requiredStabilitySeconds.toFixed(0)}s Measurement Stability
                </span>
                <span
                  className={`font-mono-tabular font-semibold ${
                    hypsometer.isStableForMeasurement ? 'text-emerald-300' : 'text-stone-300'
                  }`}
                >
                  {hypsometer.stabilityHoldSeconds.toFixed(1)}/{hypsometer.requiredStabilitySeconds.toFixed(1)}s
                </span>
              </div>
              <div className="w-full h-1.5 bg-stone-950 border border-stone-800 mt-1 overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    hypsometer.isStableForMeasurement ? 'bg-emerald-400' : 'bg-[#D48349]'
                  }`}
                  style={{ width: `${stabilityPercent}%` }}
                />
              </div>
              {hypsometer.stabilityBlockerReason && (
                <p className="text-[11px] text-orange-300 mt-1 leading-snug">
                  {hypsometer.stabilityBlockerReason}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Workspace Column */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          {/* 1. Reference & Barometric Tube Probe Selector */}
          <div className="bg-[#120E0C] border border-[#8C6239]/55 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#D48349]">
                1. Connect Probe Source (Certified Standards &amp; Live Tubes)
              </h3>
              <span className="font-mono-tabular text-[11px] text-stone-400">
                {hypsometer.hideReferenceValues
                  ? 'High Ridge Atm: Unsurveyed (determine via boiling assay)'
                  : `Forge Atm: ${barometric.atmosphericPressureKpa.toFixed(2)} kPa (Tbp ${barometric.theoreticalBoilingPointC.toFixed(1)}°C)`}
              </span>
            </div>

            {/* Certified Reference Standards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CERTIFIED_REFERENCE_STANDARDS.map((spec) => {
                const record = hypsometer.references.find((r) => r.id === spec.id);
                const selected = hypsometer.activeSource === spec.id;
                const verified = Boolean(record?.verified);
                const invalidated = Boolean(record?.invalidated);
                return (
                  <button
                    key={spec.id}
                    type="button"
                    disabled={!isInRange}
                    onClick={() => onSelectSource(spec.id)}
                    onMouseEnter={onButtonHover}
                    className={`p-2.5 border text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                      selected
                        ? 'bg-[#22170F] border-[#D95B16]'
                        : 'bg-[#171310] border-stone-800 hover:border-[#8C6239]/75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold text-stone-100">
                        {spec.shortLabel}
                      </span>
                      <span
                        className={`font-mono-tabular text-[11px] font-semibold ${
                          verified
                            ? 'text-emerald-300'
                            : invalidated
                              ? 'text-red-300'
                              : 'text-stone-400'
                        }`}
                      >
                        {verified
                          ? `Verified ±${calTolC.toFixed(2)}°C`
                          : invalidated
                            ? 'Invalidated'
                            : 'Unverified'}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-400 mt-1 leading-snug">
                      {spec.name}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Connected Phase 9 Barometric Tubes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {barometric.tubes.map((tube) => {
                const selected = hypsometer.activeSource === tube.id;
                const recorded = isSourceRecorded(tube.id);
                return (
                  <button
                    key={tube.id}
                    type="button"
                    disabled={!isInRange}
                    onClick={() => onSelectSource(tube.id)}
                    onMouseEnter={onButtonHover}
                    className={`p-2 border text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                      selected
                        ? 'bg-[#22170F] border-[#D95B16]'
                        : 'bg-[#171310] border-stone-800 hover:border-[#8C6239]/75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display text-xs font-bold text-stone-100">
                        Tube {tube.shortLabel}
                      </span>
                      <span
                        className={`font-mono-tabular text-[11px] font-semibold ${
                          recorded
                            ? 'text-emerald-300'
                            : tube.isStableBoiling
                              ? 'text-amber-300'
                              : 'text-stone-400'
                        }`}
                      >
                        {recorded
                          ? 'Recorded'
                          : tube.isStableBoiling
                            ? 'Boiling Ready'
                            : tube.operatingStateLabel}
                      </span>
                    </div>
                    <p className="font-mono-tabular text-[11px] text-stone-400 mt-0.5">
                      {tube.waterMl.toFixed(0)} mL · {tube.operatingStateLabel}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Two-Point Calibration Adjustment Screws */}
          <div className="bg-[#120E0C] border border-[#8C6239]/55 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#D48349]">
                2. Adjust Calibration Screws (Tolerance ±{calTolC.toFixed(2)}°C)
              </h3>
              <span className="font-mono-tabular text-[11px] text-stone-400">
                Corrected = (Raw − Offset) / Scale
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Zero-Point Offset Screw */}
              <div className="bg-[#0E0B0A] border border-stone-800 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <label htmlFor="hypso-offset-slider" className="text-stone-200 font-medium">
                    Zero-Point Offset (°C)
                  </label>
                  <span className="font-mono-tabular font-bold text-amber-300">
                    {hypsometer.estimatedOffsetC >= 0 ? '+' : ''}
                    {hypsometer.estimatedOffsetC.toFixed(2)}°C
                  </span>
                </div>
                <input
                  id="hypso-offset-slider"
                  type="range"
                  min={DEFAULT_HYPSOMETER_CONFIG.minEstimatedOffsetC}
                  max={DEFAULT_HYPSOMETER_CONFIG.maxEstimatedOffsetC}
                  step={0.1}
                  value={hypsometer.estimatedOffsetC}
                  disabled={!isInRange}
                  onChange={(e) => onAdjustOffset(Number(e.target.value))}
                  className="w-full accent-[#D95B16] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                />
                <div className="grid grid-cols-4 gap-1">
                  {[-0.5, -0.1, 0.1, 0.5].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      disabled={!isInRange}
                      onClick={() => onAdjustOffset(hypsometer.estimatedOffsetC + delta)}
                      onMouseEnter={onButtonHover}
                      className="min-h-[28px] px-1 bg-[#191411] hover:bg-[#251D18] disabled:opacity-45 border border-stone-700 hover:border-[#B86B35] text-stone-200 text-[11px] font-mono-tabular cursor-pointer disabled:cursor-not-allowed"
                    >
                      {delta > 0 ? `+${delta}` : delta}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scale Factor Screw */}
              <div className="bg-[#0E0B0A] border border-stone-800 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <label htmlFor="hypso-scale-slider" className="text-stone-200 font-medium">
                    Scale Correction Factor
                  </label>
                  <span className="font-mono-tabular font-bold text-amber-300">
                    {hypsometer.estimatedScaleFactor.toFixed(3)}×
                  </span>
                </div>
                <input
                  id="hypso-scale-slider"
                  type="range"
                  min={DEFAULT_HYPSOMETER_CONFIG.minEstimatedScaleFactor}
                  max={DEFAULT_HYPSOMETER_CONFIG.maxEstimatedScaleFactor}
                  step={0.001}
                  value={hypsometer.estimatedScaleFactor}
                  disabled={!isInRange}
                  onChange={(e) => onAdjustScale(Number(e.target.value))}
                  className="w-full accent-[#D95B16] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                />
                <div className="grid grid-cols-4 gap-1">
                  {[-0.005, -0.001, 0.001, 0.005].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      disabled={!isInRange}
                      onClick={() => onAdjustScale(hypsometer.estimatedScaleFactor + delta)}
                      onMouseEnter={onButtonHover}
                      className="min-h-[28px] px-1 bg-[#191411] hover:bg-[#251D18] disabled:opacity-45 border border-stone-700 hover:border-[#B86B35] text-stone-200 text-[11px] font-mono-tabular cursor-pointer disabled:cursor-not-allowed"
                    >
                      {delta > 0 ? `+${delta.toFixed(3)}` : delta.toFixed(3)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Calibration Verification & Confirmation Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={!canVerifyActiveRef}
                onClick={() => activeReferenceId && onVerifyReference(activeReferenceId)}
                onMouseEnter={onButtonHover}
                className="min-h-[36px] px-3.5 py-1.5 bg-[#201812] hover:bg-[#2C2017] disabled:bg-[#141312] border border-[#D48349] disabled:border-stone-800 text-amber-200 disabled:text-stone-500 text-xs font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                {activeReferenceId === 'ref-a'
                  ? 'Verify Ref A (0.0°C)'
                  : activeReferenceId === 'ref-b'
                    ? 'Verify Ref B (100.0°C)'
                    : 'Select Ref A or B to Verify'}
              </button>

              <button
                type="button"
                disabled={!canConfirmCal}
                onClick={onConfirmCalibration}
                onMouseEnter={onButtonHover}
                className={`min-h-[36px] px-3.5 py-1.5 border text-xs font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                  hypsometer.calibrationConfirmed
                    ? 'bg-emerald-950/50 border-emerald-500/75 text-emerald-200'
                    : canConfirmCal
                      ? 'bg-[#D95B16] hover:bg-[#EA6A22] border-[#F59E0B] text-stone-950'
                      : 'bg-[#141312] border-stone-800 text-stone-500'
                }`}
              >
                {hypsometer.calibrationConfirmed
                  ? 'Two-Point Calibration Confirmed'
                  : 'Confirm Two-Point Calibration'}
              </button>

              {!hypsometer.calibrationConfirmed && hypsometer.confirmCalibrationReason && (
                <span className="text-[11px] text-stone-400">
                  {hypsometer.confirmCalibrationReason}
                </span>
              )}
            </div>
          </div>

          {/* 3. Recorded Tube Measurements & Scientific Statistical Analysis */}
          <div className="bg-[#120E0C] border border-[#8C6239]/55 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#D48349]">
                3. Tube Boiling Measurements &amp; Statistical Analysis
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!canRecordTube}
                  onClick={onRecordMeasurement}
                  onMouseEnter={onButtonHover}
                  className={`min-h-[34px] px-3 py-1 border text-xs font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                    canRecordTube
                      ? 'bg-[#D95B16] hover:bg-[#EA6A22] border-[#F59E0B] text-stone-950'
                      : 'bg-[#141312] border-stone-800 text-stone-500'
                  }`}
                >
                  Record Tube Reading
                </button>
                <button
                  type="button"
                  disabled={!canComplete}
                  onClick={onCompleteAnalysis}
                  onMouseEnter={onButtonHover}
                  className={`min-h-[34px] px-3 py-1 border text-xs font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                    hypsometer.analysisCompleted
                      ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                      : canComplete
                        ? 'bg-[#1F2C14] hover:bg-[#2A3B1B] border-amber-400 text-amber-200'
                        : 'bg-[#141312] border-stone-800 text-stone-500'
                  }`}
                >
                  {hypsometer.analysisCompleted ? 'Analysis Completed' : 'Complete Analysis'}
                </button>
              </div>
            </div>

            {/* Observation Table */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {(['tube-left', 'tube-center', 'tube-right'] as const).map((tubeId, idx) => {
                const label = idx === 0 ? 'Tube A' : idx === 1 ? 'Tube B' : 'Tube C';
                const rec = hypsometer.recordedMeasurements.find((m) => m.tubeId === tubeId);
                return (
                  <div
                    key={tubeId}
                    className={`border p-2 ${
                      rec
                        ? 'bg-[#151A12] border-emerald-600/60'
                        : 'bg-[#0E0B0A] border-stone-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-stone-200">{label}</span>
                      <span
                        className={`font-mono-tabular text-[11px] ${
                          rec ? 'text-emerald-300' : 'text-stone-500'
                        }`}
                      >
                        {rec ? `${rec.correctedTempC.toFixed(1)}°C` : 'Pending'}
                      </span>
                    </div>
                    <p className="font-mono-tabular text-[11px] text-stone-400 mt-0.5">
                      {rec
                        ? `Raw ${rec.rawTempC.toFixed(1)}°C · ${Math.round(rec.waterMlAtRecord)} mL`
                        : `Hold ${hypsometer.requiredStabilitySeconds.toFixed(1)}s boiling after calibration`}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Statistical Summary Strip */}
            <div className="bg-[#0E0B0A] border border-stone-800 px-3 py-2 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    <span className="text-stone-400">Mean </span>
                    <strong className="text-amber-300">
                      {hypsometer.analysis.meanTempC !== null
                        ? `${hypsometer.analysis.meanTempC.toFixed(2)}°C`
                        : '—'}
                    </strong>
                  </span>
                  <span className="text-stone-600">·</span>
                  <span>
                    <span className="text-stone-400">Min/Max </span>
                    <strong className="text-stone-200">
                      {hypsometer.analysis.minTempC !== null && hypsometer.analysis.maxTempC !== null
                        ? `${hypsometer.analysis.minTempC.toFixed(1)}/${hypsometer.analysis.maxTempC.toFixed(1)}°C`
                        : '—'}
                    </strong>
                  </span>
                  <span className="text-stone-600">·</span>
                  <span>
                    <span className="text-stone-400">Range </span>
                    <strong className="text-stone-200">
                      {hypsometer.analysis.rangeC !== null
                        ? `${hypsometer.analysis.rangeC.toFixed(2)}°C`
                        : '—'}
                    </strong>
                  </span>
                  <span className="text-stone-600">·</span>
                  <span>
                    <span className="text-stone-400">StdDev </span>
                    <strong className="text-stone-200">
                      {hypsometer.analysis.stdDevC !== null
                        ? `${hypsometer.analysis.stdDevC.toFixed(2)}°C`
                        : '—'}
                    </strong>
                  </span>
                  <span className="text-stone-600">·</span>
                  <span>
                    <span className="text-stone-400">Uncertainty </span>
                    <strong className="text-stone-200">{hypsometer.analysis.uncertaintyLabel}</strong>
                  </span>
                </div>
                <span
                  className={`font-sans text-[11px] font-medium ${
                    hypsometer.analysis.consistent ? 'text-emerald-300' : 'text-stone-400'
                  }`}
                >
                  {hypsometer.analysis.consistencyLabel} · {hypsometer.analysis.count}/3 valid
                </span>
              </div>
              <p className="text-[11px] text-stone-300 leading-snug">
                {hypsometer.analysis.uncertaintyVsConfidenceNote}
              </p>
              <p className="text-[11px] text-stone-400 leading-snug">
                {hypsometer.analysis.repeatedObservationsNote}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
