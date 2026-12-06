import { GameSettings } from '../utils/storage';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (partial: Partial<GameSettings>) => void;
  onReset: () => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onUpdate, onReset, onClose }: SettingsModalProps) {
  const formatPercent = (value: number): string => `${Math.round(value * 100)}%`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="absolute inset-0 z-20 flex items-center justify-center bg-[#090807]/82 p-4 sm:p-8"
    >
      <div className="w-full max-w-lg bg-[#14110F] border border-[#8C6239]/70 p-6 sm:p-8 shadow-2xl space-y-6 max-h-full overflow-y-auto">
        <header className="flex items-center justify-between gap-4 border-b border-stone-800 pb-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-amber-400 font-medium">
              Configuration
            </p>
            <h2 id="settings-title" className="font-display text-2xl font-bold text-stone-50 mt-1">
              Settings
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

        <div className="space-y-5">
          <div className="space-y-2">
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

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="ambient-volume" className="text-stone-200 font-medium">
                Hearth Ambience
              </label>
              <span className="font-mono-tabular text-xs text-amber-300">
                {formatPercent(settings.ambientVolume)}
              </span>
            </div>
            <input
              id="ambient-volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.ambientVolume}
              onChange={(event) => onUpdate({ ambientVolume: Number.parseFloat(event.target.value) })}
              className="w-full accent-[#D95B16] cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="sfx-volume" className="text-stone-200 font-medium">
                Interface & Forge Effects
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

          <div className="flex items-center justify-between gap-4 pt-2 border-t border-stone-800/80">
            <div>
              <p className="text-sm font-medium text-stone-200">Audio Output</p>
              <p className="text-xs text-stone-400">Mute or restore synthesized forge sound</p>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ muted: !settings.muted })}
              aria-pressed={settings.muted}
              className={`min-h-[40px] px-4 py-2 border text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                settings.muted
                  ? 'bg-[#2A1710] border-[#D95B16]/70 text-amber-300'
                  : 'bg-[#1D1815] border-stone-700 text-stone-200 hover:border-[#B86B35]/70'
              }`}
            >
              {settings.muted ? 'Muted' : 'Active'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 pt-2 border-t border-stone-800/80">
            <div>
              <p className="text-sm font-medium text-stone-200">Ember Particle Density</p>
              <p className="text-xs text-stone-400">Lower particle count for calmer motion</p>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ reducedParticles: !settings.reducedParticles })}
              aria-pressed={settings.reducedParticles}
              className={`min-h-[40px] px-4 py-2 border text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                settings.reducedParticles
                  ? 'bg-[#2A1710] border-[#D95B16]/70 text-amber-300'
                  : 'bg-[#1D1815] border-stone-700 text-stone-200 hover:border-[#B86B35]/70'
              }`}
            >
              {settings.reducedParticles ? 'Reduced' : 'Standard'}
            </button>
          </div>
        </div>

        <footer className="flex items-center justify-between gap-4 border-t border-stone-800 pt-4">
          <button
            type="button"
            onClick={onReset}
            className="min-h-[40px] px-4 py-2 border border-stone-700 hover:border-stone-500 text-stone-300 text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Reset Defaults
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2 bg-[#D95B16] hover:bg-[#EA6A22] text-stone-950 text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Save & Close
          </button>
        </footer>
      </div>
    </div>
  );
}
