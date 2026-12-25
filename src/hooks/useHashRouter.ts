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
      mode: params.get('mode') === 'local' ? 'local' : 'openalex',
      tag: params.get('tag') || undefined,
      discipline: params.get('discipline') || 'all',
    };
  }
  if (pathPart.startsWith('paper/')) {
    const id = decodeURIComponent(pathPart.slice('paper/'.length));
    if (id) return { page: 'paper', id };
  }
  if (pathPart === 'topics') return { page: 'topics' };
  if (pathPart.startsWith('topic/')) {
    const id = decodeURIComponent(pathPart.slice('topic/'.length));
    if (id) return { page: 'topic', id };
  }
  if (pathPart === 'saved') return { page: 'saved' };

  return { page: 'home' };
}

export function buildHash(route: RouteState): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'explore': {
      const params = new URLSearchParams();
      if (route.query) params.set('q', route.query);
      if (route.mode === 'local') params.set('mode', 'local');
      if (route.tag) params.set('tag', route.tag);
      if (route.discipline && route.discipline !== 'all') params.set('discipline', route.discipline);
      const qs = params.toString();
      return qs ? `#/explore?${qs}` : '#/explore';
    }
    case 'paper':
      return `#/paper/${encodeURIComponent(route.id)}`;
    case 'topics':
      return '#/topics';
    case 'topic':
      return `#/topic/${encodeURIComponent(route.id)}`;
    case 'saved':
      return '#/saved';
  }
}

export function useHashRouter() {
  const [route, setRoute] = useState<RouteState>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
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
