import type { Paper } from '../types/paper';

const THEME_KEY = 'paperlens.theme.v3';

export const storage = {
  getTheme: (): 'light' | 'dark' => {
    try {
      const val = localStorage.getItem(THEME_KEY);
      if (val === 'dark' || val === 'light') return val;
    } catch {
      // ignore
    }
    return 'light';
  },
  setTheme: (theme: 'light' | 'dark') => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  },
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
