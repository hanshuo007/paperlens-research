import { Bookmark, Moon, Search, Sun } from 'lucide-react';
import { useQuickAccess } from '../hooks/useQuickAccess';
import type { RouteState } from '../types/paper';

interface NavbarProps {
  route: RouteState;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function Navbar({ route, theme, onToggleTheme }: NavbarProps) {
  const isGraph = route.page === 'paper' && !route.read;
  const themeTitle = theme === 'dark' ? '切换浅色模式' : '切换深色模式';
  const { open } = useQuickAccess();
  const apple = /Mac|iPad|iPhone/.test(navigator.platform);
  return (
    <header className={'pl-nav' + (isGraph ? ' is-paper' : '')}>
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
        <nav className="pl-nav-links" aria-label="主导航">
          <a href="#/" aria-current={route.page === 'home' ? 'page' : undefined}>
            首页
          </a>
          <a
            href="#/explore"
            aria-label="文献目录"
            aria-current={route.page === 'explore' ? 'page' : undefined}
          >
            <span>文献</span>目录
          </a>
          <a
            href={
              isGraph
                ? location.hash
                : route.page === 'paper'
                  ? '#/paper/' + encodeURIComponent(route.id)
                  : '#/paper/1706.03762'
            }
            onClick={(e) => {
              if (isGraph && !e.ctrlKey && !e.metaKey) e.preventDefault();
            }}
            aria-label="关系星图"
            aria-current={route.page === 'paper' ? 'page' : undefined}
          >
            <span>关系</span>星图
          </a>
          <a
            href="#/library"
            title="我的收藏"
            aria-label="我的收藏"
            aria-current={route.page === 'library' ? 'page' : undefined}
          >
            <Bookmark size={17} aria-hidden="true" />
            <span>我的收藏</span>
          </a>
        </nav>
        <div className="pl-nav-actions">
          <button
            type="button"
            className="pl-nav-search"
            onClick={open}
            aria-label="快捷查找"
            aria-haspopup="dialog"
            aria-keyshortcuts="Control+k Meta+k"
          >
            <Search size={17} aria-hidden="true" />
            <span>快捷查找</span>
            <kbd>{apple ? '⌘ K' : 'Ctrl K'}</kbd>
          </button>
          <button
            type="button"
            className="pl-icon-btn"
            onClick={onToggleTheme}
            aria-label={themeTitle}
            title={themeTitle}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
}
