import { useEffect, useRef, useState } from 'react';
import { StarRankTitle, StarRating } from '../progression/LevelResult';

interface StarRatingDisplayProps {
  stars: StarRating;
  rankTitle: StarRankTitle;
  reducedMotion: boolean;
  onStarReveal?: (starIndex: number) => void;
}

export function StarRatingDisplay({
  stars,
  rankTitle,
  reducedMotion,
  onStarReveal,
}: StarRatingDisplayProps) {
  const [revealedCount, setRevealedCount] = useState<number>(() => (reducedMotion ? stars : 0));
  const onStarRevealRef = useRef(onStarReveal);
  onStarRevealRef.current = onStarReveal;

  useEffect(() => {
    if (reducedMotion) {
      setRevealedCount(stars);
      return;
    }

    setRevealedCount(0);
    const timers: number[] = [];
    for (let idx = 1; idx <= stars; idx += 1) {
      const delayMs = idx * 260;
      const timer = window.setTimeout(() => {
        setRevealedCount(idx);
        onStarRevealRef.current?.(idx);
      }, delayMs);
      timers.push(timer);
    }

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [stars, reducedMotion]);

  return (
    <div
      className="flex flex-col items-center justify-center gap-2.5 py-2"
      aria-label={`Performance Rating: ${stars} out of 3 stars — ${rankTitle}`}
    >
      <div className="flex items-center justify-center gap-4 sm:gap-5">
        {[1, 2, 3].map((slot) => {
          const earned = slot <= stars;
          const visible = earned && slot <= revealedCount;
          const scaleClass = reducedMotion
            ? ''
            : visible
              ? 'scale-100 opacity-100 transition-all duration-300'
              : earned
                ? 'scale-50 opacity-25 transition-all duration-300'
                : 'scale-95 opacity-45';

          return (
            <div
              key={slot}
              className={`relative flex flex-col items-center ${scaleClass}`}
            >
              {/* Engraved brass star emblem */}
              <div
                className={`relative flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 border-2 ${
                  visible
                    ? 'bg-gradient-to-b from-[#402813] via-[#27180B] to-[#160D06] border-[#E3A857] shadow-[0_0_24px_rgba(245,158,11,0.35)]'
                    : 'bg-[#14100D] border-stone-700/80'
                }`}
              >
                <svg
                  width="38"
                  height="38"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className={visible ? 'drop-shadow-[0_0_8px_rgba(251,191,36,0.55)]' : ''}
                >
                  <polygon
                    points="12,2.2 14.9,8.1 21.4,9 16.7,13.6 17.8,20 12,17 6.2,20 7.3,13.6 2.6,9 9.1,8.1"
                    fill={visible ? '#F59E0B' : '#26211D'}
                    stroke={visible ? '#FDE68A' : '#57534E'}
                    strokeWidth="1.35"
                    strokeLinejoin="round"
                  />
                  {visible && (
                    <polygon
                      points="12,5 13.7,8.7 17.7,9.2 14.8,12 15.5,16 12,14.1 8.5,16 9.2,12 6.3,9.2 10.3,8.7"
                      fill="#FEF3C7"
                      opacity="0.45"
                    />
                  )}
                </svg>
              </div>
              <span
                className={`mt-1 font-mono-tabular text-[10px] uppercase tracking-wider ${
                  visible ? 'text-amber-300 font-semibold' : 'text-stone-500'
                }`}
              >
                Star {slot}
              </span>
            </div>
          );
        })}
      </div>

      <div className="px-4 py-1 border border-[#8C6239]/80 bg-[#1B130C] text-center">
        <span className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#D48349] block">
          Artificer Rank Awarded
        </span>
        <span className="font-display text-base sm:text-lg font-bold text-amber-200 tracking-wide">
          {rankTitle}
        </span>
      </div>
    </div>
  );
}
