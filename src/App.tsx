import { Check } from 'lucide-react';
import { lazy, Suspense, useLayoutEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { useHashRouter } from './hooks/useHashRouter';
import { ExplorePage } from './pages/ExplorePage';
import { HomeSearchPage } from './pages/HomeSearchPage';
import { storage } from './utils/storage';

const PaperShowcasePage = lazy(() => import('./pages/PaperShowcasePage'));

export function App() {
  const { route, navigate, paperKey } = useHashRouter();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => storage.getTheme());
  const [toast, setToast] = useState<string | null>(null);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    storage.setTheme(theme);
  }, [theme]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  return (
    <>
      <Navbar
        route={route}
        theme={theme}
        onNavigate={navigate}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      {route.page === 'home' && <HomeSearchPage theme={theme} onNavigate={navigate} />}

      {route.page === 'explore' && (
        <ExplorePage
          initialQuery={route.query}
          initialDiscipline={route.discipline}
          theme={theme}
          onNavigate={navigate}
        />
      )}

      {route.page === 'paper' && (
        <Suspense fallback={<div className="empty-state">正在打开论文…</div>}>
          <PaperShowcasePage
            key={paperKey}
            paperId={route.id}
            read={route.read}
            theme={theme}
            onNavigate={navigate}
            onNotify={notify}
          />
        </Suspense>
      )}

      {toast && (
        <div className="pl-toast" role="status" aria-live="polite">
          <Check size={14} /> {toast}
        </div>
      )}
    </>
  );
}
