import { ENDING_CLOSING_QUOTE } from '../progression/EndingSequenceController';
import { GAME_PHASE, GAME_TITLE, GAME_VERSION } from '../utils/constants';

interface CreditsModalProps {
  onClose: () => void;
  onButtonHover: () => void;
}

export function CreditsModal({ onClose, onButtonHover }: CreditsModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="credits-title"
      className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#090807]/88 p-4 sm:p-6 animate-eh-fade"
    >
      <div className="relative w-full max-w-2xl bg-forged-panel border-2 border-[#8C6239]/85 p-6 sm:p-8 shadow-2xl space-y-6 max-h-full overflow-y-auto animate-eh-panel">
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3.5 h-3.5 border-t-2 border-l-2 border-[#E3A857]" />
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3.5 h-3.5 border-t-2 border-r-2 border-[#E3A857]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3.5 h-3.5 border-b-2 border-l-2 border-[#E3A857]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[#E3A857]" />

        <header className="flex items-start justify-between gap-4 border-b border-stone-800 pb-4">
          <div className="space-y-1">
            <p className="font-mono-tabular text-xs uppercase tracking-[0.22em] text-[#D48349] font-semibold">
              {GAME_TITLE} · v{GAME_VERSION} ({GAME_PHASE})
            </p>
            <h2 id="credits-title" className="font-display text-2xl sm:text-3xl font-bold text-amber-50">
              Artificer&apos;s Colophon &amp; Credits
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            onMouseEnter={onButtonHover}
            className="min-h-[38px] px-4 py-1.5 bg-[#1D1815] hover:bg-[#2A221D] border border-stone-700 hover:border-[#B86B35]/75 text-stone-200 text-xs font-medium cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Close
          </button>
        </header>

        <div className="space-y-4 text-xs sm:text-sm text-stone-300 leading-relaxed">
          <div className="bg-[#14100D] border border-stone-800 p-4 space-y-2">
            <h3 className="font-display text-sm font-bold text-amber-200">
              Physical &amp; Scientific Foundations
            </h3>
            <p>
              Built around authentic thermodynamics and atmospheric physics: Antoine vapor-pressure boiling-point equilibrium, Standard Atmosphere barometric elevation conversion, compound mechanical gear transmissions, convective wind heat loss, and two-point instrument calibration.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-[#14100D] border border-stone-800 p-3.5 space-y-1">
              <h4 className="font-display text-xs font-bold text-amber-300 uppercase tracking-wider">
                Expedition Stations
              </h4>
              <p className="text-xs text-stone-300">
                Level 01 · Foothill Forge (50 Objectives)
              </p>
              <p className="text-xs text-stone-300">
                Level 02 · High Ridge Hearth (60 Objectives)
              </p>
            </div>

            <div className="bg-[#14100D] border border-stone-800 p-3.5 space-y-1">
              <h4 className="font-display text-xs font-bold text-amber-300 uppercase tracking-wider">
                Craft &amp; Audio
              </h4>
              <p className="text-xs text-stone-300">
                Procedural 2D Canvas forge &amp; alpine visuals, Web Audio synthesized bellows, hearth crackle, gearwork, steam, wind, and victory chimes.
              </p>
            </div>
          </div>

          <blockquote className="border-l-2 border-[#E3A857] pl-4 py-1 italic font-display text-sm sm:text-base text-amber-100">
            &ldquo;{ENDING_CLOSING_QUOTE}&rdquo;
          </blockquote>
        </div>

        <footer className="flex justify-end border-t border-stone-800 pt-3">
          <button
            type="button"
            onClick={onClose}
            onMouseEnter={onButtonHover}
            className="min-h-[40px] px-5 py-2 bg-[#D95B16] hover:bg-[#EA6A22] border border-[#F59E0B] text-stone-950 text-xs font-bold uppercase tracking-wider cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Return
          </button>
        </footer>
      </div>
    </div>
  );
}
