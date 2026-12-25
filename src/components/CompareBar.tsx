import type { Paper } from '../types/paper';

interface CompareBarProps {
  papers: Paper[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onOpen: () => void;
}

export function CompareBar({ papers, onRemove, onClear, onOpen }: CompareBarProps) {
  if (papers.length === 0) return null;

  return (
    <div className="compare-bar" role="region" aria-label="论文对比栏">
      <span className="compare-bar-label">已选 {papers.length} / 4</span>
      <div className="compare-bar-chips">
        {papers.map((p) => (
          <span key={p.id} className="compare-chip">
            <span className="compare-chip-text">{p.title.split(':')[0]}</span>
            <button type="button" onClick={() => onRemove(p.id)} aria-label={`移除 ${p.title}`}>
              ×
            </button>
          </span>
        ))}
      </div>
      <button type="button" className="btn-ghost compare-clear-btn" onClick={onClear}>
        清空
      </button>
      <button type="button" className="btn-primary compare-submit-btn" onClick={onOpen}>
        开始对比
      </button>
    </div>
  );
}
