import type { Paper } from '../types/paper';

const KEYS = {
  saved: 'paperlens.saved',
  read: 'paperlens.read',
  compare: 'paperlens.compare',
  theme: 'paperlens.theme',
  roadmap: 'paperlens.roadmap',
  notes: 'paperlens.notes',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export const storage = {
  getSaved: (): string[] => readJson<string[]>(KEYS.saved, ['1706.03762', '2501.12948']),
  setSaved: (ids: string[]) => writeJson(KEYS.saved, ids),

  getRead: (): string[] => readJson<string[]>(KEYS.read, []),
  setRead: (ids: string[]) => writeJson(KEYS.read, ids),

  getCompare: (): string[] => readJson<string[]>(KEYS.compare, []),
  setCompare: (ids: string[]) => writeJson(KEYS.compare, ids.slice(0, 4)),

  getTheme: (): 'light' | 'dark' => {
    try {
      const val = localStorage.getItem(KEYS.theme);
      if (val === 'dark' || val === 'light') return val;
      if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
    } catch {
      // ignore
    }
    return 'light';
  },
  setTheme: (theme: 'light' | 'dark') => {
    try {
      localStorage.setItem(KEYS.theme, theme);
    } catch {
      // ignore
    }
  },

  getRoadmap: (): Record<string, string[]> => readJson<Record<string, string[]>>(KEYS.roadmap, {}),
  setRoadmap: (map: Record<string, string[]>) => writeJson(KEYS.roadmap, map),

  getNotes: (): Record<string, string> => readJson<Record<string, string>>(KEYS.notes, {}),
  setNotes: (map: Record<string, string>) => writeJson(KEYS.notes, map),
};

export function formatBibTeX(paper: Paper): string {
  const key = paper.id.replace(/[^a-zA-Z0-9]/g, '');
  const authors = paper.authors.join(' and ');
  const isArxiv = !paper.id.startsWith('W');
  return `@article{paperlens${key},
  title   = {${paper.title}},
  author  = {${authors}},
  year    = {${paper.year}},
  journal = {${paper.venue}}${isArxiv ? `,\n  eprint  = {${paper.id}},\n  archivePrefix = {arXiv}` : ''}
}`;
}

export function formatAPA(paper: Paper): string {
  const authorText =
    paper.authors.length > 3
      ? `${paper.authors.slice(0, 3).join(', ')}, et al.`
      : paper.authors.join(', ');
  const url = paper.absUrl || `https://arxiv.org/abs/${paper.id}`;
  return `${authorText} (${paper.year}). ${paper.title}. ${paper.venue}. ${url}`;
}

export function formatMarkdown(paper: Paper): string {
  const url = paper.absUrl || `https://arxiv.org/abs/${paper.id}`;
  return `- **${paper.title}** (${paper.venue}, ${paper.year}) — ${paper.brief} [链接](${url})`;
}
