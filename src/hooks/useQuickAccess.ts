import { createContext, useContext, useLayoutEffect, type RefObject } from 'react';
import type { Paper } from '../types/paper';

export type Shortcut = { label: string; words?: string; run: () => void };
export type GraphCommands = {
  papers: Paper[];
  locate: (id: string) => void;
  actions: Shortcut[];
};

export const QuickAccess = createContext<{ open: () => void; graph: RefObject<GraphCommands | null> } | null>(
  null
);

export function useQuickAccess() {
  const access = useContext(QuickAccess);
  if (!access) throw new Error('QuickAccess provider is missing');
  return access;
}

// Keep the graph controls local to their workspace. Only read their latest
// callbacks on demand, without repainting the navbar when a node is hovered.
export function useGraphCommands(commands: GraphCommands) {
  const { graph, open } = useQuickAccess();
  useLayoutEffect(() => {
    graph.current = commands;
    return () => {
      graph.current = null;
    };
  }, [graph, commands]);
  return open;
}
