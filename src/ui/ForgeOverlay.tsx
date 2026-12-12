import { TubeId } from '../barometric/BarometricConfiguration';
import { BarometricSimulationSnapshot } from '../barometric/BarometricSimulation';
import { ElevationCalculationSnapshot } from '../elevation/ElevationState';
import { HighAltitudeExperimentSnapshot } from '../elevation/HighAltitudeExperimentController';
import { GameState } from '../engine/types';
import { HeatSystemSnapshot } from '../heat/HeatSystem';
import {
  HypsometerProbeSource,
  ReferenceStandardId,
} from '../hypsometer/HypsometerConfiguration';
import { HypsometerSnapshot } from '../hypsometer/HypsometerState';
import { getStationInteractionMeta } from '../interaction/InteractionManager';
import { InteractionState } from '../interaction/InteractionTypes';
import {
  getLevelById,
  getStationById,
  getWorkstationsForLevel,
} from '../levels/levelRegistry';
import { formatDirectionLabel } from '../mechanics/Gear';
import { MechanicalSimulationSnapshot } from '../mechanics/MechanicalSimulation';
import { LEVEL_1_ID, LEVEL_2_ID } from '../progression/LevelProgressionManager';
import {
  LevelCompletionSnapshot,
  UnlockedAchievementEvent,
} from '../progression/LevelResult';
import { AchievementNotification } from './AchievementNotification';
import { AdvancedGearControlPanel } from './AdvancedGearControlPanel';
import { BarometricTubeControlPanel } from './BarometricTubeControlPanel';
import { BellowsControlPanel } from './BellowsControlPanel';
import { ElevationCalculationPanel } from './ElevationCalculationPanel';
import { EnvironmentStatusHUD } from './EnvironmentStatusHUD';
import { FurnaceControlPanel } from './FurnaceControlPanel';
import { GearControlPanel } from './GearControlPanel';
import { HypsometerControlPanel } from './HypsometerControlPanel';
import { Level2CompletionScreen } from './Level2CompletionScreen';
import { LevelCompletionScreen } from './LevelCompletionScreen';
import { MechanicalStatusHUD } from './MechanicalStatusHUD';
import { MountainWeatherPanel } from './MountainWeatherPanel';
import { WindShieldControlPanel } from './WindShieldControlPanel';

interface ForgeOverlayProps {
  gameState: GameState;
  activeLevelId: string;
  showLevelIntro: boolean;
  hoveredStationId: string | null;
  selectedStationId: string | null;
  selectedStationState: InteractionState | null;
  nearbyStationId: string | null;
  nearbyStationIds: string[];
  nearbyDistance: number | null;
  interactionMessage: string | null;
  heat: HeatSystemSnapshot;
  mechanics: MechanicalSimulationSnapshot;
  barometric: BarometricSimulationSnapshot;
  hypsometer: HypsometerSnapshot;
  elevation: ElevationCalculationSnapshot;
  levelCompletion: LevelCompletionSnapshot;
  highAltitudeExperiment: HighAltitudeExperimentSnapshot;
  completionScreenOpen: boolean;
  activeAchievementToast: UnlockedAchievementEvent | null;
  furnacePanelOpen: boolean;
  bellowsPanelOpen: boolean;
  gearPanelOpen: boolean;
  barometricPanelOpen: boolean;
  hypsometerPanelOpen: boolean;
  elevationPanelOpen: boolean;
  weatherStationPanelOpen: boolean;
  windShieldPanelOpen: boolean;
  reducedMotion: boolean;
  debugEnabled: boolean;
  muted: boolean;
  onSelectStation: (stationId: string | null) => void;
  onCycleNearby: () => void;
  onCloseFurnacePanel: () => void;
  onCloseBellowsPanel: () => void;
  onCloseGearPanel: () => void;
  onCloseBarometricPanel: () => void;
  onCloseHypsometerPanel: () => void;
  onCloseElevationPanel: () => void;
  onCloseWeatherStationPanel: () => void;
  onCloseWindShieldPanel: () => void;
  onSetWindShieldPosition: (nextPct: number) => void;
  onImportElevationMeasurements: () => void;
  onCalculateElevationMean: () => void;
  onCalculateElevationPressure: () => void;
  onCalculateElevationEstimate: () => void;
  onReviewElevationUncertainty: () => void;
  onCalculateNextElevationStage: () => void;
  onSubmitElevationResults: (experimentName?: string) => void;
  onResetElevationCalculation: () => void;
  onRequestElevationHint: () => void;
  onReviewTrialJournal: () => void;
  onVerifyTrialReadiness: () => void;
  onReviewTrialEfficiency: () => void;
  onSubmitForgeMastersTrial: () => void;
  onReviewComparativeAnalysis: () => void;
  onReviewSummitTrialRequirements: () => void;
  onVerifySummitMechanicalMastery: () => void;
  onVerifySummitEnvironmentalMastery: () => void;
  onVerifySummitScientificPrecision: () => void;
  onVerifySummitElevationResults: () => void;
  onReviewSummitEfficiency: () => void;
  onPrepareFinalScientificReport: () => void;
  onSubmitSummitMastersTrial: () => void;
  onOpenFinalGameResults: () => void;
  onOpenFinalScientificReport: () => void;
  onWatchEnding: () => void;
  onOpenCompletionScreen: () => void;
  onCloseCompletionScreen: () => void;
  onReplayLevel1: () => void;
  onReplayLevel2: () => void;
  onContinueToLevelSelectFromCompletion: () => void;
  onViewJournalFromCompletion: () => void;
  onStarRevealSfx: (starIndex: number) => void;
  onDismissAchievementToast: () => void;
  onStabilizeHypsometer: () => void;
  onSelectHypsometerSource: (source: HypsometerProbeSource) => void;
  onAdjustHypsometerOffset: (offsetC: number) => void;
  onAdjustHypsometerScale: (scaleFactor: number) => void;
  onVerifyHypsometerReference: (id: ReferenceStandardId) => void;
  onConfirmHypsometerCalibration: () => void;
  onRecordHypsometerMeasurement: () => void;
  onCompleteHypsometerAnalysis: () => void;
  onResetHypsometerCalibration: () => void;
  onRequestHypsometerHint: () => void;
  onSelectBarometricTube: (tubeId: TubeId) => void;
  onSetBarometricValve: (tubeId: TubeId, nextPct: number) => void;
  onRefillBarometricTube: (tubeId: TubeId) => void;
  onRecordBarometricMeasurement: (tubeId: TubeId) => void;
  onPlaceGear: (slotId: string, gearId: string) => void;
  onRemoveGear: (slotId: string) => void;
  onResetGearPuzzle: () => void;
  onStartMechanicalDrive: () => void;
  onStopMechanicalDrive: () => void;
  onEngageGearTransmission: () => void;
  onDisengageGearTransmission: () => void;
  onTestGearTransmission: () => void;
  onRequestGearHint: () => void;
  onInspectGearCondition: () => void;
  onApplyGearLubricant: () => void;
  onClearGearJam: () => void;
  onPumpBellows: () => void;
  onSetDraftOpening: (nextPct: number) => void;
  onLoadCharcoal: () => void;
  onIgniteFurnace: () => void;
  onExtinguishFurnace: () => void;
  onDismissLevelIntro: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestartLevel: () => void;
  onOpenSettings: () => void;
  onReturnToLevelSelect: () => void;
  onReturnToMenu: () => void;
  onButtonHover: () => void;
}

export function ForgeOverlay({
  gameState,
  activeLevelId,
  showLevelIntro,
  hoveredStationId,
  selectedStationId,
  selectedStationState,
  nearbyStationId,
  nearbyStationIds,
  nearbyDistance,
  interactionMessage,
  heat,
  mechanics,
  barometric,
  hypsometer,
  elevation,
  levelCompletion,
  highAltitudeExperiment,
  completionScreenOpen,
  activeAchievementToast,
  furnacePanelOpen,
  bellowsPanelOpen,
  gearPanelOpen,
  barometricPanelOpen,
  hypsometerPanelOpen,
  elevationPanelOpen,
  weatherStationPanelOpen,
  windShieldPanelOpen,
  reducedMotion,
  debugEnabled,
  muted,
  onSelectStation,
  onCycleNearby,
  onCloseFurnacePanel,
  onCloseBellowsPanel,
  onCloseGearPanel,
  onCloseBarometricPanel,
  onCloseHypsometerPanel,
  onCloseElevationPanel,
  onCloseWeatherStationPanel,
  onCloseWindShieldPanel,
  onSetWindShieldPosition,
  onImportElevationMeasurements,
  onCalculateElevationMean,
  onCalculateElevationPressure,
  onCalculateElevationEstimate,
  onReviewElevationUncertainty,
  onCalculateNextElevationStage,
  onSubmitElevationResults,
  onResetElevationCalculation,
  onRequestElevationHint,
  onReviewTrialJournal,
  onVerifyTrialReadiness,
  onReviewTrialEfficiency,
  onSubmitForgeMastersTrial,
  onReviewComparativeAnalysis,
  onReviewSummitTrialRequirements,
  onVerifySummitMechanicalMastery,
  onVerifySummitEnvironmentalMastery,
  onVerifySummitScientificPrecision,
  onVerifySummitElevationResults,
  onReviewSummitEfficiency,
  onPrepareFinalScientificReport,
  onSubmitSummitMastersTrial,
  onOpenFinalGameResults,
  onOpenFinalScientificReport,
  onWatchEnding,
  onOpenCompletionScreen,
  onCloseCompletionScreen,
  onReplayLevel1,
  onReplayLevel2,
  onContinueToLevelSelectFromCompletion,
  onViewJournalFromCompletion,
  onStarRevealSfx,
  onDismissAchievementToast,
  onStabilizeHypsometer,
  onSelectHypsometerSource,
  onAdjustHypsometerOffset,
  onAdjustHypsometerScale,
  onVerifyHypsometerReference,
  onConfirmHypsometerCalibration,
  onRecordHypsometerMeasurement,
  onCompleteHypsometerAnalysis,
  onResetHypsometerCalibration,
  onRequestHypsometerHint,
  onSelectBarometricTube,
  onSetBarometricValve,
  onRefillBarometricTube,
  onRecordBarometricMeasurement,
  onPlaceGear,
  onRemoveGear,
  onResetGearPuzzle,
  onStartMechanicalDrive,
  onStopMechanicalDrive,
  onEngageGearTransmission,
  onDisengageGearTransmission,
  onTestGearTransmission,
  onRequestGearHint,
  onInspectGearCondition,
  onApplyGearLubricant,
  onClearGearJam,
  onPumpBellows,
  onSetDraftOpening,
  onLoadCharcoal,
  onIgniteFurnace,
  onExtinguishFurnace,
  onDismissLevelIntro,
  onToggleMute,
  onPause,
  onResume,
  onRestartLevel,
  onOpenSettings,
  onReturnToLevelSelect,
  onReturnToMenu,
  onButtonHover,
}: ForgeOverlayProps) {
  const isPaused = gameState === 'PAUSED';
  const level = getLevelById(activeLevelId);
  const isLevel2 = level.id === LEVEL_2_ID;
  const levelStations = getWorkstationsForLevel(level.id);
  const selectedStation = getStationById(selectedStationId, level.id);
  const selectedMeta = getStationInteractionMeta(selectedStationId);
  const nearbyStation = getStationById(nearbyStationId, level.id);
  const nearbyMeta = getStationInteractionMeta(nearbyStationId);
  const hoveredStation = getStationById(hoveredStationId, level.id);

  const isSelectedInRange = Boolean(selectedStationId && nearbyStationIds.includes(selectedStationId));
  const isHearthInRange = nearbyStationIds.includes('cinder-hearth');
  const isBellowsInRange = nearbyStationIds.includes('bellows-assembly');
  const isGearsInRange = nearbyStationIds.includes('coupled-gear-mechanism');
  const isBarometricInRange = nearbyStationIds.includes('barometric-tubes');
  const isHypsometerInRange = nearbyStationIds.includes('hypsometer-instrument');
  const isWorkbenchInRange = nearbyStationIds.includes('blacksmith-workbench');
  const isWeatherStationInRange = nearbyStationIds.includes('mountain-weather-station');
  const isWindShieldInRange = nearbyStationIds.includes('wind-shield-control');
  const hideLevelTarget =
    (level.id === LEVEL_1_ID || level.id === LEVEL_2_ID) && !elevation.puzzleSolved;
  const selectedBarometricTube =
    barometric.tubes.find((t) => t.id === barometric.selectedTubeId) ?? barometric.tubes[0];

  const heatPercent = Math.max(
    0,
    Math.min(
      100,
      ((heat.temperatureC - heat.ambientTemperatureC) /
        Math.max(1, heat.maxTemperatureC - heat.ambientTemperatureC)) *
        100,
    ),
  );
  const targetPercent = Math.max(
    0,
    Math.min(
      100,
      ((heat.targetTemperatureC - heat.ambientTemperatureC) /
        Math.max(1, heat.maxTemperatureC - heat.ambientTemperatureC)) *
        100,
    ),
  );
  const fuelPercent = Math.max(
    0,
    Math.min(100, (heat.furnaceFuel / Math.max(1, heat.furnaceFuelCapacity)) * 100),
  );
  const holdPercent = Math.max(
    0,
    Math.min(100, (heat.targetHoldSeconds / Math.max(1, heat.targetHoldDurationSeconds)) * 100),
  );
  const optimalAirHoldPercent = Math.max(
    0,
    Math.min(
      100,
      (heat.optimalAirflowHoldSeconds / Math.max(1, heat.optimalAirflowHoldDurationSeconds)) * 100,
    ),
  );
  const equilibriumHoldPercent = Math.max(
    0,
    Math.min(
      100,
      (heat.equilibriumHoldSeconds / Math.max(1, heat.equilibriumHoldDurationSeconds)) * 100,
    ),
  );
  const autoAirHoldPercent = Math.max(
    0,
    Math.min(
      100,
      (heat.automatedAirflowHoldSeconds /
        Math.max(1, heat.automatedAirflowHoldDurationSeconds)) *
        100,
    ),
  );
  const autoEquilibriumHoldPercent = Math.max(
    0,
    Math.min(
      100,
      (heat.automatedEquilibriumHoldSeconds /
        Math.max(1, heat.automatedEquilibriumHoldDurationSeconds)) *
        100,
    ),
  );
  const stableBoilingHoldPercent = Math.max(
    0,
    Math.min(
      100,
      (barometric.stableBoilingHoldSeconds /
        Math.max(1, barometric.stableBoilingHoldDurationSeconds)) *
        100,
    ),
  );
  const hypsometerStabilityPercent = Math.max(
    0,
    Math.min(
      100,
      (hypsometer.stabilityHoldSeconds / Math.max(1, hypsometer.requiredStabilitySeconds)) * 100,
    ),
  );
  const frozenHearthHoldPercent = Math.max(
    0,
    Math.min(
      100,
      (heat.frozenHearthHoldSeconds / Math.max(1, heat.frozenHearthHoldDurationSeconds)) * 100,
    ),
  );
  const frozenTransHoldPercent = Math.max(
    0,
    Math.min(
      100,
      (mechanics.puzzleRequirements.holdSeconds /
        Math.max(1, mechanics.puzzleRequirements.holdDurationSeconds)) *
        100,
    ),
  );
  const mountainWindHoldPercent = Math.max(
    0,
    Math.min(
      100,
      (mechanics.mountainStability.holdSeconds /
        Math.max(1, mechanics.mountainStability.holdDurationSeconds)) *
        100,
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

  const airflowToneClass =
    heat.airflowBand === 'excessive'
      ? 'text-red-400'
      : heat.airflowBand === 'optimal'
        ? 'text-amber-300'
        : heat.airflowBand === 'insufficient'
          ? 'text-orange-400'
          : 'text-stone-200';

  const statusToneClass =
    heat.operatingState === 'overheating'
      ? 'text-red-400'
      : heat.operatingState === 'stable'
        ? 'text-amber-300'
        : heat.operatingState === 'heating' || heat.operatingState === 'igniting'
          ? 'text-[#F59E0B]'
          : heat.operatingState === 'fuel_depleted'
            ? 'text-orange-400'
            : 'text-stone-300';

  const formatSelectedStatus = (): string => {
    if (!selectedStation) return '';
    if (selectedMeta?.availability === 'operational') {
      return isSelectedInRange ? 'Operational · In Range' : 'Operational · Remote Inspection';
    }
    if (selectedStationState === 'locked' || (selectedMeta?.availability === 'locked' && isSelectedInRange)) {
      return 'Locked · In Range';
    }
    if (selectedMeta?.availability === 'locked') {
      return isSelectedInRange ? 'Locked · In Range' : 'Locked · Remote Inspection';
    }
    return isSelectedInRange ? 'Selected · In Range' : 'Selected · Remote Inspection';
  };

  const formatNearbyStatus = (): string => {
    if (!nearbyStation) return '';
    const distLabel = nearbyDistance !== null ? `${nearbyDistance} px` : 'In Range';
    if (nearbyMeta?.availability === 'operational') {
      return `Operational (${distLabel})`;
    }
    return nearbyMeta?.availability === 'locked'
      ? `Nearby · Locked (${distLabel})`
      : `Nearby · ${distLabel}`;
  };

  const renderStationLiveSummary = (stationId: string, inRange: boolean): string | null => {
    if (stationId === 'charcoal-storage') {
      return `Storage: ${heat.storageCharcoal}/${heat.storageCharcoalCapacity} · Carrying: ${heat.playerCharcoal}/${heat.playerCharcoalCapacity}${inRange ? ' · Press E to Collect +5' : ' · Approach bunker to collect'}`;
    }
    if (stationId === 'cinder-hearth') {
      return `Hearth: ${Math.round(heat.temperatureC)}°C (${heat.operatingStateLabel}) · Hopper: ${heat.furnaceFuel.toFixed(1)}/${heat.furnaceFuelCapacity}${inRange ? ' · Press E for Furnace Controls' : ' · Approach hearth to operate'}`;
    }
    if (stationId === 'bellows-assembly') {
      return `Airflow: ${Math.round(heat.effectiveAirflowPct)}% (${heat.airflowBandLabel}) · Draft: ${heat.draftOpeningPct}% · Drive: ${heat.bellowsAutomated ? 'Gear-Automated' : 'Manual'}${inRange ? ' · Press E for Bellows Controls' : ' · Jump onto Charcoal Storage to operate'}`;
    }
    if (stationId === 'coupled-gear-mechanism') {
      const ratioText =
        mechanics.compoundGearRatio > 0 ? `${mechanics.compoundGearRatio.toFixed(2)}:1` : 'Disconnected';
      return `Gears: ${mechanics.statusLabel} · Out: ${mechanics.outputRpmMagnitude.toFixed(1)} RPM ${formatDirectionLabel(mechanics.outputDirection)} (${ratioText}, ${mechanics.outputTorqueUnits.toFixed(1)} torque u)${inRange ? ' · Press E to Configure Gears' : ' · Approach gear wall to configure'}`;
    }
    if (stationId === 'barometric-tubes') {
      const pressureSummary =
        isLevel2 && !elevation.puzzleSolved
          ? 'Atm Unsurveyed'
          : `Atm ${barometric.atmosphericPressureKpa.toFixed(1)} kPa (Tbp ${barometric.theoreticalBoilingPointC.toFixed(1)}°C)`;
      return `Tubes: ${barometric.boilingTubeCount}/3 Boiling · Tube ${selectedBarometricTube.shortLabel}: ${selectedBarometricTube.temperatureC.toFixed(1)}°C (${Math.round(selectedBarometricTube.waterMl)} mL) · ${pressureSummary} · Reservoir ${Math.round(barometric.reservoirMl)} mL${inRange ? ' · Press E for Barometric Controls' : ' · Approach workbench tubes to operate'}`;
    }
    if (stationId === 'hypsometer-instrument') {
      return `Hypsometer: ${hypsometer.operatingStateLabel} · Cal: ${hypsometer.calibrationStatusLabel} · Source: ${hypsometer.activeSourceLabel} · Corrected: ${hypsometer.correctedReadingC.toFixed(1)}°C (Raw ${hypsometer.rawReadingC.toFixed(1)}°C) · Recorded: ${hypsometer.recordedCount}/3${inRange ? ' · Press E to Calibrate Hypsometer' : ' · Approach workbench hypsometer to calibrate'}`;
    }
    if (stationId === 'blacksmith-workbench') {
      const elevText =
        elevation.estimatedElevationM !== null
          ? `Est ${Math.round(elevation.estimatedElevationM)} m`
          : 'Unsurveyed';
      const accText = elevation.accuracyAssessment
        ? ` · ${elevation.accuracyAssessment.label}`
        : '';
      return `Workbench: ${elevation.stageLabel} · ${elevText}${accText} · Journal ${elevation.journalCount} entries${inRange ? ' · Press E for Elevation Station' : ' · Approach workbench to calculate elevation'}`;
    }
    if (stationId === 'mountain-weather-station') {
      const env = heat.environment;
      return `Ambient: ${Math.round(env.ambientTemperatureC)}°C · Wind ${Math.round(env.windIntensityPct)}% (${env.windSpeedMps.toFixed(1)} m/s ${env.windDirection}) · Heat Loss ${env.environmentalHeatLossMultiplier.toFixed(2)}×${env.gustActive ? ' · GUST ACTIVE' : ''}${inRange ? ' · Press E for Weather Telemetry' : ' · Walk to ridge station to inspect'}`;
    }
    if (stationId === 'wind-shield-control') {
      const env = heat.environment;
      return `Wind Shield: ${Math.round(env.windShieldPositionPct)}% Closed · Crosswind Exposure ${Math.round(env.effectiveWindExposurePct)}% · Heat Loss ${env.environmentalHeatLossMultiplier.toFixed(2)}×${inRange ? ' · Press E to Adjust Wind Shield' : ' · Approach hearth baffle to adjust'}`;
    }
    return null;
  };

  const cycleStation = (direction: 1 | -1): void => {
    const currentIndex = selectedStationId
      ? levelStations.findIndex((s) => s.id === selectedStationId)
      : -1;
    const nextIndex =
      currentIndex === -1
        ? direction === 1
          ? 0
          : levelStations.length - 1
        : (currentIndex + direction + levelStations.length) % levelStations.length;
    onSelectStation(levelStations[nextIndex].id);
  };

  return (
    <div className="absolute inset-0 pointer-events-none select-none flex flex-col justify-between p-2.5 sm:p-4">
      {/* Top Resource Management HUD & Utility Actions */}
      <div className="space-y-1.5">
        <header className="flex flex-wrap items-start justify-between gap-2">
          <div className="bg-[#120F0D]/90 border border-[#8C6239]/65 px-3 py-1.5 text-xs text-stone-200 flex flex-wrap items-center gap-x-3 gap-y-1.5 max-w-full">
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-amber-300 tracking-wider">
                {level.shortTitle}
              </span>
              {debugEnabled && (
                <>
                  <span aria-hidden="true" className="text-stone-600">·</span>
                  <span className="font-mono-tabular text-[#D48349] font-semibold">F3 Debug</span>
                </>
              )}
            </div>

            <span aria-hidden="true" className="text-stone-700 hidden sm:inline">|</span>

            {/* Furnace Temp + Heat Meter */}
            <div className="flex items-center gap-2" aria-label="Furnace Temperature">
              <span className="text-stone-400">Hearth</span>
              <span
                className={`font-mono-tabular font-bold ${
                  heat.operatingState === 'overheating'
                    ? 'text-red-400'
                    : heat.temperatureC >= heat.targetTemperatureC
                      ? 'text-amber-300'
                      : 'text-stone-100'
                }`}
              >
                {Math.round(heat.temperatureC)}°C
              </span>
              <div className="relative w-20 h-2 bg-stone-900 border border-stone-700 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    heat.operatingState === 'overheating'
                      ? 'bg-red-500'
                      : heat.temperatureC >= 800
                        ? 'bg-amber-400'
                        : 'bg-[#D95B16]'
                  }`}
                  style={{ width: `${heatPercent}%` }}
                />
                <span
                  aria-hidden="true"
                  className="absolute top-0 bottom-0 w-0.5 bg-amber-100/85"
                  style={{ left: `${targetPercent}%` }}
                />
              </div>
              <span className={`font-medium ${statusToneClass}`}>
                {heat.operatingStateLabel}
              </span>
            </div>

            <span aria-hidden="true" className="text-stone-700 hidden sm:inline">|</span>

            {/* Furnace Fuel */}
            <div className="flex items-center gap-1.5" aria-label="Furnace Fuel">
              <span className="text-stone-400">Fuel</span>
              <div className="w-14 h-2 bg-stone-900 border border-stone-700 overflow-hidden">
                <div
                  className="h-full bg-[#D48349] transition-all duration-150"
                  style={{ width: `${fuelPercent}%` }}
                />
              </div>
              <span className="font-mono-tabular text-stone-100">
                {heat.furnaceFuel.toFixed(1)}/{heat.furnaceFuelCapacity}
              </span>
            </div>

            <span aria-hidden="true" className="text-stone-700 hidden sm:inline">|</span>

            {/* Player Inventory & Storage Supply */}
            <div className="flex items-center gap-2 font-mono-tabular">
              <span className="text-stone-300">
                Carry <strong className="text-amber-200">{heat.playerCharcoal}</strong>/{heat.playerCharcoalCapacity}
              </span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className="text-stone-300">
                Storage <strong className="text-stone-100">{heat.storageCharcoal}</strong>/{heat.storageCharcoalCapacity}
              </span>
            </div>

            <span aria-hidden="true" className="text-stone-700 hidden lg:inline">|</span>

            {/* Airflow, Combustion Efficiency & Fuel Burn Rate */}
            <div
              className="flex items-center gap-2 font-mono-tabular"
              title="Effective Furnace Airflow = Bellows Output × Draft Vent %. Hold 60–80% Optimal airflow for peak combustion efficiency per charcoal."
            >
              <span className="text-stone-400">Air</span>
              <strong className={airflowToneClass}>
                {Math.round(heat.effectiveAirflowPct)}%
              </strong>
              <span className={`font-sans text-[11px] font-medium ${airflowToneClass}`}>
                {heat.airflowBandLabel}
              </span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span
                className="text-stone-200"
                title="Combustion Efficiency multiplier applied to hearth heat generation."
              >
                {heat.combustionEfficiency.toFixed(2)}×
              </span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span
                className="text-stone-300"
                title="Current furnace charcoal burn rate (units per second)."
              >
                {heat.fuelConsumptionRatePerSec.toFixed(2)} u/s
              </span>
            </div>

            <span aria-hidden="true" className="text-stone-700 hidden xl:inline">|</span>

            {/* Mechanical Drive & Bellows Automation Status */}
            <div
              className="flex items-center gap-1.5 font-mono-tabular"
              title="Coupled Gear Mechanism drive status, output RPM, and Bellows Automation mode."
            >
              <span className="text-stone-400">Gears</span>
              <strong
                className={
                  mechanics.bellowsAutomation.gearCoupled
                    ? 'text-amber-300'
                    : mechanics.operatingStatus === 'jammed' ||
                        mechanics.operatingStatus === 'overload' ||
                        mechanics.operatingStatus === 'fault'
                      ? 'text-red-400'
                      : 'text-stone-200'
                }
              >
                {mechanics.driveRunning
                  ? `${mechanics.outputRpmMagnitude.toFixed(0)} RPM ${formatDirectionLabel(mechanics.outputDirection)}`
                  : 'Off'}
              </strong>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className={heat.bellowsAutomated ? 'text-amber-200' : 'text-stone-400'}>
                {heat.bellowsAutomated ? 'Auto Bellows' : 'Manual'}
              </span>
            </div>

            <span aria-hidden="true" className="text-stone-700 hidden xl:inline">|</span>

            {/* Barometric Tube Telemetry */}
            <div
              className="flex items-center gap-1.5 font-mono-tabular"
              title="Selected Barometric Tube temperature, Atmospheric Pressure, Water Reservoir, and Boiling Stability."
            >
              <span className="text-stone-400">Tube {selectedBarometricTube.shortLabel}</span>
              <strong
                className={
                  selectedBarometricTube.isEmpty
                    ? 'text-red-400'
                    : selectedBarometricTube.isBoiling
                      ? 'text-amber-300'
                      : 'text-sky-300'
                }
              >
                {selectedBarometricTube.temperatureC.toFixed(1)}°C
              </strong>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className="text-stone-300">
                {isLevel2 && !elevation.puzzleSolved
                  ? 'Atm Unsurveyed'
                  : `${barometric.atmosphericPressureKpa.toFixed(1)} kPa`}
              </span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className="text-sky-300">
                {Math.round(barometric.reservoirMl)} mL
              </span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className={barometric.allTubesBoiling ? 'text-amber-300' : 'text-stone-300'}>
                Boil {barometric.boilingTubeCount}/3
              </span>
            </div>

            <span aria-hidden="true" className="text-stone-700 hidden xl:inline">|</span>

            {/* Hypsometer Calibration Telemetry */}
            <div
              className="flex items-center gap-1.5 font-mono-tabular"
              title="Hypsometer Calibration Status, Corrected Reading, and Scientific Tube Recordings."
            >
              <span className="text-stone-400">Hypso</span>
              <strong
                className={
                  hypsometer.analysisCompleted
                    ? 'text-emerald-300'
                    : hypsometer.calibrationConfirmed
                      ? 'text-amber-300'
                      : hypsometer.calibrationStatus === 'invalidated'
                        ? 'text-red-400'
                        : 'text-stone-200'
                }
              >
                {hypsometer.correctedReadingC.toFixed(1)}°C
              </strong>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className={hypsometer.calibrationConfirmed ? 'text-amber-200' : 'text-stone-400'}>
                {hypsometer.calibrationConfirmed ? 'Cal OK' : hypsometer.calibrationStatusLabel}
              </span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className={hypsometer.allThreeTubesRecorded ? 'text-emerald-300' : 'text-stone-300'}>
                {hypsometer.recordedCount}/3
              </span>
            </div>

            <span aria-hidden="true" className="text-stone-700 hidden xl:inline">|</span>

            {/* Elevation Calculation Telemetry */}
            <div
              className="flex items-center gap-1.5 font-mono-tabular"
              title="Blacksmith Workbench Elevation Calculation Stage, Estimate, and Accuracy."
            >
              <span className="text-stone-400">Elev</span>
              <strong
                className={
                  elevation.puzzleSolved
                    ? 'text-emerald-300'
                    : elevation.estimatedElevationM !== null
                      ? 'text-amber-300'
                      : 'text-stone-300'
                }
              >
                {elevation.estimatedElevationM !== null
                  ? `${Math.round(elevation.estimatedElevationM)} m`
                  : 'Unsurveyed'}
              </strong>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span
                className={
                  elevation.accuracyAssessment
                    ? elevation.accuracyAssessment.passed
                      ? 'text-emerald-300'
                      : 'text-red-300'
                    : 'text-stone-400'
                }
              >
                {elevation.accuracyAssessment
                  ? elevation.accuracyAssessment.label
                  : `Stage ${elevation.stageIndex}/6`}
              </span>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {((!isLevel2 && levelCompletion.result) || (isLevel2 && levelCompletion.level2Result)) && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenCompletionScreen();
                }}
                onMouseEnter={onButtonHover}
                className="min-h-[36px] px-2.5 py-1 bg-[#281C11]/95 hover:bg-[#3A2717] border border-[#E3A857] text-amber-200 text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                {isLevel2 && levelCompletion.level2Result
                  ? `Summit Report (${levelCompletion.level2Result.stars}★)`
                  : `Trial Report (${levelCompletion.result?.stars ?? 1}★)`}
              </button>
            )}
            {levelCompletion.gameCompletion.gameCompleted && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenFinalGameResults();
                }}
                onMouseEnter={onButtonHover}
                className="min-h-[36px] px-2.5 py-1 bg-[#18222C]/95 hover:bg-[#233240] border border-sky-500/80 text-sky-200 text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Final Results
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              onMouseEnter={onButtonHover}
              className="min-h-[36px] px-2.5 py-1 bg-[#14110F]/92 hover:bg-[#231D19] border border-stone-700/90 hover:border-[#B86B35]/70 text-stone-200 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              {muted ? 'Audio: Muted' : 'Audio: On'}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSettings();
              }}
              onMouseEnter={onButtonHover}
              className="min-h-[36px] px-2.5 py-1 bg-[#14110F]/92 hover:bg-[#231D19] border border-stone-700/90 hover:border-[#B86B35]/70 text-stone-200 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onReturnToMenu();
              }}
              onMouseEnter={onButtonHover}
              className="min-h-[36px] px-2.5 py-1 bg-[#14110F]/92 hover:bg-[#231D19] border border-stone-700/90 hover:border-[#B86B35]/70 text-stone-300 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Main Menu
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              onMouseEnter={onButtonHover}
              className="min-h-[36px] px-3 py-1 bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px text-stone-950 text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Pause
            </button>
          </div>
        </header>

        {/* Compact Active Objective & Warning Strip */}
        <div className="flex flex-col items-start gap-1 max-w-2xl">
          <div className="bg-[#110E0C]/86 border border-[#8C6239]/50 px-3 py-1.5 text-xs flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-mono-tabular font-semibold text-[#D48349]">
              {heat.tutorialCompleted
                ? isLevel2
                  ? levelCompletion.level2Result
                    ? 'Ember Hypsometer Complete'
                    : "The Summit Master's Trial Ready"
                  : levelCompletion.result
                    ? 'Level 1 Complete'
                    : 'Forge Calibration Complete'
                : `Objective ${heat.objectiveIndex + 1}/${heat.totalObjectives}`}
            </span>
            <span aria-hidden="true" className="text-stone-600">·</span>
            <span className="text-stone-100 font-medium">{heat.currentObjectiveTitle}</span>
            {!isLevel2 && !heat.tutorialCompleted && heat.objectiveIndex === 6 && (
              <>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="font-mono-tabular text-amber-300 font-semibold">
                  Hold {heat.targetHoldSeconds.toFixed(1)}/{heat.targetHoldDurationSeconds.toFixed(1)}s
                </span>
                <span className="inline-block w-16 h-1.5 bg-stone-900 border border-stone-700 overflow-hidden align-middle">
                  <span
                    className="block h-full bg-amber-400 transition-all duration-150"
                    style={{ width: `${holdPercent}%` }}
                  />
                </span>
              </>
            )}
            {!isLevel2 && !heat.tutorialCompleted && heat.objectiveIndex === 11 && (
              <>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="font-mono-tabular text-amber-300 font-semibold">
                  Optimal {heat.optimalAirflowHoldSeconds.toFixed(1)}/{heat.optimalAirflowHoldDurationSeconds.toFixed(1)}s
                </span>
                <span className="inline-block w-16 h-1.5 bg-stone-900 border border-stone-700 overflow-hidden align-middle">
                  <span
                    className="block h-full bg-amber-400 transition-all duration-100"
                    style={{ width: `${optimalAirHoldPercent}%` }}
                  />
                </span>
              </>
            )}
            {!isLevel2 && !heat.tutorialCompleted && heat.objectiveIndex === 12 && (
              <>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="font-mono-tabular text-amber-300 font-semibold">
                  Equilibrium {heat.equilibriumHoldSeconds.toFixed(1)}/{heat.equilibriumHoldDurationSeconds.toFixed(1)}s
                </span>
                <span className="inline-block w-16 h-1.5 bg-stone-900 border border-stone-700 overflow-hidden align-middle">
                  <span
                    className="block h-full bg-amber-400 transition-all duration-100"
                    style={{ width: `${equilibriumHoldPercent}%` }}
                  />
                </span>
              </>
            )}
            {!isLevel2 && !heat.tutorialCompleted && heat.objectiveIndex === 19 && (
              <>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="font-mono-tabular text-amber-300 font-semibold">
                  Auto Air {heat.automatedAirflowHoldSeconds.toFixed(1)}/{heat.automatedAirflowHoldDurationSeconds.toFixed(1)}s
                </span>
                <span className="inline-block w-16 h-1.5 bg-stone-900 border border-stone-700 overflow-hidden align-middle">
                  <span
                    className="block h-full bg-amber-400 transition-all duration-100"
                    style={{ width: `${autoAirHoldPercent}%` }}
                  />
                </span>
              </>
            )}
            {!isLevel2 && !heat.tutorialCompleted && heat.objectiveIndex === 20 && (
              <>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="font-mono-tabular text-amber-300 font-semibold">
                  Auto Hearth {heat.automatedEquilibriumHoldSeconds.toFixed(1)}/{heat.automatedEquilibriumHoldDurationSeconds.toFixed(1)}s
                </span>
                <span className="inline-block w-16 h-1.5 bg-stone-900 border border-stone-700 overflow-hidden align-middle">
                  <span
                    className="block h-full bg-amber-400 transition-all duration-100"
                    style={{ width: `${autoEquilibriumHoldPercent}%` }}
                  />
                </span>
              </>
            )}
            {!isLevel2 && !heat.tutorialCompleted && heat.objectiveIndex === 25 && (
              <>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="font-mono-tabular text-amber-300 font-semibold">
                  Boiling {barometric.stableBoilingHoldSeconds.toFixed(1)}/{barometric.stableBoilingHoldDurationSeconds.toFixed(1)}s
                </span>
                <span className="inline-block w-16 h-1.5 bg-stone-900 border border-stone-700 overflow-hidden align-middle">
                  <span
                    className="block h-full bg-amber-400 transition-all duration-100"
                    style={{ width: `${stableBoilingHoldPercent}%` }}
                  />
                </span>
              </>
            )}
            {!isLevel2 &&
              !heat.tutorialCompleted &&
              (heat.objectiveIndex === 32 ||
                heat.objectiveIndex === 33 ||
                heat.objectiveIndex === 34) && (
                <>
                  <span aria-hidden="true" className="text-stone-600">·</span>
                  <span className="font-mono-tabular text-amber-300 font-semibold">
                    Probe Stability {hypsometer.stabilityHoldSeconds.toFixed(1)}/{hypsometer.requiredStabilitySeconds.toFixed(1)}s
                  </span>
                  <span className="inline-block w-16 h-1.5 bg-stone-900 border border-stone-700 overflow-hidden align-middle">
                    <span
                      className="block h-full bg-emerald-400 transition-all duration-100"
                      style={{ width: `${hypsometerStabilityPercent}%` }}
                    />
                  </span>
                </>
              )}
            {!heat.tutorialCompleted &&
              heat.currentObjectiveId === 'l2-maintain-stability-20s' && (
                <>
                  <span aria-hidden="true" className="text-stone-600">·</span>
                  <span className="font-mono-tabular text-sky-300 font-semibold">
                    Ridge Hold {heat.frozenHearthHoldSeconds.toFixed(1)}/{heat.frozenHearthHoldDurationSeconds.toFixed(1)}s
                  </span>
                  <span className="inline-block w-16 h-1.5 bg-stone-900 border border-stone-700 overflow-hidden align-middle">
                    <span
                      className="block h-full bg-sky-400 transition-all duration-100"
                      style={{ width: `${frozenHearthHoldPercent}%` }}
                    />
                  </span>
                </>
              )}
            {!heat.tutorialCompleted &&
              heat.currentObjectiveId === 'l2-operate-frozen-transmission-15s' && (
                <>
                  <span aria-hidden="true" className="text-stone-600">·</span>
                  <span className="font-mono-tabular text-amber-300 font-semibold">
                    Compound Run {mechanics.puzzleRequirements.holdSeconds.toFixed(1)}/{mechanics.puzzleRequirements.holdDurationSeconds.toFixed(0)}s
                  </span>
                  <span className="inline-block w-16 h-1.5 bg-stone-900 border border-stone-700 overflow-hidden align-middle">
                    <span
                      className="block h-full bg-amber-400 transition-all duration-100"
                      style={{ width: `${frozenTransHoldPercent}%` }}
                    />
                  </span>
                </>
              )}
            {!heat.tutorialCompleted &&
              heat.currentObjectiveId === 'l2-complete-mountain-wind-30s' && (
                <>
                  <span aria-hidden="true" className="text-stone-600">·</span>
                  <span className="font-mono-tabular text-sky-300 font-semibold">
                    Mountain Hold {mechanics.mountainStability.holdSeconds.toFixed(1)}/{mechanics.mountainStability.holdDurationSeconds.toFixed(0)}s
                  </span>
                  <span className="inline-block w-16 h-1.5 bg-stone-900 border border-stone-700 overflow-hidden align-middle">
                    <span
                      className="block h-full bg-sky-400 transition-all duration-100"
                      style={{ width: `${mountainWindHoldPercent}%` }}
                    />
                  </span>
                </>
              )}
            {!heat.tutorialCompleted &&
              heat.currentObjectiveId === 'l2-maintain-mountain-boiling-20s' && (
                <>
                  <span aria-hidden="true" className="text-stone-600">·</span>
                  <span className="font-mono-tabular text-amber-300 font-semibold">
                    Mountain Boil {barometric.stableBoilingHoldSeconds.toFixed(1)}/{barometric.stableBoilingHoldDurationSeconds.toFixed(0)}s
                  </span>
                  <span className="inline-block w-16 h-1.5 bg-stone-900 border border-stone-700 overflow-hidden align-middle">
                    <span
                      className="block h-full bg-amber-400 transition-all duration-100"
                      style={{ width: `${stableBoilingHoldPercent}%` }}
                    />
                  </span>
                </>
              )}
            {!heat.tutorialCompleted &&
              heat.currentObjectiveId === 'l2-stabilize-cold-hypsometer' && (
                <>
                  <span aria-hidden="true" className="text-stone-600">·</span>
                  <span className="font-mono-tabular text-sky-300 font-semibold">
                    Warmup {hypsometer.coldDrift.elapsedWarmupSeconds.toFixed(1)}/{hypsometer.coldDrift.requiredWarmupSeconds.toFixed(1)}s
                  </span>
                  <span className="inline-block w-16 h-1.5 bg-stone-900 border border-stone-700 overflow-hidden align-middle">
                    <span
                      className="block h-full bg-sky-400 transition-all duration-100"
                      style={{ width: `${coldWarmupPercent}%` }}
                    />
                  </span>
                </>
              )}
            {!heat.tutorialCompleted &&
              (heat.currentObjectiveId === 'l2-measure-mountain-tube-a' ||
                heat.currentObjectiveId === 'l2-measure-mountain-tube-b' ||
                heat.currentObjectiveId === 'l2-measure-mountain-tube-c') && (
                <>
                  <span aria-hidden="true" className="text-stone-600">·</span>
                  <span className="font-mono-tabular text-emerald-300 font-semibold">
                    Probe Stability {hypsometer.stabilityHoldSeconds.toFixed(1)}/{hypsometer.requiredStabilitySeconds.toFixed(1)}s
                  </span>
                  <span className="inline-block w-16 h-1.5 bg-stone-900 border border-stone-700 overflow-hidden align-middle">
                    <span
                      className="block h-full bg-emerald-400 transition-all duration-100"
                      style={{ width: `${hypsometerStabilityPercent}%` }}
                    />
                  </span>
                </>
              )}
            <span className="text-stone-400 hidden md:inline">— {heat.currentObjectiveHint}</span>
          </div>

          {isLevel2 && (
            <>
              <EnvironmentStatusHUD
                environment={heat.environment}
                essentialResourcesExhausted={heat.essentialResourcesExhausted}
                onRestartLevel={onRestartLevel}
                onButtonHover={onButtonHover}
              />
              <MechanicalStatusHUD mechanics={mechanics} heat={heat} />
            </>
          )}

          {heat.activeWarning && (
            <div
              role="status"
              className={`px-3 py-1 border text-xs flex items-center gap-2 ${
                heat.activeWarning.severity === 'critical'
                  ? 'bg-[#25110E]/94 border-red-500/75 text-red-200'
                  : heat.activeWarning.severity === 'success'
                    ? 'bg-[#171B10]/92 border-amber-400/75 text-amber-200'
                    : 'bg-[#1E1610]/92 border-[#D48349]/75 text-amber-100'
              }`}
            >
              <span className="font-mono-tabular uppercase font-bold tracking-wider">
                {heat.activeWarning.severity === 'critical'
                  ? 'Critical'
                  : heat.activeWarning.severity === 'success'
                    ? 'Calibrated'
                    : 'Warning'}
              </span>
              <span aria-hidden="true" className="text-stone-500">·</span>
              <span>{heat.activeWarning.message}</span>
            </div>
          )}
        </div>
      </div>

      {/* Furnace Control Panel (opened by pressing E near Cinder Hearth) */}
      {furnacePanelOpen && !isPaused && !showLevelIntro && (
        <FurnaceControlPanel
          heat={heat}
          isInRange={isHearthInRange}
          onLoadCharcoal={onLoadCharcoal}
          onIgniteFurnace={onIgniteFurnace}
          onExtinguishFurnace={onExtinguishFurnace}
          onClose={onCloseFurnacePanel}
          onButtonHover={onButtonHover}
        />
      )}

      {/* Bellows Control Panel (opened by pressing E near Bellows Assembly) */}
      {bellowsPanelOpen && !isPaused && !showLevelIntro && (
        <BellowsControlPanel
          heat={heat}
          isInRange={isBellowsInRange}
          reducedMotion={reducedMotion}
          onPumpBellows={onPumpBellows}
          onSetDraftOpening={onSetDraftOpening}
          onClose={onCloseBellowsPanel}
          onButtonHover={onButtonHover}
        />
      )}

      {/* Gear Control Panel (Level 1 Broken Transmission vs Level 2 Frozen Transmission) */}
      {gearPanelOpen && !isPaused && !showLevelIntro && (
        isLevel2 ? (
          <AdvancedGearControlPanel
            mechanics={mechanics}
            heat={heat}
            isInRange={isGearsInRange}
            reducedMotion={reducedMotion}
            onPlaceGear={onPlaceGear}
            onRemoveGear={onRemoveGear}
            onResetPuzzle={onResetGearPuzzle}
            onStartDrive={onStartMechanicalDrive}
            onStopDrive={onStopMechanicalDrive}
            onEngageTransmission={onEngageGearTransmission}
            onDisengageTransmission={onDisengageGearTransmission}
            onTestTransmission={onTestGearTransmission}
            onRequestHint={onRequestGearHint}
            onInspectCondition={onInspectGearCondition}
            onApplyLubricant={onApplyGearLubricant}
            onClearJam={onClearGearJam}
            onClose={onCloseGearPanel}
            onButtonHover={onButtonHover}
          />
        ) : (
          <GearControlPanel
            mechanics={mechanics}
            heat={heat}
            isInRange={isGearsInRange}
            reducedMotion={reducedMotion}
            onPlaceGear={onPlaceGear}
            onRemoveGear={onRemoveGear}
            onResetPuzzle={onResetGearPuzzle}
            onStartDrive={onStartMechanicalDrive}
            onStopDrive={onStopMechanicalDrive}
            onEngageTransmission={onEngageGearTransmission}
            onDisengageTransmission={onDisengageGearTransmission}
            onTestTransmission={onTestGearTransmission}
            onRequestHint={onRequestGearHint}
            onClose={onCloseGearPanel}
            onButtonHover={onButtonHover}
          />
        )
      )}

      {/* Barometric Tube Control Panel (opened by pressing E near Barometric Tubes) */}
      {barometricPanelOpen && !isPaused && !showLevelIntro && (
        <BarometricTubeControlPanel
          barometric={barometric}
          heat={heat}
          mountainExperiment={highAltitudeExperiment.boilingSummary}
          isInRange={isBarometricInRange}
          hideReferenceValues={isLevel2 && !elevation.puzzleSolved}
          reducedMotion={reducedMotion}
          onSelectTube={onSelectBarometricTube}
          onSetValve={onSetBarometricValve}
          onRefillTube={onRefillBarometricTube}
          onRecordMeasurement={onRecordBarometricMeasurement}
          onClose={onCloseBarometricPanel}
          onButtonHover={onButtonHover}
        />
      )}

      {/* Hypsometer Calibration Control Panel (opened by pressing E near Hypsometer Instrument) */}
      {hypsometerPanelOpen && !isPaused && !showLevelIntro && (
        <HypsometerControlPanel
          hypsometer={hypsometer}
          barometric={barometric}
          isInRange={isHypsometerInRange}
          reducedMotion={reducedMotion}
          onStabilizeHypsometer={onStabilizeHypsometer}
          onSelectSource={onSelectHypsometerSource}
          onAdjustOffset={onAdjustHypsometerOffset}
          onAdjustScale={onAdjustHypsometerScale}
          onVerifyReference={onVerifyHypsometerReference}
          onConfirmCalibration={onConfirmHypsometerCalibration}
          onRecordMeasurement={onRecordHypsometerMeasurement}
          onCompleteAnalysis={onCompleteHypsometerAnalysis}
          onResetCalibration={onResetHypsometerCalibration}
          onRequestHint={onRequestHypsometerHint}
          onClose={onCloseHypsometerPanel}
          onButtonHover={onButtonHover}
        />
      )}

      {/* Elevation Calculation Control Panel (opened by pressing E near Blacksmith Workbench) */}
      {elevationPanelOpen && !isPaused && !showLevelIntro && !completionScreenOpen && (
        <ElevationCalculationPanel
          elevation={elevation}
          hypsometer={hypsometer}
          levelCompletion={levelCompletion}
          highAltitudeExperiment={highAltitudeExperiment}
          isInRange={isWorkbenchInRange}
          reducedMotion={reducedMotion}
          onImportMeasurements={onImportElevationMeasurements}
          onCalculateMean={onCalculateElevationMean}
          onCalculatePressure={onCalculateElevationPressure}
          onCalculateElevation={onCalculateElevationEstimate}
          onReviewUncertainty={onReviewElevationUncertainty}
          onCalculateNextStage={onCalculateNextElevationStage}
          onSubmitResults={onSubmitElevationResults}
          onResetCalculation={onResetElevationCalculation}
          onRequestHint={onRequestElevationHint}
          onReviewTrialJournal={onReviewTrialJournal}
          onVerifyTrialReadiness={onVerifyTrialReadiness}
          onReviewTrialEfficiency={onReviewTrialEfficiency}
          onSubmitForgeMastersTrial={onSubmitForgeMastersTrial}
          onOpenCompletionReport={onOpenCompletionScreen}
          onReviewComparativeAnalysis={onReviewComparativeAnalysis}
          onReviewSummitTrialRequirements={onReviewSummitTrialRequirements}
          onVerifySummitMechanicalMastery={onVerifySummitMechanicalMastery}
          onVerifySummitEnvironmentalMastery={onVerifySummitEnvironmentalMastery}
          onVerifySummitScientificPrecision={onVerifySummitScientificPrecision}
          onVerifySummitElevationResults={onVerifySummitElevationResults}
          onReviewSummitEfficiency={onReviewSummitEfficiency}
          onPrepareFinalScientificReport={onPrepareFinalScientificReport}
          onSubmitSummitMastersTrial={onSubmitSummitMastersTrial}
          onOpenFinalScientificReport={onOpenFinalScientificReport}
          onClose={onCloseElevationPanel}
          onButtonHover={onButtonHover}
        />
      )}

      {/* Mountain Weather Station Panel (Level 2 alpine wind & frost telemetry) */}
      {weatherStationPanelOpen && !isPaused && !showLevelIntro && !completionScreenOpen && (
        <MountainWeatherPanel
          environment={heat.environment}
          isInRange={isWeatherStationInRange}
          onClose={onCloseWeatherStationPanel}
          onButtonHover={onButtonHover}
        />
      )}

      {/* Wind Shield Control Panel (Level 2 hearth baffle control) */}
      {windShieldPanelOpen && !isPaused && !showLevelIntro && !completionScreenOpen && (
        <WindShieldControlPanel
          environment={heat.environment}
          isInRange={isWindShieldInRange}
          onSetWindShieldPosition={onSetWindShieldPosition}
          onClose={onCloseWindShieldPanel}
          onButtonHover={onButtonHover}
        />
      )}

      {/* Bottom Floor Equipment Information & Controls Panel (sits below y=595) */}
      <section
        aria-label="Equipment Information Panel"
        className="pointer-events-auto bg-[#110E0C]/92 border border-[#8C6239]/65 px-4 py-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
      >
        <div className="min-w-0 flex-1 space-y-1">
          {interactionMessage ? (
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-amber-300">Forge Notice</span>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="text-stone-200">{interactionMessage}</span>
              </div>
              {selectedStation && (
                <p className="text-xs text-stone-400 leading-snug truncate">
                  {selectedStation.label} ({formatSelectedStatus()}) ·{' '}
                  {renderStationLiveSummary(selectedStation.id, isSelectedInRange) ??
                    selectedMeta?.purpose ??
                    selectedStation.description}
                </p>
              )}
            </div>
          ) : selectedStation ? (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-display font-bold text-amber-300 tracking-wide">
                  {selectedStation.label}
                </span>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="text-stone-100 font-medium">{formatSelectedStatus()}</span>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="text-stone-300">{selectedStation.shortRole}</span>
                <span aria-hidden="true" className="text-stone-600 hidden lg:inline">·</span>
                <span className="text-stone-400 hidden lg:inline">
                  {selectedMeta?.availabilityNote ?? selectedStation.plannedMechanicsNote}
                </span>
              </div>
              <p className="text-xs text-stone-300 leading-snug truncate sm:whitespace-normal">
                {renderStationLiveSummary(selectedStation.id, isSelectedInRange) ?? (
                  <>
                    {selectedStation.description}{' '}
                    {selectedMeta ? (
                      <span className="text-stone-400">Purpose: {selectedMeta.purpose}</span>
                    ) : null}
                  </>
                )}
              </p>
            </>
          ) : nearbyStation ? (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-display font-bold text-amber-300 tracking-wide">
                  {nearbyStation.label}
                </span>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="font-mono-tabular text-stone-100 font-medium">{formatNearbyStatus()}</span>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="text-amber-200 font-medium">
                  {nearbyStation.id === 'charcoal-storage'
                    ? 'Press E to Collect Charcoal (+5)'
                    : nearbyStation.id === 'cinder-hearth'
                      ? 'Press E to Open Furnace Controls'
                      : nearbyStation.id === 'bellows-assembly'
                        ? bellowsPanelOpen
                          ? heat.bellowsAutomated
                            ? 'Gear-Driven Automation Active'
                            : 'Press Space to Pump Bellows'
                          : 'Press E to Operate Bellows'
                        : nearbyStation.id === 'coupled-gear-mechanism'
                          ? 'Press E to Configure Gears'
                          : nearbyStation.id === 'barometric-tubes'
                            ? 'Press E to Operate Barometric Tubes'
                            : nearbyStation.id === 'hypsometer-instrument'
                              ? 'Press E to Calibrate Hypsometer'
                              : nearbyStation.id === 'blacksmith-workbench'
                                ? 'Press E to Open Elevation Station'
                                : nearbyStation.id === 'mountain-weather-station'
                                  ? 'Press E to Inspect Weather Telemetry'
                                  : nearbyStation.id === 'wind-shield-control'
                                    ? 'Press E to Adjust Wind Shield'
                                    : 'Press E to Inspect'}
                </span>
                {nearbyStationIds.length > 1 && (
                  <>
                    <span aria-hidden="true" className="text-stone-600">·</span>
                    <span className="text-[#D48349]">
                      Press Q to Switch ({nearbyStationIds.length} nearby)
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-stone-400 leading-snug truncate">
                {renderStationLiveSummary(nearbyStation.id, true) ??
                  `Purpose: ${nearbyMeta?.purpose ?? nearbyStation.shortRole} · ${nearbyMeta?.availabilityNote ?? nearbyStation.plannedMechanicsNote}`}
              </p>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-stone-200">
                {hoveredStation
                  ? `Hovering: ${hoveredStation.label}`
                  : isLevel2
                    ? 'High Ridge Hearth, Compound Gears, Tubes, Hypsometer & Workbench'
                    : 'Hearth, Gears, Tubes, Hypsometer & Workbench'}
              </span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className="text-stone-400">
                {hoveredStation
                  ? `${hoveredStation.shortRole} · Click to inspect remotely`
                  : isLevel2
                    ? 'Shield the alpine hearth, run the compound gear train, boil all 3 tubes in cold air, stabilize & calibrate the hypsometer, and survey mountain elevation'
                    : 'Boil all 3 Barometric Tubes, calibrate the Hypsometer, and calculate site elevation at the Workbench'}
              </span>
            </div>
          )}

          <p className="font-mono-tabular text-[11px] text-stone-400 tracking-wide">
            {isLevel2
              ? 'A/D or ←/→ Move · W/↑ Jump · E Weather / Shield / Furnace / Bellows / Gears / Tubes / Hypsometer / Workbench · Q Switch · Space Pump · Esc Close/Pause · F3 Debug'
              : 'A/D or ←/→ Move · W/↑ Jump · E Collect / Furnace / Bellows / Gears / Tubes / Hypsometer / Workbench · Q Switch Nearby · Space Pump · Esc Close/Pause · F3 Debug'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {nearbyStationIds.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleNearby();
              }}
              onMouseEnter={onButtonHover}
              aria-label="Switch focused nearby equipment"
              className="min-h-[34px] px-2.5 py-1 bg-[#241B15] hover:bg-[#32241B] border border-[#8C6239]/80 text-amber-200 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Switch (Q)
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              cycleStation(-1);
            }}
            onMouseEnter={onButtonHover}
            aria-label="Previous equipment station"
            className="min-h-[34px] px-2.5 py-1 bg-[#1B1714] hover:bg-[#27201C] border border-stone-700 text-stone-200 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Prev
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              cycleStation(1);
            }}
            onMouseEnter={onButtonHover}
            aria-label="Next equipment station"
            className="min-h-[34px] px-2.5 py-1 bg-[#1B1714] hover:bg-[#27201C] border border-stone-700 text-stone-200 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Next
          </button>
          {selectedStation && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onSelectStation(null);
              }}
              onMouseEnter={onButtonHover}
              className="min-h-[34px] px-2.5 py-1 bg-[#161311] hover:bg-[#241A15] border border-stone-800 text-stone-400 hover:text-stone-200 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Close
            </button>
          )}
        </div>
      </section>

      {showLevelIntro && !isPaused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="level-intro-title"
          className="pointer-events-auto absolute inset-0 z-10 flex items-center justify-center bg-[#090807]/72 p-4 animate-eh-fade"
        >
          <div className="relative w-full max-w-lg bg-forged-panel border border-[#8C6239]/85 p-6 sm:p-8 shadow-2xl text-center space-y-5 animate-eh-panel">
            <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3.5 h-3.5 border-t-2 border-l-2 border-[#D48349]" />
            <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3.5 h-3.5 border-t-2 border-r-2 border-[#D48349]" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3.5 h-3.5 border-b-2 border-l-2 border-[#D48349]" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[#D48349]" />

            <div className="space-y-2">
              <p className="font-mono-tabular text-xs uppercase tracking-[0.22em] text-[#D48349] font-semibold">
                Level 0{level.order} ·{' '}
                {hideLevelTarget
                  ? 'Elevation Unsurveyed'
                  : `${Math.round(level.elevationMeters)} m Elevation`}{' '}
                ·{' '}
                {hideLevelTarget
                  ? 'Boiling Point Discovered in Forge'
                  : `${level.ambientBoilingPointC.toFixed(1)} °C Boiling Point`}
              </p>
              <h2 id="level-intro-title" className="font-display text-2xl sm:text-3xl font-bold text-stone-50">
                {level.shortTitle}
              </h2>
              <p className="text-sm leading-relaxed text-stone-300 pt-1">
                {level.introTagline}
              </p>
              <p className="text-xs text-stone-400">
                {isLevel2
                  ? 'Shield the hearth from -10°C alpine winds, assemble The Frozen Transmission compound gear train, boil all 3 Barometric Tubes, stabilize and calibrate the Brass Hypsometer in the cold, and calculate the mountain\u2019s elevation.'
                  : 'Gather charcoal, fire the Cinder Hearth, regulate Bellows & Coupled Gears, boil all 3 Barometric Tubes, calibrate the Brass Hypsometer, and calculate the forge\u2019s elevation at the Blacksmith Workbench.'}
              </p>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={onDismissLevelIntro}
                onMouseEnter={onButtonHover}
                className="min-h-[44px] px-7 py-2.5 bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px text-stone-950 text-sm font-semibold tracking-wide transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                {isLevel2 ? 'Enter High Ridge' : 'Enter Forge'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isPaused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
          className="pointer-events-auto absolute inset-0 z-10 flex items-center justify-center bg-[#090807]/80 p-4 animate-eh-fade"
        >
          <div className="relative w-full max-w-xs bg-forged-panel border border-[#8C6239]/80 p-6 shadow-2xl space-y-5 animate-eh-panel">
            <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D48349]/80" />
            <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D48349]/80" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D48349]/80" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D48349]/80" />

            <header className="border-b border-stone-800 pb-3 text-center space-y-1">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#D48349] font-semibold">
                Simulation Paused
              </p>
              <h2 id="pause-title" className="font-display text-xl font-bold text-stone-50 tracking-wider">
                {level.shortTitle}
              </h2>
            </header>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                onMouseEnter={onButtonHover}
                className="w-full min-h-[44px] px-4 py-2 bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px text-stone-950 text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Resume Game
              </button>
              <button
                type="button"
                onClick={onRestartLevel}
                onMouseEnter={onButtonHover}
                className="w-full min-h-[44px] px-4 py-2 bg-[#1B1714] hover:bg-[#27201C] border border-stone-700 hover:border-[#B86B35]/75 text-stone-200 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Restart Level
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                onMouseEnter={onButtonHover}
                className="w-full min-h-[44px] px-4 py-2 bg-[#1B1714] hover:bg-[#27201C] border border-stone-700 hover:border-[#B86B35]/75 text-stone-200 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Settings
              </button>
              <button
                type="button"
                onClick={onReturnToLevelSelect}
                onMouseEnter={onButtonHover}
                className="w-full min-h-[44px] px-4 py-2 bg-[#1B1714] hover:bg-[#27201C] border border-stone-700 hover:border-[#B86B35]/75 text-stone-200 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Level Selection
              </button>
              <button
                type="button"
                onClick={onReturnToMenu}
                onMouseEnter={onButtonHover}
                className="w-full min-h-[44px] px-4 py-2 bg-[#161311] hover:bg-[#241A15] border border-stone-800 hover:border-[#D95B16]/70 text-stone-300 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Return to Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Achievement Unlock Notification Toast */}
      {activeAchievementToast && (
        <div className="pointer-events-none absolute top-16 right-4 z-40 max-w-sm w-full flex justify-end">
          <AchievementNotification
            achievement={activeAchievementToast}
            reducedMotion={reducedMotion}
            onDismiss={onDismissAchievementToast}
          />
        </div>
      )}

      {/* Level 1 Completion Evaluation Screen */}
      {completionScreenOpen && !isLevel2 && levelCompletion.result && !isPaused && (
        <LevelCompletionScreen
          result={levelCompletion.result}
          unlockedAchievementCount={levelCompletion.unlockedAchievementCount}
          totalAchievementCount={levelCompletion.totalAchievementCount}
          level2Notice={levelCompletion.level2Notice}
          reducedMotion={reducedMotion}
          onContinueToLevelSelect={onContinueToLevelSelectFromCompletion}
          onReplayLevel={onReplayLevel1}
          onViewJournal={onViewJournalFromCompletion}
          onReturnToMenu={onReturnToMenu}
          onClose={onCloseCompletionScreen}
          onStarReveal={onStarRevealSfx}
          onButtonHover={onButtonHover}
        />
      )}

      {/* Level 2 Completion Evaluation Screen */}
      {completionScreenOpen && isLevel2 && levelCompletion.level2Result && !isPaused && (
        <Level2CompletionScreen
          result={levelCompletion.level2Result}
          gameCompletion={levelCompletion.gameCompletion}
          unlockedAchievementCount={levelCompletion.unlockedAchievementCount}
          totalAchievementCount={levelCompletion.totalAchievementCount}
          reducedMotion={reducedMotion}
          onOpenFinalGameResults={onOpenFinalGameResults}
          onOpenFinalScientificReport={onOpenFinalScientificReport}
          onWatchEnding={onWatchEnding}
          onReplayLevel2={onReplayLevel2}
          onContinueToLevelSelect={onContinueToLevelSelectFromCompletion}
          onReturnToMenu={onReturnToMenu}
          onClose={onCloseCompletionScreen}
          onStarReveal={onStarRevealSfx}
          onButtonHover={onButtonHover}
        />
      )}
    </div>
  );
}
