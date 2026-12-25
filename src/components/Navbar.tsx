import { Bookmark, BookOpen, Compass, Moon, Search, Sun } from 'lucide-react';
import { useState } from 'react';
import type { RouteState } from '../types/paper';

interface NavbarProps {
  route: RouteState;
  theme: 'light' | 'dark';
  compareCount: number;
  savedCount: number;
  onNavigate: (route: RouteState) => void;
  onToggleTheme: () => void;
  onOpenCompare: () => void;
  onOpenMetrics: () => void;
}

export function Navbar({
  route,
  theme,
  compareCount,
  savedCount,
  onNavigate,
  onToggleTheme,
  onOpenCompare,
  onOpenMetrics,
}: NavbarProps) {
  const isHome = route.page === 'home';
  const [navQuery, setNavQuery] = useState('');

  const handleNavSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({ page: 'explore', query: navQuery.trim(), mode: 'openalex' });
  };

  return (
    <>
      <header className={`pl-nav ${isHome ? 'is-home' : ''}`}>
        <div className="pl-nav-inner">
          <a
            href="#/"
            className="pl-brand"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ page: 'home' });
            }}
          >
            <svg className="pl-brand-mark" viewBox="0 0 24 24" aria-hidden="true">
              <line x1="6" y1="7" x2="17" y2="6" stroke="var(--graph-y2)" strokeWidth="1.4" />
              <line x1="6" y1="7" x2="10" y2="18" stroke="var(--graph-y2)" strokeWidth="1.4" />
              <line x1="17" y1="6" x2="19" y2="16" stroke="var(--graph-y2)" strokeWidth="1.4" />
              <line x1="10" y1="18" x2="19" y2="16" stroke="var(--graph-y2)" strokeWidth="1.4" />
              <line x1="17" y1="6" x2="10" y2="18" stroke="var(--graph-y1)" strokeWidth="1.2" />
              <circle cx="6" cy="7" r="3" fill="var(--graph-y2)" />
              <circle cx="17" cy="6" r="3.6" fill="var(--graph-y4)" />
              <circle cx="10" cy="18" r="2.8" fill="var(--brand)" />
              <circle cx="19" cy="16" r="2.2" fill="var(--graph-y3)" />
            </svg>
            <span className="pl-brand-text">PAPERLENS</span>
          </a>

          {!isHome && (
            <form className="pl-nav-search" role="search" onSubmit={handleNavSearch}>
              <Search size={15} className="pl-nav-search-icon" aria-hidden="true" />
              <input
                type="search"
                value={navQuery}
                onChange={(e) => setNavQuery(e.target.value)}
                placeholder="搜索论文标题、关键词、DOI 或 arXiv…"
                aria-label="快捷搜索论文"
              />
            </form>
          )}

          <div className="pl-nav-right">
            <nav className="pl-nav-links" aria-label="主导航">
              <a
                href="#/explore"
                className={`pl-nav-link ${route.page === 'explore' || route.page === 'paper' ? 'is-active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate({ page: 'explore', query: '', mode: 'openalex' });
                }}
              >
                目录
              </a>
              <a
                href="#/topics"
                className={`pl-nav-link ${route.page === 'topics' || route.page === 'topic' ? 'is-active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate({ page: 'topics' });
                }}
              >
                专题
              </a>
              <a
                href="#/saved"
                className={`pl-nav-link ${route.page === 'saved' ? 'is-active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate({ page: 'saved' });
                }}
              >
                书架
                {savedCount > 0 && <span className="pl-nav-count">{savedCount}</span>}
              </a>
            </nav>

            <div className="pl-nav-tools">
              <button
                type="button"
                className={`pl-tool-btn ${compareCount > 0 ? 'has-count' : ''}`}
                onClick={onOpenCompare}
              >
                对比{compareCount > 0 ? ` (${compareCount})` : ''}
              </button>
              <button type="button" className="pl-tool-btn metrics-btn" onClick={onOpenMetrics}>
                关于
              </button>
              <button
                type="button"
                className="pl-icon-btn"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
                title={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </div>
          </div>
        </div>
      </header>

      <nav className="pl-mobile-nav" aria-label="移动端导航">
        <a
          href="#/"
          className={route.page === 'home' ? 'is-active' : ''}
          onClick={(e) => {
            e.preventDefault();
            onNavigate({ page: 'home' });
          }}
        >
          <Search size={17} />
          <span>搜索</span>
        </a>
        <a
          href="#/explore"
          className={route.page === 'explore' || route.page === 'paper' ? 'is-active' : ''}
          onClick={(e) => {
            e.preventDefault();
            onNavigate({ page: 'explore', query: '', mode: 'openalex' });
          }}
        >
          <Compass size={17} />
          <span>目录</span>
        </a>
        <a
          href="#/topics"
          className={route.page === 'topics' || route.page === 'topic' ? 'is-active' : ''}
          onClick={(e) => {
            e.preventDefault();
            onNavigate({ page: 'topics' });
          }}
        >
          <BookOpen size={17} />
          <span>专题</span>
        </a>
        <a
          href="#/saved"
          className={route.page === 'saved' ? 'is-active' : ''}
          onClick={(e) => {
            e.preventDefault();
            onNavigate({ page: 'saved' });
          }}
        >
          <Bookmark size={17} />
          <span>书架</span>
        </a>
      </nav>
    </>
  );
}
