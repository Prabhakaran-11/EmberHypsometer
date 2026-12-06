import { GameState } from '../engine/types';
import { getStationInteractionMeta } from '../interaction/InteractionManager';
import { InteractionState } from '../interaction/InteractionTypes';
import { FORGE_WORKSTATIONS, getLevelById, getStationById } from '../levels/levelRegistry';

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
  debugEnabled: boolean;
  muted: boolean;
  onSelectStation: (stationId: string | null) => void;
  onCycleNearby: () => void;
  onDismissLevelIntro: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestartLevel: () => void;
  onOpenSettings: () => void;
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
  debugEnabled,
  muted,
  onSelectStation,
  onCycleNearby,
  onDismissLevelIntro,
  onToggleMute,
  onPause,
  onResume,
  onRestartLevel,
  onOpenSettings,
  onReturnToMenu,
  onButtonHover,
}: ForgeOverlayProps) {
  const isPaused = gameState === 'PAUSED';
  const level = getLevelById(activeLevelId);
  const selectedStation = getStationById(selectedStationId);
  const selectedMeta = getStationInteractionMeta(selectedStationId);
  const nearbyStation = getStationById(nearbyStationId);
  const nearbyMeta = getStationInteractionMeta(nearbyStationId);
  const hoveredStation = getStationById(hoveredStationId);

  const isSelectedInRange = Boolean(selectedStationId && nearbyStationIds.includes(selectedStationId));

  const formatSelectedStatus = (): string => {
    if (!selectedStation) return '';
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
    return nearbyMeta?.availability === 'locked'
      ? `Nearby · Locked (${distLabel})`
      : `Nearby · ${distLabel}`;
  };

  const cycleStation = (direction: 1 | -1): void => {
    const currentIndex = selectedStationId
      ? FORGE_WORKSTATIONS.findIndex((s) => s.id === selectedStationId)
      : -1;
    const nextIndex =
      currentIndex === -1
        ? direction === 1
          ? 0
          : FORGE_WORKSTATIONS.length - 1
        : (currentIndex + direction + FORGE_WORKSTATIONS.length) % FORGE_WORKSTATIONS.length;
    onSelectStation(FORGE_WORKSTATIONS[nextIndex].id);
  };

  return (
    <div className="absolute inset-0 pointer-events-none select-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Forge Inspection Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="px-3.5 py-2 bg-[#120F0D]/88 border border-[#8C6239]/60 text-xs tracking-wide text-stone-200 flex items-center gap-2.5">
          <span className="font-display font-bold text-amber-300 tracking-wider">
            {level.shortTitle}
          </span>
          <span aria-hidden="true" className="text-stone-600">·</span>
          <span className="text-stone-300">
            Objective: {level.objectiveLabel}
          </span>
          {debugEnabled && (
            <>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className="font-mono-tabular text-[#D48349] font-semibold">F3 Debug On</span>
            </>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            onMouseEnter={onButtonHover}
            className="min-h-[38px] px-3 py-1.5 bg-[#14110F]/92 hover:bg-[#231D19] border border-stone-700/90 hover:border-[#B86B35]/70 text-stone-200 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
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
            className="min-h-[38px] px-3 py-1.5 bg-[#14110F]/92 hover:bg-[#231D19] border border-stone-700/90 hover:border-[#B86B35]/70 text-stone-200 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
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
            className="min-h-[38px] px-3 py-1.5 bg-[#14110F]/92 hover:bg-[#231D19] border border-stone-700/90 hover:border-[#B86B35]/70 text-stone-300 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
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
            className="min-h-[38px] px-3.5 py-1.5 bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px text-stone-950 text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Pause
          </button>
        </div>
      </header>

      {/* Bottom Floor Equipment Information & Controls Panel (sits below y=595) */}
      <section
        aria-label="Equipment Information Panel"
        className="pointer-events-auto bg-[#110E0C]/92 border border-[#8C6239]/65 px-4 py-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
      >
        <div className="min-w-0 flex-1 space-y-1">
          {interactionMessage ? (
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-amber-300">Mechanism Notice</span>
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="text-stone-200">{interactionMessage}</span>
              </div>
              {selectedStation && (
                <p className="text-xs text-stone-400 leading-snug truncate">
                  {selectedStation.label} ({formatSelectedStatus()}) · {selectedMeta?.purpose ?? selectedStation.description}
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
                {selectedStation.description}{' '}
                {selectedMeta ? (
                  <span className="text-stone-400">Purpose: {selectedMeta.purpose}</span>
                ) : null}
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
                <span className="text-stone-200">Press E to Inspect</span>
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
                Purpose: {nearbyMeta?.purpose ?? nearbyStation.shortRole} ·{' '}
                {nearbyMeta?.availabilityNote ?? nearbyStation.plannedMechanicsNote}
              </p>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-stone-200">
                {hoveredStation ? `Hovering: ${hoveredStation.label}` : 'Workshop Exploration'}
              </span>
              <span aria-hidden="true" className="text-stone-600">·</span>
              <span className="text-stone-400">
                {hoveredStation
                  ? `${hoveredStation.shortRole} · Click to inspect remotely`
                  : 'Approach any apparatus to inspect nearby, or click a fixture for remote inspection'}
              </span>
            </div>
          )}

          <p className="font-mono-tabular text-[11px] text-stone-400 tracking-wide">
            A/D or ←/→ Move · W/↑ Jump · E Inspect · Space Test · Q Switch Nearby · Esc Close/Pause · F3 Debug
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
                Level 0{level.order} · {level.elevationMeters} m Elevation · {level.ambientBoilingPointC} °C Boiling Point
              </p>
              <h2 id="level-intro-title" className="font-display text-2xl sm:text-3xl font-bold text-stone-50">
                {level.shortTitle}
              </h2>
              <p className="text-sm leading-relaxed text-stone-300 pt-1">
                {level.introTagline}
              </p>
              <p className="text-xs text-stone-400">
                Move with A/D or arrows, jump onto benches with W, and press E or click any apparatus to inspect it.
              </p>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={onDismissLevelIntro}
                onMouseEnter={onButtonHover}
                className="min-h-[44px] px-7 py-2.5 bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px text-stone-950 text-sm font-semibold tracking-wide transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Enter Forge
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
    </div>
  );
}
