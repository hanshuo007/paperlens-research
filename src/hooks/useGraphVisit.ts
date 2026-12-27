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

// Only a key goes into browser history. Keep high-frequency camera updates in
// memory and distinguish separate visits to the same paper, including A → B → A.
const visits = new Map<string, GraphVisit>();

function remember(visit: GraphVisit) {
  visits.delete(visit.key);
  visits.set(visit.key, visit);
  if (visits.size > 40) visits.delete(visits.keys().next().value!);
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
    const existing = visits.get(history.state?.graphVisit);
    if (existing) return existing;
    const params = new URLSearchParams(location.hash.split('?')[1]);
    const a = params.get('a');
    const b = params.get('b');
    return {
      key: crypto.randomUUID(),
      trail: [],
      layout: params.get('layout') === 'time' ? 'time' : 'orbit',
      expanded: false,
      pair: a && b && a !== b ? { a, b } : null,
    };
  });
  useLayoutEffect(() => {
    remember(visit);
    if (history.state?.graphVisit !== visit.key) {
      history.replaceState({ ...history.state, graphVisit: visit.key }, '');
    }
  }, [visit]);
  return visit;
}
