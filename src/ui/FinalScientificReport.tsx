import {
  FinalScientificReportData,
  SiteReportRecord,
} from '../progression/FinalScientificReportGenerator';
import { ENDING_CLOSING_QUOTE } from '../progression/EndingSequenceController';
import { GAME_VERSION } from '../utils/constants';

interface FinalScientificReportProps {
  report: FinalScientificReportData;
  onClose: () => void;
  onButtonHover: () => void;
}

function fmtNum(value: number | null, decimals: number, suffix = ''): string {
  if (value === null || !Number.isFinite(value)) {
    return 'Unavailable';
  }
  return `${value.toFixed(decimals)}${suffix}`;
}

function fmtSigned(value: number | null, decimals: number, suffix = ''): string {
  if (value === null || !Number.isFinite(value)) {
    return 'Unavailable';
  }
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}${suffix}`;
}

function fmtDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) {
    return 'Unavailable';
  }
  const totalSec = Math.max(0, Math.round(seconds));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function fmtSiteValue(
  site: SiteReportRecord,
  formatter: (s: SiteReportRecord) => string,
): string {
  if (!site.available) return 'Not yet recorded';
  return formatter(site);
}

export function FinalScientificReport({
  report,
  onClose,
  onButtonHover,
}: FinalScientificReportProps) {
  const { foothill, highRidge, gameCompletion } = report;

  const handlePrint = (): void => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const rows: Array<{
    label: string;
    foothillValue: string;
    highRidgeValue: string;
    deltaValue: string;
  }> = [
    {
      label: 'Mean Boiling Temperature',
      foothillValue: fmtSiteValue(foothill, (s) =>
        s.meanBoilingTempC !== null
          ? `${s.meanBoilingTempC.toFixed(2)} °C${
              s.tempUncertaintyC !== null ? ` (±${s.tempUncertaintyC.toFixed(2)} °C)` : ''
            }`
          : 'Unavailable',
      ),
      highRidgeValue: fmtSiteValue(highRidge, (s) =>
        s.meanBoilingTempC !== null
          ? `${s.meanBoilingTempC.toFixed(2)} °C${
              s.tempUncertaintyC !== null ? ` (±${s.tempUncertaintyC.toFixed(2)} °C)` : ''
            }`
          : 'Unavailable',
      ),
      deltaValue: fmtSigned(report.deltaBoilingTempC, 2, ' °C'),
    },
    {
      label: 'Calculated Atmospheric Pressure',
      foothillValue: fmtSiteValue(foothill, (s) =>
        fmtNum(s.calculatedPressureKpa, 2, ' kPa'),
      ),
      highRidgeValue: fmtSiteValue(highRidge, (s) =>
        fmtNum(s.calculatedPressureKpa, 2, ' kPa'),
      ),
      deltaValue: fmtSigned(report.deltaPressureKpa, 2, ' kPa'),
    },
    {
      label: 'Estimated Station Elevation',
      foothillValue: fmtSiteValue(foothill, (s) => fmtNum(s.estimatedElevationM, 1, ' m')),
      highRidgeValue: fmtSiteValue(highRidge, (s) => fmtNum(s.estimatedElevationM, 1, ' m')),
      deltaValue: fmtSigned(report.deltaEstimatedElevationM, 1, ' m'),
    },
    {
      label: 'Reference Geodetic Elevation',
      foothillValue: fmtSiteValue(foothill, (s) => fmtNum(s.referenceElevationM, 1, ' m')),
      highRidgeValue: fmtSiteValue(highRidge, (s) => fmtNum(s.referenceElevationM, 1, ' m')),
      deltaValue: fmtSigned(report.deltaReferenceElevationM, 1, ' m'),
    },
    {
      label: 'Absolute Elevation Error',
      foothillValue: fmtSiteValue(foothill, (s) =>
        s.elevationErrorM !== null ? `±${s.elevationErrorM.toFixed(1)} m` : 'Unavailable',
      ),
      highRidgeValue: fmtSiteValue(highRidge, (s) =>
        s.elevationErrorM !== null ? `±${s.elevationErrorM.toFixed(1)} m` : 'Unavailable',
      ),
      deltaValue: '—',
    },
    {
      label: 'Elevation Uncertainty Range',
      foothillValue: fmtSiteValue(foothill, (s) =>
        s.minElevationM !== null && s.maxElevationM !== null
          ? `${Math.round(s.minElevationM)}–${Math.round(s.maxElevationM)} m (±${Math.round(
              s.approximateUncertaintyM ?? 0,
            )} m)`
          : 'Unavailable',
      ),
      highRidgeValue: fmtSiteValue(highRidge, (s) =>
        s.minElevationM !== null && s.maxElevationM !== null
          ? `${Math.round(s.minElevationM)}–${Math.round(s.maxElevationM)} m (±${Math.round(
              s.approximateUncertaintyM ?? 0,
            )} m)`
          : 'Unavailable',
      ),
      deltaValue: '—',
    },
    {
      label: 'Calibration & Accuracy Grade',
      foothillValue: fmtSiteValue(foothill, (s) => s.accuracyLabel ?? 'Verified'),
      highRidgeValue: fmtSiteValue(highRidge, (s) => s.accuracyLabel ?? 'Verified'),
      deltaValue: 'Certified 0°C / 100°C',
    },
    {
      label: 'Trial Score & Star Rank',
      foothillValue: fmtSiteValue(foothill, (s) =>
        s.score !== null && s.stars !== null
          ? `${s.score}/100 · ${'★'.repeat(s.stars)} (${s.rankTitle ?? ''})`
          : 'Unavailable',
      ),
      highRidgeValue: fmtSiteValue(highRidge, (s) =>
        s.score !== null && s.stars !== null
          ? `${s.score}/100 · ${'★'.repeat(s.stars)} (${s.rankTitle ?? ''})`
          : 'Unavailable',
      ),
      deltaValue:
        gameCompletion.combinedScore !== null
          ? `${gameCompletion.combinedScore}/200 (${gameCompletion.totalStarsEarned}/6★)`
          : 'Pending',
    },
    {
      label: 'Charcoal / Water / Time',
      foothillValue: fmtSiteValue(
        foothill,
        (s) =>
          `${fmtNum(s.charcoalConsumed, 1, ' u')} · ${
            s.waterConsumedMl !== null ? `${Math.round(s.waterConsumedMl)} mL` : 'Unavailable'
          } · ${fmtDuration(s.activeDurationSeconds)}`,
      ),
      highRidgeValue: fmtSiteValue(
        highRidge,
        (s) =>
          `${fmtNum(s.charcoalConsumed, 1, ' u')} · ${
            s.waterConsumedMl !== null ? `${Math.round(s.waterConsumedMl)} mL` : 'Unavailable'
          } · ${fmtDuration(s.activeDurationSeconds)}`,
      ),
      deltaValue: 'Station Totals',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="final-scientific-report-title"
      className="print-report-root pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#080706]/92 p-3 sm:p-5 animate-eh-fade"
    >
      <div className="print-report-sheet relative w-full max-w-5xl max-h-full overflow-y-auto bg-[#F4E9CE] text-[#23170D] border-2 border-[#7A542E] shadow-[0_28px_90px_rgba(0,0,0,0.92)] p-5 sm:p-8 space-y-6">
        {/* Toolbar (hidden in print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[#9C784E]/60 pb-3">
          <span className="font-mono-tabular text-xs uppercase tracking-[0.2em] text-[#6B4828] font-bold">
            Archival Manuscript · Print-Ready Monograph
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              onMouseEnter={onButtonHover}
              className="min-h-[38px] px-4 py-1.5 bg-[#3B2512] hover:bg-[#52351C] border border-[#23170D] text-amber-100 text-xs font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A542E]"
            >
              Print Report
            </button>
            <button
              type="button"
              onClick={onClose}
              onMouseEnter={onButtonHover}
              className="min-h-[38px] px-4 py-1.5 bg-[#E6D4AC] hover:bg-[#DBC494] border border-[#7A542E] text-[#2A1C11] text-xs font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A542E]"
            >
              Close Report
            </button>
          </div>
        </div>

        {/* Report Title & Mastery Seal */}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#7A542E] pb-4">
          <div className="space-y-1">
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.22em] text-[#6B4828] font-bold">
              Ember Hypsometer · Field Monograph v{GAME_VERSION}
            </p>
            <h2
              id="final-scientific-report-title"
              className="font-display text-xl sm:text-2xl font-bold text-[#2A1708]"
            >
              {report.reportTitle}
            </h2>
            <p className="text-xs text-[#4F3722]">
              Compiled from verified in-forge boiling-point trials, two-point calibrated hypsometer observations, and Standard Atmosphere barometric equations.
            </p>
          </div>

          <div className="border-2 border-[#7A542E] bg-[#EAD9B3] px-3.5 py-2 text-right font-mono-tabular shrink-0">
            <div className="text-[10px] uppercase tracking-wider text-[#5C4026] font-bold">
              Expedition Mastery
            </div>
            <div className="font-display text-sm font-bold text-[#7C1D13]">
              {gameCompletion.masteryTitle ?? 'Survey In Progress'}
            </div>
            <div className="text-xs text-[#2A1C11] font-semibold">
              {gameCompletion.combinedScore !== null
                ? `${gameCompletion.combinedScore}/200 · ${gameCompletion.totalStarsEarned}/6★`
                : `${gameCompletion.totalStarsEarned}/6★ Earned`}
            </div>
          </div>
        </header>

        {/* Section I: Comparative Station Table */}
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#3B2512]">
              I. Station-by-Station Experimental Ledger
            </h3>
            <span className="font-mono-tabular text-[11px] text-[#5C4026]">
              Foothill Source: {foothill.dataSourceNote} | High Ridge Source: {highRidge.dataSourceNote}
            </span>
          </div>

          <div className="overflow-x-auto border border-[#8C6239]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#DFCBA0] border-b border-[#8C6239] text-[#2A1708]">
                  <th className="p-2.5 font-display font-bold">Measurement / Metric</th>
                  <th className="p-2.5 font-display font-bold">
                    Foothill Forge
                    <span className="block font-sans font-normal text-[10px] text-[#5C4026]">
                      Level 1 · Valley Outpost
                    </span>
                  </th>
                  <th className="p-2.5 font-display font-bold">
                    High Ridge Hearth
                    <span className="block font-sans font-normal text-[10px] text-[#5C4026]">
                      Level 2 · Alpine Summit
                    </span>
                  </th>
                  <th className="p-2.5 font-display font-bold">Altitude Delta / Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#9C784E]/45 font-mono-tabular">
                {rows.map((row) => (
                  <tr key={row.label} className="even:bg-[#ECE0C0]/60">
                    <td className="p-2.5 font-sans font-semibold text-[#2A1708]">{row.label}</td>
                    <td className="p-2.5 text-[#23170D]">{row.foothillValue}</td>
                    <td className="p-2.5 text-[#23170D]">{row.highRidgeValue}</td>
                    <td className="p-2.5 font-semibold text-[#6E1F14]">{row.deltaValue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section II: Empirical Lapse Gradients */}
        <section className="space-y-2.5">
          <h3 className="font-display text-base font-bold text-[#3B2512]">
            II. Comparative Altitude &amp; Boiling-Point Gradient Analysis
          </h3>
          {report.comparativeReady ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 font-mono-tabular">
              <div className="border border-[#9C784E] bg-[#EAD9B3] p-3">
                <span className="block text-[10px] uppercase text-[#5C4026] font-semibold">
                  Elevation Ascent (Δh)
                </span>
                <strong className="text-base font-bold text-[#2A1708]">
                  {fmtSigned(report.deltaEstimatedElevationM, 1, ' m')}
                </strong>
              </div>
              <div className="border border-[#9C784E] bg-[#EAD9B3] p-3">
                <span className="block text-[10px] uppercase text-[#5C4026] font-semibold">
                  Pressure Drop (ΔP)
                </span>
                <strong className="text-base font-bold text-[#7C1D13]">
                  {fmtSigned(report.deltaPressureKpa, 2, ' kPa')}
                </strong>
              </div>
              <div className="border border-[#9C784E] bg-[#EAD9B3] p-3">
                <span className="block text-[10px] uppercase text-[#5C4026] font-semibold">
                  Empirical Boiling Lapse
                </span>
                <strong className="text-base font-bold text-[#1D482B]">
                  {fmtNum(report.boilingDropPerKmC, 2, ' °C/km')}
                </strong>
              </div>
              <div className="border border-[#9C784E] bg-[#EAD9B3] p-3">
                <span className="block text-[10px] uppercase text-[#5C4026] font-semibold">
                  Empirical Pressure Lapse
                </span>
                <strong className="text-base font-bold text-[#1D482B]">
                  {fmtNum(report.pressureDropPerKmKpa, 2, ' kPa/km')}
                </strong>
              </div>
            </div>
          ) : (
            <div className="border border-[#9C784E] bg-[#EAD9B3] p-3 text-xs text-[#4F3722]">
              Comparative gradient analysis requires completed experimental records from both Foothill Forge and High Ridge Hearth. No missing station figures have been estimated or fabricated.
            </div>
          )}
        </section>

        {/* Section III: Six Scientific Conclusions */}
        <section className="space-y-2.5">
          <h3 className="font-display text-base font-bold text-[#3B2512]">
            III. Verified Physical &amp; Hypsometric Conclusions
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {report.scientificConclusions.map((item, idx) => (
              <div
                key={item.id}
                className="border border-[#9C784E]/80 bg-[#ECE0C0] p-3 space-y-1"
              >
                <h4 className="font-display text-xs font-bold text-[#3B2512]">
                  {idx + 1}. {item.title}
                </h4>
                <p className="text-xs text-[#382616] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Section IV: Attestation */}
        <footer className="border-t-2 border-[#7A542E] pt-4 flex flex-wrap items-center justify-between gap-4">
          <blockquote className="italic font-display text-sm text-[#3B2512] max-w-2xl">
            &ldquo;{ENDING_CLOSING_QUOTE}&rdquo;
          </blockquote>
          <div className="font-mono-tabular text-[11px] text-[#5C4026] text-right">
            <div>Generated: {new Date(report.generatedAtIso).toLocaleString()}</div>
            <div>Calibration Reference: Certified 0.00 °C &amp; 100.00 °C Standards</div>
          </div>
        </footer>
      </div>
    </div>
  );
}
