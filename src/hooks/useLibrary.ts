import { useSyncExternalStore } from 'react';
import { CATALOG_PAPERS, hydratePaper } from '../data/catalog';
import { DOMAINS } from '../data/domains';
import type { DomainId, Paper } from '../types/paper';

const STORAGE_KEY = 'paperlens.library.v1';
const catalog = new Map(CATALOG_PAPERS.map((paper) => [paper.id, paper]));

function serialize(paper: Paper) {
  if (catalog.has(paper.id)) return paper.id;
  // Store only what the graph and abstract view need, never a full graph or a generated lab.
  const {
    id,
    title,
    authors,
    year,
    date,
    venue,
    category,
    tags,
    cites,
    brief,
    intuition,
    doi,
    absUrl,
    pdfUrl,
    isOpenAccess,
  } = paper;
  return {
    id,
    title,
    authors,
    year,
    date,
    venue,
    category,
    tags,
    cites,
    brief,
    intuition,
    doi,
    absUrl,
    pdfUrl,
    isOpenAccess,
  };
}

function webLink(value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  try {
    const link = new URL(value);
    if (link.protocol === 'https:' || link.protocol === 'http:') return link.href;
  } catch {
    // A broken publisher link shouldn't prevent the rest of the paper from opening.
  }
}

function restore(value: unknown): Paper | undefined {
  if (typeof value === 'string') return catalog.get(value);
  if (!value || typeof value !== 'object') return;
  const record = value as Record<string, unknown>;
  const { id, title, authors, year, venue, category, tags, cites } = record;
  if (
    typeof id !== 'string' ||
    !/^(doi|doaj|epmc|cr):[^\u0000-\u001f\ud800-\udfff]+$/u.test(id) ||
    typeof title !== 'string' ||
    !title.trim() ||
    typeof venue !== 'string' ||
    typeof year !== 'number' ||
    !Number.isInteger(year) ||
    year < 1 ||
    year > 9999 ||
    typeof category !== 'string' ||
    !Object.hasOwn(DOMAINS, category) ||
    !Array.isArray(authors) ||
    !authors.length ||
    !authors.every((s) => typeof s === 'string') ||
    !Array.isArray(tags) ||
    !tags.every((s) => typeof s === 'string') ||
    typeof cites !== 'number' ||
    !Number.isFinite(cites) ||
    cites < 0
  )
    return;
  if (catalog.has(id.toLowerCase())) return catalog.get(id.toLowerCase());
  // Reconstruct an external record with safe defaults, ignoring any extra persisted fields.
  const brief = typeof record.brief === 'string' ? record.brief : '';
  return hydratePaper({
    id,
    title,
    authors,
    year,
    venue,
    category: category as DomainId,
    tags,
    cites,
    brief,
    date: typeof record.date === 'string' ? record.date : String(year),
    intuition: typeof record.intuition === 'string' ? record.intuition : brief,
    doi: typeof record.doi === 'string' ? record.doi : undefined,
    absUrl: webLink(record.absUrl),
    pdfUrl: webLink(record.pdfUrl),
    isOpenAccess: record.isOpenAccess === true,
    source: 'openalex',
    history: {},
    level: cites > 500 ? '进阶' : '深入',
    pages: 0,
    labType: 'anatomy',
    labCaption: '',
    keyTakeaways: [],
    architecture: [],
    benchmarks: [],
    paradigmShift: { before: '', after: '' },
    formula: { title: '', tokens: [], intuition: '' },
    critique: { strengths: [], limitations: [], evolution: [] },
    readingRoadmap: [],
    constellation: [],
  });
}

function readLibrary(): Paper[] {
  try {
    const records: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    const papers = new Map<string, Paper>();
    if (Array.isArray(records)) {
      for (const record of records) {
        const paper = restore(record);
        if (paper && !papers.has(paper.id)) papers.set(paper.id, paper);
      }
    }
    return [...papers.values()];
  } catch {
    return [];
  }
}

let saved = readLibrary();
const listeners = new Set<() => void>();

function publish(next: Paper[]) {
  saved = next;
  listeners.forEach((notify) => notify());
}

function onStorage(event: StorageEvent) {
  if (event.key === STORAGE_KEY || event.key === null) publish(readLibrary());
}

function subscribe(notify: () => void) {
  if (!listeners.size) {
    window.addEventListener('storage', onStorage);
    saved = readLibrary();
  }
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (!listeners.size) window.removeEventListener('storage', onStorage);
  };
}

export function useLibrary(): Paper[] {
  return useSyncExternalStore(subscribe, () => saved);
}

export function getSavedPaper(id: string): Paper | undefined {
  return (listeners.size ? saved : readLibrary()).find((paper) => paper.id === id);
}

export function setPaperSaved(paper: Paper, keep: boolean): boolean {
  // Read again before writing so recent edits in another tab survive.
  const rest = readLibrary().filter((item) => item.id !== paper.id);
  const next = keep ? [paper, ...rest] : rest;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next.map(serialize)));
  } catch {
    return false;
  }
  publish(next);
  return true;
}
