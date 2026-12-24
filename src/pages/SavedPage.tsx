import { Bookmark, CheckCircle2, Copy, NotebookPen, Trash2 } from 'lucide-react';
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
      () => onNotify(`已复制 ${papers.length} 篇论文的 BibTeX 到剪贴板`),
      () => onNotify('复制失败，请检查浏览器权限')
    );
  };

  return (
    <main className="page-container anim-enter">
      <div className="page-hero">
        <h1>我的收藏与笔记</h1>
        <p>管理个人待读清单、已读进度与随手笔记，支持一键批量导出 BibTeX 引用。</p>
      </div>

      <div className="saved-toolbar">
        <div className="status-tabs">
          <button type="button" className={tab === 'all' ? 'is-active' : ''} onClick={() => setTab('all')}>
            全部 ({savedIds.length})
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
            <Copy size={14} /> 批量复制 BibTeX
          </button>
        )}
      </div>

      {papers.length === 0 ? (
        <div className="empty-state">
          <Bookmark size={28} color="var(--faint)" />
          <div style={{ fontWeight: 700 }}>当前分类下还没有收藏论文</div>
          <button type="button" className="btn-primary" onClick={() => onNavigate({ page: 'home' })}>
            去搜索首页发现论文
          </button>
        </div>
      ) : (
        <div className="papers-list">
          {papers.map((paper) => {
            const isRead = readIds.includes(paper.id);
            const hasNote = Boolean(notes[paper.id]?.trim());
            return (
              <article key={paper.id} className="paper-card" onClick={() => onNavigate({ page: 'paper', id: paper.id })}>
                <div className="paper-card-top">
                  <div className="paper-card-meta-left">
                    <DomainBadge domain={paper.category} theme={theme} />
                    <span>{paper.venue}</span>
                    {hasNote && (
                      <span className="lab-badge">
                        <NotebookPen size={11} /> 含笔记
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
                  <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    引用 {paper.cites.toLocaleString()} · 约 {paper.readingMinutes} 分钟
                  </span>
                  <div className="paper-card-actions">
                    <button type="button" className={`card-action-btn ${isRead ? 'is-active' : ''}`} onClick={() => onToggleRead(paper.id)}>
                      <CheckCircle2 size={12} /> {isRead ? '已读完' : '标为已读'}
                    </button>
                    <button type="button" className="card-action-btn" onClick={() => onToggleSave(paper.id)}>
                      <Trash2 size={12} /> 移除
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
