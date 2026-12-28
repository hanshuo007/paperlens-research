import { Bookmark } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { setPaperSaved, useLibrary } from '../hooks/useLibrary';
import type { Paper } from '../types/paper';
import '../styles/library.css';

interface SavePaperProps {
  paper: Paper;
  compact?: boolean;
  onRemove?: () => void;
}

export function SavePaper({ paper, compact, onRemove }: SavePaperProps) {
  const control = useRef<HTMLButtonElement>(null);
  const saved = useLibrary().some((item) => item.id === paper.id);
  const [error, setError] = useState(false);
  const action = saved ? '取消收藏' : '收藏';
  useEffect(() => {
    if (!error) return;
    const timeout = window.setTimeout(() => setError(false), 2600);
    return () => window.clearTimeout(timeout);
  }, [error]);

  return (
    <>
      <button
        ref={control}
        type="button"
        className={compact ? 'save-paper is-compact' : 'save-paper'}
        aria-label={action + ' ' + paper.title}
        title={action}
        aria-pressed={saved}
        onClick={() => {
          const ok = setPaperSaved(paper, !saved);
          setError(!ok);
          if (ok && saved) onRemove?.();
        }}
      >
        <Bookmark size={compact ? 17 : 15} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        {!compact && <span>{saved ? '已收藏' : '收藏'}</span>}
      </button>
      {error &&
        createPortal(
          <div role="alert" className="pl-toast">
            无法更新收藏，请检查浏览器的存储权限和空间。
          </div>,
          control.current?.closest('dialog') ?? document.body
        )}
    </>
  );
}
