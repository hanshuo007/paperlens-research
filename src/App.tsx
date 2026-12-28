import { Check, Loader2 } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useInsertionEffect, useMemo, useRef, useState } from 'react';
import { Navbar } from './components/Navbar';
import { useHashRouter } from './hooks/useHashRouter';
import { QuickAccess, type GraphCommands, type Shortcut } from './hooks/useQuickAccess';
import { HomeSearchPage } from './pages/HomeSearchPage';
import { storage } from './utils/storage';

const GalleryPage = lazy(() => import('./pages/GalleryPage'));
const PaperShowcasePage = lazy(() => import('./pages/PaperShowcasePage'));
const QuickSearch = lazy(() => import('./components/QuickSearch'));
const LibraryPage = lazy(() => import('./pages/LibraryPage').then((mod) => ({ default: mod.LibraryPage })));
const ExplorePage = lazy(() => import('./pages/ExplorePage').then((mod) => ({ default: mod.ExplorePage })));

export function App() {
  const { route, navigate, paperKey } = useHashRouter();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => storage.getTheme());
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState(false);
  const graph = useRef<GraphCommands | null>(null);
  const access = useMemo(() => ({ graph, open: () => setSearch(true) }), []);
  const close = useCallback(() => setSearch(false), []);
  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  const actions: Shortcut[] = [
    { label: '浏览文献目录', words: 'catalog explore', run: () => navigate({ page: 'explore', query: '' }) },
    ...(route.page !== 'gallery'
      ? [
          {
            label: '进入图版展厅',
            words: 'gallery art 海报',
            run: () => navigate({ page: 'gallery', index: 0 }),
          },
        ]
      : []),
    { label: '打开我的收藏', words: 'library saved', run: () => navigate({ page: 'library' }) },
    ...(!graph.current
      ? [
          {
            label: '打开关系星图',
            words: 'graph',
            run: () => navigate({ page: 'paper', id: route.page === 'paper' ? route.id : '1706.03762' }),
          },
        ]
      : []),
    {
      label: theme === 'light' ? '切换深色模式' : '切换浅色模式',
      words: '夜间 theme dark light',
      run: toggleTheme,
    },
    ...(route.page !== 'home'
      ? [{ label: '回到首页', words: 'home', run: () => navigate({ page: 'home' }) }]
      : []),
  ];

  // Canvas layouts read the active theme tokens before their first draw.
  useInsertionEffect(() => {
    document.documentElement.dataset.theme = theme;
    storage.setTheme(theme);
  }, [theme]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.isComposing || e.altKey || e.shiftKey) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearch((s) => !s);
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <QuickAccess.Provider value={access}>
      {route.page !== 'gallery' && <Navbar route={route} theme={theme} onToggleTheme={toggleTheme} />}
      <Suspense
        fallback={
          <div role="status" className="empty-state">
            <Loader2 className="spin" size={18} />
            正在载入…
          </div>
        }
      >
        {route.page === 'gallery' && (
          <GalleryPage initial={route} theme={theme} onToggleTheme={toggleTheme} />
        )}
        {route.page === 'home' && <HomeSearchPage theme={theme} onNavigate={navigate} />}
        {route.page === 'explore' && (
          <ExplorePage
            initialQuery={route.query}
            initialDiscipline={route.discipline}
            theme={theme}
            onNavigate={navigate}
          />
        )}
        {route.page === 'library' && <LibraryPage onNotify={setToast} />}
        {route.page === 'paper' && (
          <PaperShowcasePage
            key={paperKey}
            paperId={route.id}
            read={route.read}
            theme={theme}
            onNavigate={navigate}
            onNotify={setToast}
          />
        )}
      </Suspense>
      {search && (
        <Suspense fallback={null}>
          <QuickSearch graph={graph.current} actions={actions} navigate={navigate} close={close} />
        </Suspense>
      )}
      {toast && (
        <div className="pl-toast" role="status" aria-live="polite">
          <Check size={14} /> {toast}
        </div>
      )}
    </QuickAccess.Provider>
  );
}
