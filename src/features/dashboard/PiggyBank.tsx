import { cn } from '@/lib/cn';
import type { PiggyMood } from './piggyMood';

const BODY = '#F6AFC0';
const SHADE = '#EC93AA';
const DEEP = '#B85470';
const INK = '#4A1D35';

/** A decorative piggy bank whose face, and motion, follow `mood`. */
export function PiggyBank({ mood, className }: { mood: PiggyMood; className?: string }) {
  return (
    <svg
      viewBox="0 0 140 112"
      aria-hidden="true"
      data-mood={mood}
      className={cn('overflow-visible', className)}
    >
      <ellipse cx="70" cy="105" rx="42" ry="5" fill="#000" opacity="0.25" />
      <g className={mood === 'happy' ? 'pig-bob' : mood === 'broke' ? 'pig-shake' : undefined}>
        {/* tail and legs, behind the body */}
        <path
          d="M28 56c-11-1-13-12-5-14 7-2 7 9-1 9"
          fill="none"
          stroke={SHADE}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <rect x="42" y="78" width="15" height="22" rx="6" fill={SHADE} />
        <rect x="84" y="78" width="15" height="22" rx="6" fill={SHADE} />

        <ellipse cx="70" cy="58" rx="45" ry="35" fill={BODY} />
        <ellipse cx="60" cy="45" rx="26" ry="13" fill="#fff" opacity="0.28" />
        <path d="M82 31 93 10l10 23z" fill={SHADE} strokeLinejoin="round" />
        <rect x="56" y="25" width="22" height="4.5" rx="2.25" fill={DEEP} />

        {/* snout */}
        <ellipse cx="114" cy="61" rx="13" ry="11" fill={SHADE} />
        <ellipse cx="110" cy="61" rx="2.4" ry="3.4" fill={DEEP} />
        <ellipse cx="118" cy="61" rx="2.4" ry="3.4" fill={DEEP} />

        <Face mood={mood} />
      </g>

      {mood === 'happy' && (
        <g className="pig-coin">
          <circle cx="67" cy="6" r="8" fill="#FCD535" stroke="#F0B90B" strokeWidth="2" />
          <path d="M67 2v8" stroke="#B8860B" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {mood === 'worried' && (
        <path className="pig-drip" d="M86 18c-4 6-5 9-2 11s6-1 5-4z" fill="#8FD0FF" />
      )}
    </svg>
  );
}

function Face({ mood }: { mood: PiggyMood }) {
  const line = { fill: 'none', stroke: INK, strokeWidth: 3, strokeLinecap: 'round' } as const;
  switch (mood) {
    case 'happy':
      return (
        <>
          <path d="M92 47q5-6 10 0" {...line} />
          <circle cx="96" cy="68" r="6" fill="#FF7E9D" opacity="0.55" />
          <path d="M98 76q6 6 12 0" {...line} />
        </>
      );
    case 'okay':
      return (
        <>
          <circle cx="97" cy="45" r="4" fill={INK} />
          <circle cx="98.4" cy="43.6" r="1.2" fill="#fff" />
          <circle cx="96" cy="68" r="5" fill="#FF7E9D" opacity="0.4" />
          <path d="M99 77q5 3 10 0" {...line} />
        </>
      );
    case 'worried':
      return (
        <>
          <path d="M91 37q6-5 12-1" {...line} />
          <circle cx="97" cy="46" r="4" fill={INK} />
          <circle cx="98.4" cy="44.6" r="1.2" fill="#fff" />
          <path d="M97 78q3-3 6 0t6 0" {...line} />
        </>
      );
    case 'broke':
      return (
        <>
          <path d="M58 26l7 13-8 10 9 11-7 13" {...line} stroke={DEEP} />
          <path d="M90 36l14 5" {...line} />
          <circle cx="97" cy="47" r="3.6" fill={INK} />
          <path d="M98 81q6-6 12 0" {...line} />
        </>
      );
  }
}
