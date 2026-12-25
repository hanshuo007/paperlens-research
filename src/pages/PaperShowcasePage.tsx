import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Check,
  Code2,
  Copy,
  ExternalLink,
  FileText,
  GitBranch,
  Loader2,
  Scale,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DomainBadge } from '../components/DomainBadge';
import { InteractiveLabHost } from '../components/labs/InteractiveLabHost';
import { CitationObservatory } from '../components/showcase/CitationObservatory';
import { StarConstellation } from '../components/showcase/StarConstellation';
import { getPaperById } from '../data/catalog';
import type { FormulaToken, Paper, RouteState } from '../types/paper';
import {
  buildCuratedStarNodes,
  buildStarGraphEdges,
  fetchLiveRelatedPapers,
  fetchOpenAlexWork,
  getCachedOpenAlexPaper,
  type StarLinkNode,
} from '../utils/search';
import { formatAPA, formatBibTeX, formatMarkdown } from '../utils/storage';

interface PaperShowcasePageProps {
  paperId: string;
  theme: 'light' | 'dark';
  savedIds: string[];
  readIds: string[];
  compareIds: string[];
  roadmapDone: string[];
  noteText: string;
  onNavigate: (route: RouteState) => void;
  onToggleSave: (id: string) => void;
  onToggleRead: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onToggleRoadmapStep: (paperId: string, stepId: string) => void;
  onSaveNote: (paperId: string, text: string) => void;
  onNotify: (msg: string) => void;
}

type WorkspaceMode = 'graph' | 'prior' | 'derivative' | 'deepread';
type MobilePane = 'graph' | 'list' | 'detail';

const REL_LABELS: Record<StarLinkNode['relation'], string> = {
  foundation: '前置基石',
  peer: '同期对照',
  descendant: '后续演进',
  cross: '跨界共振',
};

function shortAuthors(authors: string[]): string {
  if (authors.length <= 2) return authors.join(', ');
  return `${authors.slice(0, 2).join(', ')}…`;
}

export function PaperShowcasePage({
  paperId,
  theme,
  savedIds,
  readIds,
  compareIds,
  roadmapDone,
  noteText,
  onNavigate,
  onToggleSave,
  onToggleRead,
  onToggleCompare,
  onToggleRoadmapStep,
  onSaveNote,
  onNotify,
}: PaperShowcasePageProps) {
  const [paper, setPaper] = useState<Paper | null>(
    () => getPaperById(paperId) || getCachedOpenAlexPaper(paperId) || null
  );
  const [loadingPaper, setLoadingPaper] = useState(false);

  const [starNodes, setStarNodes] = useState<StarLinkNode[]>(() => {
    const initial = getPaperById(paperId) || getCachedOpenAlexPaper(paperId);
    return initial ? buildCuratedStarNodes(initial) : [];
  });
  const [loadingGraph, setLoadingGraph] = useState(false);

  const [wsMode, setWsMode] = useState<WorkspaceMode>('graph');
  const [mobilePane, setMobilePane] = useState<MobilePane>('graph');
  const [selectedId, setSelectedId] = useState<string>(paperId);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showAllAuthors, setShowAllAuthors] = useState(false);

  // Deep Read monograph states
  const [lens, setLens] = useState<'intuition' | 'arch' | 'deep'>('intuition');
  const [activeArchIdx, setActiveArchIdx] = useState(0);
  const [activeSymbol, setActiveSymbol] = useState<FormulaToken | null>(null);
  const [citeFormat, setCiteFormat] = useState<'bibtex' | 'apa' | 'md'>('bibtex');

  // Table sort state for Prior / Derivative views
  const [sortCol, setSortCol] = useState<'year' | 'cites'>('cites');
  const [sortAsc, setSortAsc] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const local = getPaperById(paperId) || getCachedOpenAlexPaper(paperId);
    if (local) {
      setPaper(local);
      setStarNodes(buildCuratedStarNodes(local));
      setLoadingPaper(false);
    } else {
      setStarNodes([]);
      setLoadingPaper(true);
      fetchOpenAlexWork(paperId).then((fetched) => {
        if (cancelled) return;
        setPaper(fetched);
        setStarNodes(fetched ? buildCuratedStarNodes(fetched) : []);
        setLoadingPaper(false);
      });
    }
    setWsMode('graph');
    setMobilePane('graph');
    setSelectedId(paperId);
    setHoveredId(null);
    setShowAllAuthors(false);
    setLens('intuition');
    setActiveArchIdx(0);
    setActiveSymbol(null);
    return () => {
      cancelled = true;
    };
  }, [paperId]);

  useEffect(() => {
    if (!paper || paper.id !== paperId) return;
    let active = true;
    const initial = buildCuratedStarNodes(paper);
    setStarNodes(initial);
    setSelectedId(paper.id);
    const firstSym = paper.formula.tokens.find((t) => Boolean(t.symbol));
    if (firstSym) setActiveSymbol(firstSym);

    if (paper.source !== 'curated') {
      setLoadingGraph(true);
      const timer = window.setTimeout(() => {
        if (active) setLoadingGraph(false);
      }, 6500);
      fetchLiveRelatedPapers(paper)
        .then((live) => {
          if (!active) return;
          setStarNodes(live);
        })
        .finally(() => {
          window.clearTimeout(timer);
          if (active) setLoadingGraph(false);
        });
      return () => {
        active = false;
        window.clearTimeout(timer);
      };
    } else {
      setLoadingGraph(false);
    }
    return () => {
      active = false;
    };
  }, [paper, paperId]);

  const starEdges = useMemo(() => {
    if (!paper) return [];
    return buildStarGraphEdges(paper, starNodes);
  }, [paper, starNodes]);

  const priorWorks = useMemo(() => {
    if (!paper) return [];
    const list = starNodes.filter((n) => n.relation === 'foundation' || n.paper.year < paper.year);
    return [...list].sort((a, b) =>
      sortCol === 'year'
        ? sortAsc ? a.paper.year - b.paper.year : b.paper.year - a.paper.year
        : sortAsc ? a.paper.cites - b.paper.cites : b.paper.cites - a.paper.cites
    );
  }, [paper, starNodes, sortCol, sortAsc]);

  const derivativeWorks = useMemo(() => {
    if (!paper) return [];
    const list = starNodes.filter((n) => n.relation === 'descendant' || n.paper.year > paper.year);
    return [...list].sort((a, b) =>
      sortCol === 'year'
        ? sortAsc ? a.paper.year - b.paper.year : b.paper.year - a.paper.year
        : sortAsc ? a.paper.cites - b.paper.cites : b.paper.cites - a.paper.cites
    );
  }, [paper, starNodes, sortCol, sortAsc]);

  if (loadingPaper) {
    return (
      <div className="empty-state">
        <Loader2 size={22} color="var(--brand)" className="spin" />
        <div className="empty-state-title">正在调取论文与构建关联星图…</div>
      </div>
    );
  }

  if (!paper) {
    return (
      <div className="empty-state">
        <div className="empty-state-title">未找到文献档案（{paperId}）</div>
        <button type="button" className="btn-primary" onClick={() => onNavigate({ page: 'home' })}>
          返回搜索首页
        </button>
      </div>
    );
  }

  const activeNodeMeta = starNodes.find((n) => n.id === selectedId) || null;
  const inspectedPaper = activeNodeMeta ? activeNodeMeta.paper : paper;
  const isOriginSelected = inspectedPaper.id === paper.id;

  const isSaved = savedIds.includes(inspectedPaper.id);
  const isCompared = compareIds.includes(inspectedPaper.id);
  const isOriginRead = readIds.includes(paper.id);

  const roadmapPct = paper.readingRoadmap.length
    ? Math.round((paper.readingRoadmap.filter((s) => roadmapDone.includes(s.id)).length / paper.readingRoadmap.length) * 100)
    : 0;

  const citeText =
    citeFormat === 'bibtex' ? formatBibTeX(paper) : citeFormat === 'apa' ? formatAPA(paper) : formatMarkdown(paper);

  const copyText = (txt: string, label: string) => {
    navigator.clipboard?.writeText(txt).then(
      () => onNotify(`${label}已复制`),
      () => onNotify('复制失败，请手动复制')
    );
  };

  const handleSelectRow = (id: string) => {
    setSelectedId(id);
    setShowAllAuthors(false);
  };

  const toggleSort = (col: 'year' | 'cites') => {
    if (sortCol === col) setSortAsc((v) => !v);
    else {
      setSortCol(col);
      setSortAsc(false);
    }
  };

  const renderWorksTable = (rows: StarLinkNode[], emptyHint: string) => (
    <div className="ws-table-scroll">
      <div className="ws-table-head-bar">
        <h3>{wsMode === 'prior' ? '前置基石文献 (Prior works)' : '后续演进文献 (Derivative works)'}</h3>
        <span>共 {rows.length} 篇</span>
      </div>
      {rows.length === 0 ? (
        <div className="ws-table-empty">{emptyHint}</div>
      ) : (
        <table className="ws-works-table">
          <thead>
            <tr>
              <th>论文标题与关联点</th>
              <th>第一作者</th>
              <th>
                <button type="button" className="ws-sort-btn" onClick={() => toggleSort('year')}>
                  年份 {sortCol === 'year' ? (sortAsc ? '↑' : '↓') : ''}
                </button>
              </th>
              <th>
                <button type="button" className="ws-sort-btn" onClick={() => toggleSort('cites')}>
                  引用数 {sortCol === 'cites' ? (sortAsc ? '↑' : '↓') : ''}
                </button>
              </th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((node) => (
              <tr
                key={node.id}
                className={selectedId === node.id ? 'is-selected' : ''}
                onClick={() => handleSelectRow(node.id)}
              >
                <td>
                  <div className="ws-tbl-title">{node.paper.title}</div>
                  <div className="ws-tbl-rel">{node.label}</div>
                </td>
                <td className="ws-tbl-author">{node.paper.authors[0] || '—'}</td>
                <td className="ws-tbl-num">{node.paper.year}</td>
                <td className="ws-tbl-num">{node.paper.cites.toLocaleString()}</td>
                <td>
                  <button
                    type="button"
                    className="ws-tbl-pivot"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate({ page: 'paper', id: node.id });
                    }}
                  >
                    构建星图
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );

  return (
    <div className={`ws-shell ${wsMode === 'deepread' ? 'is-deepread' : ''}`}>
      {/* Connected Papers Sub-Toolbar (44px) */}
      <div className="ws-subbar">
        <div className="ws-subbar-left">
          <button
            type="button"
            className="ws-back-btn"
            onClick={() => onNavigate({ page: 'explore', query: '', mode: 'openalex' })}
          >
            <ArrowLeft size={14} />
            <span>返回</span>
          </button>
          <button
            type="button"
            className="ws-origin-crumb"
            onClick={() => {
              setSelectedId(paper.id);
              if (wsMode === 'deepread') setWsMode('graph');
            }}
            title={paper.title}
          >
            {paper.title}
          </button>
        </div>

        <nav className="ws-mode-tabs" role="tablist" aria-label="视图切换">
          <button
            type="button"
            role="tab"
            aria-selected={wsMode === 'graph'}
            className={wsMode === 'graph' ? 'is-active' : ''}
            onClick={() => setWsMode('graph')}
          >
            关系星图
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={wsMode === 'prior'}
            className={wsMode === 'prior' ? 'is-active' : ''}
            onClick={() => setWsMode('prior')}
          >
            前置基石
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={wsMode === 'derivative'}
            className={wsMode === 'derivative' ? 'is-active' : ''}
            onClick={() => setWsMode('derivative')}
          >
            后续演进
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={wsMode === 'deepread'}
            className={`is-highlight ${wsMode === 'deepread' ? 'is-active' : ''}`}
            onClick={() => setWsMode('deepread')}
          >
            <BookOpen size={13} />
            <span>深度精读 & 实验室</span>
          </button>
        </nav>
      </div>

      {/* Responsive Mobile/Tablet Pane Switcher (visible <= 1023px in graph/prior/derivative modes) */}
      {wsMode !== 'deepread' && (
        <div className="ws-mobile-panes" role="tablist">
          <button
            type="button"
            className={mobilePane === 'graph' ? 'is-active' : ''}
            onClick={() => setMobilePane('graph')}
          >
            {wsMode === 'graph' ? '星图画布' : wsMode === 'prior' ? '前置列表' : '后续列表'}
          </button>
          <button
            type="button"
            className={mobilePane === 'list' ? 'is-active' : ''}
            onClick={() => setMobilePane('list')}
          >
            关联清单 ({starNodes.length})
          </button>
          <button
            type="button"
            className={mobilePane === 'detail' ? 'is-active' : ''}
            onClick={() => setMobilePane('detail')}
          >
            论文详情
          </button>
        </div>
      )}

      {/* ---------------- 3-COLUMN CONNECTED PAPERS WORKSPACE ---------------- */}
      {wsMode !== 'deepread' ? (
        <div className="ws-grid">
          {/* LEFT COLUMN: Origin Paper + Scrollable Connected Papers List */}
          <aside className={`ws-left ${mobilePane === 'list' ? 'is-mobile-active' : ''}`} aria-label="关联论文清单">
            <button
              type="button"
              className={`ws-origin-row ${selectedId === paper.id ? 'is-selected' : ''}`}
              onClick={() => handleSelectRow(paper.id)}
              onMouseEnter={() => setHoveredId(paper.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <div className="ws-origin-tag">Origin paper · 中心论文</div>
              <div className="ws-row-title">{paper.title}</div>
              <div className="ws-row-meta">
                <span>{shortAuthors(paper.authors)}</span>
                <span className="ws-row-year">{paper.year}</span>
              </div>
            </button>

            <div className="ws-list-divider">关联论文（{starNodes.length}）</div>

            <div className="ws-list-items">
              {starNodes.map((node) => {
                const isActive = selectedId === node.id || hoveredId === node.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    className={`ws-list-row ${isActive ? 'is-selected' : ''}`}
                    onClick={() => {
                      handleSelectRow(node.id);
                      if (window.innerWidth <= 1023) setMobilePane('detail');
                    }}
                    onMouseEnter={() => setHoveredId(node.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  >
                    <div className="ws-row-title">{node.paper.title}</div>
                    <div className="ws-row-meta">
                      <span>{shortAuthors(node.paper.authors)}</span>
                      <span className="ws-row-right">
                        <span className={`ws-rel-dot is-${node.relation}`} title={REL_LABELS[node.relation]} />
                        <span className="ws-row-year">{node.paper.year}</span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* CENTER COLUMN: Full-Bleed Force-Directed Star Graph OR Prior/Derivative Table */}
          <main className={`ws-center ${mobilePane === 'graph' ? 'is-mobile-active' : ''}`}>
            {wsMode === 'graph' && (
              <StarConstellation
                origin={paper}
                nodes={starNodes}
                edges={starEdges}
                theme={theme}
                loading={loadingGraph}
                selectedId={selectedId}
                hoveredId={hoveredId}
                onSelect={handleSelectRow}
                onHover={setHoveredId}
                onPivot={(id) => onNavigate({ page: 'paper', id })}
              />
            )}
            {wsMode === 'prior' &&
              renderWorksTable(priorWorks, '当前关联图谱中暂无更早期的前置文献。')}
            {wsMode === 'derivative' &&
              renderWorksTable(derivativeWorks, '当前关联图谱中暂无更晚期的后续演进文献。')}
          </main>

          {/* RIGHT COLUMN: Contextual Paper Detail Inspector */}
          <aside className={`ws-right ${mobilePane === 'detail' ? 'is-mobile-active' : ''}`} aria-label="论文详情检查器">
            <h1 className="ws-insp-title">{inspectedPaper.title}</h1>

            <div className="ws-insp-authors">
              {(showAllAuthors ? inspectedPaper.authors : inspectedPaper.authors.slice(0, 3)).join(', ')}
              {inspectedPaper.authors.length > 3 && (
                <button
                  type="button"
                  className="ws-author-pill"
                  onClick={() => setShowAllAuthors((v) => !v)}
                >
                  {showAllAuthors ? '收起' : `+ ${inspectedPaper.authors.length - 3} authors`}
                </button>
              )}
            </div>

            <div className="ws-insp-venue">
              <span>{inspectedPaper.year}, {inspectedPaper.venue}</span>
              {inspectedPaper.isOpenAccess && <span className="oa-tag">OA 免费全文</span>}
            </div>

            <div className="ws-insp-stats-row">
              <div className="ws-insp-cites">
                <strong>{inspectedPaper.cites.toLocaleString()}</strong> 次引用
              </div>
              <button
                type="button"
                className={`ws-save-btn ${isSaved ? 'is-saved' : ''}`}
                onClick={() => onToggleSave(inspectedPaper.id)}
              >
                <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
                <span>{isSaved ? '已收藏' : '收藏'}</span>
              </button>
            </div>

            {/* Open in strip */}
            <div className="ws-open-strip">
              <span className="ws-open-label">打开方式：</span>
              {inspectedPaper.pdfUrl && (
                <a href={inspectedPaper.pdfUrl} target="_blank" rel="noreferrer" className="ws-open-chip">
                  <FileText size={12} /> PDF
                </a>
              )}
              {inspectedPaper.absUrl && (
                <a href={inspectedPaper.absUrl} target="_blank" rel="noreferrer" className="ws-open-chip">
                  <ExternalLink size={12} /> {inspectedPaper.doi ? 'DOI' : '原文'}
                </a>
              )}
              {inspectedPaper.code && (
                <a href={inspectedPaper.code} target="_blank" rel="noreferrer" className="ws-open-chip">
                  <Code2 size={12} /> 代码
                </a>
              )}
              <button
                type="button"
                className="ws-open-chip"
                onClick={() => copyText(formatBibTeX(inspectedPaper), 'BibTeX')}
              >
                <Copy size={12} /> BibTeX
              </button>
              <button
                type="button"
                className={`ws-open-chip ${isCompared ? 'is-active' : ''}`}
                onClick={() => onToggleCompare(inspectedPaper.id)}
              >
                <Scale size={12} /> {isCompared ? '已选对比' : '对比'}
              </button>
            </div>

            {/* Contextual Primary Actions */}
            {!isOriginSelected && activeNodeMeta ? (
              <>
                <div className="ws-pivot-actions">
                  <button
                    type="button"
                    className="btn-primary ws-pivot-btn"
                    onClick={() => onNavigate({ page: 'paper', id: inspectedPaper.id })}
                  >
                    <GitBranch size={14} />
                    <span>以此论文构建星图</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setSelectedId(paper.id)}
                  >
                    回到中心
                  </button>
                </div>

                <div className="ws-connection-box">
                  <div className="ws-conn-head">
                    <span className={`ws-conn-badge is-${activeNodeMeta.relation}`}>
                      {REL_LABELS[activeNodeMeta.relation]}
                    </span>
                    <span className="ws-conn-title">与中心论文的关联点</span>
                  </div>
                  <p className="ws-conn-desc">{activeNodeMeta.label}</p>
                  {activeNodeMeta.sharedConcepts.length > 0 && (
                    <div className="ws-conn-tags">
                      {activeNodeMeta.sharedConcepts.slice(0, 4).map((t) => (
                        <span key={t} className="ws-conn-tag">{t}</span>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="ws-pivot-actions">
                <button
                  type="button"
                  className="btn-primary ws-pivot-btn"
                  onClick={() => setWsMode('deepread')}
                >
                  <BookOpen size={14} />
                  <span>进入深度精读与交互实验室</span>
                </button>
              </div>
            )}

            <div className="ws-insp-section">
              <div className="ws-insp-section-title">摘要与核心洞察</div>
              <p className="ws-insp-abstract">{inspectedPaper.intuition || inspectedPaper.brief}</p>
            </div>

            {inspectedPaper.keyTakeaways.length > 0 && (
              <div className="ws-insp-section">
                <div className="ws-insp-section-title">核心要点</div>
                <ul className="ws-insp-bullets">
                  {inspectedPaper.keyTakeaways.slice(0, 3).map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      ) : (
        /* ---------------- DISTILL.PUB CLEAN SINGLE-COLUMN DEEP READ VIEW ---------------- */
        <main className="dr-container anim-fade">
          <div className="dr-top-nav">
            <button type="button" className="btn-secondary" onClick={() => setWsMode('graph')}>
              <ArrowLeft size={14} />
              <span>返回关系星图</span>
            </button>
            <div className="dr-top-actions">
              <button type="button" className={`btn-secondary ${isOriginRead ? 'is-active' : ''}`} onClick={() => onToggleRead(paper.id)}>
                {isOriginRead ? '已读完 ✓' : '标记已读'}
              </button>
              {paper.pdfUrl && (
                <a href={paper.pdfUrl} target="_blank" rel="noreferrer" className="btn-primary">
                  阅读原文 PDF ↗
                </a>
              )}
            </div>
          </div>

          <header className="dr-header">
            <div className="dr-badges">
              <DomainBadge domain={paper.category} theme={theme} />
              <span className="dr-meta-text">{paper.venue}</span>
              <span className="dr-meta-text">{paper.date}</span>
              {paper.isOpenAccess && <span className="oa-tag">OA 免费全文</span>}
            </div>
            <h1 className="dr-title">{paper.title}</h1>
            <p className="dr-brief">{paper.brief}</p>
            <div className="dr-authors">{paper.authors.join(', ')}</div>

            <div className="dr-metrics">
              <div className="dr-metric">
                <span className="dr-metric-val is-brand">{paper.impactScore.toFixed(1)}</span>
                <span className="dr-metric-lbl">影响力 / 10</span>
              </div>
              <div className="dr-metric">
                <span className="dr-metric-val">{paper.cites.toLocaleString()}</span>
                <span className="dr-metric-lbl">累计引用</span>
              </div>
              <div className="dr-metric">
                <span className="dr-metric-val">{paper.level}</span>
                <span className="dr-metric-lbl">难度分级</span>
              </div>
              <div className="dr-metric">
                <span className="dr-metric-val">{paper.readingMinutes} 分钟</span>
                <span className="dr-metric-lbl">预计精读</span>
              </div>
            </div>
          </header>

          {/* Layered Reading Lens */}
          <section className="dr-section">
            <div className="dr-section-head">
              <h2>分层导读</h2>
              <div className="lens-switcher" role="tablist">
                <button type="button" className={lens === 'intuition' ? 'is-active' : ''} onClick={() => setLens('intuition')}>
                  30 秒直觉
                </button>
                <button type="button" className={lens === 'arch' ? 'is-active' : ''} onClick={() => setLens('arch')}>
                  核心架构
                </button>
                <button type="button" className={lens === 'deep' ? 'is-active' : ''} onClick={() => setLens('deep')}>
                  公式与批判
                </button>
              </div>
            </div>

            {lens === 'intuition' && (
              <div className="lens-panel">
                <p className="intuition-lead">{paper.intuition}</p>
                <div className="paradigm-grid">
                  <div className="paradigm-box">
                    <div className="paradigm-label">{paper.paradigmShift.beforeLabel || '旧范式局限'}</div>
                    <p>{paper.paradigmShift.before}</p>
                  </div>
                  <div className="paradigm-box is-after">
                    <div className="paradigm-label">{paper.paradigmShift.afterLabel || '本文突破'}</div>
                    <p>{paper.paradigmShift.after}</p>
                  </div>
                </div>
                <div className="takeaways-list">
                  {paper.keyTakeaways.map((t, idx) => (
                    <div key={idx} className="takeaway-item">
                      <div className="takeaway-num">要点 0{idx + 1}</div>
                      <div>{t}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {lens === 'arch' && (
              <div className="lens-panel">
                <div className="arch-pipeline">
                  {paper.architecture.map((st, idx) => (
                    <div key={st.id} className="arch-step-wrap">
                      <button
                        type="button"
                        className={`arch-node ${activeArchIdx === idx ? 'is-active' : ''}`}
                        onClick={() => setActiveArchIdx(idx)}
                      >
                        <span className="arch-step-id">STEP {st.step}</span>
                        <span className="arch-step-title">{st.title}</span>
                        <span className="arch-step-sub">{st.subtitle}</span>
                      </button>
                      {idx < paper.architecture.length - 1 && <span className="arch-arrow" aria-hidden="true">→</span>}
                    </div>
                  ))}
                </div>
                {paper.architecture[activeArchIdx] && (
                  <div className="arch-inspector">
                    <h4>{paper.architecture[activeArchIdx].step}. {paper.architecture[activeArchIdx].title}</h4>
                    <p>{paper.architecture[activeArchIdx].detail}</p>
                    <span className="arch-meta-chip">{paper.architecture[activeArchIdx].ioMeta}</span>
                  </div>
                )}
              </div>
            )}

            {lens === 'deep' && (
              <div className="lens-panel">
                <div className="formula-card">
                  <div className="formula-header">
                    <span className="formula-title">{paper.formula.title}</span>
                    <span className="formula-hint">点击符号查看注疏</span>
                  </div>
                  <div className="formula-stage">
                    {paper.formula.tokens.map((tok, i) =>
                      tok.symbol ? (
                        <button
                          key={i}
                          type="button"
                          className={`formula-symbol ${activeSymbol?.symbol === tok.symbol ? 'is-active' : ''}`}
                          onMouseEnter={() => setActiveSymbol(tok)}
                          onClick={() => setActiveSymbol(tok)}
                        >
                          {tok.text}
                        </button>
                      ) : (
                        <span key={i} className="formula-plain">{tok.text}</span>
                      )
                    )}
                  </div>
                  {activeSymbol && (
                    <div className="symbol-inspector">
                      <div className="symbol-inspector-glyph">{activeSymbol.symbol}</div>
                      <div className="symbol-inspector-body">
                        <h5>{activeSymbol.name}{activeSymbol.shape ? ` · ${activeSymbol.shape}` : ''}</h5>
                        <p>{activeSymbol.meaning}</p>
                      </div>
                    </div>
                  )}
                  <p className="formula-intuition">{paper.formula.intuition}</p>
                </div>

                <div className="benchmarks-grid">
                  {paper.benchmarks.map((b, i) => (
                    <div key={i} className="bench-card">
                      <div className="bench-name">{b.task}</div>
                      <div className="bench-score">{b.score}</div>
                      <div className="bench-delta">{b.delta}</div>
                    </div>
                  ))}
                </div>

                <div className="critique-grid">
                  <div className="critique-col">
                    <h5>核心优势</h5>
                    <ul>{paper.critique.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
                  </div>
                  <div className="critique-col">
                    <h5>已知局限</h5>
                    <ul>{paper.critique.limitations.map((s, i) => <li key={i}>{s}</li>)}</ul>
                  </div>
                  <div className="critique-col">
                    <h5>后续演进</h5>
                    <ul>{paper.critique.evolution.map((s, i) => <li key={i}>{s}</li>)}</ul>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Interactive Principle Lab */}
          <section className="dr-section">
            <div className="dr-section-head">
              <h2>交互式原理实验室</h2>
              <span className="dr-meta-text">实时操控参数</span>
            </div>
            <InteractiveLabHost paper={paper} />
          </section>

          {/* Roadmap & Citations */}
          <section className="dr-section">
            <div className="dr-section-head">
              <h2>阅读路线与引用趋势</h2>
              <span className="dr-meta-text">进度 {roadmapPct}%</span>
            </div>
            <div className="observatory-grid">
              <div className="dr-card">
                <div className="roadmap-bar">
                  <div className="roadmap-bar-fill" style={{ width: `${roadmapPct}%` }} />
                </div>
                <div className="roadmap-steps">
                  {paper.readingRoadmap.map((step) => {
                    const done = roadmapDone.includes(step.id);
                    return (
                      <button
                        key={step.id}
                        type="button"
                        className={`roadmap-step ${done ? 'is-done' : ''}`}
                        onClick={() => onToggleRoadmapStep(paper.id, step.id)}
                      >
                        <span className="roadmap-check">{done && <Check size={12} strokeWidth={3} />}</span>
                        <div>
                          <div className="roadmap-step-top">
                            <span className="roadmap-step-title">{step.chapter}</span>
                            <span className="roadmap-step-time">{step.minutes} min · {step.priority}</span>
                          </div>
                          <div className="roadmap-step-tip">{step.tip}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              <CitationObservatory paper={paper} />
            </div>
          </section>

          {/* Notes & Citation Export */}
          <section className="dr-section">
            <div className="dr-section-head">
              <h2>笔记与引文导出</h2>
            </div>
            <div className="workbench-grid">
              <div className="dr-card">
                <div className="cite-chart-header">
                  <span className="formula-title">个人阅读笔记</span>
                  <span className="dr-meta-text">自动保存在本地</span>
                </div>
                <textarea
                  className="note-textarea"
                  value={noteText}
                  onChange={(e) => onSaveNote(paper.id, e.target.value)}
                  placeholder="记录你的核心理解、复现疑问或关联论文灵感…"
                />
              </div>

              <div className="dr-card">
                <div className="cite-chart-header">
                  <span className="formula-title">导出引用</span>
                  <div className="lab-pill-group">
                    <button type="button" className={`lab-pill ${citeFormat === 'bibtex' ? 'is-active' : ''}`} onClick={() => setCiteFormat('bibtex')}>BibTeX</button>
                    <button type="button" className={`lab-pill ${citeFormat === 'apa' ? 'is-active' : ''}`} onClick={() => setCiteFormat('apa')}>APA</button>
                    <button type="button" className={`lab-pill ${citeFormat === 'md' ? 'is-active' : ''}`} onClick={() => setCiteFormat('md')}>Markdown</button>
                  </div>
                </div>
                <pre className="cite-code-box">{citeText}</pre>
                <button type="button" className="btn-primary" onClick={() => copyText(citeText, citeFormat.toUpperCase())}>
                  复制 {citeFormat.toUpperCase()}
                </button>
              </div>
            </div>
          </section>
        </main>
      )}
    </div>
  );
}
