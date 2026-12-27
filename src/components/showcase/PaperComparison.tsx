import { ArrowLeftRight, ChevronDown, Focus, Link2, X } from 'lucide-react';
import { useState } from 'react';
import type { Pair } from '../../hooks/useGraphVisit';
import type { Paper } from '../../types/paper';
import { sharedGraphTerms, type ReadingPathStep } from '../../utils/search';
import { surname } from './AtlasPlate';
import '../../styles/comparison.css';

export function PairControls({
  pair,
  papers,
  slot,
  onSlot,
  onChange,
  onFocus,
  onClose,
}: {
  pair: Pair;
  papers: Paper[];
  slot: keyof Pair;
  onSlot: (side: keyof Pair) => void;
  onChange: (pair: Pair) => void;
  onFocus: () => void;
  onClose: () => void;
}) {
  const side = (key: keyof Pair) => {
    const active = papers.find((p) => p.id === pair[key])!;
    const name = key.toUpperCase();
    return (
      <div className="pair-choice" data-current={slot === key}>
        <button
          title={'点选图中节点替换 ' + name}
          aria-label={'在图上替换 ' + name}
          aria-pressed={slot === key}
          onClick={() => onSlot(key)}
        >
          {name}
        </button>
        <label title={active.title}>
          <span>
            {surname(active)} {active.year}
          </span>
          <ChevronDown size={13} />
          <select
            value={active.id}
            aria-label={'选择论文 ' + name}
            onFocus={() => onSlot(key)}
            onChange={(event) => onChange({ ...pair, [key]: event.target.value })}
          >
            {papers.map((p) => (
              <option key={p.id} value={p.id} disabled={p.id === pair[key === 'a' ? 'b' : 'a']}>
                {surname(p)} {p.year} · {p.title}
              </option>
            ))}
          </select>
        </label>
      </div>
    );
  };
  return (
    <div className="pair-controls" role="group" aria-label="选择对比论文">
      {side('a')}
      <button
        className="ws-tool"
        aria-label="交换论文"
        title="交换论文"
        onClick={() => onChange({ a: pair.b, b: pair.a })}
      >
        <ArrowLeftRight size={16} />
      </button>
      {side('b')}
      <button className="ws-tool" aria-label="定位关联路径" title="定位关联路径" onClick={onFocus}>
        <Focus size={16} />
      </button>
      <span className="pair-hint">点选节点替换 {slot.toUpperCase()}</span>
      <button className="ws-tool" aria-label="退出对比" title="退出对比 (Esc)" onClick={onClose}>
        <X size={17} />
      </button>
    </div>
  );
}

function Summary({ paper }: { paper: Paper }) {
  const [expanded, setExpanded] = useState(false);
  const brief = paper.source === 'curated' ? paper.brief || paper.intuition : paper.intuition;
  if (!brief) return null;
  return (
    <div className="pair-summary">
      <p>{expanded || brief.length <= 105 ? brief : brief.slice(0, 100) + '…'}</p>
      {brief.length > 105 && (
        <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? '收起' : '展开提要'}
        </button>
      )}
    </div>
  );
}

export function PaperComparison({
  path,
  onInspect,
  onPreview,
  onCopy,
}: {
  path: ReadingPathStep[];
  onInspect: (id: string) => void;
  onPreview: (index: number | null) => void;
  onCopy: () => void;
}) {
  const a = path[0].from;
  const b = path[path.length - 1].to;
  const items = [a, b];
  const shared = sharedGraphTerms(a, b);
  const delta = Math.abs(a.year - b.year);
  return (
    <article className="pair-report anim-fade" aria-label="论文对比结果">
      <header>
        <span>{delta ? '发表相隔 ' + delta + ' 年' : '同年发表'}</span>
        <button onClick={onCopy} aria-label="复制对比链接">
          <Link2 size={15} />
          复制链接
        </button>
      </header>
      <div className="pair-columns" aria-live="polite">
        {items.map((p, i) => (
          <div key={p.id}>
            <span className="pair-id">
              {i ? 'B' : 'A'} &nbsp; {p.year}
            </span>
            <h2>
              <button onClick={() => onInspect(p.id)} title="查看论文详情">
                {p.title}
              </button>
            </h2>
            <p>
              {p.authors[0]}
              {p.authors.length > 1 ? ' 等' : ''}
            </p>
            <p>{p.venue.replace(new RegExp(' ' + p.year + '$'), '')}</p>
          </div>
        ))}
        {items.map((p) => (
          <div className="pair-cites" key={'cites-' + p.id}>
            <span>被引</span> <strong>{p.cites.toLocaleString()}</strong>
            <div aria-hidden="true">
              <i style={{ width: (p.cites / Math.max(1, a.cites, b.cites)) * 100 + '%' }} />
            </div>
          </div>
        ))}
      </div>
      <section>
        <h3>
          关联路径 <span>{path.length === 1 ? '一条连线' : '经一篇文献'}</span>
        </h3>
        <ol>
          {path.map(({ from, to, label }, i) => (
            <li
              key={from.id + '/' + to.id}
              onPointerEnter={() => onPreview(i)}
              onPointerLeave={() => onPreview(null)}
              onFocus={() => onPreview(i)}
              onBlur={() => onPreview(null)}
            >
              <button onClick={() => onInspect(from.id)} title={from.title}>
                {surname(from)} · {from.year}
              </button>
              <p>{label}</p>
            </li>
          ))}
          <li>
            <button onClick={() => onInspect(b.id)} title={b.title}>
              {surname(b)} · {b.year}
            </button>
          </li>
        </ol>
        {shared.length > 0 && !path.some(({ label }) => label.includes('共同关键词')) && (
          <p>共同关键词　{shared.slice(0, 4).join('、')}</p>
        )}
        <small>路径依据当前星图的阅读关联，不代表直接引用。</small>
      </section>
      <section>
        <h3>内容对读</h3>
        <div className="pair-columns">
          {items.map((p, i) => (
            <div key={p.id}>
              <span className="pair-id">
                {i ? 'B' : 'A'} &nbsp; {surname(p)}
              </span>
              <Summary paper={p} />
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}
