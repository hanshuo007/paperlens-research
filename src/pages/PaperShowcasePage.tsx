import { Check, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DomainBadge } from '../components/DomainBadge';
import { InteractiveLabHost } from '../components/labs/InteractiveLabHost';
import { CitationObservatory } from '../components/showcase/CitationObservatory';
import { StarConstellation } from '../components/showcase/StarConstellation';
import { getPaperById } from '../data/catalog';
import type { FormulaToken, Paper, RouteState } from '../types/paper';
import { fetchOpenAlexWork, getCachedOpenAlexPaper } from '../utils/search';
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

const RAIL_SECTIONS = [
  { id: 'sec-star', num: 'I', label: '关联星图' },
  { id: 'sec-lens', num: 'II', label: '分层导读' },
  { id: 'sec-lab', num: 'III', label: '交互图版' },
  { id: 'sec-roadmap', num: 'IV', label: '路线与引用' },
  { id: 'sec-notes', num: 'V', label: '批注与引文' },
];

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
  const [paper, setPaper] = useState<Paper | null>(() => getPaperById(paperId) || getCachedOpenAlexPaper(paperId) || null);
  const [loading, setLoading] = useState(false);

  const [lens, setLens] = useState<'intuition' | 'arch' | 'deep'>('intuition');
  const [activeArchIdx, setActiveArchIdx] = useState(0);
  const [activeSymbol, setActiveSymbol] = useState<FormulaToken | null>(null);
  const [activeSection, setActiveSection] = useState('sec-star');
  const [citeFormat, setCiteFormat] = useState<'bibtex' | 'apa' | 'md'>('bibtex');
  const [showAllAuthors, setShowAllAuthors] = useState(false);

  useEffect(() => {
    const local = getPaperById(paperId) || getCachedOpenAlexPaper(paperId);
    if (local) {
      setPaper(local);
      setLoading(false);
    } else {
      setLoading(true);
      fetchOpenAlexWork(paperId).then((fetched) => {
        setPaper(fetched);
        setLoading(false);
      });
    }
    setLens('intuition');
    setActiveArchIdx(0);
    setActiveSymbol(null);
    setShowAllAuthors(false);
  }, [paperId]);

  useEffect(() => {
    if (!paper) return;
    const firstSym = paper.formula.tokens.find((t) => Boolean(t.symbol));
    if (firstSym) setActiveSymbol(firstSym);
  }, [paper]);

  useEffect(() => {
    if (!paper) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        }
      },
      { rootMargin: '-25% 0px -60% 0px' }
    );
    RAIL_SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [paper]);

  if (loading) {
    return (
      <div className="empty-state">
        <Loader2 size={22} color="var(--brand)" className="spin" />
        <div className="empty-state-title">正在调取文献档案与关联星图…</div>
      </div>
    );
  }

  if (!paper) {
    return (
      <div className="empty-state">
        <div className="empty-state-title">未找到文献档案（{paperId}）</div>
        <button type="button" className="btn-primary" onClick={() => onNavigate({ page: 'home' })}>
          返回检索首页
        </button>
      </div>
    );
  }

  const isSaved = savedIds.includes(paper.id);
  const isRead = readIds.includes(paper.id);
  const isCompared = compareIds.includes(paper.id);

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

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="showcase-page anim-fade">
      {/* Monumental Archival Title Sheet */}
      <section className="showcase-hero">
        <div className="showcase-hero-inner">
          <div className="showcase-breadcrumb">
            <button type="button" className="back-link" onClick={() => onNavigate({ page: 'explore', query: '', mode: 'openalex' })}>
              ← 返回典藏目录
            </button>
            <button type="button" className="back-link" onClick={() => onNavigate({ page: 'home' })}>
              新检索 /
            </button>
          </div>

          <div className="showcase-hero-badges">
            <DomainBadge domain={paper.category} theme={theme} />
            <span>/</span>
            <span className="showcase-venue-pill">{paper.venue}</span>
            <span>/</span>
            <span className="showcase-venue-pill">{paper.date}</span>
            {paper.isOpenAccess && <span className="oa-tag">OA 免费全文</span>}
            {paper.doi && <span className="showcase-venue-pill">DOI {paper.doi}</span>}
          </div>

          <h1 className="showcase-title">{paper.title}</h1>
          <p className="showcase-brief">{paper.brief}</p>

          <div className="showcase-authors">
            <span>
              {(showAllAuthors ? paper.authors : paper.authors.slice(0, 6)).join(', ')}
              {paper.authors.length > 6 && (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setShowAllAuthors((v) => !v)}
                >
                  {showAllAuthors ? '收起' : `展开全部 ${paper.authors.length} 位`}
                </button>
              )}
            </span>
            {paper.absUrl && (
              <a href={paper.absUrl} target="_blank" rel="noreferrer" className="showcase-arxiv-link">
                原文索引页 ↗
              </a>
            )}
          </div>

          <div className="telemetry-grid">
            <div className="telemetry-card">
              <span className="telemetry-label">Impact Score</span>
              <span className="telemetry-val is-brand">{paper.impactScore.toFixed(1)}</span>
              <span className="telemetry-sub">综合影响力 / 10</span>
            </div>
            <div className="telemetry-card">
              <span className="telemetry-label">Citations</span>
              <span className="telemetry-val">{paper.cites.toLocaleString()}</span>
              <span className="telemetry-sub">2026 新增 {paper.cites2026.toLocaleString()}</span>
            </div>
            <div className="telemetry-card">
              <span className="telemetry-label">Difficulty</span>
              <span className="telemetry-val">{paper.level}</span>
              <span className="telemetry-sub">{paper.readingRoadmap.length} 步路线图</span>
            </div>
            <div className="telemetry-card">
              <span className="telemetry-label">Reading Time</span>
              <span className="telemetry-val">{paper.readingMinutes}m</span>
              <span className="telemetry-sub">约 {paper.pages} 页篇幅</span>
            </div>
          </div>
        </div>
      </section>

      <div className="showcase-shell">
        {/* Roman Numeral Marginalia Index */}
        <aside className="showcase-rail" aria-label="章节索引">
          <div className="rail-title">CONTENTS</div>
          {RAIL_SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`rail-item ${activeSection === s.id ? 'is-active' : ''}`}
              onClick={() => scrollTo(s.id)}
            >
              <span className="rail-num">{s.num}.</span>
              <span>{s.label}</span>
            </button>
          ))}

          <div className="rail-tags">
            {paper.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className="rail-tag"
                onClick={() => onNavigate({ page: 'explore', query: tag, mode: 'openalex', tag })}
              >
                {tag}
              </button>
            ))}
          </div>
        </aside>

        <div className="showcase-sections">
          {/* I. Interactive Radial Star Graph — Centerpiece */}
          <section id="sec-star" className="sc-section">
            <div className="sc-section-head">
              <div>
                <div className="sc-section-kicker">I · CITATION & CONCEPT ASTROLABE</div>
                <h2 className="sc-section-title">论文关联星状图谱</h2>
              </div>
              <span className="showcase-venue-pill">悬停 · 拖拽 · 双击星体跳转</span>
            </div>
            <StarConstellation
              paper={paper}
              compareIds={compareIds}
              onOpenPaper={(id) => onNavigate({ page: 'paper', id })}
              onToggleCompare={onToggleCompare}
            />
          </section>

          {/* II. Layered Reading Lens */}
          <section id="sec-lens" className="sc-section">
            <div className="sc-section-head">
              <div>
                <div className="sc-section-kicker">II · LAYERED MONOGRAPH</div>
                <h2 className="sc-section-title">分层导读</h2>
              </div>

              <div className="lens-switcher" role="tablist" aria-label="认知深度切换">
                <button
                  type="button"
                  role="tab"
                  aria-selected={lens === 'intuition'}
                  className={`lens-btn ${lens === 'intuition' ? 'is-active' : ''}`}
                  onClick={() => setLens('intuition')}
                >
                  I. 三十秒直觉
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={lens === 'arch'}
                  className={`lens-btn ${lens === 'arch' ? 'is-active' : ''}`}
                  onClick={() => setLens('arch')}
                >
                  II. 核心架构
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={lens === 'deep'}
                  className={`lens-btn ${lens === 'deep' ? 'is-active' : ''}`}
                  onClick={() => setLens('deep')}
                >
                  III. 学术深潜
                </button>
              </div>
            </div>

            <div className="sc-card">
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
                        <div className="takeaway-num">Note 0{idx + 1}</div>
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
                      <div key={st.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flex: 1 }}>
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
                      <span className="formula-hint">点击符号展开注疏</span>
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
            </div>
          </section>

          {/* III. Copperplate Interactive Principle Lab */}
          <section id="sec-lab" className="sc-section">
            <div className="sc-section-head">
              <div>
                <div className="sc-section-kicker">III · SCIENTIFIC PLATE</div>
                <h2 className="sc-section-title">交互原理图版</h2>
              </div>
              <span className="showcase-venue-pill">实时参数操控</span>
            </div>
            <InteractiveLabHost paper={paper} />
          </section>

          {/* IV. Roadmap & Citations */}
          <section id="sec-roadmap" className="sc-section">
            <div className="sc-section-head">
              <div>
                <div className="sc-section-kicker">IV · READING PLAN & CITATIONS</div>
                <h2 className="sc-section-title">路线与引用走势</h2>
              </div>
              <span className="showcase-venue-pill">进度 {roadmapPct}%</span>
            </div>

            <div className="observatory-grid">
              <div className="sc-card">
                <div className="roadmap-progress-wrap">
                  <div className="roadmap-bar">
                    <div className="roadmap-bar-fill" style={{ width: `${roadmapPct}%` }} />
                  </div>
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

          {/* V. Marginalia Notes & Citations */}
          <section id="sec-notes" className="sc-section">
            <div className="sc-section-head">
              <div>
                <div className="sc-section-kicker">V · MARGINALIA & EXPORT</div>
                <h2 className="sc-section-title">批注与引文导出</h2>
              </div>
            </div>

            <div className="workbench-grid">
              <div className="sc-card">
                <div className="cite-chart-header">
                  <span className="formula-title">阅读批注</span>
                  <span className="showcase-venue-pill">自动保存至本地</span>
                </div>
                <textarea
                  className="note-textarea"
                  value={noteText}
                  onChange={(e) => onSaveNote(paper.id, e.target.value)}
                  placeholder="写下你的批注、实验思路或问题…"
                />
              </div>

              <div className="sc-card">
                <div className="cite-chart-header">
                  <span className="formula-title">导出引文</span>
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
        </div>
      </div>

      {/* Inverted Carbon Ink Floating Dock */}
      <div className="floating-dock" role="toolbar" aria-label="快捷操作">
        <button type="button" className={`dock-btn ${isRead ? 'is-active' : ''}`} onClick={() => onToggleRead(paper.id)}>
          {isRead ? '已读完' : '标记已读'}
        </button>
        <button type="button" className={`dock-btn ${isSaved ? 'is-active' : ''}`} onClick={() => onToggleSave(paper.id)}>
          {isSaved ? '已藏' : '收藏'}
        </button>
        <button type="button" className={`dock-btn ${isCompared ? 'is-active' : ''}`} onClick={() => onToggleCompare(paper.id)}>
          {isCompared ? '已选对比' : '对比'}
        </button>
        <div className="dock-divider" />
        <button type="button" className="dock-btn" onClick={() => copyText(formatBibTeX(paper), 'BibTeX')}>
          复制引用
        </button>
        {paper.code && (
          <a href={paper.code} target="_blank" rel="noreferrer" className="dock-btn">
            代码 ↗
          </a>
        )}
        {paper.pdfUrl && (
          <a href={paper.pdfUrl} target="_blank" rel="noreferrer" className="dock-btn is-primary">
            原文 PDF
          </a>
        )}
      </div>
    </div>
  );
}
