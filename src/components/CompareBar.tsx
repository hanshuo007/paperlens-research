import { Scale, X } from 'lucide-react';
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
      <span style={{ fontSize: '0.82rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
        已选 {papers.length} / 4
      </span>
      <div className="compare-bar-chips">
        {papers.map((p) => (
          <span key={p.id} className="compare-chip">
            <span style={{ maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {p.title.split(':')[0]}
            </span>
            <button type="button" onClick={() => onRemove(p.id)} aria-label={`移除 ${p.title}`}>
              <X size={12} />
            </button>
          </span>
        ))}
      </div>
      <button type="button" className="btn-ghost" onClick={onClear} style={{ fontSize: '0.78rem' }}>
        清空
      </button>
      <button type="button" className="btn-primary" style={{ padding: '7px 14px', fontSize: '0.8rem' }} onClick={onOpen}>
        <Scale size={14} /> 开始对比
      </button>
    </div>
  );
}
