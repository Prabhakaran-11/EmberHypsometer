import { HighAltitudeExperimentSnapshot } from '../elevation/HighAltitudeExperimentController';

interface ComparativeScientificPanelProps {
  highAltitudeExperiment: HighAltitudeExperimentSnapshot;
  isInRange: boolean;
  onReviewComparativeAnalysis: () => void;
  onButtonHover: () => void;
}

interface ComparisonBarProps {
  title: string;
  unit: string;
  minVal: number;
  maxVal: number;
  foothillVal: number | null;
  highRidgeVal: number | null;
  foothillErr?: number | null;
  highRidgeErr?: number | null;
  decimals?: number;
}

function ComparisonBarChart({
  title,
  unit,
  minVal,
  maxVal,
  foothillVal,
  highRidgeVal,
  foothillErr = null,
  highRidgeErr = null,
  decimals = 1,
}: ComparisonBarProps) {
  const span = Math.max(0.001, maxVal - minVal);
  const toX = (v: number): number => {
    const pct = Math.max(0, Math.min(1, (v - minVal) / span));
    return 10 + pct * 220;
  };

  const fBarW = foothillVal !== null ? Math.max(4, toX(foothillVal) - 10) : 0;
  const hBarW = highRidgeVal !== null ? Math.max(4, toX(highRidgeVal) - 10) : 0;

  return (
    <div className="bg-[#110D0A] border border-stone-800 p-2.5 space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-stone-200">{title}</span>
        <span className="font-mono-tabular text-[10px] text-stone-400">
          Scale {minVal}–{maxVal} {unit}
        </span>
      </div>
      <svg
        viewBox="0 0 245 78"
        className="w-full h-[76px]"
        role="img"
        aria-label={`${title} comparison between Foothill Forge and High Ridge Hearth`}
      >
        <line x1="10" y1="10" x2="10" y2="66" stroke="#44403C" strokeWidth="1" />
        <line x1="120" y1="10" x2="120" y2="66" stroke="#292524" strokeDasharray="2 3" strokeWidth="1" />
        <line x1="230" y1="10" x2="230" y2="66" stroke="#292524" strokeDasharray="2 3" strokeWidth="1" />

        {/* Foothill Forge bar */}
        <text x="12" y="20" fill="#D6D3D1" fontSize="8.5" fontFamily="monospace">
          Foothill:{' '}
          {foothillVal !== null
            ? `${foothillVal.toFixed(decimals)} ${unit}${foothillErr !== null ? ` (±${foothillErr.toFixed(decimals)})` : ''}`
            : 'Unavailable'}
        </text>
        <rect x="10" y="24" width="220" height="10" fill="#1C1917" stroke="#292524" strokeWidth="0.8" />
        {foothillVal !== null && (
          <>
            <rect x="10" y="24" width={fBarW} height="10" fill="#D97706" fillOpacity="0.85" />
            {foothillErr !== null && foothillErr > 0 && (
              <g stroke="#FDE68A" strokeWidth="1.2">
                <line
                  x1={toX(foothillVal - foothillErr)}
                  y1="29"
                  x2={toX(foothillVal + foothillErr)}
                  y2="29"
                />
                <line
                  x1={toX(foothillVal - foothillErr)}
                  y1="25"
                  x2={toX(foothillVal - foothillErr)}
                  y2="33"
                />
                <line
                  x1={toX(foothillVal + foothillErr)}
                  y1="25"
                  x2={toX(foothillVal + foothillErr)}
                  y2="33"
                />
              </g>
            )}
          </>
        )}

        {/* High Ridge Hearth bar */}
        <text x="12" y="48" fill="#BAE6FD" fontSize="8.5" fontFamily="monospace">
          High Ridge:{' '}
          {highRidgeVal !== null
            ? `${highRidgeVal.toFixed(decimals)} ${unit}${highRidgeErr !== null ? ` (±${highRidgeErr.toFixed(decimals)})` : ''}`
            : 'Pending'}
        </text>
        <rect x="10" y="52" width="220" height="10" fill="#1C1917" stroke="#292524" strokeWidth="0.8" />
        {highRidgeVal !== null && (
          <>
            <rect x="10" y="52" width={hBarW} height="10" fill="#38BDF8" fillOpacity="0.85" />
            {highRidgeErr !== null && highRidgeErr > 0 && (
              <g stroke="#E0F2FE" strokeWidth="1.2">
                <line
                  x1={toX(highRidgeVal - highRidgeErr)}
                  y1="57"
                  x2={toX(highRidgeVal + highRidgeErr)}
                  y2="57"
                />
                <line
                  x1={toX(highRidgeVal - highRidgeErr)}
                  y1="53"
                  x2={toX(highRidgeVal - highRidgeErr)}
                  y2="61"
                />
                <line
                  x1={toX(highRidgeVal + highRidgeErr)}
                  y1="53"
                  x2={toX(highRidgeVal + highRidgeErr)}
                  y2="61"
                />
              </g>
            )}
          </>
        )}
      </svg>
    </div>
  );
}

export function ComparativeScientificPanel({
  highAltitudeExperiment,
  isInRange,
  onReviewComparativeAnalysis,
  onButtonHover,
}: ComparativeScientificPanelProps) {
  const comparison = highAltitudeExperiment.comparisonSummary;
  const foothill = comparison.foothill;
  const highRidge = comparison.highRidge;
  const deltas = comparison.deltas;

  const formatDelta = (value: number | null, unit: string, decimals = 2): string => {
    if (value === null || !Number.isFinite(value)) return 'Unavailable';
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(decimals)} ${unit}`;
  };

  return (
    <div className="bg-gradient-to-b from-[#131A21] to-[#11100E] border-2 border-sky-700/75 p-3.5 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-800/55 pb-2">
        <div>
          <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-sky-300 font-bold">
            High Ridge Scientific Comparison · Phase 15
          </p>
          <h3 className="font-display text-sm sm:text-base font-bold text-stone-100">
            V. Comparative Scientific Analysis (Foothill Forge vs. High Ridge Hearth)
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono-tabular text-[10px]">
          <span
            className={`px-2 py-0.5 border ${
              highAltitudeExperiment.mountainBoilingCompleted
                ? 'border-emerald-600/80 bg-emerald-950/50 text-emerald-200'
                : 'border-stone-700 bg-[#181411] text-stone-400'
            }`}
          >
            Boiling: {highAltitudeExperiment.mountainBoilingCompleted ? 'Done' : 'Active'}
          </span>
          <span
            className={`px-2 py-0.5 border ${
              highAltitudeExperiment.precisionInTheColdCompleted
                ? 'border-emerald-600/80 bg-emerald-950/50 text-emerald-200'
                : 'border-stone-700 bg-[#181411] text-stone-400'
            }`}
          >
            Cold Cal: {highAltitudeExperiment.precisionInTheColdCompleted ? 'Done' : 'Active'}
          </span>
          <span
            className={`px-2 py-0.5 border ${
              highAltitudeExperiment.heightOfTheMountainCompleted
                ? 'border-emerald-600/80 bg-emerald-950/50 text-emerald-200'
                : 'border-sky-700/70 bg-sky-950/35 text-sky-200'
            }`}
          >
            Height Survey: {highAltitudeExperiment.heightOfTheMountainCompleted ? 'Complete' : 'In Progress'}
          </span>
        </div>
      </div>

      {/* Honest Missing-Data Notice */}
      {comparison.missingDataNotice && (
        <div className="bg-[#191510] border border-amber-700/65 px-2.5 py-2 text-[11px] text-amber-200">
          {comparison.missingDataNotice}
        </div>
      )}

      {/* Side-by-side Scientific Comparison Table */}
      <div className="overflow-x-auto bg-[#100D0B] border border-stone-800">
        <table className="w-full text-left border-collapse text-[11px]">
          <thead>
            <tr className="border-b border-stone-800 text-stone-400 font-mono-tabular uppercase text-[10px]">
              <th className="py-1.5 px-2.5">Scientific Metric</th>
              <th className="py-1.5 px-2.5 text-amber-200">Foothill Forge (L1)</th>
              <th className="py-1.5 px-2.5 text-sky-200">High Ridge Hearth (L2)</th>
              <th className="py-1.5 px-2.5 text-stone-300">Difference (L2 − L1)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-800/80 font-mono-tabular">
            <tr>
              <td className="py-1.5 px-2.5 font-sans text-stone-300">Mean Boiling Temperature</td>
              <td className="py-1.5 px-2.5 text-stone-100">
                {foothill ? `${foothill.meanBoilingTempC.toFixed(2)} °C` : 'Unavailable'}
              </td>
              <td className="py-1.5 px-2.5 text-sky-200">
                {highRidge ? `${highRidge.meanBoilingTempC.toFixed(2)} °C` : 'Pending Survey'}
              </td>
              <td className="py-1.5 px-2.5 text-amber-300">
                {formatDelta(deltas.boilingTempDeltaC, '°C', 2)}
              </td>
            </tr>
            <tr>
              <td className="py-1.5 px-2.5 font-sans text-stone-300">Calculated Pressure (Antoine)</td>
              <td className="py-1.5 px-2.5 text-stone-100">
                {foothill ? `${foothill.calculatedPressureKpa.toFixed(2)} kPa` : 'Unavailable'}
              </td>
              <td className="py-1.5 px-2.5 text-sky-200">
                {highRidge ? `${highRidge.calculatedPressureKpa.toFixed(2)} kPa` : 'Pending Survey'}
              </td>
              <td className="py-1.5 px-2.5 text-amber-300">
                {formatDelta(deltas.pressureDeltaKpa, 'kPa', 2)}
              </td>
            </tr>
            <tr>
              <td className="py-1.5 px-2.5 font-sans text-stone-300">Estimated Elevation (ISA)</td>
              <td className="py-1.5 px-2.5 text-stone-100">
                {foothill ? `${Math.round(foothill.estimatedElevationM)} m` : 'Unavailable'}
              </td>
              <td className="py-1.5 px-2.5 text-sky-200">
                {highRidge ? `${Math.round(highRidge.estimatedElevationM)} m` : 'Pending Survey'}
              </td>
              <td className="py-1.5 px-2.5 text-emerald-300">
                {formatDelta(deltas.elevationDeltaM, 'm', 0)}
              </td>
            </tr>
            <tr>
              <td className="py-1.5 px-2.5 font-sans text-stone-300">Measurement Uncertainty</td>
              <td className="py-1.5 px-2.5 text-stone-100">
                {foothill
                  ? `±${foothill.tempUncertaintyC.toFixed(2)} °C (±${Math.round(foothill.elevationUncertaintyM)} m)`
                  : 'Unavailable'}
              </td>
              <td className="py-1.5 px-2.5 text-sky-200">
                {highRidge
                  ? `±${highRidge.tempUncertaintyC.toFixed(2)} °C (±${Math.round(highRidge.elevationUncertaintyM)} m)`
                  : 'Pending Survey'}
              </td>
              <td className="py-1.5 px-2.5 text-stone-300">
                {formatDelta(deltas.uncertaintyElevationDeltaM, 'm', 0)}
              </td>
            </tr>
            <tr>
              <td className="py-1.5 px-2.5 font-sans text-stone-300">Survey Accuracy vs. Reference</td>
              <td className="py-1.5 px-2.5 text-stone-100">
                {foothill
                  ? `${foothill.accuracyLabel} (±${foothill.absoluteErrorM.toFixed(1)} m)`
                  : 'Unavailable'}
              </td>
              <td className="py-1.5 px-2.5 text-sky-200">
                {highRidge
                  ? `${highRidge.accuracyLabel} (±${highRidge.absoluteErrorM.toFixed(1)} m)`
                  : 'Pending Survey'}
              </td>
              <td className="py-1.5 px-2.5 text-stone-400">
                {highRidge ? `Ref ${Math.round(highRidge.referenceElevationM)} m` : 'Hidden until valid'}
              </td>
            </tr>
            <tr>
              <td className="py-1.5 px-2.5 font-sans text-stone-300">Resource Usage (Charcoal / Water)</td>
              <td className="py-1.5 px-2.5 text-stone-300">
                {foothill && foothill.charcoalConsumed !== null
                  ? `${foothill.charcoalConsumed.toFixed(1)} u / ${Math.round(foothill.waterConsumedMl ?? 0)} mL`
                  : 'Unavailable'}
              </td>
              <td className="py-1.5 px-2.5 text-sky-200">
                {highRidge && highRidge.charcoalConsumed !== null
                  ? `${highRidge.charcoalConsumed.toFixed(1)} u / ${Math.round(highRidge.waterConsumedMl ?? 0)} mL`
                  : 'Pending Survey'}
              </td>
              <td className="py-1.5 px-2.5 text-stone-400">
                {deltas.charcoalDeltaUnits !== null
                  ? `${deltas.charcoalDeltaUnits >= 0 ? '+' : ''}${deltas.charcoalDeltaUnits.toFixed(1)} u`
                  : '—'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 4 Responsive SVG Comparative Charts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <ComparisonBarChart
          title="Boiling Temperature"
          unit="°C"
          minVal={85}
          maxVal={102}
          foothillVal={foothill?.meanBoilingTempC ?? null}
          highRidgeVal={highRidge?.meanBoilingTempC ?? null}
          decimals={2}
        />
        <ComparisonBarChart
          title="Atmospheric Pressure"
          unit="kPa"
          minVal={60}
          maxVal={105}
          foothillVal={foothill?.calculatedPressureKpa ?? null}
          highRidgeVal={highRidge?.calculatedPressureKpa ?? null}
          decimals={2}
        />
        <ComparisonBarChart
          title="Estimated Elevation (with ± Uncertainty)"
          unit="m"
          minVal={0}
          maxVal={3600}
          foothillVal={foothill?.estimatedElevationM ?? null}
          highRidgeVal={highRidge?.estimatedElevationM ?? null}
          foothillErr={foothill?.elevationUncertaintyM ?? null}
          highRidgeErr={highRidge?.elevationUncertaintyM ?? null}
          decimals={0}
        />
        <ComparisonBarChart
          title="Elevation Uncertainty Band"
          unit="m"
          minVal={0}
          maxVal={200}
          foothillVal={foothill?.elevationUncertaintyM ?? null}
          highRidgeVal={highRidge?.elevationUncertaintyM ?? null}
          decimals={1}
        />
      </div>

      {/* Educational Physics Summary */}
      <div className="bg-[#100D0B] border border-stone-800 p-2.5 space-y-1.5">
        <p className="text-[11px] text-amber-200 leading-relaxed font-medium">
          {comparison.educationalSummary}
        </p>
        <ul className="space-y-1 text-[11px] text-stone-300 list-disc pl-4">
          {comparison.physicalRelationshipNotes.map((note, idx) => (
            <li key={idx} className="leading-snug">
              {note}
            </li>
          ))}
        </ul>
      </div>

      {/* Confirmation Action (Objective 49) & Scope Note */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <p className="text-[11px] text-stone-400">
          {highAltitudeExperiment.heightOfTheMountainCompleted
            ? 'The Height of the Mountain scientific survey is complete. Final Level 2 mastery evaluation arrives in a future phase.'
            : 'Submit a valid High Ridge Hearth survey, then confirm your comparative analysis to complete The Height of the Mountain.'}
        </p>
        <button
          type="button"
          disabled={!isInRange || !comparison.highRidgeAvailable || comparison.comparisonReviewed}
          onClick={onReviewComparativeAnalysis}
          onMouseEnter={onButtonHover}
          className={`min-h-[40px] px-4 py-2 border text-xs font-bold uppercase tracking-wider transition-colors ${
            comparison.comparisonReviewed
              ? 'border-emerald-600/80 bg-emerald-950/50 text-emerald-200 cursor-default'
              : isInRange && comparison.highRidgeAvailable
                ? 'bg-[#0284C7] hover:bg-[#0EA5E9] border-sky-300 text-stone-950 cursor-pointer'
                : 'bg-[#151210] border-stone-800 text-stone-500 cursor-not-allowed'
          } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
        >
          {comparison.comparisonReviewed
            ? 'Comparative Analysis Confirmed'
            : 'Confirm Comparative Analysis Reviewed'}
        </button>
      </div>
    </div>
  );
}
