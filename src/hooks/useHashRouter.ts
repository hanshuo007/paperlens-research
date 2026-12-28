import { useCallback, useEffect, useState } from 'react';
import type { RouteState } from '../types/paper';

export function parseHash(hash: string): RouteState {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) return { page: 'home' };

  const [pathPart, queryPart] = cleaned.split('?');
  const params = new URLSearchParams(queryPart || '');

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
      setPaperKey(history.state?.graphVisit || location.hash);
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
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
