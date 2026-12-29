import { memo, useMemo } from 'react';
import type { Paper } from '../../types/paper';
import { buildCuratedStarNodes } from '../../utils/search';

export const periods = ['全部', '较早', '同年', '较晚'];
const tau = 2 * Math.PI;
const inks = ['', 'var(--plate-ink)', 'var(--plate-water)', 'var(--plate-mid)'];
const positions = Array.from({ length: 120 }, (_, i) => {
  const angle = (tau * i) / 120;
  return 'M' + polar(angle, 96) + 'L' + polar(angle, i % 10 ? 98 : 103);
}).join('');

function polar(angle: number, radius: number) {
  return (Math.cos(angle) * radius).toFixed(2) + ',' + (Math.sin(angle) * radius).toFixed(2);
}

// One engraved ribbon per paper. Only the tip and its clockwise position
// encode a work and chronological order. The folds are decorative.
function makeRibbons(paper: Paper) {
  const sequence = [...buildCuratedStarNodes(paper)].sort((a, b) => a.paper.year - b.paper.year);
  const n = sequence.length;
  const seed = [...paper.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 2147483647, paper.year);
  const hand = seed % 2 ? -1 : 1;
  const family = (Math.floor(seed / 2) + paper.year) % 5;
  const phase = ((seed % 37) * tau) / 37;
  return sequence.map(({ paper: target, strength }, i) => {
    const age = target.year - paper.year;
    const period = age < 0 ? 1 : age > 0 ? 3 : 2;
    const angle = (tau * i) / n - Math.PI / 2;
    const center = polar(angle, 90);
    const wave = 0.55 * Math.sin(phase + angle * 3) + 0.45 * Math.tanh(age / 18);
    const petals = Math.min(85, Math.max(22, Math.round(255 / n)));
    const spread = Math.min(1.75, 5.3 / n + 0.26);
    const strokes = Array.from({ length: petals }, (_, j) => {
      const t = j / (petals - 1) - 0.5;
      const twist = spread * t;
      const a = angle + hand * (0.28 * wave + twist);
      const b = angle + hand * (0.16 * wave - twist);
      const bend = 0.8 + 0.2 * strength;
      let first: string;
      let last: string;
      switch (family) {
        case 0:
          first = polar(a + hand * 1.55, 115 * bend);
          last = polar(b - hand * 0.55, 89 + 24 * t);
          break;
        case 1:
          first = polar(a - hand * 2.25, 124 * bend);
          last = polar(a + hand * 0.77, 118 - 32 * t);
          break;
        case 2:
          first = polar(a + hand * (2.6 + twist), 110 * bend);
          last = polar(b + hand * 0.5, 101 + 15 * t);
          break;
        case 3:
          first = polar(a + hand * 0.98, 101 * bend);
          last = polar(a - hand * 0.3, 100 - 22 * t);
          break;
        default:
          first = polar(a + hand * 2.1, 108 * bend);
          last = polar(b + hand * 0.92, 116 + 26 * t);
      }
      return 'M0 0C' + first + ' ' + last + ' ' + center;
    }).join('');
    return { id: target.id, period, angle, strokes, strength, year: target.year };
  });
}

export const RelationPlate = memo(function RelationPlate({
  paper,
  period,
}: {
  paper: Paper;
  period: number;
}) {
  const ribbons = useMemo(() => makeRibbons(paper), [paper]);
  const visible = period ? ribbons.filter((r) => r.period === period) : ribbons;
  const first = visible[0]?.year;
  const last = visible.at(-1)?.year;
  const range = first === last ? first : first + '–' + last;
  return (
    <>
      <div className="folio-figure">
        <svg
          viewBox="-150 -107 300 214"
          className="folio-diagram folio-chronology"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
        >
          <g strokeWidth=".55" opacity=".52">
            <path d={positions} />
            <circle r="90" />
            <circle r="56" strokeDasharray="1 3" />
            <path d="M-131 0H131M0 -103V103M-125 -4v8M125 -4v8" />
          </g>
          <g className="folio-weave">
            {ribbons.map(({ id, strokes, period: when, strength }) => (
              <path
                key={id}
                d={strokes}
                className="folio-ring"
                strokeWidth=".54"
                strokeOpacity={0.44 + strength * 0.3}
                stroke={period === when ? 'var(--plate-ink)' : inks[when]}
                opacity={period && period !== when ? 0.08 : 1}
              />
            ))}
          </g>
          {ribbons.map(({ id, angle, period: when }) => (
            <g
              key={id}
              className="folio-ring"
              transform={'translate(' + polar(angle, 90) + ')'}
              opacity={period && period !== when ? 0.2 : 1}
            >
              <circle r="4.9" fill="var(--bg)" strokeWidth=".6" />
              <circle r="3" fill="currentColor" stroke="none" />
            </g>
          ))}
          <circle r="21" fill="var(--bg)" strokeWidth=".7" />
          <circle r="18" strokeWidth=".5" strokeDasharray="1 2" />
          <text fill="currentColor" stroke="none" textAnchor="middle" y="4" className="folio-center-year">
            {paper.year}
          </text>
        </svg>
      </div>
      <div className="folio-stats">
        <span>
          {period ? periods[period] : '关联'} <strong>{visible.length}</strong> 篇
        </span>
        {range && <strong>{range}</strong>}
        <span>
          累计被引 <strong>{paper.cites.toLocaleString()}</strong>
        </span>
      </div>
    </>
  );
});
