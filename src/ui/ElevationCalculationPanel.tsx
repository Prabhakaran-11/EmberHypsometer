import { useEffect, useState } from 'react';
import {
  ANTOINE_A,
  ANTOINE_B,
  ANTOINE_C,
  MMHG_TO_KPA,
} from '../barometric/BoilingPointModel';
import {
  DEFAULT_ELEVATION_CONFIG,
  STANDARD_ATMOSPHERE_NOTES,
} from '../elevation/ElevationConfiguration';
import {
  ElevationAccuracyCategory,
  ElevationCalculationSnapshot,
  ElevationCalculationStage,
} from '../elevation/ElevationState';
import { HighAltitudeExperimentSnapshot } from '../elevation/HighAltitudeExperimentController';
import { HypsometerSnapshot } from '../hypsometer/HypsometerState';
import { LEVEL_2_ID } from '../progression/LevelProgressionManager';
import { LevelCompletionSnapshot } from '../progression/LevelResult';
import { ComparativeScientificPanel } from './ComparativeScientificPanel';
import { SummitTrialPanel } from './SummitTrialPanel';

interface ElevationCalculationPanelProps {
  elevation: ElevationCalculationSnapshot;
  hypsometer: HypsometerSnapshot;
  levelCompletion: LevelCompletionSnapshot;
  highAltitudeExperiment: HighAltitudeExperimentSnapshot;
  isInRange: boolean;
  reducedMotion: boolean;
  onImportMeasurements: () => void;
  onCalculateMean: () => void;
  onCalculatePressure: () => void;
  onCalculateElevation: () => void;
  onReviewUncertainty: () => void;
  onCalculateNextStage: () => void;
  onSubmitResults: (experimentName?: string) => void;
  onResetCalculation: () => void;
  onRequestHint: () => void;
  onReviewTrialJournal: () => void;
  onVerifyTrialReadiness: () => void;
  onReviewTrialEfficiency: () => void;
  onSubmitForgeMastersTrial: () => void;
  onOpenCompletionReport: () => void;
  onReviewComparativeAnalysis: () => void;
  onReviewSummitTrialRequirements: () => void;
  onVerifySummitMechanicalMastery: () => void;
  onVerifySummitEnvironmentalMastery: () => void;
  onVerifySummitScientificPrecision: () => void;
  onVerifySummitElevationResults: () => void;
  onReviewSummitEfficiency: () => void;
  onPrepareFinalScientificReport: () => void;
  onSubmitSummitMastersTrial: () => void;
  onOpenFinalScientificReport: () => void;
  onClose: () => void;
  onButtonHover: () => void;
}

interface StageDescriptor {
  readonly code: string;
  readonly label: string;
  readonly shortName: string;
  readonly minStageIndex: number;
  readonly stageKey: ElevationCalculationStage;
}

const WORKFLOW_STAGES: readonly StageDescriptor[] = [
  {
    code: 'A',
    label: 'Import 3 Validated Readings',
    shortName: 'Import',
    minStageIndex: 1,
    stageKey: 'measurements_imported',
  },
  {
    code: 'B',
    label: 'Mean Boiling Temperature',
    shortName: 'Mean T',
    minStageIndex: 2,
    stageKey: 'mean_calculated',
  },
  {
    code: 'C',
    label: 'Antoine Vapor Pressure',
    shortName: 'Pressure',
    minStageIndex: 3,
    stageKey: 'pressure_calculated',
  },
  {
    code: 'D',
    label: 'Barometric Elevation',
    shortName: 'Elevation',
    minStageIndex: 4,
    stageKey: 'elevation_calculated',
  },
  {
    code: 'E',
    label: 'Uncertainty Propagation',
    shortName: 'Uncertainty',
    minStageIndex: 5,
    stageKey: 'uncertainty_reviewed',
  },
  {
    code: 'F',
    label: 'Submit Scientific Record',
    shortName: 'Submit',
    minStageIndex: 6,
    stageKey: 'submitted',
  },
];

function getAccuracyBadgeStyle(category: ElevationAccuracyCategory | null): string {
  switch (category) {
    case 'excellent':
      return 'border-emerald-700/80 bg-emerald-950/65 text-emerald-200';
    case 'good':
      return 'border-amber-600/80 bg-amber-950/65 text-amber-200';
    case 'acceptable':
      return 'border-orange-600/80 bg-orange-950/65 text-orange-200';
    case 'recalibration_required':
      return 'border-red-600/85 bg-red-950/70 text-red-200';
    default:
      return 'border-stone-700 bg-[#171310] text-stone-300';
  }
}

function getAccuracySealColors(category: ElevationAccuracyCategory): {
  bg: string;
  border: string;
  text: string;
} {
  switch (category) {
    case 'excellent':
      return {
        bg: '#14532D',
        border: '#4ADE80',
        text: '#ECFDF5',
      };
    case 'good':
      return {
        bg: '#78350F',
        border: '#FBBF24',
        text: '#FFFBEB',
      };
    case 'acceptable':
      return {
        bg: '#7C2D12',
        border: '#FB923C',
        text: '#FFF7ED',
      };
    case 'recalibration_required':
      return {
        bg: '#7F1D1D',
        border: '#F87171',
        text: '#FEF2F2',
      };
  }
}

export function ElevationCalculationPanel({
  elevation,
  hypsometer,
  levelCompletion,
  highAltitudeExperiment,
  isInRange,
  reducedMotion,
  onImportMeasurements,
  onCalculateMean,
  onCalculatePressure,
  onCalculateElevation,
  onReviewUncertainty,
  onCalculateNextStage,
  onSubmitResults,
  onResetCalculation,
  onRequestHint,
  onReviewTrialJournal,
  onVerifyTrialReadiness,
  onReviewTrialEfficiency,
  onSubmitForgeMastersTrial,
  onOpenCompletionReport,
  onReviewComparativeAnalysis,
  onReviewSummitTrialRequirements,
  onVerifySummitMechanicalMastery,
  onVerifySummitEnvironmentalMastery,
  onVerifySummitScientificPrecision,
  onVerifySummitElevationResults,
  onReviewSummitEfficiency,
  onPrepareFinalScientificReport,
  onSubmitSummitMastersTrial,
  onOpenFinalScientificReport,
  onClose,
  onButtonHover,
}: ElevationCalculationPanelProps) {
  const [showFormulas, setShowFormulas] = useState(true);
  const [experimentName, setExperimentName] = useState(
    elevation.defaultExperimentName || DEFAULT_ELEVATION_CONFIG.defaultExperimentName,
  );

  useEffect(() => {
    setExperimentName(
      elevation.defaultExperimentName || DEFAULT_ELEVATION_CONFIG.defaultExperimentName,
    );
  }, [elevation.defaultExperimentName, elevation.levelId]);

  const isLevel2 = elevation.levelId === LEVEL_2_ID;
  const maxChartM = Math.max(1000, elevation.chartMaxElevationM || 2000);
  const altitudeTicks = isLevel2
    ? [
        { label: '3000m', y: 128 - (3000 / maxChartM) * 102 },
        { label: '2000m', y: 128 - (2000 / maxChartM) * 102 },
        { label: '1000m', y: 128 - (1000 / maxChartM) * 102 },
        { label: '0m', y: 128 },
      ]
    : [
        { label: '1500m', y: 128 - (1500 / maxChartM) * 102 },
        { label: '1000m', y: 128 - (1000 / maxChartM) * 102 },
        { label: '500m', y: 128 - (500 / maxChartM) * 102 },
        { label: '0m', y: 128 },
      ];

  const tubeIds = ['tube-left', 'tube-center', 'tube-right'] as const;
  const tubeShortLabels = ['Tube A', 'Tube B', 'Tube C'] as const;

  const estimatedElevationM = elevation.estimatedElevationM;
  const uncertainty = elevation.uncertainty;
  const accuracy = elevation.accuracyAssessment;

  // Map 0..maxChartM elevation onto the medieval mountain SVG altitude scale (y=128 at 0m -> y=26 at maxChartM)
  const clampedElevForPlot =
    estimatedElevationM !== null ? Math.max(0, Math.min(maxChartM, estimatedElevationM)) : 0;
  const elevMarkerY = 128 - (clampedElevForPlot / maxChartM) * 102;
  const minBandY =
    uncertainty !== null
      ? 128 - (Math.max(0, Math.min(maxChartM, uncertainty.maxElevationM)) / maxChartM) * 102
      : elevMarkerY;
  const maxBandY =
    uncertainty !== null
      ? 128 - (Math.max(0, Math.min(maxChartM, uncertainty.minElevationM)) / maxChartM) * 102
      : elevMarkerY;

  // Brass astrolabe/altimeter dial needle angle (-125deg to +125deg across 0..maxChartM)
  const dialAngleDeg =
    estimatedElevationM !== null ? -125 + (clampedElevForPlot / maxChartM) * 250 : -125;

  const canCalculateAction = isInRange && elevation.canCalculateNext;
  const canSubmitAction = isInRange && elevation.canSubmitResults;
  const transitionClass = reducedMotion ? '' : 'transition-all duration-300';

  const handleStageButtonClick = (stageKey: ElevationCalculationStage): void => {
    switch (stageKey) {
      case 'measurements_imported':
        onImportMeasurements();
        break;
      case 'mean_calculated':
        onCalculateMean();
        break;
      case 'pressure_calculated':
        onCalculatePressure();
        break;
      case 'elevation_calculated':
        onCalculateElevation();
        break;
      case 'uncertainty_reviewed':
        onReviewUncertainty();
        break;
      case 'submitted':
        onSubmitResults(experimentName);
        break;
      default:
        break;
    }
  };

  const isStageActionEnabled = (stageKey: ElevationCalculationStage): boolean => {
    if (!isInRange) return false;
    switch (stageKey) {
      case 'measurements_imported':
        return elevation.canImportMeasurements;
      case 'mean_calculated':
        return elevation.canCalculateMean;
      case 'pressure_calculated':
        return elevation.canCalculatePressure;
      case 'elevation_calculated':
        return elevation.canCalculateElevation;
      case 'uncertainty_reviewed':
        return elevation.canReviewUncertainty;
      case 'submitted':
        return elevation.canSubmitResults;
      default:
        return false;
    }
  };

  const progressPct = Math.round((elevation.stageIndex / 6) * 100);

  return (
    <section
      role="dialog"
      aria-label="Elevation Calculation Workbench"
      className="pointer-events-auto self-center w-full max-w-5xl bg-gradient-to-b from-[#231912] via-[#17110D] to-[#110C09] border-2 border-[#8C6239] shadow-2xl p-4 sm:p-5 relative z-20 max-h-[calc(100vh-132px)] overflow-y-auto"
    >
      {/* Engraved brass corner plates & copper rivets */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 left-1.5 w-3.5 h-3.5 border-t-2 border-l-2 border-[#E3A857]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 right-1.5 w-3.5 h-3.5 border-t-2 border-r-2 border-[#E3A857]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 left-1.5 w-3.5 h-3.5 border-b-2 border-l-2 border-[#E3A857]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 right-1.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[#E3A857]"
      />

      {/* Copper fitting bar along top oak edge */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8C6239]/65 pb-3">
        <div>
          <p className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#D48349] font-semibold">
            Blacksmith Workbench · Scientific Calculation Station
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold text-amber-50">
            {isLevel2
              ? 'The Height of the Mountain — Alpine Elevation Ledger'
              : 'The Height of the Forge — Barometric Elevation Ledger'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Scientific Accuracy Indicator */}
          <div
            className={`px-2.5 py-1 border text-xs font-semibold ${getAccuracyBadgeStyle(
              accuracy?.category ?? null,
            )}`}
          >
            {accuracy
              ? `Accuracy: ${accuracy.label}`
              : elevation.puzzleSolved
                ? 'Survey Verified'
                : elevation.stageLabel}
          </div>

          <button
            type="button"
            onClick={() => setShowFormulas((prev) => !prev)}
            onMouseEnter={onButtonHover}
            className="min-h-[34px] px-3 py-1 bg-[#221912] hover:bg-[#312319] border border-[#8C6239]/75 text-amber-200 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            {showFormulas ? 'Hide Formulas' : 'Show Formulas'}
          </button>

          <button
            type="button"
            disabled={!isInRange}
            onClick={onRequestHint}
            onMouseEnter={onButtonHover}
            className="min-h-[34px] px-3 py-1 bg-[#221912] hover:bg-[#312319] disabled:opacity-45 border border-[#8C6239]/75 text-amber-200 text-xs font-medium cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Hint ({elevation.hintLevel}/{elevation.maxHints})
          </button>

          <button
            type="button"
            disabled={!isInRange}
            onClick={onResetCalculation}
            onMouseEnter={onButtonHover}
            className="min-h-[34px] px-3 py-1 bg-[#1B1511] hover:bg-[#291E18] disabled:opacity-45 border border-stone-700 hover:border-orange-500/70 text-stone-200 text-xs font-medium cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Reset
          </button>

          <button
            type="button"
            onClick={onClose}
            onMouseEnter={onButtonHover}
            className="min-h-[34px] px-3 py-1 bg-[#1B1511] hover:bg-[#291E18] border border-stone-700 hover:border-[#D48349] text-stone-100 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Close
          </button>
        </div>
      </div>

      {/* Range / Status Banner */}
      {(!isInRange || elevation.activeStatusNotice || elevation.blockerReason) && (
        <div
          role="status"
          className={`mt-2.5 px-3 py-1.5 border text-xs flex flex-wrap items-center justify-between gap-2 ${
            !isInRange || elevation.sourceInvalidated
              ? 'border-orange-500/75 bg-orange-950/40 text-orange-200'
              : accuracy && !accuracy.passed
                ? 'border-red-500/80 bg-red-950/40 text-red-200'
                : elevation.puzzleSolved
                  ? 'border-emerald-500/75 bg-emerald-950/40 text-emerald-200'
                  : 'border-[#8C6239]/75 bg-[#1B140E] text-amber-100'
          }`}
        >
          <span>
            {!isInRange
              ? 'Out of physical reach — approach the Blacksmith Workbench to operate the Elevation Calculation Station.'
              : elevation.activeStatusNotice ?? elevation.blockerReason}
          </span>
          {!elevation.sourceValidated && isInRange && (
            <span className="font-mono-tabular text-[11px] text-amber-300">
              Hypsometer: {hypsometer.calibrationConfirmed ? 'Cal OK' : 'Uncalibrated'} ·{' '}
              {hypsometer.recordedCount}/3 Tubes ·{' '}
              {hypsometer.analysisCompleted ? 'Analysis Ready' : 'Analysis Pending'}
            </span>
          )}
        </div>
      )}

      {/* Progressive Hint Callout */}
      {elevation.currentHintText && (
        <div className="mt-2 px-3 py-2 border border-amber-500/55 bg-[#20170E] text-xs text-amber-100">
          <strong className="font-mono-tabular uppercase tracking-wider text-amber-300 mr-2">
            Scholar Hint {elevation.hintLevel}:
          </strong>
          <span>{elevation.currentHintText}</span>
        </div>
      )}

      {/* Interactive 6-Stage Pipeline Bar (Stages A–F, no skipping) */}
      <div className="mt-3 bg-[#140F0B] border border-[#8C6239]/60 p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-[#D48349]">
            Guided Scientific Calculation Pipeline (Stages A–F)
          </span>
          <span className="font-mono-tabular text-[11px] text-stone-300">
            Progress {elevation.stageIndex}/6 ({progressPct}%)
          </span>
        </div>

        <div className="w-full h-1.5 bg-stone-950 border border-stone-800 overflow-hidden">
          <div
            className={`h-full bg-gradient-to-r from-[#B86B35] via-[#E3A857] to-emerald-400 ${transitionClass}`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
          {WORKFLOW_STAGES.map((st) => {
            const completed = elevation.stageIndex >= st.minStageIndex;
            const actionEnabled = isStageActionEnabled(st.stageKey);
            return (
              <button
                key={st.code}
                type="button"
                disabled={!actionEnabled}
                onClick={() => handleStageButtonClick(st.stageKey)}
                onMouseEnter={onButtonHover}
                title={st.label}
                className={`px-2 py-1.5 border text-left transition-colors ${
                  completed
                    ? 'border-emerald-600/70 bg-emerald-950/35 text-emerald-200'
                    : actionEnabled
                      ? 'border-[#E3A857] bg-[#2D1F13] hover:bg-[#3A2819] text-amber-100 cursor-pointer shadow-sm'
                      : 'border-stone-800 bg-[#120E0B] text-stone-500 cursor-not-allowed'
                } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
              >
                <div className="flex items-center justify-between gap-1 font-mono-tabular text-[11px]">
                  <span className="font-bold">Stage {st.code}</span>
                  <span>{completed ? 'Done' : actionEnabled ? 'Next' : 'Locked'}</span>
                </div>
                <div className="text-[11px] font-medium truncate mt-0.5">{st.shortName}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Workbench Layout */}
      <div className="mt-3 grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left Column: Medieval Scientific Illustration & Altimeter Apparatus */}
        <div className="lg:col-span-4 flex flex-col gap-3">
          <div className="bg-[#120D0A] border border-[#8C6239]/70 p-3 space-y-2.5">
            <div className="flex items-center justify-between border-b border-stone-800 pb-1.5">
              <span className="text-[11px] uppercase tracking-wider text-[#D48349] font-semibold">
                Altimeter &amp; Mountain Survey
              </span>
              <span className="font-mono-tabular text-[11px] text-stone-400">
                ISA Profile
              </span>
            </div>

            {/* Medieval Mountain Cross-Section + Brass Altimeter Gauge SVG */}
            <div className="bg-[#E8D5AF] border-2 border-[#7A542E] p-1.5 shadow-inner">
              <svg
                width="100%"
                viewBox="0 0 280 205"
                aria-label="Medieval scientific mountain elevation and brass altimeter diagram"
              >
                {/* Aged parchment sky hatching & frame */}
                <rect x="2" y="2" width="276" height="201" fill="#EFE0BE" stroke="#6E4926" strokeWidth="1.5" />
                <rect x="6" y="6" width="268" height="193" fill="none" stroke="#9C7144" strokeWidth="0.7" strokeDasharray="3 2" />

                {/* Altitude Grid Lines */}
                {altitudeTicks.map((grid) => (
                  <g key={grid.label}>
                    <line
                      x1="36"
                      y1={grid.y}
                      x2="188"
                      y2={grid.y}
                      stroke="#A98A5F"
                      strokeWidth="0.7"
                      strokeDasharray="2 2"
                    />
                    <text
                      x="33"
                      y={grid.y + 3}
                      textAnchor="end"
                      fill="#4B3420"
                      fontSize="7"
                      fontFamily="monospace"
                    >
                      {grid.label}
                    </text>
                  </g>
                ))}

                {/* Mountain Ridge Silhouette */}
                <path
                  d="M36 128 L66 112 L94 94 L118 82 L144 58 L168 38 L188 74 L188 128 Z"
                  fill="#CBB082"
                  stroke="#5B3D22"
                  strokeWidth="1.4"
                />
                {/* Ridge shading */}
                <path
                  d="M118 82 L144 58 L168 38 L156 128 L108 128 Z"
                  fill="#B49563"
                  opacity="0.45"
                />
                {/* Sea-level datum wave */}
                <path
                  d="M36 128 Q52 125 68 128 T100 128 T132 128 T164 128 T188 128 L188 138 L36 138 Z"
                  fill="#8DA6AE"
                  opacity="0.55"
                />
                <text x="40" y="135" fill="#23373E" fontSize="6.5" fontFamily="monospace">
                  Sea Datum · P₀ = 101.325 kPa
                </text>

                {/* Uncertainty plausible band */}
                {uncertainty !== null && (
                  <rect
                    x="36"
                    y={Math.min(minBandY, maxBandY)}
                    width="152"
                    height={Math.max(3, Math.abs(maxBandY - minBandY))}
                    fill="#D95B16"
                    opacity="0.22"
                    stroke="#B45309"
                    strokeWidth="0.7"
                    strokeDasharray="2 1"
                  />
                )}

                {/* Estimated Elevation Horizontal Survey Line & Marker */}
                {estimatedElevationM !== null && (
                  <g className={transitionClass}>
                    <line
                      x1="36"
                      y1={elevMarkerY}
                      x2="188"
                      y2={elevMarkerY}
                      stroke="#991B1B"
                      strokeWidth="1.5"
                    />
                    <circle cx="118" cy={elevMarkerY} r="3.8" fill="#B91C1C" stroke="#FEF3C7" strokeWidth="1" />
                    <rect
                      x="58"
                      y={Math.max(10, elevMarkerY - 13)}
                      width="72"
                      height="11"
                      fill="#2B1C11"
                      rx="1"
                    />
                    <text
                      x="94"
                      y={Math.max(18, elevMarkerY - 5)}
                      textAnchor="middle"
                      fill="#FDE68A"
                      fontSize="7"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      h ≈ {Math.round(estimatedElevationM)} m
                    </text>
                  </g>
                )}

                {/* Brass Engraved Aneroid / Hypsometric Dial on Right */}
                <circle cx="232" cy="76" r="34" fill="#8C6239" stroke="#4D3319" strokeWidth="1.8" />
                <circle cx="232" cy="76" r="28" fill="#FAF0D7" stroke="#6E4926" strokeWidth="1" />
                {Array.from({ length: 11 }).map((_, idx) => {
                  const deg = -125 + (idx / 10) * 250;
                  const rad = ((deg - 90) * Math.PI) / 180;
                  const x1 = 232 + Math.cos(rad) * 21;
                  const y1 = 76 + Math.sin(rad) * 21;
                  const x2 = 232 + Math.cos(rad) * 26;
                  const y2 = 76 + Math.sin(rad) * 26;
                  return (
                    <line
                      key={idx}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#4B3420"
                      strokeWidth={idx % 2 === 0 ? '1.4' : '0.8'}
                    />
                  );
                })}
                <g
                  transform={`translate(232 76) rotate(${dialAngleDeg})`}
                  style={reducedMotion ? undefined : { transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                >
                  <line x1="0" y1="5" x2="0" y2="-22" stroke="#991B1B" strokeWidth="2" strokeLinecap="round" />
                </g>
                <circle cx="232" cy="76" r="3.5" fill="#78350F" stroke="#F59E0B" strokeWidth="0.8" />
                <text x="232" y="96" textAnchor="middle" fill="#4B3420" fontSize="6.5" fontFamily="monospace">
                  {estimatedElevationM !== null ? `${Math.round(estimatedElevationM)} m` : '--- m'}
                </text>

                {/* Copper Fitting & Quill Illustration Footer */}
                <rect x="14" y="148" width="252" height="44" fill="#E3CCA0" stroke="#7A542E" strokeWidth="1" />
                <text x="22" y="161" fill="#3B2716" fontSize="7.5" fontWeight="bold" fontFamily="serif">
                  STANDARD ATMOSPHERE APPROXIMATION
                </text>
                <text x="22" y="172" fill="#4B3420" fontSize="6.5" fontFamily="monospace">
                  P = 10^({ANTOINE_A} - {ANTOINE_B}/({ANTOINE_C}+T)) × {MMHG_TO_KPA}
                </text>
                <text x="22" y="182" fill="#4B3420" fontSize="6.5" fontFamily="monospace">
                  h = {DEFAULT_ELEVATION_CONFIG.barometricFormulaScaleM} × [1 - (P / {DEFAULT_ELEVATION_CONFIG.seaLevelPressureKpa})^{DEFAULT_ELEVATION_CONFIG.barometricFormulaExponent}]
                </text>

                {/* Wax Accuracy Seal (revealed only after submission) */}
                {accuracy && (
                  <g transform="translate(242 169)">
                    <circle
                      cx="0"
                      cy="0"
                      r="14"
                      fill={getAccuracySealColors(accuracy.category).bg}
                      stroke={getAccuracySealColors(accuracy.category).border}
                      strokeWidth="1.8"
                    />
                    <text
                      x="0"
                      y="2.5"
                      textAnchor="middle"
                      fill={getAccuracySealColors(accuracy.category).text}
                      fontSize="5.8"
                      fontWeight="bold"
                      fontFamily="monospace"
                    >
                      {accuracy.passed ? 'SEALED' : 'REDO'}
                    </text>
                  </g>
                )}
              </svg>
            </div>

            {/* Primary Guided Calculation & Submission Actions */}
            <div className="space-y-2 bg-[#17110C] border border-[#8C6239]/60 p-2.5">
              <button
                type="button"
                disabled={!canCalculateAction}
                onClick={onCalculateNextStage}
                onMouseEnter={onButtonHover}
                className={`w-full min-h-[40px] px-3 py-2 border text-xs font-bold uppercase tracking-wider cursor-pointer disabled:cursor-not-allowed transition-colors ${
                  canCalculateAction
                    ? 'bg-[#D95B16] hover:bg-[#EA6A22] border-[#F59E0B] text-stone-950'
                    : 'bg-[#151210] border-stone-800 text-stone-500'
                } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
              >
                {elevation.canCalculateNext
                  ? `Calculate · ${elevation.nextActionLabel}`
                  : elevation.stageIndex >= 5
                    ? 'Calculation Stages Complete'
                    : 'Calculate Next Stage'}
              </button>

              <div className="space-y-1.5 pt-1 border-t border-stone-800/80">
                <label
                  htmlFor="elevation-survey-name"
                  className="block text-[11px] text-stone-400"
                >
                  Journal Record Label
                </label>
                <input
                  id="elevation-survey-name"
                  type="text"
                  maxLength={48}
                  value={experimentName}
                  disabled={!isInRange}
                  onChange={(e) => setExperimentName(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#0E0B09] border border-[#8C6239]/65 text-xs text-amber-100 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                />
                <button
                  type="button"
                  disabled={!canSubmitAction}
                  onClick={() => onSubmitResults(experimentName)}
                  onMouseEnter={onButtonHover}
                  className={`w-full min-h-[40px] px-3 py-2 border text-xs font-bold uppercase tracking-wider cursor-pointer disabled:cursor-not-allowed transition-colors ${
                    canSubmitAction
                      ? 'bg-[#223217] hover:bg-[#2D431E] border-emerald-500 text-emerald-100'
                      : elevation.stage === 'submitted' && accuracy?.passed
                        ? 'bg-emerald-950/50 border-emerald-600/80 text-emerald-200'
                        : 'bg-[#151210] border-stone-800 text-stone-500'
                  } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
                >
                  {elevation.stage === 'submitted'
                    ? accuracy?.passed
                      ? 'Results Submitted & Verified'
                      : 'Submitted · Recalibration Needed'
                    : 'Submit Results'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Parchment Scientific Ledger, Uncertainty Analysis & Observation Journal */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          {/* Parchment Worksheet: Stage A–E Measurements & Calculations */}
          <div className="bg-[#EFE0BE] text-[#2A1C11] border-2 border-[#7A542E] p-3.5 shadow-inner space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8C6239]/45 pb-2">
              <div>
                <h3 className="font-display text-sm font-bold text-[#3B2512]">
                  I. Validated Boiling Measurements &amp; Derived Quantities
                </h3>
                <p className="text-[11px] text-[#5C4026]">
                  Full internal floating-point precision is preserved through Antoine &amp; ISA formulas; values are rounded for display only.
                </p>
              </div>
              <span className="font-mono-tabular text-[11px] font-semibold px-2 py-0.5 border border-[#7A542E]/70 bg-[#E3CCA0] text-[#3B2512]">
                {elevation.stageLabel}
              </span>
            </div>

            {/* Stage A: Tube A, Tube B, Tube C Readings */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {tubeIds.map((tubeId, idx) => {
                const imported = elevation.importedMeasurements.find((m) => m.tubeId === tubeId);
                const sourceRec = hypsometer.recordedMeasurements.find((m) => m.tubeId === tubeId);
                return (
                  <div
                    key={tubeId}
                    className={`border p-2 ${
                      imported
                        ? 'border-[#3B6E4C] bg-[#DFEAD9]'
                        : 'border-[#9C784E] bg-[#E6D3AA]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs">
                      <span className="font-display font-bold text-[#2F1E10]">
                        {tubeShortLabels[idx]}
                      </span>
                      <span className="font-mono-tabular text-[11px] font-semibold text-[#5C4026]">
                        {imported ? 'Imported' : sourceRec ? 'Ready on Hypso' : 'Pending'}
                      </span>
                    </div>
                    <div className="font-mono-tabular text-base font-bold text-[#1F140A] mt-0.5">
                      {imported
                        ? `${imported.correctedTempC.toFixed(2)} °C`
                        : sourceRec
                          ? `${sourceRec.correctedTempC.toFixed(1)} °C`
                          : '— °C'}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Stage B–D Readouts: Mean, StdDev, Uncertainty, Atmospheric Pressure, Estimated Elevation */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              <div className="border border-[#9C784E] bg-[#E7D4AD] p-2">
                <span className="text-[11px] text-[#5C4026] block">Mean Boiling T</span>
                <strong className="font-mono-tabular text-sm font-bold text-[#1F140A]">
                  {elevation.meanBoilingTempC !== null
                    ? `${elevation.meanBoilingTempC.toFixed(2)} °C`
                    : '—'}
                </strong>
              </div>

              <div className="border border-[#9C784E] bg-[#E7D4AD] p-2">
                <span className="text-[11px] text-[#5C4026] block">Std Deviation</span>
                <strong className="font-mono-tabular text-sm font-bold text-[#1F140A]">
                  {elevation.stdDevC !== null ? `${elevation.stdDevC.toFixed(3)} °C` : '—'}
                </strong>
              </div>

              <div className="border border-[#9C784E] bg-[#E7D4AD] p-2">
                <span className="text-[11px] text-[#5C4026] block">Temp Uncertainty</span>
                <strong className="font-mono-tabular text-sm font-bold text-[#1F140A]">
                  {elevation.uncertaintyC !== null
                    ? `±${elevation.uncertaintyC.toFixed(2)} °C`
                    : '—'}
                </strong>
              </div>

              <div className="border border-[#9C784E] bg-[#E7D4AD] p-2">
                <span className="text-[11px] text-[#5C4026] block">Calc. Pressure</span>
                <strong className="font-mono-tabular text-sm font-bold text-[#1F140A]">
                  {elevation.calculatedPressureKpa !== null
                    ? `${elevation.calculatedPressureKpa.toFixed(2)} kPa`
                    : '—'}
                </strong>
                <span className="font-mono-tabular text-[10px] text-[#5C4026] block">
                  {elevation.calculatedPressureMmHg !== null
                    ? `${elevation.calculatedPressureMmHg.toFixed(1)} mmHg`
                    : 'Antoine eq.'}
                </span>
              </div>

              <div className="border border-[#7A542E] bg-[#DEC594] p-2">
                <span className="text-[11px] font-semibold text-[#4B311B] block">
                  Est. Elevation
                </span>
                <strong className="font-mono-tabular text-base font-bold text-[#7C1D13]">
                  {estimatedElevationM !== null
                    ? `${Math.round(estimatedElevationM)} m`
                    : '— m'}
                </strong>
                <span className="font-mono-tabular text-[10px] text-[#5C4026] block">
                  {estimatedElevationM !== null
                    ? `${estimatedElevationM.toFixed(1)} m exact`
                    : 'ISA model'}
                </span>
              </div>
            </div>

            {/* Optional Formula Explanations */}
            {showFormulas && (
              <div className="border border-[#9C784E] bg-[#E5CFA2] p-2.5 text-xs space-y-1.5">
                <div className="font-semibold text-[#3B2512]">
                  Scientific Formula Derivation (Standard-Atmosphere Approximation)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 font-mono-tabular text-[11px] text-[#2F1E10]">
                  <div className="bg-[#EFE0BE]/80 border border-[#B08A5A] p-2 space-y-0.5">
                    <div className="font-bold">1. Antoine Equation (Water Vapor Pressure)</div>
                    <div>
                      P_mmHg = 10^({ANTOINE_A} − {ANTOINE_B} / ({ANTOINE_C} + T))
                    </div>
                    <div>
                      P_kPa = P_mmHg × {MMHG_TO_KPA}
                    </div>
                    {elevation.meanBoilingTempC !== null &&
                      elevation.calculatedPressureKpa !== null && (
                        <div className="text-[#7C1D13] font-semibold pt-0.5">
                          At T = {elevation.meanBoilingTempC.toFixed(2)}°C →{' '}
                          {elevation.calculatedPressureMmHg?.toFixed(2)} mmHg ={' '}
                          {elevation.calculatedPressureKpa.toFixed(2)} kPa
                        </div>
                      )}
                  </div>

                  <div className="bg-[#EFE0BE]/80 border border-[#B08A5A] p-2 space-y-0.5">
                    <div className="font-bold">2. Barometric Elevation (ISA Troposphere)</div>
                    <div>
                      h = {DEFAULT_ELEVATION_CONFIG.barometricFormulaScaleM} × [1 − (P /{' '}
                      {DEFAULT_ELEVATION_CONFIG.seaLevelPressureKpa})^
                      {DEFAULT_ELEVATION_CONFIG.barometricFormulaExponent}]
                    </div>
                    {elevation.calculatedPressureKpa !== null &&
                      estimatedElevationM !== null && (
                        <div className="text-[#7C1D13] font-semibold pt-0.5">
                          At P = {elevation.calculatedPressureKpa.toFixed(2)} kPa → h ≈{' '}
                          {estimatedElevationM.toFixed(1)} m
                        </div>
                      )}
                  </div>
                </div>
                <p className="text-[11px] text-[#5C4026] leading-snug">
                  {STANDARD_ATMOSPHERE_NOTES}
                </p>
              </div>
            )}
          </div>

          {/* Stage E & Stage F: Uncertainty Propagation & Post-Submission Accuracy Assessment */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Stage E: Elevation Uncertainty Range */}
            <div className="bg-[#15100C] border border-[#8C6239]/70 p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-stone-800 pb-1.5">
                <h3 className="font-display font-bold text-amber-200">
                  II. Elevation Uncertainty Propagation
                </h3>
                <span className="font-mono-tabular text-[11px] text-amber-300">
                  {uncertainty ? uncertainty.confidenceLabel : 'Stage E Pending'}
                </span>
              </div>

              {uncertainty ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2 font-mono-tabular">
                    <div className="bg-[#0E0B09] border border-stone-800 p-2">
                      <span className="text-[11px] text-stone-400 block">Min Plausible Elev</span>
                      <strong className="text-sm text-stone-100">
                        {Math.round(uncertainty.minElevationM)} m
                      </strong>
                      <span className="text-[10px] text-stone-500 block">
                        at T + u ({uncertainty.highTempBoundC.toFixed(2)}°C)
                      </span>
                    </div>
                    <div className="bg-[#0E0B09] border border-stone-800 p-2">
                      <span className="text-[11px] text-stone-400 block">Max Plausible Elev</span>
                      <strong className="text-sm text-stone-100">
                        {Math.round(uncertainty.maxElevationM)} m
                      </strong>
                      <span className="text-[10px] text-stone-500 block">
                        at T − u ({uncertainty.lowTempBoundC.toFixed(2)}°C)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between bg-[#0E0B09] border border-stone-800 px-2.5 py-1.5 font-mono-tabular">
                    <span className="text-stone-400">Approx. Half-Range (±u)</span>
                    <strong className="text-amber-300">
                      ±{Math.round(uncertainty.approximateUncertaintyM)} m
                    </strong>
                  </div>

                  <p className="text-[11px] text-stone-400 leading-snug">
                    {uncertainty.disclaimerText}
                  </p>
                </div>
              ) : (
                <p className="text-stone-400 leading-relaxed">
                  Complete Stages A–E to propagate thermal uncertainty (T − u and T + u) through the Antoine and Standard Atmosphere equations. Remember: lower boiling temperature corresponds to higher elevation.
                </p>
              )}
            </div>

            {/* Stage F: Scientific Accuracy Assessment (strictly hidden prior to submission) */}
            <div className="bg-[#15100C] border border-[#8C6239]/70 p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-stone-800 pb-1.5">
                <h3 className="font-display font-bold text-amber-200">
                  III. Scientific Accuracy Assessment
                </h3>
                <span className="font-mono-tabular text-[11px] text-stone-400">
                  {accuracy ? accuracy.label : 'Awaiting Submission'}
                </span>
              </div>

              {accuracy ? (
                <div className="space-y-2">
                  <div className={`border px-2.5 py-2 ${getAccuracyBadgeStyle(accuracy.category)}`}>
                    <div className="flex items-center justify-between gap-2">
                      <strong className="font-display text-sm">{accuracy.label}</strong>
                      <span className="font-mono-tabular text-xs font-bold">
                        Error: {accuracy.signedErrorM >= 0 ? '+' : ''}
                        {accuracy.signedErrorM.toFixed(1)} m (|{accuracy.absoluteErrorM.toFixed(1)}| m)
                      </span>
                    </div>
                    <p className="text-[11px] mt-1 leading-snug">{accuracy.feedbackText}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 font-mono-tabular">
                    <div className="bg-[#0E0B09] border border-stone-800 p-2">
                      <span className="text-[11px] text-stone-400 block">Your Estimate</span>
                      <strong className="text-stone-100">
                        {estimatedElevationM !== null
                          ? `${estimatedElevationM.toFixed(1)} m`
                          : '—'}
                      </strong>
                    </div>
                    <div className="bg-[#0E0B09] border border-stone-800 p-2">
                      <span className="text-[11px] text-stone-400 block">
                        Reference Elevation
                      </span>
                      <strong className="text-amber-300">
                        {accuracy.referenceElevationM.toFixed(1)} m
                      </strong>
                    </div>
                  </div>

                  {!accuracy.passed && (
                    <p className="text-[11px] text-orange-300 leading-snug">
                      Recalibration advised: return to the Brass Hypsometer, refine your Zero-Point and Scale screws against 0.0°C and 100.0°C standards, re-record Tubes A–C, and submit again.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5 text-stone-400 leading-relaxed">
                  <p>
                    Reference forge elevation remains sealed until Stage F submission so your result originates purely from empirical boiling-point measurements.
                  </p>
                  <p className="font-mono-tabular text-[11px] text-stone-500">
                    Thresholds: ≤{elevation.accuracyThresholds.excellentMaxErrorM}m Excellent · ≤
                    {elevation.accuracyThresholds.goodMaxErrorM}m Good · ≤
                    {elevation.accuracyThresholds.acceptableMaxErrorM}m Acceptable · &gt;
                    {elevation.accuracyThresholds.acceptableMaxErrorM}m Recalibration
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Scientific Observation Journal Records */}
          <div className="bg-[#15100C] border border-[#8C6239]/70 p-3 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800 pb-1.5">
              <h3 className="font-display font-bold text-amber-200">
                IV. Scientific Observation Journal ({elevation.journalCount}/
                {DEFAULT_ELEVATION_CONFIG.maxJournalEntries})
              </h3>
              <span className="text-[11px] text-stone-400">
                Chronological forge altitude surveys
              </span>
            </div>

            {elevation.journalEntries.length === 0 ? (
              <p className="text-stone-400 py-2">
                No elevation surveys recorded yet. Complete Stages A–E and press Submit Results to ink your first ledger entry.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {elevation.journalEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className={`border p-2 flex flex-wrap items-center justify-between gap-2 ${
                      entry.completed
                        ? 'border-emerald-700/55 bg-[#121A12]'
                        : 'border-red-700/55 bg-[#1B1110]'
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tabular text-[11px] font-bold text-amber-300">
                          #{entry.entryNumber}
                        </span>
                        <span className="font-display font-bold text-stone-100 truncate">
                          {entry.experimentName}
                        </span>
                        <span
                          className={`font-mono-tabular text-[10px] px-1.5 py-0.5 border ${getAccuracyBadgeStyle(
                            entry.accuracyCategory,
                          )}`}
                        >
                          {entry.accuracyLabel}
                        </span>
                      </div>
                      <div className="font-mono-tabular text-[11px] text-stone-400">
                        {entry.tubeReadings
                          .map((r) => `${r.shortLabel} ${r.correctedTempC.toFixed(1)}°C`)
                          .join(' · ')}{' '}
                        | Mean {entry.meanBoilingTempC.toFixed(2)}°C (±{entry.uncertaintyC.toFixed(2)}°C) →{' '}
                        {entry.estimatedPressureKpa.toFixed(2)} kPa
                      </div>
                    </div>

                    <div className="text-right font-mono-tabular shrink-0">
                      <div className="text-sm font-bold text-amber-200">
                        {Math.round(entry.estimatedElevationM)} m
                      </div>
                      <div className="text-[10px] text-stone-400">
                        [{Math.round(entry.minElevationM)}–{Math.round(entry.maxElevationM)} m]
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section V/VI: Level 2 Comparative Scientific Analysis + Summit Master's Trial OR Level 1 Forge Master's Trial */}
          {isLevel2 ? (
            <div className="space-y-3">
              <ComparativeScientificPanel
                highAltitudeExperiment={highAltitudeExperiment}
                isInRange={isInRange}
                onReviewComparativeAnalysis={onReviewComparativeAnalysis}
                onButtonHover={onButtonHover}
              />
              <SummitTrialPanel
                levelCompletion={levelCompletion}
                isInRange={isInRange}
                onReviewRequirements={onReviewSummitTrialRequirements}
                onVerifyMechanical={onVerifySummitMechanicalMastery}
                onVerifyEnvironmental={onVerifySummitEnvironmentalMastery}
                onVerifyScientific={onVerifySummitScientificPrecision}
                onVerifyElevation={onVerifySummitElevationResults}
                onReviewEfficiency={onReviewSummitEfficiency}
                onPrepareFinalReport={onPrepareFinalScientificReport}
                onSubmitSummitTrial={onSubmitSummitMastersTrial}
                onOpenLevel2CompletionScreen={onOpenCompletionReport}
                onOpenFinalScientificReport={onOpenFinalScientificReport}
                onButtonHover={onButtonHover}
              />
            </div>
          ) : (
            <div className="bg-gradient-to-b from-[#1D150E] to-[#130E0A] border-2 border-[#C88A4B]/80 p-3.5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8C6239]/55 pb-2">
              <div>
                <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#F59E0B] font-bold">
                  Level 1 Final Challenge
                </p>
                <h3 className="font-display text-sm sm:text-base font-bold text-amber-100">
                  V. The Forge Master&apos;s Trial
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-tabular text-[11px] px-2 py-0.5 border border-[#8C6239]/80 bg-[#241910] text-amber-200">
                  Live Score Preview: {levelCompletion.liveScorePreview.normalizedScore}/100
                </span>
                {levelCompletion.result && (
                  <span className="font-mono-tabular text-[11px] px-2 py-0.5 border border-emerald-600/80 bg-emerald-950/60 text-emerald-200 font-bold">
                    {levelCompletion.result.stars}★ Certified
                  </span>
                )}
              </div>
            </div>

            {/* 3 Sequential Trial Review Actions (Objectives 45–47) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                disabled={
                  !isInRange ||
                  levelCompletion.trial.journalReviewed ||
                  elevation.journalCount === 0
                }
                onClick={onReviewTrialJournal}
                onMouseEnter={onButtonHover}
                className={`p-2 border text-left transition-colors ${
                  levelCompletion.trial.journalReviewed
                    ? 'border-emerald-600/75 bg-emerald-950/35 text-emerald-200'
                    : isInRange && elevation.journalCount > 0
                      ? 'border-[#E3A857] bg-[#2D1F13] hover:bg-[#3A2819] text-amber-100 cursor-pointer'
                      : 'border-stone-800 bg-[#120E0B] text-stone-500 cursor-not-allowed'
                } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
              >
                <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase tracking-wider">
                  <span>Step 1 · Obj 45</span>
                  <span>{levelCompletion.trial.journalReviewed ? 'Done' : 'Action'}</span>
                </div>
                <div className="font-semibold mt-0.5">Confirm Journal Reviewed</div>
              </button>

              <button
                type="button"
                disabled={
                  !isInRange ||
                  !levelCompletion.trial.journalReviewed ||
                  levelCompletion.trial.equipmentVerified
                }
                onClick={onVerifyTrialReadiness}
                onMouseEnter={onButtonHover}
                className={`p-2 border text-left transition-colors ${
                  levelCompletion.trial.equipmentVerified
                    ? 'border-emerald-600/75 bg-emerald-950/35 text-emerald-200'
                    : isInRange && levelCompletion.trial.journalReviewed
                      ? 'border-[#E3A857] bg-[#2D1F13] hover:bg-[#3A2819] text-amber-100 cursor-pointer'
                      : 'border-stone-800 bg-[#120E0B] text-stone-500 cursor-not-allowed'
                } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
              >
                <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase tracking-wider">
                  <span>Step 2 · Obj 46</span>
                  <span>{levelCompletion.trial.equipmentVerified ? 'Verified' : 'Action'}</span>
                </div>
                <div className="font-semibold mt-0.5">Verify Trial Readiness</div>
              </button>

              <button
                type="button"
                disabled={
                  !isInRange ||
                  !levelCompletion.trial.equipmentVerified ||
                  levelCompletion.trial.efficiencyReviewed
                }
                onClick={onReviewTrialEfficiency}
                onMouseEnter={onButtonHover}
                className={`p-2 border text-left transition-colors ${
                  levelCompletion.trial.efficiencyReviewed
                    ? 'border-emerald-600/75 bg-emerald-950/35 text-emerald-200'
                    : isInRange && levelCompletion.trial.equipmentVerified
                      ? 'border-[#E3A857] bg-[#2D1F13] hover:bg-[#3A2819] text-amber-100 cursor-pointer'
                      : 'border-stone-800 bg-[#120E0B] text-stone-500 cursor-not-allowed'
                } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
              >
                <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase tracking-wider">
                  <span>Step 3 · Obj 47</span>
                  <span>{levelCompletion.trial.efficiencyReviewed ? 'Audited' : 'Action'}</span>
                </div>
                <div className="font-semibold mt-0.5">Confirm Efficiency Audit</div>
              </button>
            </div>

            {/* 8-Gate Readiness Checklist */}
            <div className="bg-[#110D0A] border border-stone-800 p-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-stone-300">
                  Trial Completion Gates (
                  {levelCompletion.checklist.gates.filter((g) => g.passed).length}/
                  {levelCompletion.checklist.gates.length})
                </span>
                <span
                  className={`font-mono-tabular text-[11px] font-semibold ${
                    levelCompletion.checklist.readyForTrialSubmission
                      ? 'text-emerald-300'
                      : 'text-amber-300'
                  }`}
                >
                  {levelCompletion.checklist.readyForTrialSubmission
                    ? 'All Gates Satisfied'
                    : levelCompletion.checklist.blockingReasons[0] ?? 'Prerequisites Pending'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {levelCompletion.checklist.gates.map((gate) => (
                  <div
                    key={gate.id}
                    title={gate.detail}
                    className={`px-2 py-1 border flex items-center justify-between gap-2 ${
                      gate.passed
                        ? 'border-emerald-700/55 bg-emerald-950/25 text-emerald-200'
                        : 'border-stone-800 bg-[#17120E] text-stone-400'
                    }`}
                  >
                    <span className="truncate">{gate.label}</span>
                    <span className="font-mono-tabular text-[10px] font-bold shrink-0">
                      {gate.passed ? 'PASS' : 'PENDING'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Resource Efficiency Preview */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-tabular text-[11px]">
              <div className="bg-[#110D0A] border border-stone-800 p-2">
                <span className="text-stone-400 block">Charcoal Used</span>
                <strong className="text-stone-100">
                  {levelCompletion.metrics.totalCharcoalConsumed !== null
                    ? `${levelCompletion.metrics.totalCharcoalConsumed.toFixed(1)} u`
                    : 'Unavailable'}
                </strong>
              </div>
              <div className="bg-[#110D0A] border border-stone-800 p-2">
                <span className="text-stone-400 block">Water Used</span>
                <strong className="text-stone-100">
                  {levelCompletion.metrics.totalWaterConsumedMl !== null
                    ? `${Math.round(levelCompletion.metrics.totalWaterConsumedMl)} mL`
                    : 'Unavailable'}
                </strong>
              </div>
              <div className="bg-[#110D0A] border border-stone-800 p-2">
                <span className="text-stone-400 block">Faults (Heat/Gear)</span>
                <strong className="text-stone-100">
                  {levelCompletion.metrics.furnaceOverheatEvents ?? '—'} /{' '}
                  {levelCompletion.metrics.gearFailureEvents ?? '—'}
                </strong>
              </div>
              <div className="bg-[#110D0A] border border-stone-800 p-2">
                <span className="text-stone-400 block">Elevation Error</span>
                <strong className="text-amber-300">
                  {levelCompletion.metrics.elevationErrorM !== null
                    ? `±${levelCompletion.metrics.elevationErrorM.toFixed(1)} m`
                    : 'Pending'}
                </strong>
              </div>
            </div>

            {/* Primary Trial Submission / Report Button */}
            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              {levelCompletion.result && (
                <button
                  type="button"
                  onClick={onOpenCompletionReport}
                  onMouseEnter={onButtonHover}
                  className="min-h-[40px] px-4 py-2 bg-[#221912] hover:bg-[#312319] border border-[#E3A857] text-amber-200 text-xs font-bold uppercase tracking-wider cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                >
                  View Performance Evaluation Report
                </button>
              )}

              <button
                type="button"
                disabled={
                  !isInRange ||
                  !levelCompletion.checklist.readyForTrialSubmission ||
                  levelCompletion.trial.trialSubmitted
                }
                onClick={onSubmitForgeMastersTrial}
                onMouseEnter={onButtonHover}
                className={`min-h-[42px] px-5 py-2 border text-xs font-bold uppercase tracking-wider transition-colors ${
                  levelCompletion.trial.trialSubmitted
                    ? 'border-emerald-600/80 bg-emerald-950/50 text-emerald-200 cursor-default'
                    : isInRange && levelCompletion.checklist.readyForTrialSubmission
                      ? 'bg-[#D95B16] hover:bg-[#EA6A22] border-[#F59E0B] text-stone-950 cursor-pointer'
                      : 'bg-[#151210] border-stone-800 text-stone-500 cursor-not-allowed'
                } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
              >
                {levelCompletion.trial.trialSubmitted
                  ? "Forge Master's Trial Completed"
                  : "Submit Forge Master's Trial"}
              </button>
            </div>
          </div>
          )}
        </div>
      </div>
    </section>
  );
}
