import { useLayoutEffect, useState } from 'react';
import type { Layout, Positions } from '../components/showcase/graphLayout';
import type { Paper } from '../types/paper';
import type { StarLinkNode } from '../utils/search';
import type { GraphView } from './useGraphCamera';

export type Pair = { a: string; b: string };
type Stop = Pick<Paper, 'id' | 'title' | 'year'>;
export interface GraphVisit {
  key: string;
  trail: Stop[];
  layout: Layout;
  expanded: boolean;
  selected?: string;
  filter?: StarLinkNode['relation'] | 'all';
  year?: number;
  loadedNodes?: StarLinkNode[];
  pair?: Pair | null;
  slot?: keyof Pair;
  view?: { key: string; value: GraphView };
  points?: Positions;
  incoming?: Positions;
}

// Each browser entry has its own key, including repeat visits to the same paper.
const visits = new Map<string, GraphVisit>();
const limit = 40;
const storageKey = 'paperlens.graph-visits.v1';

type SavedVisit = Pick<
  GraphVisit,
  'key' | 'trail' | 'layout' | 'selected' | 'filter' | 'year' | 'pair' | 'slot' | 'view'
>;

function restore(key: string): GraphVisit | undefined {
  try {
    const saved: SavedVisit | null = JSON.parse(sessionStorage.getItem(storageKey + ':' + key) ?? 'null');
    if (!saved || saved.key !== key || !Array.isArray(saved.trail) || saved.trail.length > 25) return;
    const { trail, layout, selected, filter, year, pair, slot, view } = saved;
    if (layout !== 'orbit' && layout !== 'time') return;
    if (
      !trail.every(
        (step) => typeof step.id === 'string' && typeof step.title === 'string' && Number.isFinite(step.year)
      )
    )
      return;
    if (selected !== undefined && typeof selected !== 'string') return;
    if (year !== undefined && !Number.isInteger(year)) return;
    if (filter !== undefined && !['all', 'foundation', 'peer', 'descendant', 'cross'].includes(filter))
      return;
    if (slot !== undefined && slot !== 'a' && slot !== 'b') return;
    if (pair && (typeof pair.a !== 'string' || typeof pair.b !== 'string' || pair.a === pair.b)) return;
    if (view) {
      const { camera, offsets } = view.value;
      if (
        typeof view.key !== 'string' ||
        ![camera.x, camera.y, camera.k].every(Number.isFinite) ||
        camera.k <= 0
      )
        return;
      if (!Object.values(offsets).every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))) return;
    }
    return { key, trail, layout, selected, filter, year, pair, slot, view, expanded: false };
  } catch {
    // Storage may be disabled or an older entry may no longer be readable.
    return;
  }
}

// Checkpoint only when leaving the view. A pan can update the camera on every
// frame, and by unmount time history.state may already describe the next paper.
function checkpoint(visit: GraphVisit) {
  const { key, trail, layout, selected, filter, year, pair, slot, view } = visit;
  const saved: SavedVisit = { key, trail, layout, selected, filter, year, pair, slot, view };
  try {
    const name = storageKey + ':' + key;
    const data = JSON.stringify(saved);
    if (sessionStorage.getItem(name) === data) return;
    const index = JSON.parse(sessionStorage.getItem(storageKey) ?? '[]');
    const keys = Array.isArray(index) ? index.filter((k) => typeof k === 'string' && k !== key) : [];
    keys.push(key);
    while (keys.length > limit) sessionStorage.removeItem(storageKey + ':' + keys.shift());
    sessionStorage.setItem(storageKey, JSON.stringify(keys));
    sessionStorage.setItem(name, data);
  } catch {
    // The in-memory visit remains usable even with a full or denied store.
  }
}

function remember(visit: GraphVisit) {
  visits.delete(visit.key);
  visits.set(visit.key, visit);
  if (visits.size > limit) visits.delete(visits.keys().next().value!);
}

export function nextVisit(previous: GraphVisit, paper: Paper) {
  const key = crypto.randomUUID();
  const { id, title, year } = paper;
  remember({
    key,
    trail: [...previous.trail.slice(-24), { id, title, year }],
    layout: previous.layout,
    expanded: previous.expanded,
    incoming: previous.points,
  });
  return key;
}

export function useGraphVisit(): GraphVisit {
  const [visit] = useState<GraphVisit>(() => {
    const key = history.state?.graphVisit;
    const existing = typeof key === 'string' ? (visits.get(key) ?? restore(key)) : undefined;
    if (existing) return existing;
    const params = new URLSearchParams(location.hash.split('?')[1]);
    const a = params.get('a');
    const b = params.get('b');
    return {
      key: typeof key === 'string' ? key : crypto.randomUUID(),
      trail: [],
      layout: params.get('layout') === 'time' ? 'time' : 'orbit',
      expanded: false,
      pair: a && b && a !== b ? { a, b } : null,
    };
  });
  useLayoutEffect(() => {
    remember(visit);
    if (!history.state?.graphVisit) {
      history.replaceState({ ...history.state, graphVisit: visit.key }, '');
    }
    const save = () => checkpoint(visit);
    const onVisibility = () => {
      if (document.hidden) save();
    };
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onVisibility);
      save();
    };
  }, [visit]);
  return visit;
}
