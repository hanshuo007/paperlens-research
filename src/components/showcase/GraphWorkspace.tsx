import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChartNoAxesGantt,
  ChevronUp,
  Copy,
  Compass,
  Focus,
  GitCompareArrows,
  List,
  Maximize,
  Minimize,
  Orbit,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SavePaper } from '../SavePaper';
import { useGraphCommands } from '../../hooks/useQuickAccess';
import { DOMAINS } from '../../data/domains';
import { nextVisit, useGraphVisit, type Pair } from '../../hooks/useGraphVisit';
import { ExplorationTrail } from './ExplorationTrail';
import { PairControls, PaperComparison } from './PaperComparison';
import { buildHash, goBack } from '../../hooks/useHashRouter';
import type { Paper, RouteState } from '../../types/paper';
import {
  buildCuratedStarNodes,
  fetchLiveRelatedPapers,
  findReadingPath,
  type StarLinkNode,
} from '../../utils/search';
import { formatBibTeX } from '../../utils/storage';
import type { Layout } from './graphLayout';
import { GraphTour } from './GraphTour';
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
  onNavigate: (route: RouteState, graphVisit?: string) => void;
  onNotify: (message: string) => void;
}

export function GraphWorkspace({ paper, onNavigate, onNotify }: GraphWorkspaceProps) {
  const visit = useGraphVisit();
  const [pair, setPair] = useState<Pair | null>(visit.pair ?? null);
  const [slot, setSlot] = useState<keyof Pair>(visit.slot ?? 'b');
  const [previewStep, setPreviewStep] = useState<number | null>(null);
  const [fitRequest, setFitRequest] = useState(0);
  const [all, setAll] = useState(() => visit.loadedNodes ?? buildCuratedStarNodes(paper));
  const [loading, setLoading] = useState(paper.source !== 'curated' && !visit.loadedNodes);
  const [layout, setLayout] = useState<Layout>(visit.layout);
  const [filter, setFilter] = useState<Relation | 'all'>(visit.filter ?? 'all');
  const [selected, setSelected] = useState(visit.selected ?? paper.id);
  const [hover, setHover] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<{ id: string } | null>(null);
  const [expanded, setExpanded] = useState(visit.expanded);
  const [tour, setTour] = useState(
    () => new URLSearchParams(location.hash.split('?')[1]).get('tour') === '1'
  );
  const [sheet, setSheet] = useState(false);
  const [list, setList] = useState(false);
  const [authors, setAuthors] = useState(false);
  const [find, setFind] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const sheetTop = useRef<number | null>(null);
  const peekStart = useRef<{ x: number; y: number } | null>(null);
  const openSheet = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (paper.source === 'curated' || visit.loadedNodes) return;
    let active = true;
    const controller = new AbortController();
    const deadline = window.setTimeout(() => controller.abort(), 12000);
    const start = window.setTimeout(() => {
      fetchLiveRelatedPapers(paper, controller.signal)
        .then((next) => {
          if (!active) return;
          if (next.length && !controller.signal.aborted) visit.loadedNodes = next;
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
  }, [paper, visit]);

  const path = useMemo(() => (pair ? findReadingPath(paper, all, pair.a, pair.b) : []), [paper, all, pair]);
  const comparing = path.length > 0;
  const papers = useMemo(() => [paper, ...all.map((node) => node.paper)], [paper, all]);
  useLayoutEffect(() => {
    Object.assign(visit, { layout, filter, selected, expanded, pair, slot });
    if (history.state?.graphVisit !== visit.key || (pair && loading && !comparing)) return;
    const params = new URLSearchParams();
    if (pair && comparing) {
      params.set('a', pair.a);
      params.set('b', pair.b);
      if (layout === 'time') params.set('layout', layout);
    }
    if (tour) params.set('tour', '1');
    const hash = buildHash({ page: 'paper', id: paper.id }) + (params.size ? '?' + params : '');
    if (location.hash !== hash) {
      const state = { ...history.state };
      if (!tour) delete state.tourStop;
      history.replaceState(state, '', hash);
    }
  }, [visit, layout, filter, selected, expanded, pair, slot, comparing, loading, paper.id, tour]);
  useEffect(() => {
    if (pair && !loading && !comparing) {
      setPair(null);
      onNotify('对比论文暂未出现在这张星图中');
    }
  }, [pair, loading, comparing, onNotify]);
  const nodes = useMemo(
    () => (comparing || filter === 'all' ? all : all.filter((n) => n.relation === filter)),
    [all, filter, comparing]
  );
  useEffect(() => {
    if (tour && !loading && !nodes.length) {
      setTour(false);
      onNotify('这张星图暂无可导览的关联文献');
    }
  }, [tour, loading, nodes.length, onNotify]);
  const meta = nodes.find((n) => n.id === selected);
  const item = meta?.paper || paper;
  const read = buildHash({ page: 'paper', id: paper.id, read: true });
  const listed = nodes.filter((n) =>
    [n.paper.title, n.paper.digest?.titleZh, n.paper.year, ...n.paper.tags, ...n.paper.authors]
      .join(' ')
      .toLowerCase()
      .includes(find.trim().toLowerCase())
  );

  function compare(next: Pair, open = false) {
    setList(false);
    setPair(next);
    setHover(null);
    setPreviewStep(null);
    if (open) {
      setSheet(true);
    }
  }
  function startCompare(open = false) {
    if (!nodes.length) return;
    setSlot('b');
    compare({ a: paper.id, b: meta?.id || nodes[0].id }, open);
  }
  function stopComparing() {
    setPair(null);
    setPreviewStep(null);
    setHover(null);
  }
  function pick(id: string) {
    if (!comparing || !pair) return choose(id);
    if (id === pair.a || id === pair.b) {
      setSlot(id === pair.a ? 'a' : 'b');
    } else {
      compare({ ...pair, [slot]: id });
    }
  }
  function choose(id: string, focus = false) {
    if (comparing) {
      stopComparing();
      if (id !== paper.id && !all.some((n) => n.id === id && n.relation === filter)) setFilter('all');
    }
    setSelected(id);
    setAuthors(false);
    setList(false);
    setHover(null);
    if (focus) setFocusRequest({ id });
  }
  function pivot(id: string) {
    if (id !== paper.id) onNavigate({ page: 'paper', id }, nextVisit(visit, paper));
    else choose(id, true);
  }
  function cycle(step: number) {
    if (comparing && pair) {
      const other = pair[slot === 'a' ? 'b' : 'a'];
      const choices = papers.filter((p) => p.id !== other);
      const index = choices.findIndex((p) => p.id === pair[slot]);
      const next = choices[(index + step + choices.length) % choices.length];
      compare({ ...pair, [slot]: next.id });
      setFitRequest((n) => n + 1);
    } else {
      const choices = [paper, ...nodes.map((n) => n.paper)];
      const index = choices.findIndex((p) => p.id === item.id);
      choose(choices[(index + step + choices.length) % choices.length].id, true);
    }
  }
  function openDetails() {
    setSheet(true);
    setList(false);
  }
  function closeSheet() {
    setSheet(false);
    setHover(null);
    openSheet.current?.focus();
  }
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
  }, [item.id, list, pair]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (sheet) closeSheet();
        else if (comparing) stopComparing();
        else if (expanded) setExpanded(false);
        else if (list) setList(false);
        else setSelected(paper.id);
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [sheet, expanded, list, paper.id, comparing]);

  const copy = async (link = false) => {
    try {
      await navigator.clipboard.writeText(link ? location.href : formatBibTeX(item));
      onNotify(link ? '已复制对比链接' : '已复制 BibTeX');
    } catch {
      onNotify('复制失败，请检查剪贴板权限');
    }
  };
  const openSearch = useGraphCommands({
    papers,
    locate: (id) => {
      setSheet(false);
      setExpanded(false);
      if (id !== paper.id && !nodes.some((n) => n.id === id)) setFilter('all');
      choose(id, true);
    },
    actions: [
      {
        label: layout === 'time' ? '切换到星图' : '切换到时间轴',
        words: 'graph timeline',
        run: () => setLayout(layout === 'time' ? 'orbit' : 'time'),
      },
      {
        label: '定位中心论文',
        words: 'origin center',
        run: () => {
          setSheet(false);
          choose(paper.id, true);
        },
      },
      ...(nodes.length
        ? [
            { label: '打开星图导览', words: 'tour', run: () => setTour(true) },
            {
              label: comparing ? '退出论文对比' : '打开论文对比',
              words: 'compare',
              run: () => {
                if (comparing) stopComparing();
                else {
                  setExpanded(false);
                  startCompare(window.matchMedia('(max-width: 1023px)').matches);
                }
              },
            },
          ]
        : []),
      {
        label: expanded ? '退出专注模式' : '进入专注模式',
        words: 'focus',
        run: () => {
          setSheet(false);
          setExpanded(!expanded);
        },
      },
      {
        label: comparing ? '复制对比链接' : '复制所选论文的 BibTeX',
        words: 'copy',
        run: () => void copy(comparing),
      },
    ],
  });
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('input, textarea, select, [contenteditable],dialog')
      )
        return;
      e.preventDefault();
      openSearch();
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [openSearch]);
  return (
    <main className={`ws-shell ${expanded ? 'is-expanded' : ''} ${sheet ? 'sheet-open' : ''}`}>
      <header className="ws-top">
        <button className="ws-tool ws-back" aria-label="返回上一页" title="返回上一页" onClick={goBack}>
          <ArrowLeft size={18} />
        </button>
        <button className="ws-title" onClick={() => choose(paper.id, true)} title={paper.title}>
          {paper.digest?.titleZh || paper.title}
        </button>
        {expanded && (
          <button className="ws-tool" onClick={openSearch} aria-label="查找图中论文" title="查找图中论文 (/)">
            <Search size={17} />
          </button>
        )}
        {nodes.length > 0 && (
          <button
            className="tour-trigger"
            aria-haspopup="dialog"
            title="星图导览"
            aria-label="星图导览"
            onClick={() => setTour(true)}
          >
            <Compass size={16} />
            导览
          </button>
        )}
        <ExplorationTrail trail={visit.trail} current={paper} />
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
      {tour && !loading && nodes.length > 0 && (
        <GraphTour
          origin={paper}
          nodes={nodes}
          onClose={() => setTour(false)}
          onLocate={(id) => {
            setTour(false);
            setSheet(false);
            choose(id, true);
          }}
        />
      )}
      <section className="ws-map" aria-label="交互星图">
        {pair && comparing ? (
          <PairControls
            pair={pair}
            papers={papers}
            slot={slot}
            onSlot={setSlot}
            onChange={compare}
            onFocus={() => setFitRequest((n) => n + 1)}
            onClose={stopComparing}
          />
        ) : (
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
        )}
        <StarConstellation
          visit={visit}
          path={path}
          touring={tour}
          previewStep={previewStep}
          fitRequest={fitRequest}
          onCompare={(a, b) => {
            setSlot('b');
            compare({ a, b });
          }}
          origin={paper}
          nodes={nodes}
          layout={layout}
          loading={loading}
          selectedId={item.id}
          hoveredId={hover}
          onHover={setHover}
          focusRequest={focusRequest}
          onSelect={pick}
          onPivot={pivot}
        />
      </section>
      <div className="ws-peek">
        <button
          ref={openSheet}
          onClick={openDetails}
          onTouchStart={(e) => {
            peekStart.current =
              e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
          }}
          onTouchEnd={(e) => {
            const start = peekStart.current;
            peekStart.current = null;
            if (!start) return;
            const dx = e.changedTouches[0].clientX - start.x;
            const dy = e.changedTouches[0].clientY - start.y;
            if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) cycle(dx < 0 ? 1 : -1);
            else if (dy < -32) openDetails();
          }}
          aria-label={comparing ? '展开对比结果' : '展开论文详情'}
        >
          <span>
            <small>
              {comparing
                ? '论文对比 · 点选节点替换 ' + slot.toUpperCase()
                : (meta ? relations[meta.relation] : '中心论文') + ' · ' + item.year}
            </small>
            <strong
              key={comparing ? pair?.a + '/' + pair?.b : item.id}
              className="anim-fade"
              aria-live="polite"
            >
              {comparing
                ? path[0].from.authors[0] + ' ↔ ' + path[path.length - 1].to.authors[0]
                : item.digest?.titleZh || item.title}
            </strong>
          </span>
          <ChevronUp size={17} />
        </button>
        <button
          className="ws-compare-shortcut"
          disabled={!nodes.length}
          aria-pressed={comparing}
          aria-label="论文对比"
          onClick={() => {
            if (comparing) setSheet(true);
            else startCompare(true);
          }}
        >
          <GitCompareArrows size={17} />
          <span>对比</span>
        </button>
        <button
          aria-label="打开关联清单"
          onClick={() => {
            stopComparing();
            setSheet(true);
            setList(true);
          }}
        >
          <List size={20} />
        </button>
      </div>
      {sheet && <button className="ws-scrim" onClick={closeSheet} aria-label="收起面板" />}
      <aside className="ws-panel" aria-label="论文信息">
        <div
          className="ws-tabs"
          onTouchStart={(e) => {
            if (sheet && e.touches.length === 1) sheetTop.current = e.touches[0].clientY;
          }}
          onTouchMove={(e) => {
            if (sheetTop.current === null) return;
            const sheetElement = e.currentTarget.parentElement!;
            const distance = Math.max(0, e.touches[0].clientY - sheetTop.current);
            sheetElement.style.translate = '0 ' + distance + 'px';
          }}
          onTouchCancel={(e) => {
            sheetTop.current = null;
            e.currentTarget.parentElement!.style.translate = '';
          }}
          onTouchEnd={(e) => {
            if (sheetTop.current === null) return;
            const distance = e.changedTouches[0].clientY - sheetTop.current;
            sheetTop.current = null;
            const sheetElement = e.currentTarget.parentElement!;
            sheetElement.style.translate = '';
            if (distance > Math.min(88, sheetElement.offsetHeight * 0.2)) closeSheet();
            else if (distance > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
              sheetElement.animate([{ translate: '0 ' + distance + 'px' }, { translate: '0 0' }], {
                duration: 180,
                easing: 'ease-out',
              });
            }
          }}
        >
          <button
            aria-pressed={!list && !comparing}
            onClick={() => {
              stopComparing();
              setList(false);
            }}
          >
            论文详情
          </button>
          <button
            aria-pressed={list}
            onClick={() => {
              stopComparing();
              setList(true);
            }}
          >
            关联清单 <span>{nodes.length}</span>
          </button>
          <button
            disabled={!nodes.length}
            aria-pressed={comparing}
            onClick={() => (comparing ? stopComparing() : startCompare())}
          >
            论文对比
          </button>
          <button className="ws-close ws-tool" aria-label="关闭面板" onClick={closeSheet}>
            <X size={18} />
          </button>
        </div>
        <div className="ws-scroll" ref={panel}>
          {comparing ? (
            <PaperComparison
              path={path}
              onPreview={setPreviewStep}
              onInspect={(id) => choose(id, true)}
              onCopy={() => copy(true)}
            />
          ) : list ? (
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
                  <strong>{n.paper.digest?.titleZh || n.paper.title}</strong>
                </button>
              ))}
            </div>
          ) : (
            <article key={item.id} className="ws-detail anim-enter">
              <div className="ws-kind">
                <span>{meta ? relations[meta.relation] : '中心论文'}</span>
                <div className="ws-item-tools">
                  <SavePaper paper={item} />
                  <button onClick={() => choose(paper.id, true)}>
                    <Focus size={14} />
                    {meta ? '回到中心' : '定位'}
                  </button>
                </div>
              </div>
              <h1 aria-live="polite">{item.digest?.titleZh || item.title}</h1>
              {item.digest && <p className="ws-original-title">{item.title}</p>}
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
                  {paper.digest ? '中文导读' : paper.source === 'curated' ? '深度精读' : '阅读摘要'}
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
                <button onClick={() => copy()} aria-label="复制 BibTeX">
                  <Copy size={13} /> BibTeX
                </button>
              </div>
              <section>
                <h2>内容提要</h2>
                <p>{item.source === 'curated' ? item.brief || item.intuition : item.intuition}</p>
              </section>
              {item.digest && (
                <section>
                  <h2>阅读问题</h2>
                  <p>{item.digest.question}</p>
                </section>
              )}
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
