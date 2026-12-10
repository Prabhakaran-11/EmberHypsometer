import { HeatSystemSnapshot } from '../heat/HeatSystem';
import { formatDirectionLabel } from '../mechanics/Gear';
import { MechanicalSimulationSnapshot } from '../mechanics/MechanicalSimulation';

interface MechanicalStatusHUDProps {
  mechanics: MechanicalSimulationSnapshot;
  heat: HeatSystemSnapshot;
}

export function MechanicalStatusHUD({
  mechanics,
  heat,
}: MechanicalStatusHUDProps) {
  const { condition, stress, maintenance, mountainStability, bellowsAutomation } = mechanics;
  const condColor =
    condition.condition === 'Jammed' || condition.condition === 'Critical'
      ? 'text-red-300'
      : condition.condition === 'High Stress'
        ? 'text-orange-300'
        : condition.condition === 'Under Load'
          ? 'text-amber-300'
          : 'text-emerald-300';

  const activeHoldLabel = mountainStability.challengeCompleted
    ? 'Ridge Hold: 30s Verified'
    : bellowsAutomation.gearCoupled && mechanics.puzzleRequirements.puzzleSolved
      ? `Mountain Hold: ${mountainStability.holdSeconds.toFixed(1)}/${mountainStability.holdDurationSeconds.toFixed(0)}s`
      : mechanics.puzzleRequirements.puzzleSolved
        ? 'Frozen Trans: Solved'
        : `Gear Run: ${mechanics.puzzleRequirements.holdSeconds.toFixed(1)}/${mechanics.puzzleRequirements.holdDurationSeconds.toFixed(0)}s`;

  return (
    <div className="bg-[#14100E]/92 border border-[#8C6239]/65 px-3 py-1 text-xs text-stone-200 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-tabular">
      <span className="text-[#D48349] font-semibold">
        Trans: {mechanics.driveRunning ? `${mechanics.outputRpmMagnitude.toFixed(1)} RPM ${formatDirectionLabel(mechanics.outputDirection)}` : 'Stopped'}
      </span>
      <span aria-hidden="true" className="text-stone-700">·</span>
      <span className="text-stone-300">
        Torque <strong className="text-amber-200">{mechanics.outputTorqueUnits.toFixed(1)}u</strong>
      </span>
      <span aria-hidden="true" className="text-stone-700">·</span>
      <span className={condColor}>
        {condition.condition} ({Math.round(stress.stressPct)}%)
      </span>
      <span aria-hidden="true" className="text-stone-700">·</span>
      <span className="text-sky-300">
        Lube {maintenance.lubricantRemaining}/{maintenance.lubricantCapacity}
      </span>
      <span aria-hidden="true" className="text-stone-700">·</span>
      <span className={heat.bellowsAutomated ? 'text-amber-300' : 'text-stone-400'}>
        {heat.bellowsAutomated ? 'Auto Bellows' : 'Manual Bellows'}
      </span>
      <span aria-hidden="true" className="text-stone-700">·</span>
      <span className={mountainStability.challengeCompleted ? 'text-emerald-300' : 'text-sky-200'}>
        {activeHoldLabel}
      </span>
    </div>
  );
}
