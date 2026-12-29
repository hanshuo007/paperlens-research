import { ArrowLeft, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DigestReading } from '../components/showcase/DigestReading';
import { ReadingGuide } from '../components/showcase/ReadingGuide';
import { lastPosition, type ReadingLens } from '../hooks/readingPosition';
import { SavePaper } from '../components/SavePaper';
import { getSavedPaper } from '../hooks/useLibrary';
import { DomainBadge } from '../components/DomainBadge';
import { InteractiveLabHost } from '../components/labs/InteractiveLabHost';
import { CitationObservatory } from '../components/showcase/CitationObservatory';
import { GraphWorkspace } from '../components/showcase/GraphWorkspace';
import { getPaperById } from '../data/catalog';
import type { FormulaToken, Paper, RouteState } from '../types/paper';
import { fetchOpenAlexWork, getCachedOpenAlexPaper } from '../utils/search';

interface PaperShowcasePageProps {
  paperId: string;
  read?: boolean;
  theme: 'light' | 'dark';
  onNavigate: (route: RouteState, graphVisit?: string) => void;
  onNotify: (msg: string) => void;
}

export default function PaperShowcasePage({
  paperId,
  read,
  theme,
  onNavigate,
  onNotify,
}: PaperShowcasePageProps) {
  const [paper, setPaper] = useState<Paper | null | undefined>(
    () => getPaperById(paperId) || getCachedOpenAlexPaper(paperId) || getSavedPaper(paperId)
  );
  const [resume] = useState(() => {
    if (!read) return;
    const last = lastPosition();
    return last?.id === paperId ? last : undefined;
  });
  const [lens, setLens] = useState<ReadingLens>(resume?.lens ?? 'intuition');
  const [large, setLarge] = useState(resume?.large ?? false);
  const [activeArchIdx, setActiveArchIdx] = useState(0);
  const [symbol, setActiveSymbol] = useState<FormulaToken | null>(null);

  useEffect(() => {
    if (paper !== undefined) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      fetchOpenAlexWork(paperId)
        .then((work) => {
          if (!cancelled) setPaper(work || null);
        })
        .catch(() => {
          if (!cancelled) setPaper(null);
        });
    }, 40);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [paperId, paper]);

  useEffect(() => {
    document.title = paper ? (paper.digest?.titleZh || paper.title) + ' · PaperLens' : 'PaperLens';
    return () => {
      document.title = 'PaperLens · 论文检索与关系星图';
    };
  }, [paper]);

  if (paper === undefined)
    return (
      <div className="empty-state">
        <Loader2 size={22} className="spin" />
        正在打开文献…
      </div>
    );
  if (!paper)
    return (
      <div className="empty-state">
        未找到文献档案
        <a className="btn-secondary" href="#/explore">
          查看文献目录
        </a>
      </div>
    );
  if (!read) return <GraphWorkspace paper={paper} onNavigate={onNavigate} onNotify={onNotify} />;

  const activeSymbol = symbol || paper.formula.tokens.find((t) => t.symbol);
  return (
    <main
      className={
        'dr-container anim-fade' +
        (paper.source === 'curated' ? ' with-guide' : '') +
        (large ? ' is-large' : '')
      }
    >
      {paper.source === 'curated' && (
        <ReadingGuide
          id={paper.id}
          digest={Boolean(paper.digest)}
          lens={lens}
          resume={resume}
          large={large}
          onSize={() => setLarge((v) => !v)}
        />
      )}
      <div className="dr-top-nav">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            if (window.history.state?.fromGraph) window.history.back();
            else onNavigate({ page: 'paper', id: paper.id });
          }}
        >
          <ArrowLeft size={14} />
          <span>{window.history.state?.fromGraph ? '返回关系星图' : '打开关系星图'}</span>
        </button>
        <div className="dr-top-actions">
          <SavePaper paper={paper} compact />
          {paper.pdfUrl && (
            <a href={paper.pdfUrl} target="_blank" rel="noreferrer" className="btn-primary">
              阅读全文 ↗
            </a>
          )}
          {!paper.pdfUrl && paper.absUrl && (
            <a className="btn-primary" href={paper.absUrl} target="_blank" rel="noreferrer">
              原文 ↗
            </a>
          )}
        </div>
      </div>

      {paper.digest && <DigestReading paper={paper} />}
      {!paper.digest && (
        <header id="reading-0" className="dr-header">
          <div className="dr-badges">
            {paper.source === 'curated' && <DomainBadge domain={paper.category} theme={theme} />}
            <span className="dr-meta-text">{paper.venue}</span>
            <span className="dr-meta-text">{paper.date}</span>
            <span className="dr-meta-text">引用 {paper.cites.toLocaleString()}</span>
            {paper.isOpenAccess && <span className="oa-tag">OA 免费全文</span>}
          </div>
          <h1 className="dr-title">{paper.title}</h1>
          {paper.source === 'curated' && <p className="dr-brief">{paper.brief}</p>}
          <div className="dr-authors">{paper.authors.join(', ')}</div>
        </header>
      )}

      {paper.digest ? null : paper.source !== 'curated' ? (
        <section className="dr-section">
          <div className="dr-section-head">
            <h2>摘要</h2>
          </div>
          <p className="dr-brief">{paper.intuition}</p>
          {paper.doi && (
            <a
              className="btn-secondary"
              href={`https://doi.org/${paper.doi}`}
              target="_blank"
              rel="noreferrer"
            >
              DOI {paper.doi} ↗
            </a>
          )}
        </section>
      ) : (
        <>
          <section id="reading-1" className="dr-section">
            <div className="dr-section-head">
              <h2>分层导读</h2>
              <div className="lens-switcher" role="group" aria-label="选择阅读角度">
                <button
                  type="button"
                  className={lens === 'intuition' ? 'is-active' : ''}
                  aria-pressed={lens === 'intuition'}
                  onClick={() => setLens('intuition')}
                >
                  研究思路
                </button>
                <button
                  type="button"
                  className={lens === 'arch' ? 'is-active' : ''}
                  aria-pressed={lens === 'arch'}
                  onClick={() => setLens('arch')}
                >
                  核心架构
                </button>
                <button
                  type="button"
                  className={lens === 'deep' ? 'is-active' : ''}
                  aria-pressed={lens === 'deep'}
                  onClick={() => setLens('deep')}
                >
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
                      {idx < paper.architecture.length - 1 && (
                        <span className="arch-arrow" aria-hidden="true">
                          →
                        </span>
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
                        <span key={i} className="formula-plain">
                          {tok.text}
                        </span>
                      )
                    )}
                  </div>
                  {activeSymbol && (
                    <div className="symbol-inspector">
                      <div className="symbol-inspector-glyph">{activeSymbol.symbol}</div>
                      <div className="symbol-inspector-body">
                        <h5>
                          {activeSymbol.name}
                          {activeSymbol.shape ? ` · ${activeSymbol.shape}` : ''}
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
                    <h5>核心优势</h5>
                    <ul>
                      {paper.critique.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="critique-col">
                    <h5>已知局限</h5>
                    <ul>
                      {paper.critique.limitations.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="critique-col">
                    <h5>后续演进</h5>
                    <ul>
                      {paper.critique.evolution.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Interactive Principle Lab */}
          <section id="reading-2" className="dr-section">
            <div className="dr-section-head">
              <h2>交互实验</h2>
              <span className="dr-meta-text">实时操控参数</span>
            </div>
            <InteractiveLabHost paper={paper} />
          </section>

          {/* Full-width Citation Trend */}
          <section id="reading-3" className="dr-section">
            <div className="dr-section-head">
              <h2>引用趋势</h2>
            </div>
            <CitationObservatory paper={paper} />
          </section>
        </>
      )}
    </main>
  );
}
