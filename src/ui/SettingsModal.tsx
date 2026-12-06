import { GameSettings, ParticleDensity } from '../utils/storage';

interface SettingsModalProps {
  settings: GameSettings;
  isFullscreen: boolean;
  onUpdate: (partial: Partial<GameSettings>) => void;
  onToggleFullscreen: () => void;
  onReset: () => void;
  onClose: () => void;
  onButtonHover: () => void;
}

const DENSITY_OPTIONS: readonly { value: ParticleDensity; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export function SettingsModal({
  settings,
  isFullscreen,
  onUpdate,
  onToggleFullscreen,
  onReset,
  onClose,
  onButtonHover,
}: SettingsModalProps) {
  const formatPercent = (value: number): string => `${Math.round(value * 100)}%`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="absolute inset-0 z-20 flex items-center justify-center bg-[#090807]/84 p-4 sm:p-6 animate-eh-fade"
    >
      <div className="relative w-full max-w-xl bg-forged-panel border border-[#8C6239]/80 p-5 sm:p-7 shadow-2xl space-y-5 max-h-full overflow-y-auto animate-eh-panel">
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#D48349]/80" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#D48349]/80" />

        <header className="flex items-center justify-between gap-4 border-b border-stone-800 pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#D48349] font-semibold">
              Configuration
            </p>
            <h2 id="settings-title" className="font-display text-2xl font-bold text-stone-50 mt-1">
              Settings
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

        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="master-volume" className="text-stone-200 font-medium">
                Master Volume
              </label>
              <span className="font-mono-tabular text-xs text-amber-300">
                {formatPercent(settings.masterVolume)}
              </span>
            </div>
            <input
              id="master-volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(event) => onUpdate({ masterVolume: Number.parseFloat(event.target.value) })}
              className="w-full accent-[#D95B16] cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="music-volume" className="text-stone-200 font-medium">
                Music Volume
              </label>
              <span className="font-mono-tabular text-xs text-stone-400">
                {formatPercent(settings.musicVolume)} · No music track loaded yet
              </span>
            </div>
            <input
              id="music-volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(event) => onUpdate({ musicVolume: Number.parseFloat(event.target.value) })}
              className="w-full accent-[#8C6239] cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="sfx-volume" className="text-stone-200 font-medium">
                Sound Effects & Hearth Volume
              </label>
              <span className="font-mono-tabular text-xs text-amber-300">
                {formatPercent(settings.sfxVolume)}
              </span>
            </div>
            <input
              id="sfx-volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(event) => onUpdate({ sfxVolume: Number.parseFloat(event.target.value) })}
              className="w-full accent-[#D95B16] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-stone-800/80">
            <div>
              <p className="text-sm font-medium text-stone-200">Mute Audio</p>
              <p className="text-xs text-stone-400">Silence all synthesized game audio</p>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ muted: !settings.muted })}
              onMouseEnter={onButtonHover}
              aria-pressed={settings.muted}
              className={`min-h-[40px] px-4 py-2 border text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                settings.muted
                  ? 'bg-[#2A1710] border-[#D95B16]/75 text-amber-300'
                  : 'bg-[#1D1815] border-stone-700 text-stone-200 hover:border-[#B86B35]/70'
              }`}
            >
              {settings.muted ? 'Muted' : 'Active'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-stone-800/80">
            <div>
              <p className="text-sm font-medium text-stone-200">Particle Density</p>
              <p className="text-xs text-stone-400">Adjust floating ember and smoke count</p>
            </div>
            <div className="flex items-center gap-1 bg-[#110E0C] border border-stone-800 p-1">
              {DENSITY_OPTIONS.map((option) => {
                const active = settings.particleDensity === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onUpdate({ particleDensity: option.value })}
                    onMouseEnter={onButtonHover}
                    aria-pressed={active}
                    className={`min-h-[34px] px-3 py-1 text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#D95B16] text-stone-950'
                        : 'text-stone-300 hover:text-stone-100 hover:bg-[#1E1915]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-stone-800/80">
            <div>
              <p className="text-sm font-medium text-stone-200">Reduced Motion</p>
              <p className="text-xs text-stone-400">Disable menu parallax, gear rotation, and UI transitions</p>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ reducedMotion: !settings.reducedMotion })}
              onMouseEnter={onButtonHover}
              aria-pressed={settings.reducedMotion}
              className={`min-h-[40px] px-4 py-2 border text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                settings.reducedMotion
                  ? 'bg-[#2A1710] border-[#D95B16]/75 text-amber-300'
                  : 'bg-[#1D1815] border-stone-700 text-stone-200 hover:border-[#B86B35]/70'
              }`}
            >
              {settings.reducedMotion ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-stone-800/80">
            <div>
              <p className="text-sm font-medium text-stone-200">Display Mode</p>
              <p className="text-xs text-stone-400">Toggle browser fullscreen when permitted</p>
            </div>
            <button
              type="button"
              onClick={onToggleFullscreen}
              onMouseEnter={onButtonHover}
              aria-pressed={isFullscreen}
              className={`min-h-[40px] px-4 py-2 border text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                isFullscreen
                  ? 'bg-[#2A1710] border-[#D95B16]/75 text-amber-300'
                  : 'bg-[#1D1815] border-stone-700 text-stone-200 hover:border-[#B86B35]/70'
              }`}
            >
              {isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            </button>
          </div>
        </div>

        <footer className="flex items-center justify-between gap-4 border-t border-stone-800 pt-4">
          <button
            type="button"
            onClick={onReset}
            onMouseEnter={onButtonHover}
            className="min-h-[40px] px-4 py-2 border border-stone-700 hover:border-stone-500 text-stone-300 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Reset Settings
          </button>
          <button
            type="button"
            onClick={onClose}
            onMouseEnter={onButtonHover}
            className="min-h-[42px] px-6 py-2 bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px text-stone-950 text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Done
          </button>
        </footer>
      </div>
    </div>
  );
}
