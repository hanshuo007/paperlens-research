import { Moon, Search, Sun } from 'lucide-react';
import type { RouteState } from '../types/paper';

interface NavbarProps {
  route: RouteState;
  theme: 'light' | 'dark';
  onNavigate: (route: RouteState) => void;
  onToggleTheme: () => void;
}

export function Navbar({ route, theme, onNavigate, onToggleTheme }: NavbarProps) {
  const isPaper = route.page === 'paper';
  const themeTitle = theme === 'dark' ? '切换浅色模式' : '切换深色模式';
  return (
    <header className={`pl-nav ${isPaper ? 'is-paper' : ''}`}>
      <div className="pl-nav-inner">
        <a href="#/" className="pl-brand" aria-label="PaperLens 首页">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <g stroke="currentColor" strokeWidth="2" fill="none" transform="rotate(38 20 20)">
              {[12, 17.4, 22.8, 28.2].map((x) => (
                <ellipse key={x} cx={x} cy="20" rx="7" ry="17" />
              ))}
            </g>
          </svg>
          <span>PaperLens</span>
        </a>
        {isPaper && (
          <form
            className="pl-nav-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              onNavigate({ page: 'explore', query: String(new FormData(e.currentTarget).get('q')).trim() });
            }}
          >
            <Search size={16} aria-hidden />
            <input name="q" type="search" placeholder="搜索论文、作者、DOI…" aria-label="快捷搜索论文" />
          </form>
        )}
        <nav className="pl-nav-links" aria-label="主导航">
          <a href="#/" aria-current={route.page === 'home' ? 'page' : undefined}>
            首页
          </a>
          <a href="#/explore" aria-current={route.page === 'explore' ? 'page' : undefined}>
            文献目录
          </a>
          <a
            href={isPaper ? `#/paper/${encodeURIComponent(route.id)}` : '#/paper/1706.03762'}
            aria-current={isPaper ? 'page' : undefined}
          >
            关系星图
          </a>
          <button
            type="button"
            className="pl-icon-btn"
            onClick={onToggleTheme}
            aria-label={themeTitle}
            title={themeTitle}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </nav>
      </div>
    </header>
  );
}
