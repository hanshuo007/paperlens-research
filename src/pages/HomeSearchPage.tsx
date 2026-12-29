import { ArrowRight, ArrowUpRight, BookOpen, RefreshCw, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { lastPosition, type ReadingPosition } from '../hooks/readingPosition';
import { LANDMARKS } from '../data/plates';
import { EditionMark } from '../components/showcase/EditionMark';
import { AtlasPlate } from '../components/showcase/AtlasPlate';
import { CATALOG_PAPERS, CATALOG_STATS, getPaperById } from '../data/catalog';
import { DOMAINS } from '../data/domains';
import type { Paper, RouteState } from '../types/paper';
import { scorePaperMatch } from '../utils/search';

interface HomeSearchPageProps {
  theme: 'light' | 'dark';
  onNavigate: (route: RouteState) => void;
}

const QUICK_TOPICS = [
  { label: '哲学', discipline: 'philosophy' },
  { label: '文学', discipline: 'literature' },
  { label: '心理学', discipline: 'psychology' },
  { label: '历史与艺术', discipline: 'humanities' },
  { label: '计算机', discipline: 'cs' },
  { label: '生物与医学', discipline: 'biomed' },
];

// Alternate subjects so each turn of the dock offers four different starting points.
const additions = CATALOG_PAPERS.filter((p) => p.digest);
const leadFields = ['physics', 'literature', 'ml', 'psychology'];
const stacks = [...new Set([...leadFields, ...additions.map((p) => p.category)])].map((id) =>
  additions.filter((p) => p.category === id)
);
const picks = Array.from({ length: Math.max(...stacks.map((s) => s.length)) }, (_, i) =>
  stacks.map((s) => s[i])
)
  .flat()
  .filter(Boolean)
  .map((p) => ({ paper: p, shortLabel: p.digest!.titleZh, discipline: DOMAINS[p.category].label }));
const groups = Math.ceil(picks.length / 4);

export function HomeSearchPage({ theme, onNavigate }: HomeSearchPageProps) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(-1);
  const [previewId, setPreviewId] = useState(
    () => LANDMARKS[history.state?.plate?.index]?.id ?? LANDMARKS[0].id
  );
  const [group, setGroup] = useState(0);
  const [mark, setMark] = useState<ReadingPosition>();
  useEffect(() => {
    setMark(lastPosition());
  }, []);
  const reading = mark && getPaperById(mark.id);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.isComposing &&
        document.activeElement !== inputRef.current
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const suggestions = useMemo(() => {
    if (!query.trim()) return [];
    return CATALOG_PAPERS.map((p) => ({ p, score: scorePaperMatch(p, query) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((x) => x.p);
  }, [query]);

  useEffect(() => {
    setSelectedIdx(-1);
  }, [query]);

  useEffect(() => {
    if (selectedIdx >= 0 && focused) {
      document.getElementById('suggestion-' + selectedIdx)?.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIdx, focused]);

  const originals = useMemo(
    () =>
      LANDMARKS.map((item) => {
        const paper = getPaperById(item.id);
        return paper ? { paper, shortLabel: item.shortLabel, discipline: item.discipline } : null;
      }).filter((x): x is { paper: Paper; shortLabel: string; discipline: string } => Boolean(x)),
    []
  );
  const landmarks = group ? picks.slice((group - 1) * 4, group * 4) : originals;
  function changeGroup(index: number) {
    setGroup(index);
    setPreviewId(index ? picks[(index - 1) * 4].paper.id : originals[0].paper.id);
    setFocused(false);
  }
  const suggested = focused && query.trim() ? suggestions[selectedIdx] : undefined;
  const activePreview = suggested || getPaperById(previewId) || landmarks[0]?.paper;
  function turnPage(by: number) {
    const index = landmarks.findIndex(({ paper }) => paper.id === previewId);
    const next = (index + by + landmarks.length) % landmarks.length;
    setFocused(false);
    setPreviewId(landmarks[next].paper.id);
  }

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    onNavigate({ page: 'explore', query: query.trim() });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape') setFocused(false);
    if (!suggestions.length) return;
    if (e.key === 'Enter' && focused && suggestions[selectedIdx]) {
      e.preventDefault();
      onNavigate({ page: 'paper', id: suggestions[selectedIdx].id });
      return;
    }
    if (e.key.startsWith('Arrow')) setFocused(true);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    }
  };

  return (
    <main className="home-portal">
      <div className="home-split">
        <section className="home-left anim-enter">
          <a className="home-edition" href="#/explore?view=atlas&collection=new">
            <svg viewBox="0 0 54 22" aria-hidden="true" fill="none" stroke="currentColor">
              {Array.from({ length: 16 }, (_, i) => (
                <path
                  key={i}
                  d={`M${i * 3 + 1} 20Q${i * 3 + 8} ${12 - 11 * Math.sin(i * 0.38)} ${i * 3 + 7} 2`}
                />
              ))}
            </svg>
            新收录 {CATALOG_STATS.additions} 篇 <ArrowUpRight size={14} />
          </a>
          <h1>
            An atlas
            <br />
            <em>of ideas.</em>
          </h1>
          <p>从一篇论文出发，沿星图探索思想的来路。</p>
          <div
            className="home-search-wrap"
            ref={wrapRef}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
            }}
          >
            <form className="home-capsule" role="search" onSubmit={handleSubmit}>
              <Search size={20} className="home-search-icon" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                className="home-search-input"
                placeholder="标题、关键词、DOI 或 arXiv"
                value={query}
                onFocus={() => setFocused(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setFocused(true);
                }}
                onKeyDown={handleKeyDown}
                aria-label="搜索学术论文"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={focused && !!query.trim()}
                aria-controls="home-suggestions"
                aria-activedescendant={
                  focused && suggestions[selectedIdx] ? `suggestion-${selectedIdx}` : undefined
                }
              />
              {!query && <kbd aria-hidden="true">/</kbd>}
              {query && (
                <button
                  type="button"
                  className="home-clear-btn"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="清空"
                >
                  <X size={15} />
                </button>
              )}
              <button type="submit" className="home-submit-btn">
                搜索 <ArrowRight size={17} />
              </button>
            </form>

            {focused && query.trim() && (
              <div
                onMouseDown={(e) => e.preventDefault()}
                id="home-suggestions"
                className="home-dropdown"
                role="listbox"
                aria-label="即时联想"
              >
                {suggestions.length > 0 && (
                  <>
                    <div className="home-dropdown-head">
                      <span>典藏直达</span>
                      <span>↑ ↓ 选择 · 回车打开</span>
                    </div>
                    {suggestions.map((p, idx) => (
                      <button
                        key={p.id}
                        role="option"
                        id={`suggestion-${idx}`}
                        aria-selected={idx === selectedIdx}
                        type="button"
                        className={`home-dropdown-item ${idx === selectedIdx ? 'is-selected' : ''}`}
                        onMouseEnter={() => {
                          setSelectedIdx(idx);
                        }}
                        onClick={() => onNavigate({ page: 'paper', id: p.id })}
                      >
                        <div className="home-dropdown-main">
                          <div className="home-dropdown-title">{p.digest?.titleZh || p.title}</div>
                          <div className="home-dropdown-meta">
                            <span>{DOMAINS[p.category].label}</span>
                            <span>·</span>
                            <span>{p.year}</span>
                            <span>·</span>
                            <span>{p.digest ? p.title : p.cites.toLocaleString() + ' 引'}</span>
                          </div>
                        </div>
                        <span className="home-dropdown-action">→</span>
                      </button>
                    ))}
                  </>
                )}
                <button
                  type="button"
                  className="home-dropdown-foot"
                  onClick={() => {
                    window.location.hash = '#/explore?source=online&q=' + encodeURIComponent(query.trim());
                  }}
                >
                  <span>在 Crossref · DOAJ · Europe PMC 检索 “{query}”</span>
                  <span>→</span>
                </button>
              </div>
            )}
          </div>

          <div className="home-topics-inline" aria-label="按学科浏览">
            {QUICK_TOPICS.map((t) => (
              <a key={t.label} href={`#/explore?discipline=${t.discipline}`}>
                {t.label}
              </a>
            ))}
          </div>
        </section>
        {activePreview && (
          <AtlasPlate
            paper={activePreview}
            theme={theme}
            onStep={turnPage}
            edition={originals.findIndex((p) => p.paper.id === activePreview.id)}
          />
        )}
      </div>

      <section className="home-index" aria-label="精选星图">
        <header>
          <h2>
            <button type="button" onClick={() => changeGroup(0)} title="回到首组星图">
              精选星图
            </button>
          </h2>
          <button
            className="home-change"
            type="button"
            onClick={() => changeGroup((group + 1) % (groups + 1))}
          >
            <RefreshCw size={13} aria-hidden="true" />
            换一组
          </button>
          {reading && mark && (
            <a
              className="home-resume"
              href={'#/paper/' + encodeURIComponent(reading.id) + '?view=read'}
              title={reading.title}
              aria-label={'继续阅读 ' + reading.title + ' ' + mark.percent + '%'}
            >
              <BookOpen size={15} aria-hidden="true" />
              继续阅读 <span>{reading.digest?.titleZh || reading.title}</span> {mark.percent}%
            </a>
          )}
          <a href="#/explore?view=plates" className="home-rings">
            被引年轮 <ArrowRight size={15} />
          </a>
          <a href="#/explore">
            全部文献 <b>{CATALOG_STATS.count}</b> <ArrowRight size={15} />
          </a>
        </header>
        <div className="home-index-list anim-fade" key={group} aria-live="polite">
          {landmarks.map(({ paper: p, shortLabel, discipline }, i) => (
            <a
              key={p.id}
              href={`#/paper/${encodeURIComponent(p.id)}`}
              className={activePreview?.id === p.id ? 'is-active' : ''}
              onMouseEnter={() => setPreviewId(p.id)}
              onFocus={() => setPreviewId(p.id)}
            >
              <EditionMark index={i} />
              <span className="home-index-meta">
                <span className="home-index-num">{String(i + 1).padStart(2, '0')}</span>
                {discipline}
                <span>／</span>
                {p.year}
              </span>
              <span className={'home-index-title' + (p.digest ? ' is-zh' : '')}>{shortLabel}</span>
            </a>
          ))}
        </div>
      </section>
      <footer className="home-footer">
        <span>文献来源</span>
        <a href="https://www.crossref.org/" target="_blank" rel="noreferrer">
          Crossref
        </a>
        <a href="https://doaj.org/" target="_blank" rel="noreferrer">
          DOAJ
        </a>
        <a href="https://europepmc.org/" target="_blank" rel="noreferrer">
          Europe PMC
        </a>
      </footer>
    </main>
  );
}
