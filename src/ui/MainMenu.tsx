import { GAME_PHASE, GAME_VERSION } from '../utils/constants';

interface MainMenuProps {
  hasSaveData: boolean;
  onNewGame: () => void;
  onContinue: () => void;
  onHowToPlay: () => void;
  onSettings: () => void;
}

export function MainMenu({
  hasSaveData,
  onNewGame,
  onContinue,
  onHowToPlay,
  onSettings,
}: MainMenuProps) {
  return (
    <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-10 md:p-12 pointer-events-none select-none">
      <div className="flex items-start justify-end">
        <span className="font-mono-tabular text-xs tracking-wider text-stone-400">
          v{GAME_VERSION} · {GAME_PHASE}
        </span>
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 my-auto">
        <div className="hidden md:block max-w-xs space-y-2 pb-2">
          <p className="text-xs tracking-[0.18em] uppercase text-amber-400/90 font-medium">
            Barometric Forge Puzzle
          </p>
          <p className="text-sm leading-relaxed text-stone-300/90">
            Tend the cinder-hearth, balance charcoal drafts, and measure mountain elevation through boiling barometric tubes.
          </p>
        </div>

        <nav
          aria-label="Main Menu"
          className="pointer-events-auto w-full max-w-sm bg-[#120F0D]/88 border border-[#8C6239]/55 p-6 sm:p-7 shadow-2xl space-y-6"
        >
          <header className="space-y-2 border-b border-stone-800/90 pb-5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[0.06em] text-stone-50 leading-tight">
              EMBER HYPSOMETER
            </h1>
            <p className="text-xs text-stone-400 tracking-wide">
              Two-stage forge craft and elevation calibration
            </p>
          </header>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={onNewGame}
              className="w-full min-h-[44px] px-5 py-2.5 bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px text-stone-950 font-semibold text-sm tracking-wide transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 cursor-pointer whitespace-nowrap"
            >
              New Game
            </button>

            <button
              type="button"
              onClick={onContinue}
              disabled={!hasSaveData}
              aria-disabled={!hasSaveData}
              title={hasSaveData ? 'Resume your saved forge session' : 'No saved data available yet'}
              className={`w-full min-h-[44px] px-5 py-2.5 border text-sm font-medium tracking-wide transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap flex items-center justify-between ${
                hasSaveData
                  ? 'bg-[#1D1815] hover:bg-[#29221D] border-[#B86B35]/70 text-stone-100 cursor-pointer'
                  : 'bg-[#161311]/70 border-stone-800 text-stone-500 cursor-not-allowed'
              }`}
            >
              <span>Continue</span>
              {!hasSaveData && (
                <span className="text-[11px] font-normal text-stone-500">
                  No Save Data
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onHowToPlay}
              className="w-full min-h-[44px] px-5 py-2.5 bg-[#1B1714] hover:bg-[#27201C] border border-stone-700/80 hover:border-[#B86B35]/70 text-stone-200 text-sm font-medium tracking-wide transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 cursor-pointer whitespace-nowrap"
            >
              How to Play
            </button>

            <button
              type="button"
              onClick={onSettings}
              className="w-full min-h-[44px] px-5 py-2.5 bg-[#1B1714] hover:bg-[#27201C] border border-stone-700/80 hover:border-[#B86B35]/70 text-stone-200 text-sm font-medium tracking-wide transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 cursor-pointer whitespace-nowrap"
            >
              Settings
            </button>
          </div>
        </nav>
      </div>

      <footer className="flex items-center justify-between text-xs text-stone-500">
        <span>Press Esc in forge preview to open the pause menu</span>
        <span className="font-mono-tabular">1280 × 720 Logical Canvas</span>
      </footer>
    </div>
  );
}
