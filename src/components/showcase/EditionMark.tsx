import { memo } from 'react';

// Small, distinct line illustrations for the four featured readings.
export const EditionMark = memo(function EditionMark({ index }: { index: number }) {
  return (
    <svg
      viewBox="-32 -32 64 64"
      className="edition-mark"
      fill="none"
      stroke="currentColor"
      strokeWidth=".8"
      aria-hidden="true"
    >
      {Array.from({ length: 12 }, (_, i) => {
        const t = i / 11;
        switch (index) {
          case 0:
            return <ellipse key={i} rx={26} ry={9} transform={'rotate(' + i * 15 + ')'} />;
          case 1:
            return (
              <ellipse
                key={i}
                rx={12}
                ry={21}
                transform={'translate(' + (t - 0.5) * 24 + ' 0) rotate(' + (t * 80 - 40) + ')'}
              />
            );
          case 2:
            return (
              <path
                key={i}
                d={'M-24 ' + (8 - 32 * t) + ' q12 -7 24 4 q12 -7 24 -4 v16 q-12 -3 -24 5 q-12 -8 -24 -5Z'}
                transform="rotate(-13) scale(.88)"
              />
            );
          default:
            return (
              <circle
                key={i}
                cy={Math.cos(t * Math.PI * 2) * 9}
                cx={Math.sin(t * Math.PI * 2) * 9}
                r={9 + 10 * t}
              />
            );
        }
      })}
    </svg>
  );
});
