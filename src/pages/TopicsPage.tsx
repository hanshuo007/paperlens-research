import { ArrowLeft, ArrowRight, Bookmark, CheckCircle2, Clock } from 'lucide-react';
import { DomainBadge, ImpactRing } from '../components/DomainBadge';
import { getPaperById } from '../data/catalog';
import { TOPICS } from '../data/topics';
import type { RouteState } from '../types/paper';

interface TopicsPageProps {
  topicId?: string;
  theme: 'light' | 'dark';
  readIds: string[];
  savedIds: string[];
  onNavigate: (route: RouteState) => void;
  onToggleSave: (id: string) => void;
}

export function TopicsPage({ topicId, theme, readIds, savedIds, onNavigate, onToggleSave }: TopicsPageProps) {
  if (topicId) {
    const topic = TOPICS.find((t) => t.id === topicId);
    if (!topic) {
      return (
        <main className="page-container">
          <p>未找到该专题。</p>
          <button type="button" className="btn-primary" onClick={() => onNavigate({ page: 'topics' })}>返回专题列表</button>
        </main>
      );
    }
    const papers = topic.paperIds.map((id) => getPaperById(id)).filter(Boolean);
    const completed = papers.filter((p) => p && readIds.includes(p.id)).length;
    const pct = papers.length ? Math.round((completed / papers.length) * 100) : 0;

    return (
      <main className="page-container anim-enter">
        <button type="button" className="back-link" style={{ marginBottom: 18 }} onClick={() => onNavigate({ page: 'topics' })}>
          <ArrowLeft size={14} /> 全部精选专题
        </button>

        <div className="sc-card" style={{ marginBottom: 24 }}>
          <div className="topic-card-accent" style={{ background: topic.accent, marginBottom: 12 }} />
          <h1 style={{ margin: '0 0 8px', fontSize: '1.8rem', fontWeight: 800 }}>{topic.title}</h1>
          <p style={{ margin: '0 0 16px', color: 'var(--muted)' }}>{topic.subtitle}</p>
          <div className="roadmap-progress-wrap" style={{ marginBottom: 0 }}>
            <div className="roadmap-bar">
              <div className="roadmap-bar-fill" style={{ width: `${pct}%`, background: topic.accent }} />
            </div>
            <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--brand)' }}>
              已读 {completed} / {papers.length}（{pct}%）
            </span>
          </div>
        </div>

        <div className="papers-list">
          {papers.map((paper, idx) =>
            paper ? (
              <article key={paper.id} className="paper-card" onClick={() => onNavigate({ page: 'paper', id: paper.id })}>
                <div className="paper-card-top">
                  <div className="paper-card-meta-left">
                    <span className="lab-badge" style={{ background: 'var(--bg)' }}>建议顺序 0{idx + 1}</span>
                    <DomainBadge domain={paper.category} theme={theme} />
                    <span>{paper.venue}</span>
                    {readIds.includes(paper.id) && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--brand)', fontWeight: 600 }}>
                        <CheckCircle2 size={13} /> 已读
                      </span>
                    )}
                  </div>
                </div>
                <div className="paper-card-body">
                  <div className="paper-card-main">
                    <h3 className="paper-card-title">{paper.title}</h3>
                    <p className="paper-card-brief" style={{ marginTop: 6 }}>{paper.brief}</p>
                  </div>
                  <ImpactRing score={paper.impactScore} />
                </div>
                <div className="paper-card-foot" onClick={(e) => e.stopPropagation()}>
                  <span className="paper-card-stat"><Clock size={12} /> 约 {paper.readingMinutes} 分钟 · {paper.level}</span>
                  <button
                    type="button"
                    className={`card-action-btn ${savedIds.includes(paper.id) ? 'is-active' : ''}`}
                    onClick={() => onToggleSave(paper.id)}
                  >
                    <Bookmark size={12} fill={savedIds.includes(paper.id) ? 'currentColor' : 'none'} /> {savedIds.includes(paper.id) ? '已收藏' : '收藏'}
                  </button>
                </div>
              </article>
            ) : null
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="page-container anim-enter">
      <div className="page-hero">
        <h1>精选研读专题</h1>
        <p>按技术演进脉络编排的 6 条学习路线，每篇论文均配备交互式原理实验室与知识星图，帮你系统建立 AI 核心知识版图。</p>
      </div>

      <div className="topics-grid">
        {TOPICS.map((topic) => {
          const totalMin = topic.paperIds.reduce((sum, id) => sum + (getPaperById(id)?.readingMinutes ?? 0), 0);
          return (
            <button
              key={topic.id}
              type="button"
              className="topic-card"
              onClick={() => onNavigate({ page: 'topic', id: topic.id })}
            >
              <div className="topic-card-accent" style={{ background: topic.accent }} />
              <h3>{topic.title}</h3>
              <p>{topic.subtitle}</p>
              <div className="topic-card-foot">
                <span>{topic.paperIds.length} 篇精选 · 约 {totalMin} 分钟</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  开启路线 <ArrowRight size={14} />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
}
