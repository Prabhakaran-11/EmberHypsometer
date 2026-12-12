import { LevelCompletionSnapshot } from '../progression/LevelResult';

interface SummitTrialPanelProps {
  levelCompletion: LevelCompletionSnapshot;
  isInRange: boolean;
  onReviewRequirements: () => void;
  onVerifyMechanical: () => void;
  onVerifyEnvironmental: () => void;
  onVerifyScientific: () => void;
  onVerifyElevation: () => void;
  onReviewEfficiency: () => void;
  onPrepareFinalReport: () => void;
  onSubmitSummitTrial: () => void;
  onOpenLevel2CompletionScreen: () => void;
  onOpenFinalScientificReport: () => void;
  onButtonHover: () => void;
}

export function SummitTrialPanel({
  levelCompletion,
  isInRange,
  onReviewRequirements,
  onVerifyMechanical,
  onVerifyEnvironmental,
  onVerifyScientific,
  onVerifyElevation,
  onReviewEfficiency,
  onPrepareFinalReport,
  onSubmitSummitTrial,
  onOpenLevel2CompletionScreen,
  onOpenFinalScientificReport,
  onButtonHover,
}: SummitTrialPanelProps) {
  const trial = levelCompletion.summitTrial;
  const checklist = levelCompletion.summitChecklist;
  const metrics = levelCompletion.metrics;
  const passedGateCount = checklist.gates.filter((g) => g.passed).length;

  const getStageInfo = (stageId: string) =>
    checklist.stages.find((s) => s.id === stageId);

  const mechStage = getStageInfo('stage_1_mechanical');
  const envStage = getStageInfo('stage_2_environmental');
  const sciStage = getStageInfo('stage_3_scientific');
  const elevStage = getStageInfo('stage_4_elevation');
  const reportStage = getStageInfo('stage_5_report');

  const stageActionRows = [
    {
      stepLabel: 'Stage 1 · Obj 53',
      title: 'Verify Mechanical Mastery',
      detail:
        mechStage?.detail ??
        'Compound gear transmission, equipment maintenance, and automatic bellows.',
      verified: trial.mechanicalVerified,
      ready: Boolean(mechStage?.passed) && trial.requirementsReviewed,
      onClick: onVerifyMechanical,
    },
    {
      stepLabel: 'Stage 2 · Obj 54',
      title: 'Verify Environmental Mastery',
      detail:
        envStage?.detail ??
        'Hearth stabilization under freezing alpine wind and gust shielding.',
      verified: trial.environmentalVerified,
      ready: Boolean(envStage?.passed) && trial.mechanicalVerified,
      onClick: onVerifyEnvironmental,
    },
    {
      stepLabel: 'Stage 3 · Obj 55',
      title: 'Verify Scientific Precision',
      detail:
        sciStage?.detail ??
        'Two-point hypsometer calibration, 3 validated boiling measurements, and analysis.',
      verified: trial.scientificVerified,
      ready: Boolean(sciStage?.passed) && trial.environmentalVerified,
      onClick: onVerifyScientific,
    },
    {
      stepLabel: 'Stage 4 · Obj 56',
      title: 'Verify Mountain Elevation',
      detail:
        elevStage?.detail ??
        'Submitted elevation, atmospheric pressure, and propagated uncertainty.',
      verified: trial.elevationVerified,
      ready: Boolean(elevStage?.passed) && trial.scientificVerified,
      onClick: onVerifyElevation,
    },
  ];

  const envStabilityPct =
    metrics.environmentalStabilityRatingPct !== null &&
    metrics.environmentalStabilityRatingPct !== undefined
      ? `${Math.round(metrics.environmentalStabilityRatingPct)}%`
      : 'Unavailable';

  return (
    <div className="bg-gradient-to-b from-[#171C23] via-[#13151A] to-[#0E0F12] border-2 border-[#C88A4B]/85 p-3.5 sm:p-4 space-y-3 text-xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8C6239]/60 pb-2.5">
        <div>
          <p className="font-mono-tabular text-[10px] uppercase tracking-[0.22em] text-sky-300 font-bold">
            Level 2 Final Challenge · Objectives 51–60
          </p>
          <h3 className="font-display text-sm sm:text-base font-bold text-amber-100">
            VI. The Summit Master&apos;s Trial
          </h3>
          <p className="text-[11px] text-stone-400 mt-0.5">
            Verify all five mastery stages using authoritative records. Once your high-altitude experiment is validated, the furnace need not remain lit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono-tabular">
          <span className="text-[11px] px-2.5 py-1 border border-[#8C6239]/80 bg-[#1F1811] text-amber-200">
            Score Preview: {levelCompletion.level2LiveScorePreview.normalizedScore}/100
          </span>
          {levelCompletion.level2Result && (
            <span className="text-[11px] px-2.5 py-1 border border-emerald-500/80 bg-emerald-950/60 text-emerald-200 font-bold">
              {levelCompletion.level2Result.stars}★ {levelCompletion.level2Result.rankTitle}
            </span>
          )}
        </div>
      </div>

      {/* Step 0: Review Trial Requirements (Obj 52) */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#111317] border border-stone-800 px-3 py-2">
        <div className="space-y-0.5">
          <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-sky-300 font-semibold">
            Briefing · Objective 52
          </div>
          <div className="text-stone-200 font-medium">
            Review The Summit Master&apos;s Trial five-stage verification protocol.
          </div>
        </div>
        <button
          type="button"
          disabled={!isInRange || trial.requirementsReviewed}
          onClick={onReviewRequirements}
          onMouseEnter={onButtonHover}
          className={`min-h-[36px] px-3.5 py-1.5 border text-xs font-semibold uppercase tracking-wider transition-colors whitespace-nowrap ${
            trial.requirementsReviewed
              ? 'border-emerald-600/75 bg-emerald-950/40 text-emerald-200 cursor-default'
              : isInRange
                ? 'border-[#E3A857] bg-[#2D1F13] hover:bg-[#3A2819] text-amber-100 cursor-pointer'
                : 'border-stone-800 bg-[#120E0B] text-stone-500 cursor-not-allowed'
          } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
        >
          {trial.requirementsReviewed ? 'Requirements Reviewed' : 'Review Trial Requirements'}
        </button>
      </div>

      {/* Stages 1–4 Sequential Verification */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {stageActionRows.map((stage) => {
          const canClick = isInRange && stage.ready && !stage.verified;
          return (
            <button
              key={stage.stepLabel}
              type="button"
              disabled={!canClick}
              onClick={stage.onClick}
              onMouseEnter={onButtonHover}
              className={`p-2.5 border text-left transition-colors space-y-1 ${
                stage.verified
                  ? 'border-emerald-600/75 bg-emerald-950/30 text-emerald-100'
                  : canClick
                    ? 'border-[#E3A857] bg-[#261B12] hover:bg-[#342417] text-amber-100 cursor-pointer'
                    : 'border-stone-800 bg-[#111216] text-stone-400 cursor-not-allowed'
              } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
            >
              <div className="flex items-center justify-between gap-2 font-mono-tabular text-[10px] uppercase tracking-wider">
                <span className={stage.verified ? 'text-emerald-300' : 'text-sky-300'}>
                  {stage.stepLabel}
                </span>
                <span className="font-bold">
                  {stage.verified ? 'VERIFIED' : canClick ? 'VERIFY' : 'LOCKED'}
                </span>
              </div>
              <div className="font-display font-bold text-xs text-stone-100">{stage.title}</div>
              <p className="text-[11px] text-stone-400 leading-snug">{stage.detail}</p>
            </button>
          );
        })}
      </div>

      {/* Stage 5: Efficiency Audit & Final Report Preparation (Obj 57 & Obj 58) */}
      <div className="bg-[#111317] border border-[#8C6239]/55 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-amber-300 font-bold">
              Stage 5 · Final Scientific Report
            </span>
            <p className="text-[11px] text-stone-300 mt-0.5">
              {reportStage?.detail ??
                'Audit alpine efficiency, confirm comparative analysis, prepare the Final Scientific Report, and submit.'}
            </p>
          </div>
          <span className="font-mono-tabular text-[11px] text-stone-400">
            {trial.trialSubmitted
              ? 'Trial Submitted'
              : trial.reportPrepared
                ? 'Report Prepared'
                : 'Preparation Pending'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!isInRange || !trial.elevationVerified || trial.efficiencyReviewed}
            onClick={onReviewEfficiency}
            onMouseEnter={onButtonHover}
            className={`p-2 border text-left transition-colors ${
              trial.efficiencyReviewed
                ? 'border-emerald-600/75 bg-emerald-950/30 text-emerald-200'
                : isInRange && trial.elevationVerified
                  ? 'border-[#E3A857] bg-[#2D1F13] hover:bg-[#3A2819] text-amber-100 cursor-pointer'
                  : 'border-stone-800 bg-[#120E0B] text-stone-500 cursor-not-allowed'
            } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
          >
            <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase tracking-wider">
              <span>Obj 57 · Efficiency Audit</span>
              <span>{trial.efficiencyReviewed ? 'AUDITED' : 'CONFIRM'}</span>
            </div>
            <div className="font-semibold mt-0.5">
              Review Charcoal, Water &amp; Stress Efficiency
            </div>
          </button>

          <button
            type="button"
            disabled={!isInRange || !trial.efficiencyReviewed || trial.reportPrepared}
            onClick={onPrepareFinalReport}
            onMouseEnter={onButtonHover}
            className={`p-2 border text-left transition-colors ${
              trial.reportPrepared
                ? 'border-emerald-600/75 bg-emerald-950/30 text-emerald-200'
                : isInRange && trial.efficiencyReviewed
                  ? 'border-[#E3A857] bg-[#2D1F13] hover:bg-[#3A2819] text-amber-100 cursor-pointer'
                  : 'border-stone-800 bg-[#120E0B] text-stone-500 cursor-not-allowed'
            } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
          >
            <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase tracking-wider">
              <span>Obj 58 · Scientific Report</span>
              <span>{trial.reportPrepared ? 'PREPARED' : 'PREPARE'}</span>
            </div>
            <div className="font-semibold mt-0.5">
              Prepare Final Comparative Scientific Report
            </div>
          </button>
        </div>

        {/* Alpine Operational Efficiency Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 font-mono-tabular text-[11px]">
          <div className="bg-[#0C0D10] border border-stone-800 p-2">
            <span className="text-stone-400 block text-[10px]">Charcoal Used</span>
            <strong className="text-stone-100">
              {metrics.totalCharcoalConsumed !== null
                ? `${metrics.totalCharcoalConsumed.toFixed(1)} u`
                : 'Unavailable'}
            </strong>
          </div>
          <div className="bg-[#0C0D10] border border-stone-800 p-2">
            <span className="text-stone-400 block text-[10px]">Water Used</span>
            <strong className="text-stone-100">
              {metrics.totalWaterConsumedMl !== null
                ? `${Math.round(metrics.totalWaterConsumedMl)} mL`
                : 'Unavailable'}
            </strong>
          </div>
          <div className="bg-[#0C0D10] border border-stone-800 p-2">
            <span className="text-stone-400 block text-[10px]">Maintenance</span>
            <strong className="text-stone-100">
              {metrics.maintenanceApplications ?? '—'} uses
            </strong>
          </div>
          <div className="bg-[#0C0D10] border border-stone-800 p-2">
            <span className="text-stone-400 block text-[10px]">Stress Events</span>
            <strong className="text-stone-100">
              {metrics.equipmentStressEvents ?? '—'}
            </strong>
          </div>
          <div className="bg-[#0C0D10] border border-stone-800 p-2">
            <span className="text-stone-400 block text-[10px]">Env Stability</span>
            <strong className="text-sky-300">{envStabilityPct}</strong>
          </div>
          <div className="bg-[#0C0D10] border border-stone-800 p-2">
            <span className="text-stone-400 block text-[10px]">Elevation Error</span>
            <strong className="text-amber-300">
              {metrics.elevationErrorM !== null
                ? `±${metrics.elevationErrorM.toFixed(1)} m`
                : 'Pending'}
            </strong>
          </div>
        </div>
      </div>

      {/* Authoritative 14-Gate Readiness Verification */}
      <div className="bg-[#0F1115] border border-stone-800 p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-stone-300">
            Authoritative Completion Gates ({passedGateCount}/{checklist.gates.length})
          </span>
          <span
            className={`font-mono-tabular text-[11px] font-semibold ${
              checklist.readyForSubmission ? 'text-emerald-300' : 'text-amber-300'
            }`}
          >
            {checklist.readyForSubmission
              ? 'All Gates Verified · Ready for Submission'
              : checklist.blockingReasons[0] ?? 'Verification In Progress'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {checklist.gates.map((gate) => (
            <div
              key={gate.id}
              title={gate.detail}
              className={`px-2 py-1 border flex items-center justify-between gap-2 ${
                gate.passed
                  ? 'border-emerald-700/55 bg-emerald-950/25 text-emerald-200'
                  : 'border-stone-800 bg-[#15171D] text-stone-400'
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

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          {(trial.reportPrepared || trial.trialSubmitted) && (
            <button
              type="button"
              onClick={onOpenFinalScientificReport}
              onMouseEnter={onButtonHover}
              className="min-h-[40px] px-3.5 py-2 bg-[#1D1813] hover:bg-[#2B2118] border border-[#8C6239]/80 text-amber-200 text-xs font-semibold uppercase tracking-wider cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Open Final Scientific Report
            </button>
          )}
          {levelCompletion.level2Result && (
            <button
              type="button"
              onClick={onOpenLevel2CompletionScreen}
              onMouseEnter={onButtonHover}
              className="min-h-[40px] px-3.5 py-2 bg-[#17202A] hover:bg-[#212E3D] border border-sky-500/75 text-sky-200 text-xs font-semibold uppercase tracking-wider cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              View Level 2 Results
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={!isInRange || !checklist.readyForSubmission || trial.trialSubmitted}
          onClick={onSubmitSummitTrial}
          onMouseEnter={onButtonHover}
          className={`min-h-[42px] px-5 py-2 border text-xs font-bold uppercase tracking-wider transition-colors ${
            trial.trialSubmitted
              ? 'border-emerald-600/80 bg-emerald-950/50 text-emerald-200 cursor-default'
              : isInRange && checklist.readyForSubmission
                ? 'bg-[#D95B16] hover:bg-[#EA6A22] border-[#F59E0B] text-stone-950 cursor-pointer'
                : 'bg-[#151210] border-stone-800 text-stone-500 cursor-not-allowed'
          } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
        >
          {trial.trialSubmitted
            ? "The Summit Master's Trial Completed"
            : "Submit The Summit Master's Trial"}
        </button>
      </div>
    </div>
  );
}
