interface HowToPlayModalProps {
  onClose: () => void;
}

export function HowToPlayModal({ onClose }: HowToPlayModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
      className="absolute inset-0 z-20 flex items-center justify-center bg-[#090807]/82 p-4 sm:p-8"
    >
      <div className="w-full max-w-2xl bg-[#14110F] border border-[#8C6239]/70 p-6 sm:p-8 shadow-2xl space-y-6 max-h-full overflow-y-auto">
        <header className="flex items-center justify-between gap-4 border-b border-stone-800 pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-amber-400 font-medium">
              Artificer Manual
            </p>
            <h2 id="how-to-play-title" className="font-display text-2xl font-bold text-stone-50 mt-1">
              How to Play
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 bg-[#1D1815] hover:bg-[#2A221D] border border-stone-700 text-stone-200 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Back
          </button>
        </header>

        <div className="space-y-5 text-sm leading-relaxed text-stone-300">
          <section className="space-y-1.5">
            <h3 className="text-base font-semibold text-amber-300">
              Premise & Elevation Craft
            </h3>
            <p>
              In Ember Hypsometer, you operate a high-altitude blacksmith forge equipped with a cinder-hearth hypsometer. Because water boils at lower temperatures as elevation climbs, calibrating hearth heat, charcoal draft, and barometric pressure allows you to measure altitude accurately across two levels.
            </p>
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="border border-stone-800 bg-[#191512] p-4 space-y-1.5">
              <h4 className="font-semibold text-stone-100">Core Forge Systems</h4>
              <p className="text-stone-400 text-xs leading-relaxed">
                Charcoal draft bellows govern furnace temperature, boiling barometric tubes register vapor equilibrium, and coupled bronze gears transfer mechanical torque.
              </p>
            </div>
            <div className="border border-stone-800 bg-[#191512] p-4 space-y-1.5">
              <h4 className="font-semibold text-stone-100">Phase 1 Forge Preview</h4>
              <p className="text-stone-400 text-xs leading-relaxed">
                Move your pointer over workshop equipment to inspect station placements, click the cinder-hearth furnace to stir embers, or press Esc to pause.
              </p>
            </div>
          </section>
        </div>

        <footer className="flex justify-end border-t border-stone-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2 bg-[#D95B16] hover:bg-[#EA6A22] text-stone-950 text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Return
          </button>
        </footer>
      </div>
    </div>
  );
}
