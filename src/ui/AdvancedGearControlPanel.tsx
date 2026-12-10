import { useEffect, useMemo, useState } from 'react';
import { HeatSystemSnapshot } from '../heat/HeatSystem';
import { GearInstance, formatDirectionLabel } from '../mechanics/Gear';
import { GearMeshStatus } from '../mechanics/GearMesh';
import { GearSlotState } from '../mechanics/GearSlot';
import { MechanicalSimulationSnapshot } from '../mechanics/MechanicalSimulation';
import { EquipmentMaintenancePanel } from './EquipmentMaintenancePanel';

interface AdvancedGearControlPanelProps {
  mechanics: MechanicalSimulationSnapshot;
  heat: HeatSystemSnapshot;
  isInRange: boolean;
  reducedMotion: boolean;
  onPlaceGear: (slotId: string, gearId: string) => void;
  onRemoveGear: (slotId: string) => void;
  onResetPuzzle: () => void;
  onStartDrive: () => void;
  onStopDrive: () => void;
  onEngageTransmission: () => void;
  onDisengageTransmission: () => void;
  onTestTransmission: () => void;
  onRequestHint: () => void;
  onInspectCondition: () => void;
  onApplyLubricant: () => void;
  onClearJam: () => void;
  onClose: () => void;
  onButtonHover: () => void;
}

function buildGearToothPath(pitchRadiusPx: number, teeth: number): string {
  const visualTeeth = Math.max(8, Math.min(36, teeth));
  const toothDepth = Math.max(3.6, Math.min(6.4, pitchRadiusPx * 0.14));
  const outerR = pitchRadiusPx + toothDepth * 0.55;
  const innerR = Math.max(6, pitchRadiusPx - toothDepth * 0.45);
  const parts: string[] = [];

  for (let i = 0; i < visualTeeth; i++) {
    const a0 = (i / visualTeeth) * Math.PI * 2;
    const a1 = ((i + 0.25) / visualTeeth) * Math.PI * 2;
    const a2 = ((i + 0.58) / visualTeeth) * Math.PI * 2;
    const a3 = ((i + 0.85) / visualTeeth) * Math.PI * 2;

    const p0x = (Math.cos(a0) * innerR).toFixed(2);
    const p0y = (Math.sin(a0) * innerR).toFixed(2);
    const p1x = (Math.cos(a1) * outerR).toFixed(2);
    const p1y = (Math.sin(a1) * outerR).toFixed(2);
    const p2x = (Math.cos(a2) * outerR).toFixed(2);
    const p2y = (Math.sin(a2) * outerR).toFixed(2);
    const p3x = (Math.cos(a3) * innerR).toFixed(2);
    const p3y = (Math.sin(a3) * innerR).toFixed(2);

    parts.push(`${i === 0 ? 'M' : 'L'} ${p0x} ${p0y} L ${p1x} ${p1y} L ${p2x} ${p2y} L ${p3x} ${p3y}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

function meshLineColor(status: GearMeshStatus): string {
  switch (status) {
    case 'meshed':
      return '#F59E0B';
    case 'coaxial':
      return '#D48349';
    case 'gap':
      return '#EA580C';
    case 'overlap':
      return '#EF4444';
  }
}

export function AdvancedGearControlPanel({
  mechanics,
  heat,
  isInRange,
  reducedMotion,
  onPlaceGear,
  onRemoveGear,
  onResetPuzzle,
  onStartDrive,
  onStopDrive,
  onEngageTransmission,
  onDisengageTransmission,
  onTestTransmission,
  onRequestHint,
  onInspectCondition,
  onApplyLubricant,
  onClearJam,
  onClose,
  onButtonHover,
}: AdvancedGearControlPanelProps) {
  const [selectedGearId, setSelectedGearId] = useState<string | null>(null);
  const [draggedGearId, setDraggedGearId] = useState<string | null>(null);
  const [dropTargetSlotId, setDropTargetSlotId] = useState<string | null>(null);
  const [focusedSlotIndex, setFocusedSlotIndex] = useState<number>(0);

  const gearMap = useMemo(() => {
    const map = new Map<string, GearInstance>();
    for (const gear of mechanics.allGears) {
      map.set(gear.id, gear);
    }
    return map;
  }, [mechanics.allGears]);

  const installedSlotByGearId = useMemo(() => {
    const map = new Map<string, GearSlotState>();
    for (const slot of mechanics.slots) {
      if (slot.installedGearId) {
        map.set(slot.installedGearId, slot);
      }
    }
    return map;
  }, [mechanics.slots]);

  const availableIdSet = useMemo(
    () => new Set(mechanics.availableGears.map((g) => g.id)),
    [mechanics.availableGears],
  );

  const activeSelectedGearId =
    selectedGearId && availableIdSet.has(selectedGearId) ? selectedGearId : null;
  const activeSelectedGear = activeSelectedGearId
    ? gearMap.get(activeSelectedGearId) ?? null
    : null;

  const isFaultState =
    mechanics.operatingStatus === 'fault' ||
    mechanics.operatingStatus === 'jammed' ||
    mechanics.operatingStatus === 'overload' ||
    mechanics.condition.isJammed;

  const statusToneClass =
    mechanics.operatingStatus === 'engaged' && !mechanics.condition.isJammed
      ? 'text-amber-300'
      : mechanics.operatingStatus === 'running' || mechanics.operatingStatus === 'ready'
        ? 'text-[#F59E0B]'
        : isFaultState
          ? 'text-red-400'
          : 'text-stone-300';

  const advReq = mechanics.advancedPuzzleRequirements;
  const holdSeconds = advReq ? advReq.holdSeconds : mechanics.puzzleRequirements.holdSeconds;
  const holdDurationSeconds = advReq
    ? advReq.holdDurationSeconds
    : mechanics.puzzleRequirements.holdDurationSeconds;
  const holdPct = Math.max(0, Math.min(100, (holdSeconds / Math.max(1, holdDurationSeconds)) * 100));

  const mountainHoldPct = Math.max(
    0,
    Math.min(
      100,
      (mechanics.mountainStability.holdSeconds /
        Math.max(1, mechanics.mountainStability.holdDurationSeconds)) *
        100,
    ),
  );

  const orderedSlots = useMemo(() => {
    return [...mechanics.slots].sort((a, b) => {
      if (a.plane === b.plane) return 0;
      return a.plane === 'rear' ? -1 : 1;
    });
  }, [mechanics.slots]);

  const slotMap = useMemo(() => {
    const map = new Map<string, GearSlotState>();
    for (const slot of mechanics.slots) {
      map.set(slot.id, slot);
    }
    return map;
  }, [mechanics.slots]);

  const inputSlot = slotMap.get('l2-input-shaft');
  const outputSlot = slotMap.get('l2-output-shaft');
  const compoundFrontSlot = slotMap.get('l2-compound-front');
  const auxSlot = slotMap.get('l2-aux-branch');

  const handleSlotAction = (slot: GearSlotState): void => {
    if (!isInRange) return;
    if (activeSelectedGearId) {
      onPlaceGear(slot.id, activeSelectedGearId);
      setSelectedGearId(null);
      return;
    }
    if (slot.installedGearId) {
      onRemoveGear(slot.id);
    }
  };

  const handleDropOnSlot = (slotId: string, droppedId?: string): void => {
    setDropTargetSlotId(null);
    const gearId = droppedId || draggedGearId || activeSelectedGearId;
    setDraggedGearId(null);
    if (!gearId || !isInRange) return;
    onPlaceGear(slotId, gearId);
    setSelectedGearId(null);
  };

  // Keyboard support inside the puzzle board
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (targetTag === 'input' || targetTag === 'textarea') return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (activeSelectedGearId) {
          setSelectedGearId(null);
        } else {
          onClose();
        }
        return;
      }

      if (!isInRange || mechanics.slots.length === 0) return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedSlotIndex((prev) => (prev + 1) % mechanics.slots.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedSlotIndex(
          (prev) => (prev - 1 + mechanics.slots.length) % mechanics.slots.length,
        );
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        const slot = mechanics.slots[focusedSlotIndex];
        if (slot?.installedGearId) {
          e.preventDefault();
          onRemoveGear(slot.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSelectedGearId, focusedSlotIndex, isInRange, mechanics.slots, onClose, onRemoveGear]);

  return (
    <aside
      role="dialog"
      aria-label="High Ridge Advanced Compound Gear Board"
      className="pointer-events-auto absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 w-[640px] lg:w-[820px] max-w-[calc(100%-1.5rem)] max-h-[82vh] overflow-y-auto bg-forged-panel border border-[#8C6239]/85 p-4 shadow-2xl space-y-3 animate-eh-panel"
    >
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D48349]" />

      {/* Header */}
      <header className="flex items-start justify-between gap-3 border-b border-stone-800 pb-2.5">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#D48349] font-semibold">
            High Ridge Compound Transmission · {mechanics.puzzleName}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-0.5">
            <h2 className="font-display text-lg font-bold text-stone-50 leading-tight">
              Compound Gear &amp; Load Board
            </h2>
            <span aria-hidden="true" className="text-stone-600">·</span>
            <span className={`text-xs font-semibold ${statusToneClass}`}>
              {mechanics.statusLabel}
            </span>
            <span aria-hidden="true" className="text-stone-600">·</span>
            <span className="font-mono-tabular text-xs text-sky-300">
              {mechanics.condition.condition}
            </span>
          </div>
          <p className="text-xs text-stone-400 mt-0.5">{mechanics.puzzleObjective}</p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onClose();
          }}
          onMouseEnter={onButtonHover}
          className="min-h-[36px] px-3 py-1 bg-[#1B1714] hover:bg-[#27201C] border border-stone-700 text-stone-200 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          Close
        </button>
      </header>

      {/* Range Warning */}
      {!isInRange && (
        <div
          role="status"
          className="bg-[#251510] border border-red-500/70 px-3 py-1.5 text-xs text-red-200"
        >
          Out of range — step up to the Coupled Gear Mechanism wall to mount gears, operate controls, or apply lubricant.
        </div>
      )}

      {/* Fault or Invalid Topology Explanation */}
      {(mechanics.failureMessage || mechanics.condition.isJammed) && (
        <div
          role="status"
          className={`px-3 py-1.5 border text-xs flex flex-wrap items-center justify-between gap-2 ${
            isFaultState
              ? 'bg-[#26110E] border-red-500/75 text-red-200'
              : 'bg-[#1D1510] border-[#D48349]/70 text-amber-100'
          }`}
        >
          <span>
            <strong className="uppercase tracking-wider mr-1.5">
              {mechanics.condition.isJammed
                ? 'Seizure Jam'
                : isFaultState
                  ? 'Mechanical Fault'
                  : 'Topology Notice'}
              :
            </strong>
            {mechanics.condition.jamCause ?? mechanics.failureMessage}
          </span>
          <span className="font-mono-tabular text-[11px] text-stone-400">
            Code: {mechanics.condition.isJammed ? 'seizure_jam' : mechanics.failureCode}
          </span>
        </div>
      )}

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-[368px_1fr] gap-3 items-start">
        {/* Left Column: 360x290 Compound Schematic Board & Mounting Slots */}
        <div className="space-y-2.5">
          <div className="bg-[#100D0B] border border-[#8C6239]/70 p-2 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-stone-300 px-0.5">
              <span className="font-semibold text-amber-200">
                Compound Schematic Board
              </span>
              <span className="font-mono-tabular text-stone-400">
                {activeSelectedGear
                  ? `Selected: ${activeSelectedGear.shortLabel}`
                  : 'Click gear or drag to shaft'}
              </span>
            </div>

            <svg
              viewBox="0 0 360 290"
              className="w-full h-auto bg-[#0B0908] border border-stone-800/90 select-none"
              role="img"
              aria-label="High Ridge compound gear mechanism schematic board"
            >
              {/* Engraved Steel & Oak Backplate Frame */}
              <rect
                x="8"
                y="8"
                width="344"
                height="274"
                fill="#120E0C"
                stroke="#3B2B1F"
                strokeWidth="1.2"
              />

              {/* Geometric Center-Distance Guidelines */}
              <line x1="80" y1="166" x2="140" y2="121" stroke="#30241B" strokeWidth="1.2" strokeDasharray="3 3" />
              <line x1="140" y1="121" x2="245" y2="121" stroke="#30241B" strokeWidth="1.2" strokeDasharray="3 3" />
              <line x1="80" y1="166" x2="140.47" y2="196" stroke="#281F18" strokeWidth="1" strokeDasharray="2 4" />
              <line x1="140.47" y1="196" x2="140" y2="121" stroke="#281F18" strokeWidth="1" strokeDasharray="2 4" />
              <line x1="245" y1="121" x2="245" y2="211" stroke="#281F18" strokeWidth="1" strokeDasharray="2 4" />

              {/* Exact Center Span Annotations */}
              <text x="98" y="136" textAnchor="middle" fill="#7D6C5B" fontSize="7.5" fontFamily="monospace">
                75px
              </text>
              <text x="193" y="114" textAnchor="middle" fill="#7D6C5B" fontSize="7.5" fontFamily="monospace">
                105px
              </text>
              <text x="108" y="191" textAnchor="middle" fill="#68594B" fontSize="7" fontFamily="monospace">
                67.5px
              </text>
              <text x="266" y="169" textAnchor="start" fill="#68594B" fontSize="7" fontFamily="monospace">
                90px
              </text>

              {/* Copper Coaxial Countershaft Sleeve Highlight */}
              {compoundFrontSlot && (
                <g>
                  <circle
                    cx={compoundFrontSlot.x}
                    cy={compoundFrontSlot.y}
                    r={10}
                    fill="none"
                    stroke={mechanics.hasFunctionalCompoundShaft ? '#F59E0B' : '#B86B35'}
                    strokeWidth="1.6"
                    strokeDasharray="2 2"
                  />
                  <line
                    x1={compoundFrontSlot.x}
                    y1={compoundFrontSlot.y}
                    x2={compoundFrontSlot.x}
                    y2={32}
                    stroke="#4B3626"
                    strokeWidth="1"
                  />
                  <text
                    x={compoundFrontSlot.x}
                    y={24}
                    textAnchor="middle"
                    fill={mechanics.hasFunctionalCompoundShaft ? '#FCD34D' : '#D48349'}
                    fontSize="8"
                    fontWeight="700"
                  >
                    COMPOUND SHAFT (FRONT+REAR)
                  </text>
                </g>
              )}

              {/* Automatic Bellows Drive Output Linkage */}
              {outputSlot && (
                <g>
                  <line
                    x1={outputSlot.x}
                    y1={outputSlot.y}
                    x2={outputSlot.x + Math.cos(mechanics.outputShaftAngleRad) * 14}
                    y2={36}
                    stroke={
                      mechanics.bellowsAutomation.gearCoupled
                        ? '#F59E0B'
                        : mechanics.condition.isJammed
                          ? '#EF4444'
                          : '#6A5B4E'
                    }
                    strokeWidth="2.5"
                  />
                  <rect x="206" y="16" width="96" height="19" fill="#1A1410" stroke="#8C6239" strokeWidth="1" />
                  <text
                    x="254"
                    y="29"
                    textAnchor="middle"
                    fill={mechanics.bellowsAutomation.gearCoupled ? '#FCD34D' : '#A8998B'}
                    fontSize="8.5"
                    fontWeight="600"
                  >
                    {mechanics.bellowsAutomation.gearCoupled ? 'AUTO BELLOWS ON' : 'TO BELLOWS'}
                  </text>
                </g>
              )}

              {/* Auxiliary Branch Load Annotation */}
              {auxSlot && (
                <text
                  x={auxSlot.x}
                  y={274}
                  textAnchor="middle"
                  fill={mechanics.auxBranchCoupled ? '#FDBA74' : '#786A5E'}
                  fontSize="7.5"
                  fontFamily="monospace"
                >
                  {mechanics.auxBranchCoupled
                    ? `AUX BRANCH SHARING ${Math.round(mechanics.auxBranchShareRatio * 100)}% TORQUE`
                    : 'AUX BRANCH (OPTIONAL)'}
                </text>
              )}

              {/* Mesh Connection Lines */}
              {mechanics.meshes.map((mesh) => {
                const from = slotMap.get(mesh.fromSlotId);
                const to = slotMap.get(mesh.toSlotId);
                if (!from || !to || mesh.status === 'coaxial') return null;
                const stroke = meshLineColor(mesh.status);
                const mx = (from.x + to.x) / 2;
                const my = (from.y + to.y) / 2;
                return (
                  <g key={mesh.id}>
                    <line
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      stroke={stroke}
                      strokeWidth={mesh.status === 'overlap' ? 3 : 2}
                      strokeDasharray={mesh.status === 'gap' ? '4 3' : undefined}
                      strokeOpacity={mesh.activeInPowerPath ? 0.95 : 0.72}
                    />
                    {mesh.status !== 'meshed' && (
                      <text
                        x={mx}
                        y={my - 5}
                        textAnchor="middle"
                        fill={mesh.status === 'overlap' ? '#FCA5A5' : '#FDBA74'}
                        fontSize="7.5"
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        {mesh.status === 'overlap'
                          ? `OVERLAP ${Math.round(mesh.clearancePx)}px`
                          : `GAP +${Math.round(mesh.clearancePx)}px`}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Gears Rendered Rear Plane First, Then Front Plane */}
              {orderedSlots.map((slot) => {
                const gear = slot.installedGearId ? gearMap.get(slot.installedGearId) ?? null : null;
                const isDropOver = dropTargetSlotId === slot.id;
                const isRear = slot.plane === 'rear';
                const angleDeg = (slot.angleRad * 180) / Math.PI;
                const isDisconnected = mechanics.disconnectedInstalledSlotIds.includes(slot.id);
                const borderStroke =
                  slot.hasOverlapError || slot.hasJamError || mechanics.condition.isJammed
                    ? '#EF4444'
                    : isDisconnected
                      ? '#FB923C'
                      : slot.connectedToInput && mechanics.driveRunning
                        ? '#FBBF24'
                        : isDropOver || activeSelectedGearId
                          ? '#D48349'
                          : '#2B211A';

                const hitCx =
                  slot.id === 'l2-compound-rear' && !gear ? slot.x + 22 : slot.x;
                const hitCy =
                  slot.id === 'l2-compound-rear' && !gear ? slot.y - 30 : slot.y;

                return (
                  <g
                    key={slot.id}
                    onClick={() => handleSlotAction(slot)}
                    onDragOver={(e) => {
                      if (!isInRange) return;
                      e.preventDefault();
                      setDropTargetSlotId(slot.id);
                    }}
                    onDragLeave={() => {
                      if (dropTargetSlotId === slot.id) setDropTargetSlotId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const dataGearId = e.dataTransfer.getData('text/plain');
                      handleDropOnSlot(slot.id, dataGearId);
                    }}
                    className={isInRange ? 'cursor-pointer' : 'cursor-not-allowed'}
                  >
                    {gear ? (
                      <g transform={`translate(${slot.x}, ${slot.y})`} opacity={isRear ? 0.78 : 0.97}>
                        <g
                          transform={`rotate(${angleDeg.toFixed(2)})`}
                          style={
                            reducedMotion
                              ? undefined
                              : { transition: 'transform 30ms linear' }
                          }
                        >
                          <path
                            d={buildGearToothPath(gear.pitchRadiusPx, gear.teeth)}
                            fill={gear.rimColor}
                            stroke={borderStroke}
                            strokeWidth={
                              slot.hasOverlapError || slot.hasJamError || mechanics.condition.isJammed
                                ? 2.4
                                : 1.5
                            }
                          />
                          <circle
                            cx={0}
                            cy={0}
                            r={Math.max(5, gear.pitchRadiusPx * 0.56)}
                            fill="#16120F"
                            stroke={gear.spokeColor}
                            strokeWidth="1.2"
                          />
                          {[0, 1, 2, 3].map((spokeIdx) => {
                            const rad = (spokeIdx * Math.PI) / 2 + 0.35;
                            const sr = Math.max(4, gear.pitchRadiusPx * 0.56);
                            return (
                              <line
                                key={spokeIdx}
                                x1={0}
                                y1={0}
                                x2={Math.cos(rad) * sr}
                                y2={Math.sin(rad) * sr}
                                stroke={gear.rimColor}
                                strokeWidth={Math.max(2, Math.min(4.5, gear.pitchRadiusPx * 0.13))}
                              />
                            );
                          })}
                          <circle
                            cx={0}
                            cy={0}
                            r={isRear ? 4 : 5.5}
                            fill={slot.isFixedShaft ? '#D48349' : '#8C6239'}
                            stroke="#FDE68A"
                            strokeWidth="0.9"
                          />
                        </g>

                        {slot.direction !== 'none' && slot.angularVelocityRpm !== 0 && (
                          <text
                            x={0}
                            y={isRear ? -gear.pitchRadiusPx - 6 : gear.pitchRadiusPx + 12}
                            textAnchor="middle"
                            fill="#FDE68A"
                            fontSize="8"
                            fontWeight="700"
                            fontFamily="monospace"
                          >
                            {Math.abs(slot.angularVelocityRpm).toFixed(1)} {formatDirectionLabel(slot.direction)}
                          </text>
                        )}
                      </g>
                    ) : (
                      <g transform={`translate(${hitCx}, ${hitCy})`}>
                        <circle
                          cx={0}
                          cy={0}
                          r={isRear ? 13 : 16}
                          fill="#18120E"
                          fillOpacity={0.9}
                          stroke={isDropOver || activeSelectedGearId ? '#F59E0B' : '#8C6239'}
                          strokeWidth="1.4"
                          strokeDasharray="3 2"
                        />
                        <text
                          x={0}
                          y={2.5}
                          textAnchor="middle"
                          fill={isDropOver || activeSelectedGearId ? '#FCD34D' : '#D6C4AE'}
                          fontSize="6.5"
                          fontWeight="700"
                          fontFamily="monospace"
                        >
                          {slot.id === 'l2-compound-rear' ? 'REAR' : slot.isFixedShaft ? 'FIXED' : 'EMPTY'}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Input Hand-Crank Pinion Indicator */}
              {inputSlot && (
                <g transform={`translate(${inputSlot.x}, ${inputSlot.y})`}>
                  <g transform={`rotate(${((mechanics.crankAngleRad * 180) / Math.PI).toFixed(2)})`}>
                    <line x1="0" y1="0" x2="18" y2="0" stroke="#E5C090" strokeWidth="2.8" strokeLinecap="round" />
                    <circle cx="18" cy="0" r="3.4" fill="#D95B16" stroke="#FDE68A" strokeWidth="1" />
                  </g>
                </g>
              )}

              <text x="80" y="274" textAnchor="middle" fill="#D6C4AE" fontSize="8" fontWeight="600">
                INPUT SHAFT (60 RPM CW)
              </text>
            </svg>
          </div>

          {/* Mounting Shafts & Slots Grid */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="uppercase tracking-[0.16em] text-[#D48349] font-semibold">
                Fixed &amp; Compound Shafts
              </span>
              <span className="text-stone-400">Arrow keys + Enter/Del supported</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {mechanics.slots.map((slot, idx) => {
                const gear = slot.installedGearId ? gearMap.get(slot.installedGearId) ?? null : null;
                const isDropOver = dropTargetSlotId === slot.id;
                const isFocused = focusedSlotIndex === idx;
                const isDisconnected = mechanics.disconnectedInstalledSlotIds.includes(slot.id);
                const hasError = slot.hasOverlapError || slot.hasJamError;
                return (
                  <div
                    key={slot.id}
                    onClick={() => setFocusedSlotIndex(idx)}
                    onDragOver={(e) => {
                      if (!isInRange) return;
                      e.preventDefault();
                      setDropTargetSlotId(slot.id);
                    }}
                    onDragLeave={() => {
                      if (dropTargetSlotId === slot.id) setDropTargetSlotId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const dataGearId = e.dataTransfer.getData('text/plain');
                      handleDropOnSlot(slot.id, dataGearId);
                    }}
                    className={`border p-2 space-y-1 transition-colors ${
                      hasError
                        ? 'bg-[#26120F] border-red-500/80'
                        : isDisconnected
                          ? 'bg-[#221710] border-orange-500/70'
                          : isDropOver || isFocused
                            ? 'bg-[#241B14] border-amber-400/85'
                            : activeSelectedGearId
                              ? 'bg-[#1D1611] border-[#D48349]/85'
                              : 'bg-[#13100E] border-stone-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      <span className="font-semibold text-stone-100 truncate">
                        {slot.shortLabel}
                      </span>
                      <span className="font-mono-tabular text-[10px] text-stone-400">
                        {slot.coaxialPartnerSlotId
                          ? slot.plane === 'rear'
                            ? 'Rear Coax'
                            : 'Front Coax'
                          : slot.isFixedShaft
                            ? 'Fixed'
                            : 'Idler'}
                      </span>
                    </div>

                    <div className="text-xs font-mono-tabular text-amber-200 truncate">
                      {gear ? `${gear.shortLabel} (r=${gear.pitchRadiusPx}px)` : 'Empty'}
                    </div>

                    <div className="flex items-center justify-between gap-1 text-[10px] text-stone-400 font-mono-tabular">
                      <span>
                        {slot.angularVelocityRpm !== 0
                          ? `${Math.abs(slot.angularVelocityRpm).toFixed(1)} RPM ${formatDirectionLabel(slot.direction)}`
                          : '0.0 RPM'}
                      </span>
                      {gear && <span>{slot.torqueUnits.toFixed(1)} u</span>}
                    </div>

                    <div className="flex gap-1 pt-0.5">
                      {activeSelectedGearId ? (
                        <button
                          type="button"
                          disabled={!isInRange}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            handleSlotAction(slot);
                          }}
                          onMouseEnter={onButtonHover}
                          className="w-full min-h-[28px] px-2 py-0.5 bg-[#D95B16] hover:bg-[#EA6A22] disabled:opacity-45 text-stone-950 text-[11px] font-semibold cursor-pointer"
                        >
                          {gear ? 'Replace' : 'Mount Here'}
                        </button>
                      ) : gear ? (
                        <button
                          type="button"
                          disabled={!isInRange}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onRemoveGear(slot.id);
                          }}
                          onMouseEnter={onButtonHover}
                          className="w-full min-h-[28px] px-2 py-0.5 bg-[#1C1714] hover:bg-[#2B201A] border border-stone-700 disabled:opacity-45 text-stone-200 text-[11px] font-medium cursor-pointer"
                        >
                          Remove
                        </button>
                      ) : (
                        <span className="text-[10px] text-stone-500">Select a gear</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Telemetry, Actions, Maintenance, Inventory, Progress */}
        <div className="space-y-2.5">
          {/* Mechanical Telemetry Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-[#120F0D] border border-stone-800 p-2.5 text-xs">
            <div>
              <span className="text-stone-400 block text-[11px]">Input Shaft</span>
              <strong className="font-mono-tabular text-stone-100">
                {mechanics.inputRpm} RPM {formatDirectionLabel(mechanics.inputDirection)}
              </strong>
              <span className="block text-[10px] text-stone-500 font-mono-tabular">
                {mechanics.inputTorqueUnits} sim. torque u
              </span>
            </div>
            <div>
              <span className="text-stone-400 block text-[11px]">Output Shaft</span>
              <strong
                className={`font-mono-tabular ${
                  mechanics.puzzleRequirements.speedInRange &&
                  mechanics.puzzleRequirements.directionValid
                    ? 'text-amber-300'
                    : 'text-stone-100'
                }`}
              >
                {mechanics.outputRpmMagnitude.toFixed(1)} RPM{' '}
                {formatDirectionLabel(mechanics.outputDirection)}
              </strong>
              <span className="block text-[10px] text-stone-500 font-mono-tabular">
                Target: {mechanics.targetOutputRpmMin}–{mechanics.targetOutputRpmMax} CW
              </span>
            </div>
            <div>
              <span className="text-stone-400 block text-[11px]">Output Torque</span>
              <strong
                className={`font-mono-tabular ${
                  mechanics.puzzleRequirements.torqueSufficient
                    ? 'text-amber-200'
                    : 'text-stone-100'
                }`}
              >
                {mechanics.outputTorqueUnits.toFixed(1)} u
              </strong>
              <span className="block text-[10px] text-stone-500 font-mono-tabular">
                Need ≥{mechanics.minRequiredTorqueUnits} u
              </span>
            </div>
            <div>
              <span className="text-stone-400 block text-[11px]">Ratio &amp; Meshes</span>
              <strong className="font-mono-tabular text-stone-100">
                {mechanics.compoundGearRatio > 0
                  ? `${mechanics.compoundGearRatio.toFixed(2)}:1`
                  : '—'}
              </strong>
              <span className="block text-[10px] text-stone-500 font-mono-tabular">
                {mechanics.meshCountInPath} mesh{mechanics.meshCountInPath === 1 ? '' : 'es'} ·{' '}
                {mechanics.hasFunctionalCompoundShaft ? 'Compound OK' : 'No Compound'}
              </span>
            </div>
            <div>
              <span className="text-stone-400 block text-[11px]">Efficiency &amp; Power</span>
              <strong className="font-mono-tabular text-stone-100">
                {mechanics.totalEfficiencyPct.toFixed(1)}%
              </strong>
              <span className="block text-[10px] text-stone-500 font-mono-tabular">
                Out/In: {mechanics.totalConsumedPowerIndex.toFixed(0)}/{mechanics.inputPowerIndex.toFixed(0)}
              </span>
            </div>
            <div>
              <span className="text-stone-400 block text-[11px]">Auto Bellows</span>
              <strong
                className={`font-mono-tabular ${
                  mechanics.bellowsAutomation.gearCoupled ? 'text-amber-300' : 'text-stone-300'
                }`}
              >
                {mechanics.bellowsAutomation.gearCoupled ? 'Engaged' : 'Manual'}
              </strong>
              <span className="block text-[10px] text-stone-500 font-mono-tabular">
                {mechanics.bellowsAutomation.gearCoupled
                  ? `${mechanics.bellowsAutomation.strokesPerMinute.toFixed(1)}/min · ${Math.round(heat.effectiveAirflowPct)}% Air`
                  : 'Disengaged'}
              </span>
            </div>
          </div>

          {/* Primary Drive & Transmission Controls */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!isInRange}
              onClick={(e) => {
                e.currentTarget.blur();
                if (mechanics.driveRunning) {
                  onStopDrive();
                } else {
                  onStartDrive();
                }
              }}
              onMouseEnter={onButtonHover}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                mechanics.driveRunning
                  ? 'bg-[#2B1D14] hover:bg-[#3A271B] border border-[#D48349] text-amber-200'
                  : 'bg-[#D95B16] hover:bg-[#EA6A22] text-stone-950'
              }`}
            >
              {mechanics.driveRunning ? 'Stop Transmission' : 'Start Transmission'}
            </button>

            <button
              type="button"
              disabled={!isInRange}
              onClick={(e) => {
                e.currentTarget.blur();
                if (mechanics.transmissionEngaged) {
                  onDisengageTransmission();
                } else {
                  onEngageTransmission();
                }
              }}
              onMouseEnter={onButtonHover}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                mechanics.transmissionEngaged
                  ? 'bg-[#2A2016] hover:bg-[#382A1D] border border-amber-400/80 text-amber-200'
                  : 'bg-[#1D1814] hover:bg-[#2A211B] border border-[#8C6239] text-stone-100'
              }`}
            >
              {mechanics.transmissionEngaged ? 'Disengage Bellows' : 'Engage Bellows'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              disabled={!isInRange}
              onClick={(e) => {
                e.currentTarget.blur();
                onTestTransmission();
              }}
              onMouseEnter={onButtonHover}
              className="min-h-[34px] px-2 py-1 bg-[#1A1512] hover:bg-[#271F1A] border border-stone-700 disabled:opacity-45 text-stone-200 text-xs font-medium cursor-pointer"
            >
              Test Train
            </button>
            <button
              type="button"
              disabled={!isInRange}
              onClick={(e) => {
                e.currentTarget.blur();
                onResetPuzzle();
              }}
              onMouseEnter={onButtonHover}
              className="min-h-[34px] px-2 py-1 bg-[#1A1512] hover:bg-[#271F1A] border border-stone-700 disabled:opacity-45 text-stone-300 text-xs font-medium cursor-pointer"
            >
              Reset Arrangement
            </button>
            <button
              type="button"
              disabled={!isInRange}
              onClick={(e) => {
                e.currentTarget.blur();
                onRequestHint();
              }}
              onMouseEnter={onButtonHover}
              className="min-h-[34px] px-2 py-1 bg-[#1C1712] hover:bg-[#292119] border border-[#8C6239]/75 disabled:opacity-45 text-amber-200 text-xs font-medium cursor-pointer"
            >
              Hint ({mechanics.hintLevel}/{mechanics.maxHints})
            </button>
          </div>

          {/* Equipment Condition & Maintenance Sub-Panel */}
          <EquipmentMaintenancePanel
            mechanics={mechanics}
            isInRange={isInRange}
            onInspectCondition={onInspectCondition}
            onApplyLubricant={onApplyLubricant}
            onClearJam={onClearJam}
            onButtonHover={onButtonHover}
          />

          {/* Level 2 Gear Inventory (12T, 18T, 24T, 36T, 48T, 60T) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="uppercase tracking-[0.16em] text-[#D48349] font-semibold">
                Gear Inventory ({mechanics.availableGears.length}/{mechanics.allGears.length} Unmounted)
              </span>
              <span className="text-stone-400">2×12T · 2×18T · 2×24T · 2×36T · 2×48T · 1×60T</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[154px] overflow-y-auto pr-0.5">
              {mechanics.allGears.map((gear) => {
                const mountedSlot = installedSlotByGearId.get(gear.id) ?? null;
                const isAvailable = mountedSlot === null;
                const isSelected = activeSelectedGearId === gear.id;

                return (
                  <button
                    key={gear.id}
                    type="button"
                    disabled={!isInRange || !isAvailable}
                    draggable={isInRange && isAvailable}
                    onDragStart={(e) => {
                      if (!isAvailable || !isInRange) return;
                      e.dataTransfer.setData('text/plain', gear.id);
                      e.dataTransfer.effectAllowed = 'move';
                      setDraggedGearId(gear.id);
                      setSelectedGearId(gear.id);
                    }}
                    onDragEnd={() => {
                      setDraggedGearId(null);
                      setDropTargetSlotId(null);
                    }}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      if (!isAvailable) return;
                      setSelectedGearId((prev) => (prev === gear.id ? null : gear.id));
                    }}
                    onMouseEnter={onButtonHover}
                    className={`text-left border p-1.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                      !isAvailable
                        ? 'bg-[#100E0D] border-stone-800/80 text-stone-500 cursor-not-allowed'
                        : isSelected
                          ? 'bg-[#2C1E14] border-amber-400 text-stone-100 cursor-pointer'
                          : 'bg-[#151210] hover:bg-[#201A16] border-stone-700 hover:border-[#D48349]/80 text-stone-200 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      <span className="font-semibold flex items-center gap-1">
                        <span
                          aria-hidden="true"
                          className="inline-block w-2 h-2 border border-stone-950"
                          style={{ backgroundColor: gear.rimColor }}
                        />
                        {gear.teeth}T
                      </span>
                      <span className="font-mono-tabular text-[10px]">
                        r={gear.pitchRadiusPx}px
                      </span>
                    </div>
                    <p className="text-[10px] text-stone-400 mt-0.5 truncate">
                      {mountedSlot
                        ? `@ ${mountedSlot.shortLabel}`
                        : isSelected
                          ? 'Selected'
                          : gear.recommendedRole}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Frozen Transmission + Mountain Wind Checklist */}
          <div className="bg-[#120F0D] border border-stone-800 p-2.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-stone-100">
                Verification · The Frozen Transmission
              </span>
              <span
                className={`font-mono-tabular text-[11px] font-semibold ${
                  mechanics.puzzleRequirements.puzzleSolved ? 'text-amber-300' : 'text-stone-400'
                }`}
              >
                {mechanics.puzzleRequirements.puzzleSolved
                  ? 'Solved (15s)'
                  : `${holdSeconds.toFixed(1)}/${holdDurationSeconds.toFixed(1)}s Run`}
              </span>
            </div>

            <div className="h-1.5 w-full bg-stone-900 border border-stone-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#D95B16] to-[#FBBF24] transition-all duration-100"
                style={{ width: `${holdPct}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
              {[
                {
                  ok: mechanics.puzzleRequirements.noOverlapsOrJams,
                  label: 'No Overlaps / Jams',
                },
                {
                  ok: Boolean(advReq?.compoundShaftUsed),
                  label: 'Compound Shaft Active',
                },
                {
                  ok: Boolean(advReq?.minMeshesMet),
                  label: '≥ 2 External Meshes',
                },
                {
                  ok: mechanics.puzzleRequirements.directionValid,
                  label: 'Output Direction: CW',
                },
                {
                  ok: mechanics.puzzleRequirements.speedInRange,
                  label: `Speed ${mechanics.targetOutputRpmMin}–${mechanics.targetOutputRpmMax} RPM`,
                },
                {
                  ok: mechanics.puzzleRequirements.torqueSufficient,
                  label: `Torque ≥ ${mechanics.minRequiredTorqueUnits} u`,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className={item.ok ? 'text-amber-200' : 'text-stone-400'}
                >
                  <span className="font-mono-tabular mr-1">{item.ok ? '[✓]' : '[ ]'}</span>
                  {item.label}
                </div>
              ))}
            </div>

            <div className="border-t border-stone-800 pt-1.5 space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-sky-200 font-semibold">
                  Against the Mountain Wind (Auto Bellows + 850–950°C)
                </span>
                <span className="font-mono-tabular text-sky-300">
                  {mechanics.mountainStability.challengeCompleted
                    ? 'Verified (30s)'
                    : `${mechanics.mountainStability.holdSeconds.toFixed(1)}/${mechanics.mountainStability.holdDurationSeconds.toFixed(0)}s`}
                </span>
              </div>
              <div className="h-1.5 w-full bg-stone-900 border border-stone-800 overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-100"
                  style={{ width: `${mountainHoldPct}%` }}
                />
              </div>
              {mechanics.mountainStability.blockingReason &&
                !mechanics.mountainStability.challengeCompleted && (
                  <p className="text-[10px] text-stone-400">
                    Next check: {mechanics.mountainStability.blockingReason}
                  </p>
                )}
            </div>
          </div>

          {/* Progressive Hints */}
          {mechanics.activeHints.length > 0 && (
            <div className="bg-[#16120E] border border-[#8C6239]/60 p-2.5 space-y-1">
              <p className="text-[11px] uppercase tracking-[0.15em] text-[#D48349] font-semibold">
                Artificer Hints
              </p>
              <ul className="space-y-1 text-xs text-stone-300">
                {mechanics.activeHints.map((hint, idx) => (
                  <li key={idx} className="leading-snug">
                    <span className="font-mono-tabular text-amber-300 mr-1.5">0{idx + 1}.</span>
                    {hint}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
