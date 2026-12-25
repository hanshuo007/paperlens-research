import { ExternalLink, X } from 'lucide-react';
import { DOMAINS } from '../data/domains';
import type { Paper } from '../types/paper';

interface CompareModalProps {
  open: boolean;
  papers: Paper[];
  onClose: () => void;
  onOpenPaper: (id: string) => void;
  onRemove: (id: string) => void;
}

export function CompareModal({ open, papers, onClose, onOpenPaper, onRemove }: CompareModalProps) {
  if (!open) return null;

  const maxImpact = papers.length ? Math.max(...papers.map((p) => p.impactScore)) : 0;
  const maxCites = papers.length ? Math.max(...papers.map((p) => p.cites)) : 0;
  const max2026 = papers.length ? Math.max(...papers.map((p) => p.cites2026)) : 0;
  const minTime = papers.length ? Math.min(...papers.map((p) => p.readingMinutes)) : 0;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="论文横向对比">
      <div className="modal-panel is-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>论文横向对比（{papers.length} / 4）</h3>
          <button type="button" className="pl-icon-btn" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        </div>
        <div className="modal-body">
          {papers.length === 0 ? (
            <p className="modal-empty-text">
              还没有选择对比论文。在探索列表或详情页点击“对比”按钮即可加入（最多 4 篇）。
            </p>
          ) : (
            <div className="modal-scroll-wrap">
              <table className="compare-table">
                <tbody>
                  <tr>
                    <th>论文标题</th>
                    {papers.map((p) => (
                      <td key={p.id} className="compare-col-paper">
                        <div className="compare-paper-title">
                          <a
                            href={`#/paper/${encodeURIComponent(p.id)}`}
                            className="compare-paper-link"
                            onClick={(e) => {
                              e.preventDefault();
                              onClose();
                              onOpenPaper(p.id);
                            }}
                          >
                            {p.title}
                          </a>
                        </div>
                        <button
                          type="button"
                          className="btn-ghost compare-remove-btn"
                          onClick={() => onRemove(p.id)}
                        >
                          移出对比
                        </button>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>研究领域</th>
                    {papers.map((p) => (
                      <td key={p.id}>{DOMAINS[p.category].label} · {p.year}</td>
                    ))}
                  </tr>
                  <tr>
                    <th>影响力</th>
                    {papers.map((p) => (
                      <td key={p.id} className={papers.length > 1 && p.impactScore === maxImpact ? 'is-best' : ''}>
                        {p.impactScore.toFixed(1)} / 10
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>累计引用</th>
                    {papers.map((p) => (
                      <td key={p.id} className={papers.length > 1 && p.cites === maxCites ? 'is-best' : ''}>
                        {p.cites.toLocaleString()}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>2026 引用</th>
                    {papers.map((p) => (
                      <td key={p.id} className={papers.length > 1 && p.cites2026 === max2026 ? 'is-best' : ''}>
                        {p.cites2026.toLocaleString()}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>阅读难度</th>
                    {papers.map((p) => (
                      <td key={p.id}>{p.level}</td>
                    ))}
                  </tr>
                  <tr>
                    <th>预计用时</th>
                    {papers.map((p) => (
                      <td key={p.id} className={papers.length > 1 && p.readingMinutes === minTime ? 'is-best' : ''}>
                        约 {p.readingMinutes} 分钟（{p.pages} 页）
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th>核心突破</th>
                    {papers.map((p) => (
                      <td key={p.id} className="compare-shift-cell">{p.paradigmShift.after}</td>
                    ))}
                  </tr>
                  <tr>
                    <th>原文链接</th>
                    {papers.map((p) => (
                      <td key={p.id}>
                        {p.pdfUrl && (
                          <a href={p.pdfUrl} target="_blank" rel="noreferrer" className="showcase-arxiv-link">
                            PDF 原文 <ExternalLink size={12} />
                          </a>
                        )}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
