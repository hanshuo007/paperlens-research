import { History } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { Paper } from '../../types/paper';
import '../../styles/trail.css';

type Step = Pick<Paper, 'id' | 'title' | 'year'>;

export function ExplorationTrail({ trail, current }: { trail: readonly Step[]; current: Step }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      // Leave the graph selection and focus mode intact.
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    }
    document.addEventListener('pointerdown', dismiss, true);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('pointerdown', dismiss, true);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape, true);
    };
  }, [open]);

  if (!trail.length) return null;
  return (
    <div ref={root} className="trail">
      <button
        ref={trigger}
        type="button"
        className="trail-trigger"
        aria-label="探索足迹"
        title="探索足迹"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen(!open)}
      >
        <History size={17} aria-hidden="true" />
        <span>足迹</span>
        <span>{trail.length + 1}</span>
      </button>
      {open && (
        <nav id={panelId} className="trail-panel" aria-label="探索足迹">
          <h2>探索足迹</h2>
          <ol reversed>
            <li aria-current="step" className="trail-step">
              <span>{current.year} · 当前论文</span>
              <strong title={current.title}>{current.title}</strong>
            </li>
            {trail
              .map((paper, index) => (
                <li key={`${index}-${paper.id}`}>
                  <button
                    type="button"
                    className="trail-step"
                    title={paper.title}
                    onClick={() => {
                      setOpen(false);
                      window.history.go(index - trail.length);
                    }}
                  >
                    <span>{paper.year}</span>
                    <strong>{paper.title}</strong>
                  </button>
                </li>
              ))
              .reverse()}
          </ol>
        </nav>
      )}
    </div>
  );
}
