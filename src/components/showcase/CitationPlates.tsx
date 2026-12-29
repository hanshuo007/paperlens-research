import { ArrowUpRight, BookOpen, Pause, Play } from 'lucide-react';
import { memo, useEffect, useMemo, useState } from 'react';
import { DOMAINS } from '../../data/domains';
import { buildHash } from '../../hooks/useHashRouter';
import type { Paper } from '../../types/paper';
import { periods, RelationPlate } from './RelationPlate';
import { SavePaper } from '../SavePaper';
import '../../styles/plates.css';

const years = ['2021', '2022', '2023', '2024', '2025', '2026'];
const turn = Math.PI * 2;
const noYear = -1;

function point(a: number, r: number) {
  return (Math.cos(a) * r).toFixed(2) + ',' + (Math.sin(a) * r).toFixed(2);
}

const scale = Array.from({ length: 120 }, (_, i) => {
  const angle = (turn * i) / 120;
  return 'M' + point(angle, 94) + 'L' + point(angle, i % 10 ? 96 : 100);
}).join('');

// Six bands of engraved lines, from earliest at the centre to latest at the rim.
// Curve frequency is a decorative property. Ink density encodes the annual count
// relative to each paper's peak, so low-volume disciplines remain legible.
function engrave(paper: Paper) {
  const seed = [...paper.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 2147483647, paper.year);
  const petals = 3 + (seed % 9);
  const family = Math.floor(seed / 9) % 4;
  const harmonic = 2 + (Math.floor(seed / 31) % 4);
  const twist = (seed % 2 ? 1 : -1) * (1 + (seed % 7) / 3);
  const phase = (paper.year * turn) / 24;
  const peak = Math.max(...Object.values(paper.history), 1);
  return years.map((year, i) => {
    const weight = Math.sqrt((paper.history[year] || 0) / peak);
    const lines = 4 + Math.round(7 * weight);
    const path = Array.from({ length: lines }, (_, j) => {
      const f = (i + j / lines) / years.length;
      const radius = 9 + f * 83;
      let d = '';
      const steps = 16 * petals;
      for (let k = 0; k < steps; k++) {
        const a = (k * turn) / steps;
        const alpha = petals * (a - phase);
        const wave = alpha - f * twist * petals;
        let r;
        switch (family) {
          case 0:
            r = 0.78 + 0.17 * Math.cos(wave) + 0.05 * Math.sin(wave * harmonic + f * turn);
            break;
          case 1:
            r = 0.76 + 0.17 * Math.cos(alpha) + 0.07 * Math.sin(wave + 4 * a);
            break;
          case 2:
            r = 0.75 + 0.25 * Math.cos(alpha + Math.sin(f * turn) * 2);
            break;
          default:
            r = 0.82 + 0.1 * Math.sin(wave) + 0.08 * Math.cos(alpha * 2);
        }
        d += (k ? 'L' : 'M') + point(a, r * radius);
      }
      return d + 'Z';
    }).join('');
    return { year, path, weight };
  });
}

const Engraving = memo(function Engraving({ paper, selected }: { paper: Paper; selected: number }) {
  const rings = useMemo(() => engrave(paper), [paper]);
  return (
    <svg
      viewBox="-150 -107 300 214"
      className="folio-diagram"
      aria-hidden="true"
      stroke="currentColor"
      fill="none"
    >
      <g strokeWidth=".6" opacity=".58">
        <path d={scale} />
        <circle r="92" />
        <circle r="49" strokeDasharray="1 3" />
        <path d="M-125 0H125M0 -104V104" strokeDasharray="2 4" opacity=".6" />
        <path d="M-133 0h9m-4.5 -4.5v9M133 0h-9m4.5 -4.5v9" />
      </g>
      <g className="folio-bloom">
        {rings.map(({ year, path, weight }, i) => (
          <path
            key={year}
            d={path}
            className="folio-ring"
            strokeOpacity={weight ? 0.26 + 0.58 * weight : 0}
            strokeWidth=".68"
            opacity={selected === noYear || selected === i ? 1 : 0.14}
          />
        ))}
      </g>
      <circle r="5.5" strokeWidth=".7" />
      <circle r="2.4" fill="currentColor" stroke="none" />
    </svg>
  );
});

function Folio({
  paper,
  number,
  selected,
  atlas = false,
}: {
  paper: Paper;
  number: number;
  selected: number;
  atlas?: boolean;
}) {
  const year = years[selected];
  const count = year ? paper.history[year] : paper.cites;
  const fullText =
    paper.digest && paper.doi
      ? 'https://doi.org/' + paper.doi
      : paper.pdfUrl && /^https?:\/\//i.test(paper.pdfUrl)
        ? paper.pdfUrl
        : null;
  return (
    <article className="folio">
      <div className="folio-head">
        <span>{String(number).padStart(2, '0')}</span>
        <span>{DOMAINS[paper.category].label}</span>
        <span>{paper.year}</span>
        <SavePaper compact paper={paper} />
      </div>
      {atlas ? (
        <RelationPlate paper={paper} period={selected} />
      ) : (
        <>
          <div className="folio-figure">
            <Engraving paper={paper} selected={selected} />
          </div>
          <div className="folio-stats">
            <span>{year ? year + ' 年被引' : '累计被引'}</span>
            <strong key={year ?? 'all'} className="anim-fade">
              {Number(year) < paper.year ? '尚未发表' : (count?.toLocaleString() ?? '—')}
            </strong>
          </div>
        </>
      )}
      <h2>
        <a
          href={buildHash({ page: 'paper', id: paper.id })}
          aria-label={'打开星图 ' + (paper.digest ? paper.digest.titleZh + ' · ' : '') + paper.title}
          title={paper.title}
          aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
        >
          {paper.digest?.titleZh || paper.title}
        </a>
      </h2>
      {paper.digest && (
        <p className="folio-original" title={paper.title}>
          {paper.title}
        </p>
      )}
      <p className="index-byline" title={paper.authors.join(', ')}>
        {paper.authors[0]}
        {paper.authors.length > 1 ? ' 等' : ''} · {paper.venue}
      </p>
      <div className="folio-foot">
        <a href={buildHash({ page: 'paper', id: paper.id, read: true })}>
          <BookOpen size={14} /> {paper.digest ? '导读' : '精读'}
        </a>
        {fullText && (
          <a href={fullText} target="_blank" rel="noreferrer">
            {paper.digest ? 'DOI' : /\.pdf\b|arxiv\.org\/pdf|\?pdf=/i.test(fullText) ? 'PDF' : '原文'}{' '}
            <ArrowUpRight size={13} />
          </a>
        )}
        <span>
          打开星图 <ArrowUpRight size={14} />
        </span>
      </div>
    </article>
  );
}

interface PlateProps {
  papers: Paper[];
  offset: number;
  atlas?: boolean;
}

export function CitationPlates({ atlas, ...props }: PlateProps) {
  return atlas ? <Relations {...props} /> : <AnnualPlates {...props} />;
}

function Relations({ papers, offset }: PlateProps) {
  const [chosen, setChosen] = useState(0);
  const [preview, setPreview] = useState<number>();
  const active = preview ?? chosen;
  return (
    <>
      <div className="folio-control">
        <div className="folio-legend">
          <strong>关联图版</strong>
          <span>每点一篇，从顶部起按发表先后顺时针排列。</span>
        </div>
        <div
          className="folio-years folio-periods"
          role="group"
          aria-label="与中心论文的发表年份比较"
          onPointerLeave={() => setPreview(undefined)}
          onKeyDown={() => setPreview(undefined)}
        >
          {periods.map((label, index) => (
            <button
              type="button"
              key={label}
              aria-pressed={chosen === index}
              data-active={active === index}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setPreview(index);
              }}
              onClick={() => {
                setChosen(index);
                setPreview(undefined);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="folio-grid has-atlas">
        {papers.map((paper, i) => (
          <Folio key={paper.id} atlas paper={paper} number={offset + i + 1} selected={active} />
        ))}
      </div>
    </>
  );
}

function AnnualPlates({ papers, offset }: PlateProps) {
  const [selected, setSelected] = useState(noYear);
  const [preview, setPreview] = useState<number>();
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (selected === years.length - 1) {
        setPlaying(false);
        setSelected(noYear);
      } else setSelected(selected + 1);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [playing, selected]);

  function choose(i: number) {
    setPlaying(false);
    setPreview(undefined);
    setSelected(i);
  }

  return (
    <>
      <div className="folio-control">
        <div className="folio-legend">
          <strong>被引年轮</strong>
          <span>从内到外逐年排列，线条密度按单篇峰值缩放。</span>
        </div>
        <div
          className="folio-years"
          role="group"
          aria-label="按被引年份查看图版"
          onPointerLeave={() => setPreview(undefined)}
          onKeyDown={() => setPreview(undefined)}
        >
          <button
            type="button"
            aria-label={playing ? '暂停逐年播放' : '逐年播放'}
            onPointerEnter={() => setPreview(undefined)}
            title={playing ? '暂停逐年播放' : '逐年播放'}
            onClick={() => {
              if (!playing && (selected === noYear || selected === years.length - 1)) setSelected(0);
              setPreview(undefined);
              setPlaying(!playing);
            }}
          >
            {playing ? <Pause size={15} /> : <Play size={15} />}
          </button>
          {['总览', ...years].map((label, index) => (
            <button
              type="button"
              key={label}
              aria-pressed={selected === index - 1}
              data-active={(preview ?? selected) === index - 1}
              onPointerEnter={(event) => {
                if (!playing && event.pointerType === 'mouse') setPreview(index - 1);
              }}
              onClick={() => choose(index - 1)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="folio-grid">
        {papers.map((paper, i) => (
          <Folio key={paper.id} paper={paper} number={offset + i + 1} selected={preview ?? selected} />
        ))}
      </div>
    </>
  );
}
