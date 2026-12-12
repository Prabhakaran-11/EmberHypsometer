import { useEffect, useState } from 'react';
import {
  ENDING_SCENES,
  EndingSceneKey,
  EndingSequenceSnapshot,
} from '../progression/EndingSequenceController';

interface GameEndingScreenProps {
  ending: EndingSequenceSnapshot;
  reducedMotion: boolean;
  onNext: () => void;
  onPrev: () => void;
  onGoToScene: (index: number) => void;
  onSkip: () => void;
  onFinishToResults: () => void;
  onButtonHover: () => void;
}

function EndingSceneArtwork({ sceneKey }: { sceneKey: EndingSceneKey }) {
  switch (sceneKey) {
    case 'mountain_furnace':
      return (
        <svg viewBox="0 0 640 280" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="eh-sky-1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0C1322" />
              <stop offset="65%" stopColor="#1E2C42" />
              <stop offset="100%" stopColor="#35251A" />
            </linearGradient>
            <radialGradient id="eh-hearth-glow" cx="50%" cy="65%" r="42%">
              <stop offset="0%" stopColor="#FFB347" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#D95B16" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#D95B16" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="640" height="280" fill="url(#eh-sky-1)" />
          <polygon points="0,240 110,115 225,215 340,95 470,210 565,120 640,215 640,280 0,280" fill="#182231" />
          <polygon points="340,95 375,140 352,140 340,126 322,144 306,138" fill="#DCE8F4" opacity="0.85" />
          <polygon points="110,115 134,146 118,144 106,134 92,148" fill="#DCE8F4" opacity="0.7" />
          <rect x="210" y="138" width="220" height="122" fill="#2A2420" stroke="#7A542E" strokeWidth="3" />
          <path d="M 255 260 L 255 190 A 65 55 0 0 1 385 190 L 385 260 Z" fill="#120C09" stroke="#C88A4B" strokeWidth="3" />
          <ellipse cx="320" cy="222" rx="95" ry="62" fill="url(#eh-hearth-glow)" />
          <path d="M 278 250 Q 300 186 320 218 Q 338 176 362 250 Z" fill="#F59E0B" />
          <path d="M 294 250 Q 312 208 320 228 Q 330 202 346 250 Z" fill="#FFF3C4" />
          <circle cx="290" cy="176" r="2.5" fill="#FBBF24" />
          <circle cx="348" cy="166" r="2" fill="#F97316" />
          <circle cx="324" cy="154" r="2.2" fill="#FDE68A" />
        </svg>
      );

    case 'brass_gears_snow':
      return (
        <svg viewBox="0 0 640 280" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="eh-sky-2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0E1726" />
              <stop offset="100%" stopColor="#1D2B3D" />
            </linearGradient>
          </defs>
          <rect width="640" height="280" fill="url(#eh-sky-2)" />
          {/* Gear 1 */}
          <g transform="translate(215, 145)">
            <circle r="68" fill="#5A3C1E" stroke="#E3A857" strokeWidth="6" strokeDasharray="14 8" />
            <circle r="48" fill="#231810" stroke="#C88A4B" strokeWidth="4" />
            <line x1="-48" y1="0" x2="48" y2="0" stroke="#C88A4B" strokeWidth="6" />
            <line x1="0" y1="-48" x2="0" y2="48" stroke="#C88A4B" strokeWidth="6" />
            <circle r="14" fill="#E3A857" />
          </g>
          {/* Gear 2 */}
          <g transform="translate(342, 130)">
            <circle r="52" fill="#6F4C26" stroke="#F59E0B" strokeWidth="6" strokeDasharray="12 7" />
            <circle r="34" fill="#1C140E" stroke="#D48349" strokeWidth="3.5" />
            <line x1="-34" y1="0" x2="34" y2="0" stroke="#D48349" strokeWidth="5" />
            <line x1="0" y1="-34" x2="0" y2="34" stroke="#D48349" strokeWidth="5" />
            <circle r="11" fill="#F59E0B" />
          </g>
          {/* Gear 3 */}
          <g transform="translate(442, 174)">
            <circle r="42" fill="#52371C" stroke="#E3A857" strokeWidth="5" strokeDasharray="10 6" />
            <circle r="26" fill="#19120D" stroke="#C88A4B" strokeWidth="3" />
            <circle r="9" fill="#E3A857" />
          </g>
          {/* Snow flakes */}
          <g fill="#E2EEF9" opacity="0.85">
            <circle cx="80" cy="48" r="3" />
            <circle cx="145" cy="90" r="2.2" />
            <circle cx="265" cy="54" r="2.8" />
            <circle cx="490" cy="66" r="3" />
            <circle cx="560" cy="112" r="2.4" />
            <circle cx="515" cy="222" r="2.6" />
            <circle cx="110" cy="210" r="2.8" />
          </g>
        </svg>
      );

    case 'rising_steam_peaks':
      return (
        <svg viewBox="0 0 640 280" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="eh-sky-3" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#122036" />
              <stop offset="65%" stopColor="#263B54" />
              <stop offset="100%" stopColor="#46372C" />
            </linearGradient>
          </defs>
          <rect width="640" height="280" fill="url(#eh-sky-3)" />
          <polygon points="0,250 130,110 265,230 390,78 525,220 640,135 640,280 0,280" fill="#1C293B" />
          <polygon points="390,78 430,128 405,126 390,110 370,130 352,126" fill="#E5EFF8" opacity="0.9" />
          {/* Three barometric glass tubes */}
          {[225, 320, 415].map((cx) => (
            <g key={cx}>
              <rect x={cx - 18} y="128" width="36" height="122" rx="6" fill="#132230" stroke="#C88A4B" strokeWidth="3" />
              <rect x={cx - 13} y="168" width="26" height="78" fill="#5BB5E8" opacity="0.72" />
              <circle cx={cx - 4} cy="220" r="3" fill="#E0F4FF" />
              <circle cx={cx + 5} cy="196" r="2.5" fill="#E0F4FF" />
              <circle cx={cx} cy="176" r="3" fill="#FFFFFF" />
              <path
                d={`M ${cx} 122 C ${cx - 18} 96, ${cx + 22} 72, ${cx - 4} 38`}
                fill="none"
                stroke="#E2EFFA"
                strokeWidth="5"
                strokeLinecap="round"
                opacity="0.55"
              />
            </g>
          ))}
        </svg>
      );

    case 'calibrated_hypsometer':
      return (
        <svg viewBox="0 0 640 280" className="w-full h-full" aria-hidden="true">
          <rect width="640" height="280" fill="#121419" />
          {/* Brass frame */}
          <rect x="260" y="28" width="120" height="224" rx="8" fill="#231910" stroke="#E3A857" strokeWidth="4" />
          <rect x="306" y="48" width="28" height="182" rx="12" fill="#0F141A" stroke="#C88A4B" strokeWidth="2.5" />
          {/* Mercury / spirit column */}
          <rect x="313" y="88" width="14" height="136" rx="6" fill="#EA580C" />
          <circle cx="320" cy="222" r="15" fill="#F97316" stroke="#FDE68A" strokeWidth="2" />
          {/* Graduated ticks */}
          {[62, 82, 102, 122, 142, 162, 182].map((y) => (
            <g key={y} stroke="#E3A857" strokeWidth="2">
              <line x1="274" y1={y} x2="298" y2={y} />
              <line x1="342" y1={y} x2="366" y2={y} />
            </g>
          ))}
          {/* Reference markers */}
          <text x="125" y="94" fill="#FDE68A" fontSize="14" fontFamily="monospace">
            90.0 °C · 70.1 kPa
          </text>
          <line x1="252" y1="88" x2="306" y2="88" stroke="#34D399" strokeWidth="2" strokeDasharray="4 3" />
          <text x="404" y="138" fill="#93C5FD" fontSize="13" fontFamily="monospace">
            0°C &amp; 100°C CERTIFIED
          </text>
          <text x="404" y="160" fill="#6EE7B7" fontSize="13" fontFamily="monospace">
            CALIBRATION VERIFIED
          </text>
        </svg>
      );

    case 'journal_elevation':
      return (
        <svg viewBox="0 0 640 280" className="w-full h-full" aria-hidden="true">
          <rect width="640" height="280" fill="#130E0A" />
          {/* Open parchment journal */}
          <rect x="92" y="34" width="228" height="212" fill="#EFE0BE" stroke="#7A542E" strokeWidth="3" />
          <rect x="320" y="34" width="228" height="212" fill="#F5E9CB" stroke="#7A542E" strokeWidth="3" />
          <line x1="320" y1="34" x2="320" y2="246" stroke="#5C3D1E" strokeWidth="4" />
          {/* Left page mountain profile */}
          <polygon points="116,198 175,112 224,158 262,86 300,198" fill="#8C6239" opacity="0.35" />
          <polyline points="116,198 175,112 224,158 262,86 300,198" fill="none" stroke="#5C3D1E" strokeWidth="2.5" />
          <circle cx="175" cy="146" r="4" fill="#D95B16" />
          <circle cx="262" cy="86" r="5" fill="#7C1D13" />
          <text x="116" y="64" fill="#3B2512" fontSize="12" fontFamily="serif" fontWeight="bold">
            HYPSOMETRIC SURVEY
          </text>
          <text x="116" y="220" fill="#5C4026" fontSize="11" fontFamily="monospace">
            FOOTHILL ~1000m → RIDGE ~3000m
          </text>
          {/* Right page ink lines & wax seal */}
          <text x="342" y="68" fill="#3B2512" fontSize="12" fontFamily="serif" fontWeight="bold">
            ELEVATION CONFIRMED
          </text>
          <line x1="342" y1="92" x2="520" y2="92" stroke="#7A542E" strokeWidth="1.5" />
          <line x1="342" y1="114" x2="508" y2="114" stroke="#7A542E" strokeWidth="1.5" />
          <line x1="342" y1="136" x2="495" y2="136" stroke="#7A542E" strokeWidth="1.5" />
          <circle cx="484" cy="198" r="24" fill="#8F2418" stroke="#5C130B" strokeWidth="3" />
          <circle cx="484" cy="198" r="17" fill="none" stroke="#F5D393" strokeWidth="1.5" strokeDasharray="3 2" />
          <text x="484" y="203" textAnchor="middle" fill="#FDE68A" fontSize="11" fontFamily="serif" fontWeight="bold">
            SEAL
          </text>
        </svg>
      );
  }
}

export function GameEndingScreen({
  ending,
  reducedMotion,
  onNext,
  onPrev,
  onGoToScene,
  onSkip,
  onFinishToResults,
  onButtonHover,
}: GameEndingScreenProps) {
  const [autoAdvancePaused, setAutoAdvancePaused] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion || autoAdvancePaused || ending.isLastScene) {
      return;
    }
    const timer = window.setTimeout(() => {
      onNext();
    }, ending.currentScene.durationMs);
    return () => window.clearTimeout(timer);
  }, [
    autoAdvancePaused,
    ending.currentScene.durationMs,
    ending.currentSceneIndex,
    ending.isLastScene,
    onNext,
    reducedMotion,
  ]);

  const handleManualAction = (fn: () => void): void => {
    setAutoAdvancePaused(true);
    fn();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ending-scene-title"
      className={`pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#06070A]/95 p-3 sm:p-6 ${
        reducedMotion ? '' : 'animate-eh-fade'
      }`}
    >
      <div className="relative w-full max-w-4xl max-h-full overflow-y-auto bg-gradient-to-b from-[#161922] via-[#111217] to-[#0A0A0D] border-2 border-[#C88A4B] shadow-[0_28px_90px_rgba(0,0,0,0.95)] p-5 sm:p-7 space-y-5">
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-4 h-4 border-t-2 border-l-2 border-[#E3A857]" />
        <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-4 h-4 border-t-2 border-r-2 border-[#E3A857]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 w-4 h-4 border-b-2 border-l-2 border-[#E3A857]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 right-1.5 w-4 h-4 border-b-2 border-r-2 border-[#E3A857]" />

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8C6239]/60 pb-3">
          <div>
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.24em] text-[#E3A857] font-bold">
              Ember Hypsometer · Epilogue · {ending.currentScene.chapterLabel}
            </p>
            <h2
              id="ending-scene-title"
              className="font-display text-xl sm:text-2xl font-bold text-amber-50 mt-0.5"
            >
              {ending.currentScene.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => handleManualAction(onSkip)}
            onMouseEnter={onButtonHover}
            className="min-h-[36px] px-3.5 py-1.5 bg-[#1B1714] hover:bg-[#29221C] border border-stone-700 hover:border-[#D48349] text-stone-300 text-xs font-semibold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            Skip Ending
          </button>
        </header>

        {/* Scene Illustration Frame */}
        <div className="relative aspect-[16/7] w-full border-2 border-[#8C6239]/80 bg-[#0B0C10] overflow-hidden shadow-inner">
          <EndingSceneArtwork sceneKey={ending.currentScene.key} />
        </div>

        {/* Narrative Caption & Closing Quote */}
        <div className="space-y-3 text-center max-w-2xl mx-auto">
          <p className="text-sm sm:text-base text-stone-200 leading-relaxed">
            {ending.currentScene.caption}
          </p>

          {ending.isLastScene && (
            <blockquote className="border-y border-[#C88A4B]/70 py-3 px-4 font-display italic text-base sm:text-lg text-amber-200 bg-[#1B140E]/75">
              &ldquo;{ending.closingQuote}&rdquo;
            </blockquote>
          )}
        </div>

        {/* Scene Step Indicators */}
        <div className="flex items-center justify-center gap-2" role="tablist" aria-label="Ending scenes">
          {ENDING_SCENES.map((scene) => {
            const active = scene.index === ending.currentSceneIndex;
            return (
              <button
                key={scene.key}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`${scene.chapterLabel}: ${scene.title}`}
                onClick={() => handleManualAction(() => onGoToScene(scene.index))}
                onMouseEnter={onButtonHover}
                className={`min-h-[30px] px-2.5 py-1 border font-mono-tabular text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#F59E0B] bg-[#362312] text-amber-200'
                    : 'border-stone-700 bg-[#141316] text-stone-400 hover:text-stone-200'
                } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
              >
                {['I', 'II', 'III', 'IV', 'V'][scene.index]}
              </button>
            );
          })}
        </div>

        {/* Navigation Controls */}
        <footer className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#8C6239]/60 pt-4">
          <button
            type="button"
            disabled={ending.isFirstScene}
            onClick={() => handleManualAction(onPrev)}
            onMouseEnter={!ending.isFirstScene ? onButtonHover : undefined}
            className={`min-h-[40px] px-4 py-2 border text-xs font-semibold uppercase tracking-wider whitespace-nowrap ${
              ending.isFirstScene
                ? 'border-stone-800 bg-[#131214] text-stone-600 cursor-not-allowed'
                : 'border-stone-700 bg-[#1D1815] hover:bg-[#2A221C] text-stone-200 cursor-pointer'
            } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400`}
          >
            Previous Scene
          </button>

          {ending.isLastScene ? (
            <button
              type="button"
              onClick={() => handleManualAction(onFinishToResults)}
              onMouseEnter={onButtonHover}
              className="min-h-[44px] px-6 py-2.5 bg-[#D95B16] hover:bg-[#EA6A22] active:translate-y-px border border-[#F59E0B] text-stone-950 text-xs sm:text-sm font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Continue to Final Results
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleManualAction(onNext)}
              onMouseEnter={onButtonHover}
              className="min-h-[42px] px-5 py-2 bg-[#D95B16] hover:bg-[#EA6A22] border border-[#F59E0B] text-stone-950 text-xs font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              Next Scene →
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
