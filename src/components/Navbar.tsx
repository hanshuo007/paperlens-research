import { Bookmark, Compass, Layers, Moon, Scale, Search, Sparkles, Sun, Info } from 'lucide-react';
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
            <span className="pl-brand-mark" aria-hidden="true">
              <Sparkles size={18} />
            </span>
            <span className="pl-brand-text">
              <span>PaperLens</span>
              <span className="pl-brand-badge">2.0</span>
            </span>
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
              <Search size={14} /> 搜索首页
            </a>
            <a
              href="#/explore"
              className={`pl-nav-link ${route.page === 'explore' || route.page === 'paper' ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ page: 'explore', query: '', mode: 'local' });
              }}
            >
              <Compass size={14} /> 论文探索
            </a>
            <a
              href="#/topics"
              className={`pl-nav-link ${route.page === 'topics' || route.page === 'topic' ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ page: 'topics' });
              }}
            >
              <Layers size={14} /> 精选专题
            </a>
            <a
              href="#/saved"
              className={`pl-nav-link ${route.page === 'saved' ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate({ page: 'saved' });
              }}
            >
              <Bookmark size={14} /> 我的收藏
              {savedCount > 0 && <span style={{ fontSize: '0.72rem', opacity: 0.72 }}>({savedCount})</span>}
            </a>
          </nav>

          <div className="pl-nav-tools">
            <button type="button" className="pl-tool-btn" onClick={onOpenMetrics} title="指标说明">
              <Info size={14} />
              <span className="label-hide-sm">指标说明</span>
            </button>

            <button
              type="button"
              className={`pl-tool-btn ${compareCount > 0 ? 'has-count' : ''}`}
              onClick={onOpenCompare}
              title="论文横向对比"
            >
              <Scale size={14} />
              <span className="label-hide-sm">对比</span>
              <span className="pl-count-pill">{compareCount}</span>
            </button>

            <button
              type="button"
              className="pl-icon-btn"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
              title={theme === 'dark' ? '切换浅色科研编辑风格' : '切换深空玻璃拟态主题'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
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
          <Search size={18} />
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
          <Compass size={18} />
          <span>探索</span>
        </a>
        <a
          href="#/topics"
          className={route.page === 'topics' || route.page === 'topic' ? 'is-active' : ''}
          onClick={(e) => {
            e.preventDefault();
            onNavigate({ page: 'topics' });
          }}
        >
          <Layers size={18} />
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
          <Bookmark size={18} />
          <span>收藏</span>
        </a>
      </nav>
    </>
  );
}
