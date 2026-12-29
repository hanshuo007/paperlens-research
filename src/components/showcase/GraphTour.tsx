import { ArrowLeft, ArrowRight, Focus, Pause, Play, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Paper } from '../../types/paper';
import { buildHash } from '../../hooks/useHashRouter';
import type { StarLinkNode } from '../../utils/search';
import { surname } from './AtlasPlate';
import { SavePaper } from '../SavePaper';
import '../../styles/tour.css';

const chapters = {
  foundation: '早期研究',
  peer: '同期研究',
  descendant: '后续研究',
  cross: '跨学科',
};
const readingNotes: Record<string, string> = {
  '1706.03762':
    '读到句末时，怎样让一个词直接找到句首与它相关的词？Transformer 用自注意力计算词与词之间的联系，再把这些位置的信息汇合起来。',
  '1512.03385':
    '如果一层网络只需学会怎样调整输入呢？ResNet 让输入沿捷径传到输出，再加上这一层学到的变化。Transformer 也在各个子层保留了这样的捷径。',
  '1810.04805':
    '把句子里的一个词遮住，能从前后文猜出它吗？BERT 用这个任务训练 Transformer 编码器，让每个词同时接收左右两侧的信息。',
  '2005.14165':
    '在问题前面放几个示例，模型能接着完成同类任务吗？GPT-3 沿用了逐词预测的训练方式，研究者在不改变模型参数的情况下测试了它的少样本学习能力。',
  '2010.11929':
    '把图片切成小块，每块都像一个词。视觉 Transformer 用位置编码保留图块的排列，再用自注意力把相隔很远的区域联系起来。',
  W3177828909:
    '一条氨基酸序列如何折叠成三维结构？AlphaFold 在序列比对和残基对两种表示之间交换信息，注意力机制参与了这个过程。',
  W2125847683:
    '一个人照着规则手册就能用中文答题，他懂中文吗？塞尔用“中文房间”把操作符号的能力和理解符号意义的问题分开讨论。',
  W2112349015: '作者能决定一篇作品的全部含义吗？巴特把目光移向读者，考察不同文化与引文如何在一次阅读中相遇。',
  W2096411220:
    '为什么越容易想起的场景，越让人觉得常见？特沃斯基与卡尼曼用实验揭示了人们在估计概率时所依赖的几种判断捷径。',
  W2155245210: '记住一串数字时，我们常把它们分成几组。米勒提出，短时记忆的容量要看信息怎样被组织成“组块”。',
  W2140190241:
    '传送一条消息前，需要先弄懂它的意思吗？香农从信源与噪声出发，研究怎样度量信息，以及信息在信道中能够传得多快。',
  W2146205411:
    '相信自己能完成一项任务，会怎样影响下一次尝试？班杜拉讨论这种判断如何影响我们选择什么行动、付出多少努力，以及遇到困难时能坚持多久。',
  W2108818539: '同样数额的一次损失和一次收益，给人的感受对称吗？前景理论考察人们怎样围绕一个参照点衡量得失。',
  W2149081122: '一部小说里有多少种声音？巴赫金关注人物、叙述者和不同社会群体的语言如何在小说里互相回应。',
  W2045198220:
    '怎样研究一个人读不完的文学史？莫雷蒂提出“远读”，通过比较大量作品中的形式和主题来观察文学的变化。',
  W2168421004:
    '当同一幅画可以在无数地方被看见，观看的经验发生了什么变化？本雅明从作品独一无二的时空位置出发，讨论机械复制与“灵晕”的关系。',
};

// Every spoke is one of the visible reading links. Prefer complementary
// perspectives before filling the remaining slots by association strength.
function selectStops(nodes: StarLinkNode[]) {
  const chosen = new Set<StarLinkNode>();
  for (const category of Object.keys(chapters)) {
    const first = nodes.find((n) => n.relation === category);
    if (first) chosen.add(first);
  }
  for (const n of nodes) {
    if (chosen.size === 5) break;
    chosen.add(n);
  }
  return [...chosen].sort(
    (a, b) => Number(a.relation === 'cross') - Number(b.relation === 'cross') || a.paper.year - b.paper.year
  );
}

const number = (n: number) => String(n + 1).padStart(2, '0');
const duration = 12000;

function TourMap({
  papers,
  index,
  onPick,
}: {
  papers: Paper[];
  index: number;
  onPick: (index: number) => void;
}) {
  const divisions = papers.length - 1;
  const spacing = 360 / divisions;
  const phase = index ? (1 - index) * spacing : 0;
  return (
    <svg className="tour-dial" viewBox="-310 -276 620 552" aria-label="导览星图，选择论文切换章节">
      <g fill="none" stroke="var(--brand-bright)" aria-hidden pointerEvents="none">
        <circle r="249" opacity=".32" />
        <circle r="244" opacity=".62" strokeDasharray="1 5.388" />
        <circle r="197" opacity=".46" />
        <circle r="151" opacity=".48" strokeDasharray="3 6" />
        <circle r="95" opacity=".48" strokeDasharray="1.4 5" />
        <path d="M-273 0H273M0 -265V265" strokeDasharray="4 7" opacity=".38" />
        {Array.from({ length: 120 }, (_, i) => (
          <path
            key={i}
            d={i % 5 ? 'M249 0h4' : 'M249 0h10'}
            transform={'rotate(' + i * 3 + ')'}
            opacity={i % 5 ? 0.32 : 0.85}
          />
        ))}
      </g>
      <g className="tour-rotor" style={{ transform: 'rotate(' + phase + 'deg)' }}>
        {papers.slice(1).map((p, i) => {
          const selected = i + 1 === index;
          return (
            <g key={p.id} transform={'rotate(' + (i * spacing - 36) + ')'} aria-hidden pointerEvents="none">
              <g
                fill="none"
                stroke="var(--brand-bright)"
                strokeWidth=".82"
                className="tour-fan"
                opacity={selected ? 0.86 : index ? 0.12 : 0.57}
              >
                {Array.from({ length: 28 }, (_, j) => {
                  const u = j / 27;
                  return (
                    <path
                      key={j}
                      d={`M0 0 C${52 - u * 48} ${-34 - 126 * u} ${158 + 75 * u} ${151 * u} 197 0`}
                    />
                  );
                })}
              </g>
              <path
                d="M0 0Q97 -37 197 0"
                fill="none"
                stroke="var(--brand)"
                strokeWidth={selected ? 2.5 : 1.1}
                strokeOpacity={selected ? 1 : 0.52}
              />
              {selected && (
                <path
                  className="tour-ink"
                  d="M0 0Q97 -37 197 0"
                  pathLength="1"
                  fill="none"
                  stroke="var(--action-bg)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}
        {papers.map((p, i) => {
          const a = (((i - 1) * spacing - 36) * Math.PI) / 180;
          const x = i ? 197 * Math.cos(a) : 0;
          const y = i ? 197 * Math.sin(a) : 0;
          const active = i === index;
          const r = i ? 24 : 32;
          const name = surname(p);
          return (
            <g key={p.id} transform={`translate(${x} ${y})`}>
              <g
                className="tour-stop"
                style={{ transform: 'rotate(' + -phase + 'deg)' }}
                role="button"
                aria-label={number(i) + ' ' + p.title}
                aria-pressed={active}
                tabIndex={0}
                onClick={() => onPick(i)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    onPick(i);
                  }
                }}
              >
                <title>{p.title}</title>
                <circle r="42" fill="transparent" />
                <circle
                  r={r + 10}
                  className="tour-halo"
                  fill="none"
                  stroke="var(--brand)"
                  strokeDasharray="1 3"
                />
                <circle r={r + 4} fill="var(--bg)" stroke="var(--brand-bright)" />
                <circle r={r} className="tour-stop-dot" />
                <text className="tour-digit" textAnchor="middle" dy=".34em">
                  {number(i)}
                </text>
                <text textAnchor="middle" y={r + 30} className="tour-label">
                  {name.length > 12 ? name.slice(0, 11) + '…' : name} <tspan>{p.year}</tspan>
                </text>
              </g>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

interface Props {
  origin: Paper;
  nodes: StarLinkNode[];
  onClose: () => void;
  onLocate: (id: string) => void;
}

export function GraphTour({ origin, nodes, onClose, onLocate }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const stops = useMemo(() => selectStops(nodes), [nodes]);
  const papers = useMemo(() => [origin, ...stops.map((n) => n.paper)], [origin, stops]);
  // Keep the chapter on this entry when a reader opens an article and comes back.
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      papers.findIndex((p) => p.id === history.state?.tourStop)
    )
  );
  const [auto, setAuto] = useState(false);
  const meta = stops[index - 1];
  const current = papers[index];
  const last = index === papers.length - 1;
  function pick(i: number) {
    setAuto(false);
    setIndex(Math.max(0, Math.min(papers.length - 1, i)));
  }
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    const hide = () => {
      if (document.hidden) setAuto(false);
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      el.close();
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);
  useLayoutEffect(() => {
    body.current?.scrollTo(0, 0);
    if (history.state?.tourStop !== current.id) {
      history.replaceState({ ...history.state, tourStop: current.id }, '');
    }
  }, [current.id]);
  useEffect(() => {
    if (!auto) return;
    const timer = window.setTimeout(() => {
      if (last) setAuto(false);
      else setIndex(index + 1);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [index, auto, last]);

  return (
    <dialog
      ref={ref}
      className="tour"
      aria-label="星图导览"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
        switch (e.key) {
          case 'ArrowLeft':
            pick(index - 1);
            break;
          case 'ArrowRight':
            pick(index + 1);
            break;
          case 'Home':
            pick(0);
            break;
          case 'End':
            pick(papers.length - 1);
            break;
          case 'Escape':
            onClose();
            break;
          default:
            return;
        }
        e.preventDefault();
      }}
    >
      <header className="tour-header">
        <strong>星图导览</strong>
        <span>{origin.digest?.titleZh || origin.title}</span>
        <button onClick={onClose} aria-label="退出导览" title="退出导览 (Esc)">
          <X size={21} />
        </button>
      </header>
      <div
        className="tour-body"
        ref={body}
        onTouchStart={(e) => {
          drag.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
        }}
        onTouchCancel={() => {
          drag.current = null;
        }}
        onTouchEnd={(e) => {
          const start = drag.current;
          drag.current = null;
          if (!start) return;
          const dx = e.changedTouches[0].clientX - start.x;
          const dy = e.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.25) pick(index + (dx < 0 ? 1 : -1));
        }}
      >
        <TourMap papers={papers} index={index} onPick={pick} />
        <div className="tour-reading" aria-live={auto ? 'off' : 'polite'}>
          <article key={current.id} className="anim-enter">
            <div className="tour-lead">
              <b>{number(index)}</b>
              {meta ? chapters[meta.relation] : '中心论文'}
              <span>{current.year}</span>
            </div>
            <h1
              className={
                (current.digest?.titleZh.length ?? current.title.length) > (current.digest ? 10 : 38)
                  ? 'tour-long'
                  : undefined
              }
            >
              {current.digest?.titleZh || current.title}
            </h1>
            <p className="tour-author">
              {current.authors.slice(0, 2).join(', ')}
              {current.authors.length > 2 ? ' 等' : ''}
            </p>
            {meta && <p className="tour-reason">{meta.label}</p>}
            <p className="tour-intro">{readingNotes[current.id] || current.brief || current.intuition}</p>
          </article>
          <div className="tour-open">
            <button onClick={() => onLocate(current.id)}>
              <Focus size={16} />
              图中定位
            </button>
            <a href={buildHash({ page: 'paper', id: current.id, read: true })}>
              {current.digest ? '导读' : current.source === 'curated' ? '精读' : '摘要'}
              <ArrowRight size={15} />
            </a>
            <SavePaper paper={current} />
          </div>
        </div>
      </div>
      <footer className="tour-footer">
        <button
          className="tour-auto"
          onClick={() => {
            if (last && !auto) setIndex(0);
            setAuto(!auto);
          }}
          aria-label={auto ? '暂停导览' : '自动播放导览'}
        >
          {auto ? <Pause size={16} /> : <Play size={16} />}
          <span>{auto ? '暂停' : '自动播放'}</span>
        </button>
        <nav aria-label="导览进度">
          {papers.map((p, i) => (
            <button
              key={p.id}
              aria-label={'第' + (i + 1) + '篇 ' + p.title}
              title={p.title}
              aria-current={i === index ? 'step' : undefined}
              onClick={() => pick(i)}
            >
              <span>{number(i)}</span>
              <i className={i < index || (i === index && !auto) ? 'is-read' : ''}>
                {auto && i === index && <b style={{ animationDuration: duration + 'ms' }} />}
              </i>
            </button>
          ))}
        </nav>
        <button aria-label="上一篇" title="上一篇 (←)" disabled={!index} onClick={() => pick(index - 1)}>
          <ArrowLeft size={19} />
        </button>
        <button
          aria-label={last ? '完成导览' : '下一篇'}
          title={last ? '完成导览' : '下一篇 (→)'}
          onClick={() => (last ? onClose() : pick(index + 1))}
        >
          {last ? '完成' : <ArrowRight size={19} />}
        </button>
      </footer>
    </dialog>
  );
}
