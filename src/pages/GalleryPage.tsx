import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Link2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { CelestialGlobe, printSurface } from '../components/showcase/CelestialGlobe';
import { EditionMark } from '../components/showcase/EditionMark';
import { getPaperById } from '../data/catalog';
import { LANDMARKS } from '../data/plates';
import { buildHash } from '../hooks/useHashRouter';
import type { RouteState } from '../types/paper';
import { downloadPlate, plateQuestions } from '../utils/platePrint';
import '../styles/gallery.css';

type PlateRoute = Extract<RouteState, { page: 'gallery' }>;
interface GalleryProps {
  initial: PlateRoute;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const notes = [
  '这些线从不同位置穿过同一个环。Transformer 让每个词都能直接参考句中的其他词，再按相关程度汇合信息。',
  '沿着线走一圈，你会回到交点的另一侧。塞尔用「中文房间」追问，遵循一套符号规则和理解符号的含义，相差在哪里。',
  '一叠展开的纸页，共用一道书脊。巴特把阐释的重心移向读者，让作者的意图成为诸多读法中的一种。',
  '旋转图版，观察偏离中心的线圈。特沃斯基和卡尼曼发现，回忆一件事有多容易，会影响我们对它有多常见的判断。',
];
const wrap = (value: number) => ((Math.round(value) % 360) + 360) % 360;
const fold = (value: number) => Math.max(-100, Math.min(100, Math.round(value)));
const label = (index: number) => String(index + 1).padStart(2, '0');

export default function GalleryPage({ initial, theme, onToggleTheme }: GalleryProps) {
  const [index, setIndex] = useState(initial.index);
  const [angle, setAngle] = useState(wrap(initial.angle || 0));
  const [aperture, setAperture] = useState(initial.aperture || 0);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const gesture = useRef<{ id: number; x: number; y: number; a: number; f: number } | null>(null);
  useEffect(() => {
    setIndex(initial.index);
    setAngle(wrap(initial.angle || 0));
    setAperture(initial.aperture || 0);
    setPlaying(false);
  }, [initial]);
  const current = LANDMARKS[index];
  const paper = getPaperById(current.id)!;
  const path = buildHash({ page: 'paper', id: paper.id });
  const next = useCallback(
    (offset: number) => setIndex((i) => (i + offset + LANDMARKS.length) % LANDMARKS.length),
    []
  );
  const reset = useCallback(() => {
    setPlaying(false);
    setAngle(0);
    setAperture(0);
  }, []);
  const onTurn = useCallback((a: number) => setAngle(wrap(a)), []);
  const shareHash = buildHash({ page: 'gallery', index, angle, aperture });
  useLayoutEffect(() => {
    document.title = paper.title + ' · 图版展厅 · PaperLens';
    return () => {
      document.title = 'PaperLens · 论文检索与关系星图';
    };
  }, [paper]);
  useEffect(() => {
    if (!status) return;
    const id = window.setTimeout(() => setStatus(''), 2400);
    return () => window.clearTimeout(id);
  }, [status]);
  const latestHash = useRef(shareHash);
  useLayoutEffect(() => {
    latestHash.current = shareHash;
  }, [shareHash]);
  const rememberPose = useCallback(() => {
    if (location.hash.startsWith('#/gallery') && location.hash !== latestHash.current)
      history.replaceState(history.state, '', latestHash.current);
  }, []);
  // Arrow navigation updates the current exhibit, leaving a single history entry.
  useEffect(() => {
    if (!location.hash.startsWith('#/gallery')) return;
    if (location.hash === shareHash) return;
    const before = location.hash;
    const update = () => {
      if (location.hash === before) history.replaceState(history.state, '', shareHash);
    };
    // Coalesce slider and drag changes to avoid browser History API throttles.
    if (before.split('?')[0] !== shareHash.split('?')[0]) return update();
    if (playing) return;
    const wait = window.setTimeout(update, 160);
    return () => window.clearTimeout(wait);
  }, [shareHash, playing]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.isComposing || e.defaultPrevented) return;
      if (document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') {
        rememberPose();
        location.hash = '#/';
        return;
      }
      if (e.target instanceof HTMLInputElement) return;
      switch (e.key) {
        case 'ArrowRight':
          next(1);
          break;
        case 'ArrowLeft':
          next(-1);
          break;
        case '0':
          reset();
          break;
        case ' ':
          if (e.target instanceof HTMLButtonElement) return;
          setPlaying((v) => !v);
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [next, reset, rememberPose]);
  function start(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    setPlaying(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, a: angle, f: aperture };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || e.pointerId !== g.id) return;
    setAngle(wrap(g.a + ((e.clientX - g.x) * 300) / e.currentTarget.clientWidth));
    setAperture(fold(g.f + ((g.y - e.clientY) * 240) / e.currentTarget.clientHeight));
  }
  function finish(e: PointerEvent<HTMLDivElement>) {
    if (gesture.current?.id === e.pointerId) gesture.current = null;
  }
  async function share() {
    setPlaying(false);
    try {
      await navigator.clipboard.writeText(new URL(shareHash, location.href).href);
      setStatus('已复制链接，包含当前角度和折幅');
    } catch {
      setStatus('请在地址栏复制当前图版链接');
    }
  }
  async function save() {
    setPlaying(false);
    setBusy(true);
    try {
      await downloadPlate(paper, printSurface(index, angle, aperture), index);
      setStatus('已生成 1800 × 2200 图版');
    } catch {
      setStatus('导出未完成，请重试');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="exhibit anim-fade">
      <header className="exhibit-header">
        <a href="#/" onClick={rememberPose} aria-label="返回首页" title="返回首页">
          <ArrowLeft size={17} />
          <span>PaperLens</span>
        </a>
        <span>图版展厅</span>
        <div>
          <button aria-label="复制图版链接" onClick={share} title="复制图版链接">
            <Link2 size={17} />
            <span>分享</span>
          </button>
          <button aria-label="保存高清海报" title="保存高清海报" disabled={busy} onClick={save}>
            <Download size={17} />
            <span>{busy ? '生成中…' : '保存海报'}</span>
          </button>
          <button aria-label={theme === 'dark' ? '切换浅色模式' : '切换深色模式'} onClick={onToggleTheme}>
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
        {status && <output className="pl-toast">{status}</output>}
      </header>
      <div className="exhibit-layout">
        <section className="exhibit-piece" aria-label="交互图版">
          <div
            className="exhibit-art"
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={finish}
            onPointerCancel={finish}
            onLostPointerCapture={finish}
          >
            <CelestialGlobe
              theme={theme}
              angle={angle}
              edition={index}
              aperture={aperture}
              playing={playing}
              onTurn={onTurn}
            />
            <i aria-hidden="true" />
            <i aria-hidden="true" />
            <i aria-hidden="true" />
            <i aria-hidden="true" />
            <span className="exhibit-gesture">左右拖动旋转　上下调整折幅</span>
          </div>
          <div className="exhibit-controls">
            <button
              aria-label={playing ? '暂停旋转' : '自动旋转'}
              title={playing ? '暂停旋转' : '自动旋转'}
              onClick={() => setPlaying((v) => !v)}
            >
              {playing ? <Pause size={17} /> : <Play size={17} />}
            </button>
            <label>
              旋转
              <input
                type="range"
                aria-label="旋转角度"
                min="0"
                max="359"
                value={angle}
                onChange={(e) => {
                  setPlaying(false);
                  setAngle(Number(e.target.value));
                }}
              />
              <output>{angle}°</output>
            </label>
            <label>
              折幅
              <input
                type="range"
                aria-label="折幅"
                min="-100"
                max="100"
                value={aperture}
                onChange={(e) => setAperture(Number(e.target.value))}
              />
              <output>{aperture}</output>
            </label>
            <button aria-label="重置图版" title="重置图版 (0)" onClick={reset}>
              <RotateCcw size={17} />
            </button>
          </div>
        </section>
        <article className="exhibit-label" aria-live="polite">
          <div key={index} className="anim-enter">
            <div className="exhibit-no">
              <span>PLATE　{label(index)} / 04</span>
              {current.discipline}　{paper.year}
            </div>
            <h1 className={paper.title.length > 35 ? 'is-long' : undefined}>{paper.title}</h1>
            <p className="exhibit-byline">
              {paper.authors.length > 2 ? paper.authors[0] + ' 等' : paper.authors.join(' · ')}
            </p>
            <h2>{plateQuestions[paper.id]}</h2>
            <p className="exhibit-note">{notes[index]}</p>
          </div>
          <nav>
            <a className="btn-primary" href={path + '?tour=1'} onClick={rememberPose}>
              星图导览 <ArrowRight size={16} />
            </a>
            <a href={path + '?view=read'} onClick={rememberPose}>
              精读论文 <ArrowUpRight size={15} />
            </a>
          </nav>
        </article>
      </div>
      <nav className="exhibit-rail" aria-label="选择图版">
        <button aria-label="上一幅图版" title="上一幅图版 (←)" onClick={() => next(-1)}>
          <ChevronLeft size={19} />
        </button>
        {LANDMARKS.map((entry, i) => (
          <button
            key={entry.id}
            title={entry.shortLabel}
            aria-label={label(i) + ' ' + entry.shortLabel}
            aria-current={index === i ? 'page' : undefined}
            onClick={() => setIndex(i)}
          >
            <EditionMark index={i} />
            <span>{label(i)}</span>
            <strong>{entry.discipline}</strong>
          </button>
        ))}
        <button aria-label="下一幅图版" title="下一幅图版 (→)" onClick={() => next(1)}>
          <ChevronRight size={19} />
        </button>
      </nav>
    </main>
  );
}
