import { Moon, Search, Sun } from 'lucide-react';
import { useState } from 'react';
import type { RouteState } from '../types/paper';

interface NavbarProps {
  route: RouteState;
  theme: 'light' | 'dark';
  onNavigate: (route: RouteState) => void;
  onToggleTheme: () => void;
}

export function Navbar({ route, theme, onNavigate, onToggleTheme }: NavbarProps) {
  const isHome = route.page === 'home';
  const [navQuery, setNavQuery] = useState('');

  const handleNavSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({ page: 'explore', query: navQuery.trim() });
  };

  return (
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
            <circle cx="12" cy="12" r="9.5" fill="none" stroke="var(--stroke-strong)" strokeWidth="1.2" />
            <line x1="7.5" y1="8.5" x2="16.5" y2="7.5" stroke="var(--brand)" strokeWidth="1.1" strokeOpacity="0.6" />
            <line x1="7.5" y1="8.5" x2="11" y2="16.5" stroke="var(--brand)" strokeWidth="1.1" strokeOpacity="0.6" />
            <line x1="16.5" y1="7.5" x2="11" y2="16.5" stroke="var(--brand)" strokeWidth="1.1" strokeOpacity="0.6" />
            <circle cx="7.5" cy="8.5" r="2.1" fill="var(--graph-y2)" />
            <circle cx="16.5" cy="7.5" r="2.4" fill="var(--brand)" />
            <circle cx="11" cy="16.5" r="1.9" fill="var(--graph-y4)" />
          </svg>
          <span className="pl-brand-text">PaperLens</span>
        </a>

        {!isHome && (
          <form className="pl-nav-search" role="search" onSubmit={handleNavSearch}>
            <Search size={14} className="pl-nav-search-icon" aria-hidden="true" />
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
                onNavigate({ page: 'explore', query: '' });
              }}
            >
              目录
            </a>
          </nav>

          <button
            type="button"
            className="pl-icon-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
            title={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </div>
    </header>
  );
}
