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
          <button type="button" className="btn-primary" onClick={() => onNavigate({ page: 'topics' })}>返回专题策展</button>
        </main>
      );
    }
    const papers = topic.paperIds.map((id) => getPaperById(id)).filter(Boolean);
    const completed = papers.filter((p) => p && readIds.includes(p.id)).length;
    const pct = papers.length ? Math.round((completed / papers.length) * 100) : 0;

    return (
      <main className="page-container anim-enter">
        <button type="button" className="back-link" onClick={() => onNavigate({ page: 'topics' })}>
          ← 全部专题策展
        </button>

        <div className="page-hero" style={{ marginTop: 'var(--space-5)' }}>
          <h1>{topic.title}</h1>
          <p>{topic.subtitle}</p>
          <div className="roadmap-progress-wrap" style={{ marginTop: 'var(--space-5)', marginBottom: 0 }}>
            <div className="roadmap-bar">
              <div className="roadmap-bar-fill" style={{ width: `${pct}%` }} />
            </div>
            <span className="showcase-venue-pill">{completed} / {papers.length}（{pct}%）</span>
          </div>
        </div>

        <div className="papers-list">
          {papers.map((paper, idx) =>
            paper ? (
              <article key={paper.id} className="paper-card" onClick={() => onNavigate({ page: 'paper', id: paper.id })}>
                <div className="paper-card-top">
                  <div className="paper-card-meta-left">
                    <span>NO. 0{idx + 1}</span>
                    <span>/</span>
                    <DomainBadge domain={paper.category} theme={theme} />
                    <span>/</span>
                    <span>{paper.venue}</span>
                    {readIds.includes(paper.id) && <span className="oa-tag">已读</span>}
                  </div>
                </div>
                <div className="paper-card-body">
                  <div className="paper-card-main">
                    <h3 className="paper-card-title">{paper.title}</h3>
                    <p className="paper-card-brief">{paper.brief}</p>
                  </div>
                  <ImpactRing score={paper.impactScore} />
                </div>
                <div className="paper-card-foot" onClick={(e) => e.stopPropagation()}>
                  <span className="paper-card-stats">{paper.readingMinutes} min · {paper.level}</span>
                  <button
                    type="button"
                    className={`card-action-btn ${savedIds.includes(paper.id) ? 'is-active' : ''}`}
                    onClick={() => onToggleSave(paper.id)}
                  >
                    {savedIds.includes(paper.id) ? '已藏' : '收藏'}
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
        <h1>专题策展</h1>
        <p>跨越计算机、物理、生命科学与经济学的 {TOPICS.length} 条主题阅读脉络。</p>
      </div>

      <div className="topics-grid">
        {TOPICS.map((topic, idx) => {
          const totalMin = topic.paperIds.reduce((sum, id) => sum + (getPaperById(id)?.readingMinutes ?? 0), 0);
          return (
            <button
              key={topic.id}
              type="button"
              className="topic-card"
              onClick={() => onNavigate({ page: 'topic', id: topic.id })}
            >
              <div className="topic-card-accent" />
              <div className="showcase-venue-pill">SERIES 0{idx + 1}</div>
              <h3>{topic.title}</h3>
              <p>{topic.subtitle}</p>
              <div className="topic-card-foot">
                <span>{topic.paperIds.length} 篇 · 约 {totalMin} 分钟</span>
                <span>展卷 →</span>
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
}
