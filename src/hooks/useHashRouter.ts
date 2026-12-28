import { useCallback, useEffect, useState } from 'react';
import type { RouteState } from '../types/paper';

export function parseHash(hash: string): RouteState {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) return { page: 'home' };

  const [pathPart, queryPart] = cleaned.split('?');
  const params = new URLSearchParams(queryPart || '');

  const gallery = /^gallery(?:\/([1-4]))?$/.exec(pathPart);
  if (gallery) {
    const value = (key: string, range: number) =>
      Math.max(-range, Math.min(range, Math.round(Number(params.get(key)) || 0)));
    return {
      page: 'gallery',
      index: Number(gallery[1] || 1) - 1,
      angle: value('angle', 360),
      aperture: value('fold', 100),
    };
  }
  if (pathPart === 'library') return { page: 'library' };
  if (pathPart === 'explore') {
    return {
      page: 'explore',
      query: params.get('q') || '',
      discipline: params.get('discipline') || 'all',
    };
  }
  if (pathPart.startsWith('paper/')) {
    const id = decodeURIComponent(pathPart.slice('paper/'.length));
    if (id) return { page: 'paper', id, read: params.get('view') === 'read' };
  }

  return { page: 'home' };
}

export function buildHash(route: RouteState): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'gallery': {
      const params = new URLSearchParams();
      if (route.angle) params.set('angle', String(Math.round(route.angle)));
      if (route.aperture) params.set('fold', String(Math.round(route.aperture)));
      return '#/gallery/' + (route.index + 1) + (params.size ? '?' + params : '');
    }
    case 'library':
      return '#/library';
    case 'explore': {
      const params = new URLSearchParams();
      if (route.query) params.set('q', route.query);
      if (route.discipline && route.discipline !== 'all') params.set('discipline', route.discipline);
      const qs = params.toString();
      return qs ? `#/explore?${qs}` : '#/explore';
    }
    case 'paper':
      return `#/paper/${encodeURIComponent(route.id)}${route.read ? '?view=read' : ''}`;
  }
}

export function goBack() {
  if (window.history.state?.fromPaperLens) window.history.back();
  else window.location.hash = '#/explore';
}

export function useHashRouter() {
  const [paperKey, setPaperKey] = useState<string>(() => history.state?.graphVisit || location.hash);
  const [route, setRoute] = useState<RouteState>(() => parseHash(window.location.hash));

  useEffect(() => {
    const markEntry = (fromPaperLens: boolean, fromGraph = false) => {
      if (!window.history.state) window.history.replaceState({ fromPaperLens, fromGraph }, '');
    };
    markEntry(false);
    const onHashChange = (event?: HashChangeEvent) => {
      const previous = event && parseHash(new URL(event.oldURL).hash);
      markEntry(true, previous?.page === 'paper' && !previous.read);
      const hash = location.hash;
      const target = parseHash(hash);
      const enter = previous?.page === 'home' && target.page === 'gallery';
      const leave = previous?.page === 'gallery' && target.page === 'home';
      if (leave) history.replaceState({ ...history.state, plate: previous }, '');
      const update = () => {
        if (location.hash !== hash) return;
        setPaperKey(history.state?.graphVisit || hash);
        setRoute(target);
        window.scrollTo({ top: 0, behavior: 'auto' });
      };
      if (
        !(enter || leave) ||
        !document.startViewTransition ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        return update();
      // Wait for the lazy route's first painted canvas. A slow connection
      // can fall back to ordinary navigation without delaying the page.
      document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            const selector = enter ? '.exhibit-art canvas' : '.home-portal .plate-globe';
            const observer = new MutationObserver(() => {
              if (document.querySelector(selector)) finish();
            });
            const timeout = window.setTimeout(finish, 360);
            function finish() {
              observer.disconnect();
              clearTimeout(timeout);
              resolve();
            }
            observer.observe(document.body, { childList: true, subtree: true });
            update();
          })
      );
    };
    // A trail can point back to a different visit to the very same URL.
    const onPop = (event: PopStateEvent) => {
      if (event.state?.graphVisit) onHashChange();
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  const navigate = useCallback((next: RouteState, graphVisit?: string) => {
    const target = buildHash(next);
    if (graphVisit) {
      window.history.pushState({ fromPaperLens: true, graphVisit }, '', target);
      setPaperKey(graphVisit);
      setRoute(next);
      window.scrollTo(0, 0);
    } else if (window.location.hash === target) {
      setRoute(next);
    } else {
      window.location.hash = target;
    }
  }, []);

  return { route, navigate, paperKey };
}
