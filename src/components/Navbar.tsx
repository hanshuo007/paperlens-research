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
            <span className="pl-brand-text">PAPERLENS</span>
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
              检索
            </a>
            <a
              href="#/explore"
              className={`pl-nav-link ${route.page === 'explore' || route.page === 'paper' ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ page: 'explore', query: '', mode: 'openalex' });
              }}
            >
              典藏目录
            </a>
            <a
              href="#/topics"
              className={`pl-nav-link ${route.page === 'topics' || route.page === 'topic' ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ page: 'topics' });
              }}
            >
              专题策展
            </a>
            <a
              href="#/saved"
              className={`pl-nav-link ${route.page === 'saved' ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ page: 'saved' });
              }}
            >
              个人书架{savedCount > 0 ? ` [${savedCount}]` : ''}
            </a>
          </nav>

          <div className="pl-nav-tools">
            <button type="button" className="pl-tool-btn metrics-btn" onClick={onOpenMetrics}>
              指标
            </button>
            <span className="pl-tool-sep metrics-sep" aria-hidden="true">/</span>
            <button
              type="button"
              className={`pl-tool-btn ${compareCount > 0 ? 'has-count' : ''}`}
              onClick={onOpenCompare}
            >
              对比 [{compareCount}]
            </button>
            <span className="pl-tool-sep" aria-hidden="true">/</span>
            <button
              type="button"
              className="pl-icon-btn"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
            >
              {theme === 'dark' ? '日览' : '夜览'}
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
          检索
        </a>
        <a
          href="#/explore"
          className={route.page === 'explore' || route.page === 'paper' ? 'is-active' : ''}
          onClick={(e) => {
            e.preventDefault();
            onNavigate({ page: 'explore', query: '', mode: 'openalex' });
          }}
        >
          目录
        </a>
        <a
          href="#/topics"
          className={route.page === 'topics' || route.page === 'topic' ? 'is-active' : ''}
          onClick={(e) => {
            e.preventDefault();
            onNavigate({ page: 'topics' });
          }}
        >
          专题
        </a>
        <a
          href="#/saved"
          className={route.page === 'saved' ? 'is-active' : ''}
          onClick={(e) => {
            e.preventDefault();
            onNavigate({ page: 'saved' });
          }}
        >
          书架
        </a>
      </nav>
    </>
  );
}
