import { Moon, Sun } from 'lucide-react';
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

  return (
    <>
      <header className={`pl-nav ${isHome ? 'is-transparent' : ''}`}>
        <div className="pl-nav-inner">
          <a
            href="#/"
            className="pl-brand"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ page: 'home' });
            }}
          >
            <span className="pl-brand-mark" aria-hidden="true" />
            <span className="pl-brand-text">PaperLens</span>
          </a>

          <nav className="pl-nav-links" aria-label="主导航">
            <a
              href="#/"
              className={`pl-nav-link ${route.page === 'home' ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ page: 'home' });
              }}
            >
              搜索
            </a>
            <a
              href="#/explore"
              className={`pl-nav-link ${route.page === 'explore' || route.page === 'paper' ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ page: 'explore', query: '', mode: 'local' });
              }}
            >
              论文库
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
              收藏{savedCount > 0 ? ` ${savedCount}` : ''}
            </a>
          </nav>

          <div className="pl-nav-tools">
            <button type="button" className="pl-tool-btn metrics-btn" onClick={onOpenMetrics}>
              <span className="label-hide-sm">指标说明</span>
            </button>

            <button
              type="button"
              className={`pl-tool-btn ${compareCount > 0 ? 'has-count' : ''}`}
              onClick={onOpenCompare}
            >
              <span className="label-hide-sm">对比</span>
              <span className="pl-count-pill">{compareCount}</span>
            </button>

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

      <nav className="pl-mobile-nav" aria-label="移动端导航">
        <a
          href="#/"
          className={route.page === 'home' ? 'is-active' : ''}
          onClick={(e) => {
            e.preventDefault();
            onNavigate({ page: 'home' });
          }}
        >
          <span>搜索</span>
        </a>
        <a
          href="#/explore"
          className={route.page === 'explore' || route.page === 'paper' ? 'is-active' : ''}
          onClick={(e) => {
            e.preventDefault();
            onNavigate({ page: 'explore', query: '', mode: 'local' });
          }}
        >
          <span>论文库</span>
        </a>
        <a
          href="#/topics"
          className={route.page === 'topics' || route.page === 'topic' ? 'is-active' : ''}
          onClick={(e) => {
            e.preventDefault();
            onNavigate({ page: 'topics' });
          }}
        >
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
          <span>收藏</span>
        </a>
      </nav>
    </>
  );
}
