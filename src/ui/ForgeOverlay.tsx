import { GameState } from '../engine/types';

interface ForgeOverlayProps {
  gameState: GameState;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onResume: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  onReturnToMenu: () => void;
}

export function ForgeOverlay({
  gameState,
  muted,
  onToggleMute,
  onPause,
  onResume,
  onOpenHowToPlay,
  onOpenSettings,
  onReturnToMenu,
}: ForgeOverlayProps) {
  const isPaused = gameState === 'PAUSED';

  return (
    <div className="absolute inset-0 pointer-events-none select-none flex flex-col justify-between p-4 sm:p-6">
      <header className="flex items-center justify-between gap-4">
        <div className="px-3.5 py-2 bg-[#120F0D]/80 border border-[#8C6239]/45 text-xs tracking-wide text-stone-200">
          Blacksmith Forge · Preview
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[40px] px-3.5 py-2 bg-[#14110F]/88 hover:bg-[#231D19] border border-stone-700/90 hover:border-[#B86B35]/70 text-stone-200 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            {muted ? 'Audio: Muted' : 'Audio: On'}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[40px] px-3.5 py-2 bg-[#14110F]/88 hover:bg-[#231D19] border border-stone-700/90 hover:border-[#B86B35]/70 text-stone-200 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Settings
          </button>
          <button
            type="button"
            onClick={onPause}
            className="min-h-[40px] px-4 py-2 bg-[#D95B16] hover:bg-[#EA6A22] text-stone-950 text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Pause
          </button>
        </div>
      </header>

      <footer className="flex items-center justify-between text-xs text-stone-300/80">
        <span>Hover workshop fixtures to inspect · Click furnace to stir embers</span>
        <span className="font-mono-tabular text-stone-400">Esc: Pause</span>
      </footer>

      {isPaused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-title"
          className="pointer-events-auto absolute inset-0 z-10 flex items-center justify-center bg-[#090807]/78 p-4"
        >
          <div className="w-full max-w-xs bg-[#14110F] border border-[#8C6239]/70 p-6 shadow-2xl space-y-5">
            <header className="border-b border-stone-800 pb-3 text-center">
              <h2 id="pause-title" className="font-display text-xl font-bold text-stone-50 tracking-wider">
                Paused
              </h2>
            </header>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="w-full min-h-[44px] px-4 py-2 bg-[#D95B16] hover:bg-[#EA6A22] text-stone-950 text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onOpenHowToPlay}
                className="w-full min-h-[44px] px-4 py-2 bg-[#1B1714] hover:bg-[#27201C] border border-stone-700 text-stone-200 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                How to Play
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="w-full min-h-[44px] px-4 py-2 bg-[#1B1714] hover:bg-[#27201C] border border-stone-700 text-stone-200 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Settings
              </button>
              <button
                type="button"
                onClick={onReturnToMenu}
                className="w-full min-h-[44px] px-4 py-2 bg-[#161311] hover:bg-[#241A15] border border-stone-800 hover:border-[#D95B16]/60 text-stone-300 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              >
                Return to Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
