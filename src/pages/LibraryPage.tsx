import { ArrowRight, ChevronDown, Download, Search, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SavePaper } from '../components/SavePaper';
import { PAPER_MAP } from '../data/catalog';
import { DOMAINS } from '../data/domains';
import { buildHash } from '../hooks/useHashRouter';
import { useLibrary } from '../hooks/useLibrary';
import type { Paper } from '../types/paper';
import { normalizeQuery } from '../utils/search';
import { formatBibTeX } from '../utils/storage';
import { GraphPreview, PaperEntry } from './ExplorePage';

const starters = ['1706.03762', 'W2096411220', 'W2112349015'].map((id) => PAPER_MAP[id]);

function EmptyLibrary() {
  return (
    <div className="library-empty">
      <section>
        <h2>还没有收藏文献</h2>
        <p>在目录、星图或阅读页点按书签即可收藏。</p>
        <a className="btn-primary" href="#/explore">
          浏览文献目录 <ArrowRight size={16} aria-hidden="true" />
        </a>
      </section>
      <section className="library-starters">
        <h2>精选文献</h2>
        {starters.map((paper) => (
          <article key={paper.id}>
            <a href={buildHash({ page: 'paper', id: paper.id })}>
              <GraphPreview paper={paper} />
              <div>
                <span>
                  {paper.year}　{DOMAINS[paper.category].label}
                </span>
                <h3>{paper.title}</h3>
              </div>
            </a>
            <SavePaper paper={paper} />
          </article>
        ))}
      </section>
    </div>
  );
}

function exportPapers(papers: Paper[]) {
  const bibliography = papers.map(formatBibTeX).join('\n\n') + '\n';
  const file = new Blob([bibliography], { type: 'application/x-bibtex;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'paperlens.bib';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function LibraryPage({ onNotify }: { onNotify: (message: string) => void }) {
  const papers = useLibrary();
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('all');
  const [order, setOrder] = useState('saved');
  const input = useRef<HTMLInputElement>(null);
  const onRemove = useCallback(() => onNotify('已取消收藏'), [onNotify]);
  useEffect(() => {
    const focus = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
      if (
        !input.current ||
        (event.target instanceof HTMLElement &&
          event.target.matches('input, textarea, select, [contenteditable]'))
      )
        return;
      event.preventDefault();
      input.current.focus();
      input.current.select();
    };
    window.addEventListener('keydown', focus);
    return () => window.removeEventListener('keydown', focus);
  }, []);

  const terms = normalizeQuery(query).split(/\s+/).filter(Boolean);
  const matches = papers.filter((paper) => {
    const text = [
      paper.title,
      paper.digest?.titleZh,
      ...(paper.digest?.topics ?? []),
      ...paper.authors,
      paper.year,
      paper.venue,
      paper.id,
      paper.doi,
      DOMAINS[paper.category].label,
      ...paper.tags,
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  const subjects = [
    { id: 'all', label: '全部学科' },
    ...Array.from(new Set(papers.map((paper) => paper.category)), (id) => DOMAINS[id]),
  ];
  const active = subjects.some((s) => s.id === subject) ? subject : 'all';
  const visible = matches.filter((paper) => active === 'all' || paper.category === active);
  if (order === 'year') visible.sort((a, b) => b.year - a.year);
  if (order === 'cites') visible.sort((a, b) => b.cites - a.cites);

  return (
    <main className="explore-page library-page anim-enter">
      <header className="index-header">
        <div className="library-title">
          <h1>我的收藏</h1>
          <span>仅保存在当前浏览器</span>
        </div>
        {papers.length > 0 && (
          <div className="index-search" role="search">
            <Search size={18} aria-hidden="true" />
            <input
              ref={input}
              type="search"
              placeholder="在收藏中搜索标题、作者、年份或 DOI"
              aria-label="搜索收藏文献"
              aria-keyshortcuts="/"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query ? (
              <button
                className="index-clear"
                type="button"
                aria-label="清空搜索"
                onClick={() => {
                  setQuery('');
                  input.current?.focus();
                }}
              >
                <X size={17} aria-hidden="true" />
              </button>
            ) : (
              <kbd className="kbd" aria-hidden="true">
                /
              </kbd>
            )}
          </div>
        )}
      </header>
      {papers.length === 0 ? (
        <EmptyLibrary />
      ) : (
        <>
          <aside className="index-subjects">
            <div className="index-subjects-title">
              <h2>学科分类</h2>
            </div>
            <nav aria-label="收藏学科筛选">
              {subjects.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-current={id === active ? 'true' : undefined}
                  onClick={() => setSubject(id)}
                >
                  {label}
                  <span>
                    {id === 'all' ? matches.length : matches.filter((p) => p.category === id).length}
                  </span>
                </button>
              ))}
            </nav>
          </aside>
          <section className="index-results" aria-label="收藏文献列表">
            <div className="library-tools">
              <span role="status">
                {visible.length === papers.length
                  ? '共 ' + papers.length
                  : '匹配 ' + visible.length + ' / ' + papers.length}{' '}
                篇
              </span>
              <div className="index-options">
                <label className="index-subject-select">
                  <select
                    value={active}
                    aria-label="学科筛选"
                    onChange={(event) => setSubject(event.target.value)}
                  >
                    {subjects.map(({ id, label }) => (
                      <option value={id} key={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} aria-hidden="true" />
                </label>
                <label>
                  <select
                    value={order}
                    aria-label="排序方式"
                    onChange={(event) => setOrder(event.target.value)}
                  >
                    <option value="saved">最近收藏</option>
                    <option value="year">最新发表</option>
                    <option value="cites">引用最多</option>
                  </select>
                  <ChevronDown size={14} aria-hidden="true" />
                </label>
              </div>
              <button
                type="button"
                className="btn-secondary"
                disabled={!visible.length}
                title={'导出当前列表中的 ' + visible.length + ' 篇文献'}
                onClick={() => {
                  exportPapers(visible);
                  onNotify('已导出 ' + visible.length + ' 篇文献');
                }}
              >
                <Download size={15} aria-hidden="true" /> 导出 BibTeX
              </button>
            </div>
            {visible.length ? (
              visible.map((paper, i) => (
                <PaperEntry key={paper.id} number={i + 1} paper={paper} onRemove={onRemove} />
              ))
            ) : (
              <div className="empty-state">
                <h2 className="empty-state-title">收藏中没有匹配的文献</h2>
                <button
                  className="btn-secondary"
                  onClick={() => {
                    setQuery('');
                    setSubject('all');
                  }}
                >
                  清除筛选
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
