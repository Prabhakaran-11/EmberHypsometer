interface HowToPlayModalProps {
  onClose: () => void;
  onButtonHover: () => void;
}

const PLANNED_SYSTEMS = [
  {
    title: 'Charcoal Resource Management',
    detail: 'Ration limited charcoal fuel charges across firing cycles so the hearth neither stalls nor wastes heat.',
  },
  {
    title: 'Furnace Temperature',
    detail: 'Track thermal output in the cinder-hearth chamber to reach steady boiling without over-pressurizing vessels.',
  },
  {
    title: 'Airflow & Bellows Control',
    detail: 'Pump overhead bellows and adjust draft dampers to supply oxygen and modulate combustion intensity.',
  },
  {
    title: 'Coupled Mechanical Gears',
    detail: 'Engage bronze gear trains to transmit torque between bellows linkages, valve regulators, and gauges.',
  },
  {
    title: 'Boiling Barometric Tubes',
    detail: 'Observe vapor formation inside sealed glass columns whose boiling threshold shifts with atmospheric pressure.',
  },
  {
    title: 'Elevation Measurement',
    detail: 'Convert stabilized boiling temperatures into accurate altitude readings for foothill and high-ridge sites.',
  },
  {
    title: 'Hypsometer Calibration',
    detail: 'Zero-reference brass scales and match steam equilibrium against each forge elevation.',
  },
  {
    title: 'Puzzle Objectives',
    detail: 'Achieve target boiling equilibrium and locked elevation readings within charcoal limits to clear each level.',
  },
] as const;

export function HowToPlayModal({ onClose, onButtonHover }: HowToPlayModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
      className="absolute inset-0 z-20 flex items-center justify-center bg-[#090807]/84 p-4 sm:p-6 animate-eh-fade"
    >
      <div className="relative w-full max-w-3xl bg-forged-panel border border-[#8C6239]/80 p-5 sm:p-7 shadow-2xl space-y-5 max-h-full overflow-y-auto animate-eh-panel">
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D48349]/80" />

        <header className="flex items-center justify-between gap-4 border-b border-stone-800 pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#D48349] font-semibold">
              Artificer Manual
            </p>
            <h2 id="how-to-play-title" className="font-display text-2xl font-bold text-stone-50 mt-1">
              How to Play
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            onMouseEnter={onButtonHover}
            className="min-h-[40px] px-4 py-2 bg-[#1D1815] hover:bg-[#2A221D] border border-stone-700 hover:border-[#B86B35]/70 text-stone-200 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Back
          </button>
        </header>

        <section className="border border-[#8C6239]/45 bg-[#181411] p-4 space-y-1.5">
          <h3 className="text-sm font-semibold text-amber-300">
            Available Now · Phase 5 Collision &amp; Interaction
          </h3>
          <p className="text-xs sm:text-sm leading-relaxed text-stone-300">
            Move with <span className="font-mono-tabular text-stone-100">A / D</span> or <span className="font-mono-tabular text-stone-100">← / →</span> and jump onto workshop platforms with <span className="font-mono-tabular text-stone-100">W / ↑</span>. Press <span className="font-mono-tabular text-stone-100">E</span> to inspect nearby equipment (or click / <span className="font-mono-tabular text-stone-100">Prev / Next</span> for remote inspection), <span className="font-mono-tabular text-stone-100">Q</span> to switch between overlapping nearby fixtures, <span className="font-mono-tabular text-stone-100">Space</span> while in range to test mechanism status, <span className="font-mono-tabular text-stone-100">Esc</span> to close panels or pause, and <span className="font-mono-tabular text-stone-100">F3</span> to toggle collision debug view.
          </p>
        </section>

        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-stone-100">
              Planned Gameplay Mechanics (Upcoming Phases)
            </h3>
            <span className="text-xs text-stone-400">Implemented in Phases 6–20</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PLANNED_SYSTEMS.map((item, idx) => (
              <div
                key={item.title}
                className="border border-stone-800 bg-[#14110F] p-3.5 space-y-1"
              >
                <h4 className="text-xs sm:text-sm font-semibold text-stone-100">
                  0{idx + 1}. {item.title}
                </h4>
                <p className="text-xs leading-relaxed text-stone-400">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="flex justify-end border-t border-stone-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            onMouseEnter={onButtonHover}
            className="min-h-[42px] px-6 py-2 bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px text-stone-950 text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Return
          </button>
        </footer>
      </div>
    </div>
  );
}
