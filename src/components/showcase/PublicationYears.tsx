import { useRef, useState, type PointerEvent } from 'react';
import { CATALOG_PAPERS } from '../../data/catalog';
import type { Paper } from '../../types/paper';
import '../../styles/years.css';

const start = Math.floor(Math.min(...CATALOG_PAPERS.map((p) => p.year)) / 10) * 10;
const last = Math.max(...CATALOG_PAPERS.map((p) => p.year));
const decades = Array.from({ length: Math.ceil((last - start + 1) / 10) }, (_, i) => start + 10 * i);
const end = decades[decades.length - 1] + 9;

interface Props {
  papers: Paper[];
  from: number;
  to: number;
  onChange: (from: number, to: number) => void;
}

type Span = [number, number];
const ordered = (a: number, b: number): Span => [Math.min(a, b), Math.max(a, b) + 9];

export function PublicationYears({ papers, from, to, onChange }: Props) {
  const [preview, show] = useState<Span>();
  const drag = useRef<{ id: number; year: number } | null>(null);
  const years = new Map<number, number>();
  for (const p of papers) years.set(p.year, (years.get(p.year) ?? 0) + 1);
  const peak = Math.max(...years.values(), 3);
  const active = from > start || to < end;
  const first = Math.min(...years.keys());
  const latest = Math.max(...years.keys());
  const [lo, hi] = preview ?? (active ? [from, Math.min(to, end)] : [first, latest]);
  const within = (year: number) => year >= lo && year <= hi;
  const count = papers.filter((p) => within(p.year)).length;

  function decadeAt(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return decades[
      Math.min(decades.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * decades.length)))
    ];
  }
  function pick([a, b]: Span) {
    show(undefined);
    if ((a === from && b === to) || (a === start && b === end)) onChange(start, 9999);
    else onChange(a, b);
  }
  if (!papers.length && !active) return null;
  return (
    <div className="year-index">
      <div className="year-caption">
        <strong>发表年代</strong>
        <span>
          {lo}
          {lo !== hi ? ' – ' + hi : ''}　{count} 篇
        </span>
        {active ? (
          <button
            onClick={() => {
              show(undefined);
              onChange(start, 9999);
            }}
          >
            全部年代
          </button>
        ) : (
          <small>点选或拖动筛选</small>
        )}
      </div>
      <div
        className="year-scale"
        role="group"
        aria-label="按发表年代筛选"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          const year = decadeAt(e);
          drag.current = { id: e.pointerId, year };
          show(ordered(year, year));
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          const year = decadeAt(e);
          if (d && d.id === e.pointerId) {
            show(ordered(d.year, year));
          } else if (!d && e.pointerType === 'mouse') show(ordered(year, year));
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          drag.current = null;
          pick(ordered(d.year, decadeAt(e)));
        }}
        onPointerLeave={() => {
          if (!drag.current) show(undefined);
        }}
        onPointerCancel={() => {
          drag.current = null;
          show(undefined);
        }}
        onLostPointerCapture={() => {
          if (drag.current) {
            drag.current = null;
            show(undefined);
          }
        }}
      >
        {decades.map((year, i) => {
          const totals = Array.from({ length: 10 }, (_, j) => years.get(year + j) ?? 0);
          const amount = totals.reduce((a, b) => a + b, 0);
          return (
            <button
              key={year}
              type="button"
              data-marked={within(year) || within(year + 9)}
              aria-label={year + ' 至 ' + (year + 9) + ' 年，' + amount + ' 篇'}
              aria-pressed={active && year >= from && year + 9 <= to}
              onFocus={(e) => {
                if (e.currentTarget.matches(':focus-visible')) show(ordered(year, year));
              }}
              onBlur={() => {
                if (!drag.current) show(undefined);
              }}
              onClick={(e) => {
                if (e.detail === 0) pick(ordered(year, year));
              }}
              onKeyDown={(e) => {
                const offset = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
                if (!offset) return;
                e.preventDefault();
                const group = e.currentTarget.parentElement;
                (group?.children[i + offset] as HTMLButtonElement)?.focus();
              }}
            >
              <svg viewBox="0 0 60 38" preserveAspectRatio="none" aria-hidden="true">
                {totals.map((v, j) => {
                  const x = 3 + j * 6;
                  const y = 36 - Math.sqrt(v / peak) * 32;
                  return (
                    <line
                      key={j}
                      x1={x}
                      x2={x}
                      y1={v ? y : 36}
                      y2={37}
                      stroke={v ? 'currentColor' : 'var(--stroke-strong)'}
                      strokeWidth={v ? 3.5 : 1.2}
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>
              <span>{year}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
