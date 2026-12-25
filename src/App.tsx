import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CompareBar } from './components/CompareBar';
import { CompareModal } from './components/CompareModal';
import { MetricsModal } from './components/MetricsModal';
import { Navbar } from './components/Navbar';
import { getPaperById } from './data/catalog';
import { useHashRouter } from './hooks/useHashRouter';
import { ExplorePage } from './pages/ExplorePage';
import { HomeSearchPage } from './pages/HomeSearchPage';
import { PaperShowcasePage } from './pages/PaperShowcasePage';
import { SavedPage } from './pages/SavedPage';
import { TopicsPage } from './pages/TopicsPage';
import { getCachedOpenAlexPaper } from './utils/search';
import { storage } from './utils/storage';

export function App() {
  const { route, navigate } = useHashRouter();

  const [theme, setTheme] = useState<'light' | 'dark'>(() => storage.getTheme());
  const [savedIds, setSavedIds] = useState<string[]>(() => storage.getSaved());
  const [readIds, setReadIds] = useState<string[]>(() => storage.getRead());
  const [compareIds, setCompareIds] = useState<string[]>(() => storage.getCompare());
  const [roadmap, setRoadmap] = useState<Record<string, string[]>>(() => storage.getRoadmap());
  const [notes, setNotes] = useState<Record<string, string>>(() => storage.getNotes());

  const [compareOpen, setCompareOpen] = useState(false);
  const [metricsOpen, setMetricsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    storage.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCompareOpen(false);
        setMetricsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      storage.setSaved(next);
      notify(prev.includes(id) ? '已取消收藏' : '已加入我的收藏');
      return next;
    });
  };

  const toggleRead = (id: string) => {
    setReadIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      storage.setRead(next);
      notify(prev.includes(id) ? '已取消已读标记' : '已标记为读完 ✓');
      return next;
    });
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((x) => x !== id);
        storage.setCompare(next);
        return next;
      }
      if (prev.length >= 4) {
        notify('最多同时对比 4 篇论文');
        return prev;
      }
      const next = [...prev, id];
      storage.setCompare(next);
      notify(`已加入对比（${next.length} / 4）`);
      return next;
    });
  };

  const clearCompare = () => {
    setCompareIds([]);
    storage.setCompare([]);
  };

  const toggleRoadmapStep = (paperId: string, stepId: string) => {
    setRoadmap((prev) => {
      const cur = prev[paperId] || [];
      const updated = cur.includes(stepId) ? cur.filter((x) => x !== stepId) : [...cur, stepId];
      const next = { ...prev, [paperId]: updated };
      storage.setRoadmap(next);
      return next;
    });
  };

  const saveNote = (paperId: string, text: string) => {
    setNotes((prev) => {
      const next = { ...prev, [paperId]: text };
      storage.setNotes(next);
      return next;
    });
  };

  const comparePapers = compareIds
    .map((id) => getPaperById(id) || getCachedOpenAlexPaper(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const showFloatingCompare = route.page !== 'paper' && route.page !== 'home';

  return (
    <>
      <Navbar
        route={route}
        theme={theme}
        compareCount={compareIds.length}
        savedCount={savedIds.length}
        onNavigate={navigate}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenCompare={() => setCompareOpen(true)}
        onOpenMetrics={() => setMetricsOpen(true)}
      />

      {route.page === 'home' && (
        <HomeSearchPage theme={theme} onNavigate={navigate} onOpenMetrics={() => setMetricsOpen(true)} />
      )}

      {route.page === 'explore' && (
        <ExplorePage
          initialQuery={route.query}
          initialMode={route.mode}
          initialTag={route.tag}
          initialDiscipline={route.discipline}
          theme={theme}
          savedIds={savedIds}
          compareIds={compareIds}
          onNavigate={navigate}
          onToggleSave={toggleSave}
          onToggleCompare={toggleCompare}
        />
      )}

      {route.page === 'paper' && (
        <PaperShowcasePage
          paperId={route.id}
          theme={theme}
          savedIds={savedIds}
          readIds={readIds}
          compareIds={compareIds}
          roadmapDone={roadmap[route.id] || []}
          noteText={notes[route.id] || ''}
          onNavigate={navigate}
          onToggleSave={toggleSave}
          onToggleRead={toggleRead}
          onToggleCompare={toggleCompare}
          onToggleRoadmapStep={toggleRoadmapStep}
          onSaveNote={saveNote}
          onNotify={notify}
        />
      )}

      {(route.page === 'topics' || route.page === 'topic') && (
        <TopicsPage
          topicId={route.page === 'topic' ? route.id : undefined}
          theme={theme}
          readIds={readIds}
          savedIds={savedIds}
          onNavigate={navigate}
          onToggleSave={toggleSave}
        />
      )}

      {route.page === 'saved' && (
        <SavedPage
          theme={theme}
          savedIds={savedIds}
          readIds={readIds}
          notes={notes}
          onNavigate={navigate}
          onToggleSave={toggleSave}
          onToggleRead={toggleRead}
          onNotify={notify}
        />
      )}

      {showFloatingCompare && (
        <CompareBar
          papers={comparePapers}
          onRemove={toggleCompare}
          onClear={clearCompare}
          onOpen={() => setCompareOpen(true)}
        />
      )}

      <CompareModal
        open={compareOpen}
        papers={comparePapers}
        onClose={() => setCompareOpen(false)}
        onOpenPaper={(id) => navigate({ page: 'paper', id })}
        onRemove={toggleCompare}
      />

      <MetricsModal open={metricsOpen} onClose={() => setMetricsOpen(false)} />

      {toast && (
        <div className="pl-toast" role="status" aria-live="polite">
          <Check size={14} /> {toast}
        </div>
      )}
    </>
  );
}
