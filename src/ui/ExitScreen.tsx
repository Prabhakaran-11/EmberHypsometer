interface ExitScreenProps {
  onReturnToMenu: () => void;
  onButtonHover: () => void;
}

export function ExitScreen({ onReturnToMenu, onButtonHover }: ExitScreenProps) {
  return (
    <div
      role="region"
      aria-label="Session Ended"
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#090807]/92 p-6 animate-eh-fade"
    >
      <div className="relative w-full max-w-md bg-forged-panel border border-[#8C6239]/75 p-7 shadow-2xl text-center space-y-5 animate-eh-panel">
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D48349]/80" />

        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.22em] text-[#D48349] font-semibold">
            Hearth Banked
          </p>
          <h2 className="font-display text-2xl font-bold text-stone-50">
            Session Ended
          </h2>
          <p className="text-sm leading-relaxed text-stone-300 pt-1">
            Thank you for visiting Ember Hypsometer. Because web browsers restrict closing tabs automatically, you may close this tab safely or return to the main menu.
          </p>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={onReturnToMenu}
            onMouseEnter={onButtonHover}
            className="min-h-[44px] px-6 py-2.5 bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px text-stone-950 text-sm font-semibold tracking-wide transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Return to Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
