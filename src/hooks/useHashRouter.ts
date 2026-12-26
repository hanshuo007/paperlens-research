import { useCallback, useEffect, useState } from 'react';
import type { RouteState } from '../types/paper';

export function parseHash(hash: string): RouteState {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) return { page: 'home' };

  const [pathPart, queryPart] = cleaned.split('?');
  const params = new URLSearchParams(queryPart || '');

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
  const [route, setRoute] = useState<RouteState>(() => parseHash(window.location.hash));

  useEffect(() => {
    const markEntry = (fromPaperLens: boolean) => {
      if (!window.history.state) window.history.replaceState({ fromPaperLens }, '');
    };
    markEntry(false);
    const onHashChange = () => {
      markEntry(true);
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: RouteState) => {
    const target = buildHash(next);
    if (window.location.hash === target) {
      setRoute(next);
    } else {
      window.location.hash = target;
    }
  }, []);

  return { route, navigate };
}
