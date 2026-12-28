import { ALargeSmall, ArrowUp } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { rememberPosition, type ReadingPosition, type ReadingLens } from '../../hooks/readingPosition';
import '../../styles/reading.css';

const sections = ['概览', '导读', '实验', '引用'];
function goTo(index: number) {
  const target = document.getElementById('reading-' + index);
  if (!target) return;
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  if (index === 0) window.scrollTo({ top: 0, behavior });
  else target.scrollIntoView({ behavior, block: 'start' });
}

export function ReadingGuide({
  id,
  lens,
  resume,
  large,
  onSize,
}: {
  id: string;
  lens: ReadingLens;
  resume?: ReadingPosition;
  large: boolean;
  onSize: () => void;
}) {
  const [active, setActive] = useState(0);
  const [percent, setPercent] = useState(0);
  const latest = useRef<ReadingPosition | null>(null);
  const options = useRef({ large, lens });
  useLayoutEffect(() => {
    options.current = { large, lens };
  }, [large, lens]);

  useLayoutEffect(() => {
    const blocks = sections.map((_, i) => document.getElementById('reading-' + i)!);
    const maxY = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    function offsets() {
      const margin = parseFloat(getComputedStyle(blocks[1]).scrollMarginTop) || 0;
      return blocks.map((b, i) => (i ? b.getBoundingClientRect().top + scrollY - margin : 0));
    }
    function update() {
      const stops = offsets();
      const end = maxY();
      const pos = Math.min(end, Math.max(scrollY, 0));
      const percent = Math.round((100 * pos) / end);
      let index = 0;
      for (let i = 1; i < stops.length; i++) if (pos + 3 >= stops[i]) index = i;
      if (pos >= end - 1) index = stops.length - 1;
      const distance = (stops[index + 1] ?? end) - stops[index];
      const fraction = distance > 0 ? Math.max(0, Math.min(1, (pos - stops[index]) / distance)) : 0;
      latest.current = { id, section: index, fraction, percent, ...options.current };
      setActive(index);
      setPercent(percent);
    }
    let raf = 0;
    function request() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    }
    function save() {
      if (
        latest.current &&
        (latest.current.percent >= 3 ||
          options.current.lens !== 'intuition' ||
          options.current.large ||
          resume)
      ) {
        rememberPosition({ ...latest.current, ...options.current });
      }
    }
    if (resume) {
      const stops = offsets();
      const top = stops[resume.section];
      const distance = Math.max(0, (stops[resume.section + 1] ?? maxY()) - top);
      window.scrollTo({
        top: resume.percent === 100 ? maxY() : top + distance * resume.fraction,
        behavior: 'instant',
      });
    }
    update();
    const watcher = new ResizeObserver(request);
    for (const el of blocks) watcher.observe(el);
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    window.addEventListener('pagehide', save);
    return () => {
      save();
      cancelAnimationFrame(raf);
      watcher.disconnect();
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      window.removeEventListener('pagehide', save);
    };
  }, [id, resume]);

  return (
    <nav className="reading-guide" aria-label="精读目录">
      <div className="reading-progress">
        <span>阅读进度</span>
        <b>{percent}%</b>
        <div aria-hidden="true">
          <i style={{ transform: 'scaleX(' + percent / 100 + ')' }} />
        </div>
      </div>
      {sections.map((label, i) => (
        <button key={label} aria-current={active === i ? 'location' : undefined} onClick={() => goTo(i)}>
          <span>0{i + 1}</span>
          {label}
        </button>
      ))}
      <div className="reading-tools">
        <button
          onClick={onSize}
          aria-pressed={large}
          aria-label={large ? '恢复正文字号' : '放大正文字号'}
          title={large ? '恢复正文字号' : '放大正文字号'}
        >
          <ALargeSmall size={19} />
          <span>字号</span>
        </button>
        <button title="回到顶部" aria-label="回到顶部" onClick={() => goTo(0)}>
          <ArrowUp size={16} />
        </button>
      </div>
    </nav>
  );
}
