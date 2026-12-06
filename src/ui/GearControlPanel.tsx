import { useMemo, useState } from 'react';
import { HeatSystemSnapshot } from '../heat/HeatSystem';
import { GearInstance, formatDirectionLabel } from '../mechanics/Gear';
import { GearMeshStatus } from '../mechanics/GearMesh';
import { GearSlotState } from '../mechanics/GearSlot';
import { MechanicalSimulationSnapshot } from '../mechanics/MechanicalSimulation';

interface GearControlPanelProps {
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
  onClose: () => void;
  onButtonHover: () => void;
}

function buildGearToothPath(pitchRadiusPx: number, teeth: number): string {
  const visualTeeth = Math.max(8, Math.min(32, teeth));
  const toothDepth = Math.max(3.6, Math.min(6.4, pitchRadiusPx * 0.16));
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

export function GearControlPanel({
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
  onClose,
  onButtonHover,
}: GearControlPanelProps) {
  const [selectedGearId, setSelectedGearId] = useState<string | null>(null);
  const [draggedGearId, setDraggedGearId] = useState<string | null>(null);
  const [dropTargetSlotId, setDropTargetSlotId] = useState<string | null>(null);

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
  const activeSelectedGear = activeSelectedGearId ? gearMap.get(activeSelectedGearId) ?? null : null;

  const isFaultState =
    mechanics.operatingStatus === 'fault' ||
    mechanics.operatingStatus === 'jammed' ||
    mechanics.operatingStatus === 'overload';

  const statusToneClass =
    mechanics.operatingStatus === 'engaged'
      ? 'text-amber-300'
      : mechanics.operatingStatus === 'running' || mechanics.operatingStatus === 'ready'
        ? 'text-[#F59E0B]'
        : isFaultState
          ? 'text-red-400'
          : 'text-stone-300';

  const holdPct = Math.max(
    0,
    Math.min(
      100,
      (mechanics.puzzleRequirements.holdSeconds /
        Math.max(1, mechanics.puzzleRequirements.holdDurationSeconds)) *
        100,
    ),
  );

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

  // Render rear plane first, then front plane so coaxial pairs layer cleanly.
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

  const inputSlot = slotMap.get('input-shaft');
  const outputSlot = slotMap.get('output-shaft');

  return (
    <aside
      role="dialog"
      aria-label="Coupled Gear Mechanism Puzzle Board"
      className="pointer-events-auto absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 w-[560px] lg:w-[690px] max-w-[calc(100%-1.5rem)] max-h-[80vh] overflow-y-auto bg-forged-panel border border-[#8C6239]/85 p-4 shadow-2xl space-y-3 animate-eh-panel"
    >
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D48349]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D48349]" />

      {/* Header */}
      <header className="flex items-start justify-between gap-3 border-b border-stone-800 pb-2.5">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#D48349] font-semibold">
            Coupled Gear Mechanism · {mechanics.puzzleName}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-0.5">
            <h2 className="font-display text-lg font-bold text-stone-50 leading-tight">
              Transmission &amp; Bellows Drive
            </h2>
            <span aria-hidden="true" className="text-stone-600">·</span>
            <span className={`text-xs font-semibold ${statusToneClass}`}>
              {mechanics.statusLabel}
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

      {/* Range Warning or Fault Banner */}
      {!isInRange && (
        <div
          role="status"
          className="bg-[#251510] border border-red-500/70 px-3 py-1.5 text-xs text-red-200"
        >
          Out of range — step closer to the Coupled Gear Mechanism on the right wall to modify gears or operate the drive.
        </div>
      )}

      {mechanics.failureMessage && (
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
              {isFaultState ? 'Fault' : 'Notice'}:
            </strong>
            {mechanics.failureMessage}
          </span>
          <span className="font-mono-tabular text-[11px] text-stone-400">
            Code: {mechanics.failureCode}
          </span>
        </div>
      )}

      {/* Main 2-Column Interactive Board & Controls */}
      <div className="grid grid-cols-1 md:grid-cols-[290px_1fr] gap-3 items-start">
        {/* Left Column: Interactive SVG Puzzle Board + Mounting Slots */}
        <div className="space-y-2.5">
          <div className="bg-[#100D0B] border border-[#8C6239]/70 p-2 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-stone-300 px-0.5">
              <span className="font-semibold text-amber-200">Interactive Gear Board</span>
              <span className="font-mono-tabular text-stone-400">
                {activeSelectedGear
                  ? `Selected: ${activeSelectedGear.shortLabel}`
                  : 'Click gear or drag to slot'}
              </span>
            </div>

            <svg
              viewBox="0 0 280 245"
              className="w-full h-auto bg-[#0B0908] border border-stone-800/90 select-none"
              role="img"
              aria-label="Coupled gear mechanism schematic board"
            >
              {/* Backplate Grid & Mounting Frame */}
              <rect x="8" y="8" width="264" height="229" fill="#120E0C" stroke="#3B2B1F" strokeWidth="1.2" />
              <line x1="90" y1="155" x2="115" y2="117.58" stroke="#2D231C" strokeWidth="1.2" strokeDasharray="3 3" />
              <line x1="115" y1="117.58" x2="180" y2="155" stroke="#2D231C" strokeWidth="1.2" strokeDasharray="3 3" />
              <line x1="90" y1="155" x2="180" y2="155" stroke="#261E18" strokeWidth="1" strokeDasharray="2 4" />

              {/* Center distance annotations */}
              <text x="90" y="132" textAnchor="end" fill="#786A5E" fontSize="8" fontFamily="monospace">
                45px
              </text>
              <text x="155" y="129" textAnchor="start" fill="#786A5E" fontSize="8" fontFamily="monospace">
                75px
              </text>
              <text x="135" y="171" textAnchor="middle" fill="#685A4E" fontSize="8" fontFamily="monospace">
                90px span
              </text>

              {/* Bellows Drive Output Linkage */}
              {outputSlot && (
                <g>
                  <line
                    x1={outputSlot.x}
                    y1={outputSlot.y}
                    x2={outputSlot.x + Math.cos(mechanics.outputShaftAngleRad) * 14}
                    y2={32}
                    stroke={mechanics.bellowsAutomation.gearCoupled ? '#F59E0B' : '#6A5B4E'}
                    strokeWidth="2.5"
                  />
                  <rect x="148" y="16" width="84" height="18" fill="#1A1410" stroke="#8C6239" strokeWidth="1" />
                  <text
                    x="190"
                    y="28"
                    textAnchor="middle"
                    fill={mechanics.bellowsAutomation.gearCoupled ? '#FCD34D' : '#A8998B'}
                    fontSize="8.5"
                    fontWeight="600"
                  >
                    {mechanics.bellowsAutomation.gearCoupled ? 'BELLOWS: AUTO' : 'TO BELLOWS'}
                  </text>
                </g>
              )}

              {/* Evaluated Mesh Connections */}
              {mechanics.meshes.map((mesh) => {
                const from = slotMap.get(mesh.fromSlotId);
                const to = slotMap.get(mesh.toSlotId);
                if (!from || !to) return null;
                if (mesh.status === 'coaxial') return null;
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
                        y={my - 4}
                        textAnchor="middle"
                        fill={mesh.status === 'overlap' ? '#FCA5A5' : '#FDBA74'}
                        fontSize="8"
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

              {/* Gear Slots & Installed Rotating Gears */}
              {orderedSlots.map((slot) => {
                const gear = slot.installedGearId ? gearMap.get(slot.installedGearId) ?? null : null;
                const isDropOver = dropTargetSlotId === slot.id;
                const isRear = slot.plane === 'rear';
                const angleDeg = (slot.angleRad * 180) / Math.PI;
                const borderStroke = slot.hasOverlapError || slot.hasJamError
                  ? '#EF4444'
                  : slot.connectedToInput && mechanics.driveRunning
                    ? '#FBBF24'
                    : isDropOver || activeSelectedGearId
                      ? '#D48349'
                      : '#2B211A';

                // Offset rear-plane empty ring slightly up-left so player sees coaxial shaft clearly.
                const hitCx = isRear && !gear ? slot.x - 16 : slot.x;
                const hitCy = isRear && !gear ? slot.y - 28 : slot.y;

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
                      <g
                        transform={`translate(${slot.x}, ${slot.y})`}
                        opacity={isRear ? 0.72 : 0.96}
                      >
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
                            strokeWidth={slot.hasOverlapError || slot.hasJamError ? 2.2 : 1.5}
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
                          <circle cx={0} cy={0} r={isRear ? 4 : 5.5} fill="#8C6239" stroke="#FDE68A" strokeWidth="0.9" />
                        </g>

                        {/* Rotation Direction Badge */}
                        {slot.direction !== 'none' && slot.angularVelocityRpm !== 0 && (
                          <text
                            x={0}
                            y={isRear ? -gear.pitchRadiusPx - 6 : gear.pitchRadiusPx + 12}
                            textAnchor="middle"
                            fill="#FDE68A"
                            fontSize="8.5"
                            fontWeight="700"
                            fontFamily="monospace"
                          >
                            {Math.abs(slot.angularVelocityRpm).toFixed(0)} {formatDirectionLabel(slot.direction)}
                          </text>
                        )}
                      </g>
                    ) : (
                      <g transform={`translate(${hitCx}, ${hitCy})`}>
                        <circle
                          cx={0}
                          cy={0}
                          r={isRear ? 13 : 18}
                          fill="#18120E"
                          fillOpacity={0.88}
                          stroke={isDropOver || activeSelectedGearId ? '#F59E0B' : '#8C6239'}
                          strokeWidth="1.5"
                          strokeDasharray="3 2"
                        />
                        <text
                          x={0}
                          y={2.5}
                          textAnchor="middle"
                          fill={isDropOver || activeSelectedGearId ? '#FCD34D' : '#D6C4AE'}
                          fontSize="6.8"
                          fontWeight="700"
                          fontFamily="monospace"
                        >
                          {isRear ? 'REAR' : 'EMPTY'}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Hand-Crank Handle Overlay on Input Shaft */}
              {inputSlot && (
                <g transform={`translate(${inputSlot.x}, ${inputSlot.y})`}>
                  <g transform={`rotate(${((mechanics.crankAngleRad * 180) / Math.PI).toFixed(2)})`}>
                    <line x1="0" y1="0" x2="20" y2="0" stroke="#E5C090" strokeWidth="3" strokeLinecap="round" />
                    <circle cx="20" cy="0" r="3.6" fill="#D95B16" stroke="#FDE68A" strokeWidth="1" />
                  </g>
                </g>
              )}

              {/* Shaft Titles */}
              <text x="90" y="232" textAnchor="middle" fill="#D6C4AE" fontSize="8.5" fontWeight="600">
                INPUT (60 RPM CW)
              </text>
              <text x="115" y="48" textAnchor="middle" fill="#D48349" fontSize="8.5" fontWeight="600">
                COUNTERSHAFT (COAXIAL)
              </text>
              <text x="195" y="232" textAnchor="middle" fill="#D6C4AE" fontSize="8.5" fontWeight="600">
                OUTPUT BELLOWS
              </text>
            </svg>
          </div>

          {/* Explicit Accessible Mounting Slots Grid (Click or Drop Target) */}
          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#D48349] font-semibold">
              Mounting Shafts &amp; Slots
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {mechanics.slots.map((slot) => {
                const gear = slot.installedGearId ? gearMap.get(slot.installedGearId) ?? null : null;
                const isDropOver = dropTargetSlotId === slot.id;
                const hasError = slot.hasOverlapError || slot.hasJamError;
                return (
                  <div
                    key={slot.id}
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
                    className={`border p-2 space-y-1.5 transition-colors ${
                      hasError
                        ? 'bg-[#26120F] border-red-500/80'
                        : isDropOver
                          ? 'bg-[#2A1E15] border-amber-400'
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
                        {slot.plane === 'rear' ? 'Coaxial' : slot.role}
                      </span>
                    </div>

                    <div className="text-xs font-mono-tabular text-amber-200 truncate">
                      {gear ? `${gear.shortLabel} (r=${gear.pitchRadiusPx}px)` : 'Empty Slot'}
                    </div>

                    <div className="flex items-center justify-between gap-1 text-[10px] text-stone-400 font-mono-tabular">
                      <span>
                        {slot.angularVelocityRpm !== 0
                          ? `${Math.abs(slot.angularVelocityRpm).toFixed(1)} RPM ${formatDirectionLabel(slot.direction)}`
                          : '0.0 RPM'}
                      </span>
                      {gear && (
                        <span>{slot.torqueUnits.toFixed(1)} u</span>
                      )}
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
                        <span className="text-[10px] text-stone-500">
                          Select a gear to mount
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Telemetry, Drive Controls, Inventory, Puzzle Progress */}
        <div className="space-y-2.5">
          {/* Mechanical Telemetry Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-[#120F0D] border border-stone-800 p-2.5 text-xs">
            <div>
              <span className="text-stone-400 block text-[11px]">Input Crank</span>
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
                Simulated units (≥{mechanics.minRequiredTorqueUnits})
              </span>
            </div>
            <div>
              <span className="text-stone-400 block text-[11px]">Gear Ratio</span>
              <strong className="font-mono-tabular text-stone-100">
                {mechanics.compoundGearRatio > 0
                  ? `${mechanics.compoundGearRatio.toFixed(2)}:1`
                  : '—'}
              </strong>
              <span className="block text-[10px] text-stone-500 font-mono-tabular">
                {mechanics.meshCountInPath} active mesh{mechanics.meshCountInPath === 1 ? '' : 'es'}
              </span>
            </div>
            <div>
              <span className="text-stone-400 block text-[11px]">Efficiency</span>
              <strong className="font-mono-tabular text-stone-100">
                {mechanics.totalEfficiencyPct.toFixed(0)}%
              </strong>
              <span className="block text-[10px] text-stone-500">90% per mesh</span>
            </div>
            <div>
              <span className="text-stone-400 block text-[11px]">Bellows Drive</span>
              <strong
                className={`font-mono-tabular ${
                  mechanics.bellowsAutomation.gearCoupled ? 'text-amber-300' : 'text-stone-300'
                }`}
              >
                {mechanics.bellowsAutomation.gearCoupled ? 'Automated' : 'Manual'}
              </strong>
              <span className="block text-[10px] text-stone-500 font-mono-tabular">
                {mechanics.bellowsAutomation.gearCoupled
                  ? `${mechanics.bellowsAutomation.strokesPerMinute.toFixed(1)}/min → ${Math.round(heat.effectiveAirflowPct)}% Air`
                  : 'Disengaged'}
              </span>
            </div>
          </div>

          {/* Drive & Transmission Actions */}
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
              className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                mechanics.driveRunning
                  ? 'bg-[#2B1D14] hover:bg-[#3A271B] border border-[#D48349] text-amber-200'
                  : 'bg-[#D95B16] hover:bg-[#EA6A22] text-stone-950'
              }`}
            >
              {mechanics.driveRunning ? 'Stop Input Drive' : 'Start Input Drive'}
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
              className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                mechanics.transmissionEngaged
                  ? 'bg-[#2A2016] hover:bg-[#382A1D] border border-amber-400/80 text-amber-200'
                  : 'bg-[#1D1814] hover:bg-[#2A211B] border border-[#8C6239] text-stone-100'
              }`}
            >
              {mechanics.transmissionEngaged ? 'Disengage Bellows' : 'Engage Transmission'}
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
              Reset Puzzle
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

          {/* Gear Inventory (Zero-Duplication Conserved Set) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="uppercase tracking-[0.16em] text-[#D48349] font-semibold">
                Gear Inventory ({mechanics.availableGears.length}/{mechanics.allGears.length} Available)
              </span>
              <span className="text-stone-400">Simplified gameplay ratios</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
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
                    className={`text-left border p-2 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                      !isAvailable
                        ? 'bg-[#100E0D] border-stone-800/80 text-stone-500 cursor-not-allowed'
                        : isSelected
                          ? 'bg-[#2C1E14] border-amber-400 text-stone-100 cursor-pointer'
                          : 'bg-[#151210] hover:bg-[#201A16] border-stone-700 hover:border-[#D48349]/80 text-stone-200 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs">
                      <span className="font-semibold flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="inline-block w-2.5 h-2.5 border border-stone-950"
                          style={{ backgroundColor: gear.rimColor }}
                        />
                        {gear.shortLabel}
                      </span>
                      <span className="font-mono-tabular text-[10px]">
                        r={gear.pitchRadiusPx}px
                      </span>
                    </div>
                    <p className="text-[10px] text-stone-400 mt-0.5 truncate">
                      {mountedSlot
                        ? `Mounted on ${mountedSlot.shortLabel}`
                        : isSelected
                          ? 'Selected — click a shaft slot'
                          : gear.recommendedRole}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Puzzle Verification Checklist + Continuous Run Progress */}
          <div className="bg-[#120F0D] border border-stone-800 p-2.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-stone-100">
                Puzzle Criteria · {mechanics.puzzleName}
              </span>
              <span
                className={`font-mono-tabular text-[11px] font-semibold ${
                  mechanics.puzzleRequirements.puzzleSolved ? 'text-amber-300' : 'text-stone-400'
                }`}
              >
                {mechanics.puzzleRequirements.puzzleSolved
                  ? 'Verified'
                  : `${mechanics.puzzleRequirements.holdSeconds.toFixed(1)}/${mechanics.puzzleRequirements.holdDurationSeconds.toFixed(1)}s Run`}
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
                  ok: mechanics.puzzleRequirements.pathConnected,
                  label: 'Connected Path',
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
                {
                  ok: mechanics.puzzleRequirements.driveRunning,
                  label: 'Drive Active (10s)',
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
          </div>

          {/* Progressive Workshop Hints */}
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
