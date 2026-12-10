interface HowToPlayModalProps {
  onClose: () => void;
  onButtonHover: () => void;
}

const PLANNED_SYSTEMS = [
  {
    title: 'High Ridge Scientific Assay',
    detail: 'Boil the frost-shielded barometric columns, recalibrate the hypsometer against cold drift, and survey High Ridge elevation in upcoming phases.',
  },
  {
    title: 'Precision Fitting Fabrication',
    detail: 'Forge specialized brass collars and altitude adapters on the workbench in later expeditions.',
  },
  {
    title: 'Alpine Weather & Gust Trials',
    detail: 'Combine Wind Shield discipline with automated gear drives during extended summit experiments.',
  },
  {
    title: 'Expedition Mastery & Summit Route',
    detail: 'Complete multi-level scientific trials across Foothill Forge, High Ridge Hearth, and the highest mountain peaks.',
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

        <section className="border border-[#8C6239]/45 bg-[#181411] p-4 space-y-2">
          <h3 className="text-sm font-semibold text-amber-300">
            Available Now · Level 1 Trial &amp; Level 2 Compound Transmission (Phase 14)
          </h3>
          <p className="text-xs sm:text-sm leading-relaxed text-stone-300">
            Move with <span className="font-mono-tabular text-stone-100">A / D</span> or <span className="font-mono-tabular text-stone-100">← / →</span> and jump onto platforms with <span className="font-mono-tabular text-stone-100">W / ↑</span>. In <strong className="text-stone-100">Foothill Forge</strong>, fire the Cinder Hearth, automate Bellows via Coupled Gears, boil all 3 Barometric Tubes, calibrate the Brass Hypsometer (<span className="font-mono-tabular text-stone-100">0.0°C</span> &amp; <span className="font-mono-tabular text-stone-100">100.0°C</span> standards within <span className="font-mono-tabular text-stone-100">±0.3°C</span>), and complete <strong className="text-amber-200">The Forge Master&apos;s Trial</strong> to unlock <strong className="text-sky-200">Level 2: High Ridge Hearth</strong>.
          </p>
          <p className="text-xs sm:text-sm leading-relaxed text-stone-300">
            In <strong className="text-sky-200">High Ridge Hearth</strong>, shield the hearth against <span className="font-mono-tabular text-stone-100">-10°C</span> mountain gusts, assemble <strong className="text-amber-200">The Frozen Transmission</strong> using compound coaxial shafts (<span className="font-mono-tabular text-stone-100">12T–60T</span> gears), manage mechanical stress with <span className="font-mono-tabular text-stone-100">5</span> lubricant charges, and sustain <span className="font-mono-tabular text-stone-100">850–950°C</span> for <span className="font-mono-tabular text-stone-100">30s</span> under automatic bellows drive.
          </p>
        </section>

        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-stone-100">
              Planned Gameplay Mechanics (Upcoming Phases)
            </h3>
            <span className="text-xs text-stone-400">Implemented in Phases 15–20</span>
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
