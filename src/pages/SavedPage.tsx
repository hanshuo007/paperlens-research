import { useState } from 'react';
import { DomainBadge, ImpactRing } from '../components/DomainBadge';
import { getPaperById } from '../data/catalog';
import type { RouteState } from '../types/paper';
import { getCachedOpenAlexPaper } from '../utils/search';
import { formatBibTeX } from '../utils/storage';

interface SavedPageProps {
  theme: 'light' | 'dark';
  savedIds: string[];
  readIds: string[];
  notes: Record<string, string>;
  onNavigate: (route: RouteState) => void;
  onToggleSave: (id: string) => void;
  onToggleRead: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function SavedPage({
  theme,
  savedIds,
  readIds,
  notes,
  onNavigate,
  onToggleSave,
  onToggleRead,
  onNotify,
}: SavedPageProps) {
  const [tab, setTab] = useState<'all' | 'unread' | 'read'>('all');

  const papers = savedIds
    .map((id) => getPaperById(id) || getCachedOpenAlexPaper(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .filter((p) => {
      if (tab === 'read') return readIds.includes(p.id);
      if (tab === 'unread') return !readIds.includes(p.id);
      return true;
    });

  const exportAllBib = () => {
    const content = papers.map((p) => formatBibTeX(p)).join('\n\n');
    navigator.clipboard?.writeText(content).then(
      () => onNotify(`已复制 ${papers.length} 篇 BibTeX`),
      () => onNotify('复制失败')
    );
  };

  return (
    <main className="page-container anim-enter">
      <div className="page-hero">
        <h1>个人书架</h1>
        <p>整理待读文献、已读进度与随手批注，支持批量导出 BibTeX。</p>
      </div>

      <div className="saved-toolbar">
        <div className="status-tabs">
          <button type="button" className={tab === 'all' ? 'is-active' : ''} onClick={() => setTab('all')}>
            全部 [{savedIds.length}]
          </button>
          <button type="button" className={tab === 'unread' ? 'is-active' : ''} onClick={() => setTab('unread')}>
            未读
          </button>
          <button type="button" className={tab === 'read' ? 'is-active' : ''} onClick={() => setTab('read')}>
            已读
          </button>
        </div>

        {papers.length > 0 && (
          <button type="button" className="btn-secondary" onClick={exportAllBib}>
            批量导出 BibTeX
          </button>
        )}
      </div>

      {papers.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-title">书架尚空</div>
          <button type="button" className="btn-primary" onClick={() => onNavigate({ page: 'home' })}>
            前往检索首页
          </button>
        </div>
      ) : (
        <div className="papers-list">
          {papers.map((paper, idx) => {
            const isRead = readIds.includes(paper.id);
            const hasNote = Boolean(notes[paper.id]?.trim());
            return (
              <article key={paper.id} className="paper-card" onClick={() => onNavigate({ page: 'paper', id: paper.id })}>
                <div className="paper-card-top">
                  <div className="paper-card-meta-left">
                    <span>NO. {String(idx + 1).padStart(2, '0')}</span>
                    <span>/</span>
                    <DomainBadge domain={paper.category} theme={theme} />
                    <span>/</span>
                    <span>{paper.venue}</span>
                    {hasNote && <span className="oa-tag">含批注</span>}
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
                  <span className="paper-card-stats">引用 {paper.cites.toLocaleString()} · {paper.readingMinutes} min</span>
                  <div className="paper-card-actions">
                    <button type="button" className={`card-action-btn ${isRead ? 'is-active' : ''}`} onClick={() => onToggleRead(paper.id)}>
                      {isRead ? '已读完' : '标为已读'}
                    </button>
                    <button type="button" className="card-action-btn" onClick={() => onToggleSave(paper.id)}>
                      移除
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
