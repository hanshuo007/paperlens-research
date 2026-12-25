import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DomainBadge } from '../components/DomainBadge';
import { InteractiveLabHost } from '../components/labs/InteractiveLabHost';
import { CitationObservatory } from '../components/showcase/CitationObservatory';
import { KnowledgeConstellation } from '../components/showcase/KnowledgeConstellation';
import { getPaperById } from '../data/catalog';
import type { FormulaToken, Paper, RouteState } from '../types/paper';
import { fetchOpenAlexWork, fetchRelatedOpenAlexWorks, getCachedOpenAlexPaper } from '../utils/search';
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
  { id: 'sec-lens', num: '01', label: '认知焦距' },
  { id: 'sec-lab', num: '02', label: '交互原理' },
  { id: 'sec-roadmap', num: '03', label: '阅读路线图' },
  { id: 'sec-graph', num: '04', label: '星图与引用' },
  { id: 'sec-notes', num: '05', label: '笔记与导出' },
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
  const [, setRelatedVersion] = useState(0);

  const [lens, setLens] = useState<'intuition' | 'arch' | 'deep'>('intuition');
  const [activeArchIdx, setActiveArchIdx] = useState(0);
  const [activeSymbol, setActiveSymbol] = useState<FormulaToken | null>(null);
  const [activeSection, setActiveSection] = useState('sec-lens');
  const [citeFormat, setCiteFormat] = useState<'bibtex' | 'apa' | 'md'>('bibtex');
  const [showAllAuthors, setShowAllAuthors] = useState(false);

  useEffect(() => {
    const local = getPaperById(paperId) || getCachedOpenAlexPaper(paperId);
    if (local) {
      setPaper(local);
      setLoading(false);
      if (local.relatedWorkIds?.length) {
        fetchRelatedOpenAlexWorks(local.relatedWorkIds).then(() => setRelatedVersion((v) => v + 1));
      }
    } else {
      setLoading(true);
      fetchOpenAlexWork(paperId).then((fetched) => {
        setPaper(fetched);
        setLoading(false);
        if (fetched?.relatedWorkIds?.length) {
          fetchRelatedOpenAlexWorks(fetched.relatedWorkIds).then(() => setRelatedVersion((v) => v + 1));
        }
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
      <div className="empty-state" style={{ margin: '80px auto', maxWidth: 620 }}>
        <Loader2 size={24} color="var(--brand)" className="spin" />
        <div style={{ fontWeight: 600 }}>正在加载论文导读…</div>
      </div>
    );
  }

  if (!paper) {
    return (
      <div className="empty-state" style={{ margin: '80px auto', maxWidth: 620 }}>
        <AlertCircle size={24} color="var(--accent-rose)" />
        <div style={{ fontWeight: 700 }}>未找到该论文（ID: {paperId}）</div>
        <button type="button" className="btn-primary" onClick={() => onNavigate({ page: 'home' })}>
          返回搜索首页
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
      () => onNotify('复制失败，请手动选中复制')
    );
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="showcase-page anim-fade">
      {/* Clean Editorial Header */}
      <section className="showcase-hero">
        <div className="showcase-hero-inner">
          <div className="showcase-breadcrumb">
            <button
              type="button"
              className="back-link"
              onClick={() => onNavigate({ page: 'explore', query: '', mode: 'local' })}
            >
              ← 返回论文库
            </button>
            <button
              type="button"
              className="back-link"
              onClick={() => onNavigate({ page: 'home' })}
            >
              新搜索
            </button>
          </div>

          <div className="showcase-hero-badges">
            <DomainBadge domain={paper.category} theme={theme} />
            <span className="showcase-venue-pill">{paper.venue}</span>
            <span className="showcase-venue-pill">{paper.date}</span>
            {paper.isOpenAccess && <span className="oa-tag">免费全文</span>}
            {paper.doi && <span className="showcase-venue-pill">DOI: {paper.doi}</span>}
          </div>

          <h1 className="showcase-title">{paper.title}</h1>
          <p className="showcase-brief">{paper.brief}</p>

          <div className="showcase-authors">
            <span>
              {(showAllAuthors ? paper.authors : paper.authors.slice(0, 6)).join(', ')}
              {paper.authors.length > 6 && (
                <button
                  type="button"
                  style={{ border: 'none', background: 'transparent', color: 'var(--brand)', fontWeight: 600, marginLeft: 6 }}
                  onClick={() => setShowAllAuthors((v) => !v)}
                >
                  {showAllAuthors ? '收起' : `展开全部 ${paper.authors.length} 位作者`}
                </button>
              )}
            </span>
            {paper.absUrl && (
              <a href={paper.absUrl} target="_blank" rel="noreferrer" className="showcase-arxiv-link">
                {paper.id.startsWith('W') ? `OpenAlex ${paper.id}` : `arXiv:${paper.id}`} ↗
              </a>
            )}
          </div>

          <div className="telemetry-grid">
            <div className="telemetry-card">
              <span className="telemetry-label">综合影响力</span>
              <span className="telemetry-val is-brand">{paper.impactScore.toFixed(1)}</span>
              <span className="telemetry-sub">对数加权 / 满分 10</span>
            </div>
            <div className="telemetry-card">
              <span className="telemetry-label">累计引用</span>
              <span className="telemetry-val">{paper.cites.toLocaleString()}</span>
              <span className="telemetry-sub">2026 新增 {paper.cites2026.toLocaleString()}</span>
            </div>
            <div className="telemetry-card">
              <span className="telemetry-label">阅读难度</span>
              <span className="telemetry-val">{paper.level}</span>
              <span className="telemetry-sub">{paper.readingRoadmap.length} 步路线图</span>
            </div>
            <div className="telemetry-card">
              <span className="telemetry-label">预计耗时</span>
              <span className="telemetry-val">{paper.readingMinutes} min</span>
              <span className="telemetry-sub">共 {paper.pages} 页</span>
            </div>
          </div>
        </div>
      </section>

      <div className="showcase-shell">
        <aside className="showcase-rail" aria-label="精读章节导航">
          <div className="rail-title">目录</div>
          {RAIL_SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`rail-item ${activeSection === s.id ? 'is-active' : ''}`}
              onClick={() => scrollTo(s.id)}
            >
              <span className="rail-num">{s.num}</span>
              <span>{s.label}</span>
            </button>
          ))}

          <div className="rail-tags">
            {paper.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className="rail-tag"
                onClick={() => onNavigate({ page: 'explore', query: tag, mode: 'local', tag })}
              >
                {tag}
              </button>
            ))}
          </div>
        </aside>

        <div className="showcase-sections">
          {/* 01 Multi-Depth Cognitive Lens */}
          <section id="sec-lens" className="sc-section">
            <div className="sc-section-head">
              <div>
                <div className="sc-section-kicker">01 · COGNITIVE LENS</div>
                <h2 className="sc-section-title">分层精读</h2>
              </div>

              <div className="lens-switcher" role="tablist" aria-label="认知深度切换">
                <button
                  type="button"
                  role="tab"
                  aria-selected={lens === 'intuition'}
                  className={`lens-btn ${lens === 'intuition' ? 'is-active' : ''}`}
                  onClick={() => setLens('intuition')}
                >
                  30秒直觉
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={lens === 'arch'}
                  className={`lens-btn ${lens === 'arch' ? 'is-active' : ''}`}
                  onClick={() => setLens('arch')}
                >
                  核心架构
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={lens === 'deep'}
                  className={`lens-btn ${lens === 'deep' ? 'is-active' : ''}`}
                  onClick={() => setLens('deep')}
                >
                  学术深潜
                </button>
              </div>
            </div>

            <div className="sc-card">
              {lens === 'intuition' && (
                <div className="lens-panel">
                  <p className="intuition-lead">{paper.intuition}</p>

                  <div className="paradigm-grid">
                    <div className="paradigm-box">
                      <div className="paradigm-label">{paper.paradigmShift.beforeLabel || '旧范式痛点'}</div>
                      <p>{paper.paradigmShift.before}</p>
                    </div>
                    <div className="paradigm-box is-after">
                      <div className="paradigm-label">{paper.paradigmShift.afterLabel || '本文破局之道'}</div>
                      <p>{paper.paradigmShift.after}</p>
                    </div>
                  </div>

                  <div className="takeaways-list">
                    {paper.keyTakeaways.map((t, idx) => (
                      <div key={idx} className="takeaway-item">
                        <div className="takeaway-num">0{idx + 1}</div>
                        <div>{t}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {lens === 'arch' && (
                <div className="lens-panel">
                  <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: 12 }}>
                    点击节点查看机制说明与维度变化：
                  </div>

                  <div className="arch-pipeline">
                    {paper.architecture.map((st, idx) => (
                      <div key={st.id} style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                        <button
                          type="button"
                          className={`arch-node ${activeArchIdx === idx ? 'is-active' : ''}`}
                          onClick={() => setActiveArchIdx(idx)}
                        >
                          <span className="arch-step-id">{st.step}</span>
                          <span className="arch-step-title">{st.title}</span>
                          <span className="arch-step-sub">{st.subtitle}</span>
                        </button>
                        {idx < paper.architecture.length - 1 && (
                          <span className="arch-arrow" aria-hidden="true">→</span>
                        )}
                      </div>
                    ))}
                  </div>

                  {paper.architecture[activeArchIdx] && (
                    <div className="arch-inspector">
                      <h4>
                        {paper.architecture[activeArchIdx].step}. {paper.architecture[activeArchIdx].title}
                      </h4>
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
                      <span className="formula-hint">点击符号查看定义</span>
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
                          <h5>
                            {activeSymbol.name}
                            {activeSymbol.shape && (
                              <span style={{ marginLeft: 8, fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--brand)' }}>
                                {activeSymbol.shape}
                              </span>
                            )}
                          </h5>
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
                      <h5 style={{ color: 'var(--brand)' }}>核心优势</h5>
                      <ul>{paper.critique.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
                    </div>
                    <div className="critique-col">
                      <h5 style={{ color: 'var(--accent-rose)' }}>已知局限</h5>
                      <ul>{paper.critique.limitations.map((s, i) => <li key={i}>{s}</li>)}</ul>
                    </div>
                    <div className="critique-col">
                      <h5 style={{ color: 'var(--accent-violet)' }}>后续演进</h5>
                      <ul>{paper.critique.evolution.map((s, i) => <li key={i}>{s}</li>)}</ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 02 Interactive Principle Lab */}
          <section id="sec-lab" className="sc-section">
            <div className="sc-section-head">
              <div>
                <div className="sc-section-kicker">02 · INTERACTIVE LAB</div>
                <h2 className="sc-section-title">交互原理演示</h2>
              </div>
              <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                调整参数直接观察机制变化
              </span>
            </div>
            <InteractiveLabHost paper={paper} />
          </section>

          {/* 03 Reading Roadmap */}
          <section id="sec-roadmap" className="sc-section">
            <div className="sc-section-head">
              <div>
                <div className="sc-section-kicker">03 · READING ROADMAP</div>
                <h2 className="sc-section-title">分章节路线图</h2>
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.84rem', color: 'var(--brand)', fontWeight: 700 }}>
                已完成 {roadmapPct}%
              </span>
            </div>

            <div className="sc-card">
              <div className="roadmap-progress-wrap">
                <div className="roadmap-bar">
                  <div className="roadmap-bar-fill" style={{ width: `${roadmapPct}%` }} />
                </div>
                <span style={{ fontSize: '0.78rem', color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                  点击打卡记录进度
                </span>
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
                      <span className="roadmap-check">{done && <Check size={13} strokeWidth={3} />}</span>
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
          </section>

          {/* 04 Constellation & Citation Observatory */}
          <section id="sec-graph" className="sc-section">
            <div className="sc-section-head">
              <div>
                <div className="sc-section-kicker">04 · GRAPH & CITATIONS</div>
                <h2 className="sc-section-title">脉络与引用</h2>
              </div>
            </div>

            <div className="observatory-grid">
              <KnowledgeConstellation paper={paper} onOpenPaper={(id) => onNavigate({ page: 'paper', id })} />
              <CitationObservatory paper={paper} />
            </div>
          </section>

          {/* 05 Personal Notes & Citation Workbench */}
          <section id="sec-notes" className="sc-section">
            <div className="sc-section-head">
              <div>
                <div className="sc-section-kicker">05 · NOTES & EXPORT</div>
                <h2 className="sc-section-title">笔记与引用</h2>
              </div>
            </div>

            <div className="workbench-grid">
              <div className="sc-card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700 }}>阅读笔记</h4>
                  <span style={{ fontSize: '0.72rem', color: 'var(--faint)' }}>自动保存在本地</span>
                </div>
                <textarea
                  className="note-textarea"
                  value={noteText}
                  onChange={(e) => onSaveNote(paper.id, e.target.value)}
                  placeholder="记下你的思考、复现要点或研究关联..."
                />
              </div>

              <div className="sc-card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700 }}>导出引用</h4>
                  <div className="lab-pill-group">
                    <button type="button" className={`lab-pill ${citeFormat === 'bibtex' ? 'is-active' : ''}`} onClick={() => setCiteFormat('bibtex')}>BibTeX</button>
                    <button type="button" className={`lab-pill ${citeFormat === 'apa' ? 'is-active' : ''}`} onClick={() => setCiteFormat('apa')}>APA</button>
                    <button type="button" className={`lab-pill ${citeFormat === 'md' ? 'is-active' : ''}`} onClick={() => setCiteFormat('md')}>Markdown</button>
                  </div>
                </div>
                <pre className="cite-code-box">{citeText}</pre>
                <button type="button" className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.82rem' }} onClick={() => copyText(citeText, citeFormat.toUpperCase())}>
                  复制 {citeFormat.toUpperCase()}
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Minimal Floating Action Dock */}
      <div className="floating-dock" role="toolbar" aria-label="论文快捷操作">
        <button type="button" className={`dock-btn ${isRead ? 'is-active' : ''}`} onClick={() => onToggleRead(paper.id)}>
          {isRead ? '已读完' : '标记已读'}
        </button>
        <button type="button" className={`dock-btn ${isSaved ? 'is-active' : ''}`} onClick={() => onToggleSave(paper.id)}>
          {isSaved ? '已收藏' : '收藏'}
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
