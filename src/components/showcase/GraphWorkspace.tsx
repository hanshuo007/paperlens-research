import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChartNoAxesGantt,
  ChevronUp,
  Copy,
  Focus,
  List,
  Maximize,
  Minimize,
  Orbit,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DOMAINS } from '../../data/domains';
import { buildHash, goBack } from '../../hooks/useHashRouter';
import type { Paper, RouteState } from '../../types/paper';
import { buildCuratedStarNodes, fetchLiveRelatedPapers, type StarLinkNode } from '../../utils/search';
import { formatBibTeX } from '../../utils/storage';
import type { Layout } from './graphLayout';
import { StarConstellation } from './StarConstellation';

type Relation = StarLinkNode['relation'];
const relations: Record<Relation, string> = {
  foundation: '早期研究',
  peer: '同期研究',
  descendant: '后续研究',
  cross: '跨学科',
};

interface GraphWorkspaceProps {
  paper: Paper;
  onNavigate: (route: RouteState) => void;
  onNotify: (message: string) => void;
}

export function GraphWorkspace({ paper, onNavigate, onNotify }: GraphWorkspaceProps) {
  const [all, setAll] = useState(() => buildCuratedStarNodes(paper));
  const [loading, setLoading] = useState(paper.source !== 'curated');
  const [layout, setLayout] = useState<Layout>('orbit');
  const [filter, setFilter] = useState<Relation | 'all'>('all');
  const [selected, setSelected] = useState(paper.id);
  const [hover, setHover] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ id: string } | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [list, setList] = useState(false);
  const [authors, setAuthors] = useState(false);
  const [find, setFind] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const openSheet = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (paper.source === 'curated') return;
    let active = true;
    const controller = new AbortController();
    const deadline = window.setTimeout(() => controller.abort(), 12000);
    const start = window.setTimeout(() => {
      fetchLiveRelatedPapers(paper, controller.signal)
        .then((next) => {
          if (!active) return;
          setAll(next);
          setFilter((current) => (next.some((n) => n.relation === current) ? current : 'all'));
        })
        .finally(() => {
          window.clearTimeout(deadline);
          if (active) setLoading(false);
        });
    }, 80);
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(start);
      window.clearTimeout(deadline);
    };
  }, [paper]);

  const nodes = useMemo(
    () => (filter === 'all' ? all : all.filter((n) => n.relation === filter)),
    [all, filter]
  );
  const meta = nodes.find((n) => n.id === selected);
  const item = meta?.paper || paper;
  const read = buildHash({ page: 'paper', id: paper.id, read: true });
  const listed = nodes.filter((n) =>
    [n.paper.title, n.paper.year, ...n.paper.authors]
      .join(' ')
      .toLowerCase()
      .includes(find.trim().toLowerCase())
  );

  function choose(id: string, focus = false) {
    setSelected(id);
    setAuthors(false);
    setList(false);
    setHover(null);
    if (focus) setFocusRequest({ id });
  }
  function pivot(id: string) {
    if (id !== paper.id) onNavigate({ page: 'paper', id });
    else choose(id, true);
  }
  function closeSheet() {
    setSheet(false);
    setHover(null);
    openSheet.current?.focus();
  }
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
  }, [item.id, list]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (sheet) closeSheet();
        else if (expanded) setExpanded(false);
        else if (list) setList(false);
        else setSelected(paper.id);
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [sheet, expanded, list, paper.id]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatBibTeX(item));
      onNotify('已复制 BibTeX');
    } catch {
      onNotify('复制失败，请检查剪贴板权限');
    }
  };
  return (
    <main className={`ws-shell ${expanded ? 'is-expanded' : ''} ${sheet ? 'sheet-open' : ''}`}>
      <header className="ws-top">
        <button className="ws-tool ws-back" aria-label="返回上一页" title="返回上一页" onClick={goBack}>
          <ArrowLeft size={18} />
        </button>
        <button className="ws-title" onClick={() => choose(paper.id, true)} title={paper.title}>
          {paper.title}
        </button>
        <div className="ws-layout" role="group" aria-label="图谱布局">
          <button aria-pressed={layout === 'orbit'} onClick={() => setLayout('orbit')}>
            <Orbit size={16} />
            星图
          </button>
          <button aria-pressed={layout === 'time'} onClick={() => setLayout('time')}>
            <ChartNoAxesGantt size={16} />
            时间轴
          </button>
        </div>
        <button
          className="ws-tool"
          title={expanded ? '退出专注模式' : '专注模式'}
          aria-label={expanded ? '退出专注模式' : '专注模式'}
          onClick={() => {
            setExpanded(!expanded);
            setSheet(false);
            setHover(null);
          }}
        >
          {expanded ? <Minimize size={17} /> : <Maximize size={17} />}
        </button>
      </header>
      <section className="ws-map" aria-label="交互星图">
        <div className="ws-options" role="group" aria-label="筛选关联类型">
          <button aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
            全部 <span>{all.length}</span>
          </button>
          {(Object.keys(relations) as Relation[]).map((rel) => {
            const n = all.filter((node) => node.relation === rel).length;
            if (!n) return null;
            return (
              <button
                key={rel}
                aria-pressed={filter === rel}
                onClick={() => {
                  setFilter(rel);
                  if (meta?.relation !== rel) choose(paper.id);
                }}
              >
                {relations[rel]} <span>{n}</span>
              </button>
            );
          })}
        </div>
        <StarConstellation
          origin={paper}
          nodes={nodes}
          layout={layout}
          loading={loading}
          selectedId={item.id}
          hoveredId={hover}
          onHover={setHover}
          focusRequest={focusRequest}
          onSelect={(id) => choose(id)}
          onPivot={pivot}
        />
      </section>
      <div className="ws-peek">
        <button
          ref={openSheet}
          onClick={() => {
            setSheet(true);
            setList(false);
          }}
          aria-label="展开论文详情"
        >
          <span>
            <small>
              {meta ? relations[meta.relation] : '中心论文'} · {item.year}
            </small>
            <strong aria-live="polite">{item.title}</strong>
          </span>
          <ChevronUp size={17} />
        </button>
        <button
          aria-label="打开关联清单"
          onClick={() => {
            setSheet(true);
            setList(true);
          }}
        >
          <List size={20} />
        </button>
      </div>
      {sheet && <button className="ws-scrim" onClick={closeSheet} aria-label="收起面板" />}
      <aside className="ws-panel" aria-label="论文信息">
        <div className="ws-tabs">
          <button aria-pressed={!list} onClick={() => setList(false)}>
            论文详情
          </button>
          <button aria-pressed={list} onClick={() => setList(true)}>
            关联清单 <span>{nodes.length}</span>
          </button>
          <button className="ws-close ws-tool" aria-label="关闭面板" onClick={closeSheet}>
            <X size={18} />
          </button>
        </div>
        <div className="ws-scroll" ref={panel}>
          {list ? (
            <div className="ws-list">
              <input
                type="search"
                placeholder="查找标题、作者或年份"
                aria-label="在星图中查找"
                value={find}
                onChange={(e) => setFind(e.target.value)}
              />
              <button
                className="ws-home-row"
                onClick={() => {
                  choose(paper.id, true);
                  setSheet(false);
                }}
              >
                <Focus size={15} />
                定位中心论文
              </button>
              {!listed.length && <p>{loading ? '正在检索…' : '未找到匹配的关联论文'}</p>}
              {listed.map((n) => (
                <button
                  key={n.id}
                  className="ws-row"
                  aria-pressed={item.id === n.id}
                  onMouseEnter={() => setHover(n.id)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(n.id)}
                  onBlur={() => setHover(null)}
                  onClick={() => {
                    choose(n.id, true);
                    setSheet(false);
                  }}
                >
                  <span>
                    {n.paper.year} · {relations[n.relation]} · {n.paper.authors[0]}
                  </span>
                  <strong>{n.paper.title}</strong>
                </button>
              ))}
            </div>
          ) : (
            <article className="ws-detail">
              <div className="ws-kind">
                <span>{meta ? relations[meta.relation] : '中心论文'}</span>
                <button onClick={() => choose(paper.id, true)}>
                  <Focus size={14} />
                  {meta ? '回到中心' : '定位'}
                </button>
              </div>
              <h1 aria-live="polite">{item.title}</h1>
              <div className="ws-authors">
                {(authors ? item.authors : item.authors.slice(0, 3)).join(', ')}
                {item.authors.length > 3 && (
                  <button onClick={() => setAuthors(!authors)}>
                    {authors ? '收起' : `等 ${item.authors.length} 位作者`}
                  </button>
                )}
              </div>
              <div className="ws-venue">
                {item.venue.replace(new RegExp(` ${item.year}$`), '')} · {item.year}
              </div>
              <div className="ws-stats">
                <span>
                  被引 <b>{item.cites.toLocaleString()}</b>
                </span>
                {item.source === 'curated' && <span>{DOMAINS[item.category].label}</span>}
                {item.isOpenAccess && <span>开放获取</span>}
              </div>
              {meta && (
                <section className="ws-reason">
                  <h2>与中心论文的联系</h2>
                  <p>{meta.label}</p>
                </section>
              )}
              {meta ? (
                <button className="btn-primary ws-cta" onClick={() => pivot(item.id)}>
                  以此为中心 <ArrowRight size={16} />
                </button>
              ) : (
                <a className="btn-primary ws-cta" href={read}>
                  <BookOpen size={16} />
                  {paper.source === 'curated' ? '深度精读' : '阅读摘要'}
                </a>
              )}
              <div className="ws-links">
                {item.pdfUrl && (
                  <a href={item.pdfUrl} target="_blank" rel="noreferrer">
                    全文 <ArrowUpRight size={14} />
                  </a>
                )}
                {item.absUrl && item.absUrl !== item.pdfUrl && (
                  <a href={item.absUrl} target="_blank" rel="noreferrer">
                    {item.doi ? 'DOI' : '原文'} <ArrowUpRight size={14} />
                  </a>
                )}
                {item.code && (
                  <a href={item.code} target="_blank" rel="noreferrer">
                    代码 <ArrowUpRight size={14} />
                  </a>
                )}
                <button onClick={copy} aria-label="复制 BibTeX">
                  <Copy size={13} /> BibTeX
                </button>
              </div>
              <section>
                <h2>内容提要</h2>
                <p>{item.source === 'curated' ? item.brief || item.intuition : item.intuition}</p>
              </section>
              {item.source === 'curated' && item.keyTakeaways.length > 0 && (
                <section>
                  <h2>主要观点</h2>
                  <ul>
                    {item.keyTakeaways.slice(0, 3).map((point, i) => (
                      <li key={i}>{point}</li>
                    ))}
                  </ul>
                </section>
              )}
            </article>
          )}
        </div>
      </aside>
    </main>
  );
}
