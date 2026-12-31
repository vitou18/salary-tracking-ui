import { cn } from '@/lib/cn';
import type { MoneyMood } from './moneyMood';

const SKIN = '#E2A47C';
const SKIN_SHADE = '#C98760';
const INK = '#24160F';
const HAIR = '#2B1A12';
const CURL = '#4A3326';
const GREY = '#E4E0DA';
const SHIRT = '#5B4FCF';
const SHIRT_EDGE = '#7A70E0';
const STRAP = '#2A2350';
const LIPS = '#B5645A';
const MOUTH = '#7A1F2B';
const TEAR = '#8FD0FF';

/** A small, repeatable jitter, so the curls look scattered but never move between renders. */
const jitter = (i: number) => ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 2 - 1;

/** The fluffy crop: a dome wider than the head, with a bumpy edge. */
const DOME: [number, number, number][] = Array.from({ length: 13 }, (_, i) => {
  const t = Math.PI + (Math.PI * i) / 12;
  return [60 + Math.cos(t) * 33, 38 + Math.sin(t) * 27, 7 + jitter(i) * 1.2];
});

/** The fringe: a nearly straight edge across the forehead. */
const FRINGE: [number, number][] = Array.from({ length: 11 }, (_, i) => [30 + i * 6, 43]);

/** Curl marks scattered inside the dome. */
const CURLS: [number, number][] = (() => {
  const out: [number, number][] = [];
  let i = 0;
  for (let y = 14; y <= 40; y += 4) {
    for (let x = 27; x <= 93; x += 5) {
      i++;
      const cx = x + jitter(i) * 1.8;
      const cy = y + jitter(i + 99) * 1.5;
      const dx = (cx - 60) / 33;
      const dy = (cy - 40) / 28;
      if (dx * dx + dy * dy <= 0.92) out.push([cx, cy]);
    }
  }
  return out;
})();

/**
 * A decorative face that feels the month: a young man with a fluffy curly crop, grinning with
 * plenty left; the curls thin out and the look turns worried as the money runs out, and he is
 * nearly bald and crying when it is gone. The card around it says the same in words. `bust`
 * draws the shoulders; without it, only the head (the scale's marker).
 */
export function MoneyFace({
  mood,
  bust = true,
  className,
}: {
  mood: MoneyMood;
  bust?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox={bust ? '0 0 120 120' : '20 8 80 80'}
      aria-hidden="true"
      data-mood={mood}
      className={cn('overflow-visible', className)}
    >
      {bust && <circle cx="60" cy="58" r="52" fill="#fff" opacity="0.1" />}
      <g
        className={
          bust ? (mood === 'rich' ? 'face-bob' : mood === 'broke' ? 'face-shake' : undefined) : ''
        }
      >
        {bust && (
          <>
            <path d="M12 122q3-30 48-33q45 3 48 33z" fill={SHIRT} />
            <rect x="51" y="72" width="18" height="20" rx="6" fill={SKIN_SHADE} />
            {/* crew neck and a bag strap over one shoulder */}
            <path d="M47 89q13 9 26 0" fill="none" stroke={SHIRT_EDGE} strokeWidth="3.5" />
            <path d="M84 92q6 14 6 30h8q0-18-7-31z" fill={STRAP} />
          </>
        )}
        {/* short sides, behind the head */}
        <g
          fill={mood === 'broke' ? GREY : HAIR}
          opacity={mood === 'nearly' || mood === 'over' ? 0.85 : 1}
        >
          <ellipse cx="32" cy="47" rx="4.5" ry="9" />
          <ellipse cx="88" cy="47" rx="4.5" ry="9" />
        </g>
        <ellipse cx="31" cy="57" rx="5" ry="7" fill={SKIN_SHADE} />
        <ellipse cx="89" cy="57" rx="5" ry="7" fill={SKIN_SHADE} />
        <path
          d="M31 50q0-33 29-33q29 0 29 33q0 18-10 28q-8 8-19 8t-19-8q-10-10-10-28z"
          fill={SKIN}
        />
        <Hair mood={mood} />
        <path
          d="M60 55q-3 8 0 10"
          fill="none"
          stroke={SKIN_SHADE}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <Face mood={mood} />
      </g>
      {bust && mood === 'nearly' && (
        <path className="face-drip" d="M84 28c-4 6-5 9-2 11s6-1 5-4z" fill={TEAR} />
      )}
    </svg>
  );
}

function Curls({
  every = 1,
  color,
  width = 1.4,
}: {
  every?: number;
  color: string;
  width?: number;
}) {
  return (
    <path
      d={CURLS.filter((_, i) => i % every === 0)
        .map(([x, y]) => `M${(x - 1.8).toFixed(1)} ${y.toFixed(1)}a1.9 1.9 0 1 1 3 1.4`)
        .join('')}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
    />
  );
}

function Hair({ mood }: { mood: MoneyMood }) {
  switch (mood) {
    case 'rich':
    case 'good':
    case 'nervous':
      return (
        <g>
          <g fill={HAIR}>
            <path d="M26 44q-4-33 34-33q38 0 34 33z" />
            {DOME.map(([x, y, r], i) => (
              <circle key={i} cx={x} cy={y} r={r} />
            ))}
            {FRINGE.map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="3.4" />
            ))}
          </g>
          <Curls color={CURL} />
          {mood === 'rich' && (
            // a few flyaways: the hair has had a good month too
            <path
              d="M42 9l-3-6M60 5v-6M78 9l3-6M93 22l6-3M27 22l-6-3"
              fill="none"
              stroke={HAIR}
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          )}
        </g>
      );
    case 'nearly':
      // thinning: a sparse crop with skin showing through
      return (
        <g>
          <path d="M28 44q-3-30 32-30q35 0 32 30z" fill={HAIR} opacity="0.45" />
          <Curls every={2} color={HAIR} width={2.2} />
        </g>
      );
    case 'over':
      // half the curls gone since "nearly"
      return <Curls every={4} color={HAIR} width={2.2} />;
    case 'broke':
      // a last few grey curls
      return <Curls every={6} color={GREY} width={1.8} />;
  }
}

function Face({ mood }: { mood: MoneyMood }) {
  const line = { fill: 'none', stroke: INK, strokeWidth: 2.4, strokeLinecap: 'round' } as const;
  const brow = { ...line, strokeWidth: 2.2 };
  // almond eyes
  const eyes = (
    <g fill={INK}>
      <path d="M44 55q5-4.5 10 0q-5 3.5-10 0z" />
      <path d="M66 55q5-4.5 10 0q-5 3.5-10 0z" />
    </g>
  );
  const blush = (
    <>
      <circle cx="42" cy="65" r="4.5" fill="#F27B7B" opacity="0.3" />
      <circle cx="78" cy="65" r="4.5" fill="#F27B7B" opacity="0.3" />
    </>
  );
  switch (mood) {
    case 'rich':
      return (
        <>
          <path d="M44 55q5-5 10 0M66 55q5-5 10 0" {...line} />
          {blush}
          <path d="M47 70q13 15 26 0z" fill={MOUTH} />
          <path d="M48.5 70.5h23q-1 3.5-3 4.5h-17q-2-1-3-4.5z" fill="#fff" />
        </>
      );
    case 'good':
      return (
        <>
          <path d="M43 48q6-3 11-1M66 47q5-2 11 1" {...brow} />
          {eyes}
          {blush}
          <path d="M51 71q9 6 18 0q-9 5-18 0z" fill={LIPS} stroke={LIPS} strokeWidth="2" />
          <path d="M51 71q9 6 18 0" {...line} strokeWidth="1.8" />
        </>
      );
    case 'nervous':
      return (
        <>
          <path d="M43 47q6-4 11-2M66 45q5-2 11 2" {...brow} />
          {eyes}
          <path d="M52 73q2-2 4 0t4 0t4 0t4 0" {...line} />
        </>
      );
    case 'nearly':
      return (
        <>
          <path d="M43 46l11 3M77 46l-11 3" {...brow} />
          <ellipse cx="49" cy="55" rx="5" ry="4" fill="#fff" />
          <ellipse cx="71" cy="55" rx="5" ry="4" fill="#fff" />
          <circle cx="49" cy="55.5" r="2.4" fill={INK} />
          <circle cx="71" cy="55.5" r="2.4" fill={INK} />
          <path d="M50 75q2.5-3 5 0t5 0t5 0t5 0" {...line} />
        </>
      );
    case 'over':
      // eyes squeezed shut, teeth clenched: "why did I spend so much?"
      return (
        <>
          <path d="M43 47l10 3M77 47l-10 3" {...brow} />
          <path d="M44 52l8 3-8 3M76 52l-8 3 8 3" {...line} strokeLinejoin="round" />
          <rect
            x="49"
            y="69"
            width="22"
            height="9"
            rx="3"
            fill="#fff"
            stroke={INK}
            strokeWidth="2"
          />
          <path d="M49 73.5h22M54.5 69v9M60 69v9M65.5 69v9" stroke={INK} strokeWidth="1.2" />
          <path d="M84 40c-3 5-4 7-2 9s5-1 4-3z" fill={TEAR} />
        </>
      );
    case 'broke':
      return (
        <>
          <path d="M43 46l11 4M77 46l-11 4" {...brow} />
          <path d="M44 56l9-2M76 56l-9-2" {...line} />
          <path d="M47 59c-2 6-3 9-1 11s5-1 4-4zM73 59c2 6 3 9 1 11s-5-1-4-4z" fill={TEAR} />
          <ellipse cx="60" cy="75" rx="5.5" ry="7.5" fill={MOUTH} />
        </>
      );
  }
}
