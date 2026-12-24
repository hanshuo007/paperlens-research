import type { Paper, RawPaper } from '../types/paper';
import { PAPERS_PART_1 } from './papersPart1';
import { PAPERS_PART_2 } from './papersPart2';

const ALL_RAW_PAPERS: RawPaper[] = [...PAPERS_PART_1, ...PAPERS_PART_2];

const PEAK_TOTAL_CITES = Math.max(...ALL_RAW_PAPERS.map((p) => p.cites), 1);
const PEAK_2026_CITES = Math.max(...ALL_RAW_PAPERS.map((p) => p.history['2026'] ?? 0), 1);

export function computeImpactScore(cites: number, cites2026: number): number {
  const totalPart = Math.log1p(Math.max(0, cites)) / Math.log1p(PEAK_TOTAL_CITES);
  const recentPart = Math.log1p(Math.max(0, cites2026)) / Math.log1p(PEAK_2026_CITES);
  const score = 6 * totalPart + 4 * recentPart;
  return Math.round(Math.min(10, Math.max(0, score)) * 10) / 10;
}

export function hydratePaper(raw: RawPaper): Paper {
  const cites2026 = raw.history['2026'] ?? 0;
  return {
    ...raw,
    cites2026,
    impactScore: computeImpactScore(raw.cites, cites2026),
    readingMinutes: Math.max(10, Math.round(raw.pages * 1.8)),
    source: raw.source ?? 'curated',
    pdfUrl: raw.pdfUrl ?? (raw.id.startsWith('W') ? undefined : `https://arxiv.org/pdf/${raw.id}`),
    absUrl: raw.absUrl ?? (raw.id.startsWith('W') ? `https://openalex.org/${raw.id}` : `https://arxiv.org/abs/${raw.id}`),
  };
}

export const CATALOG_PAPERS: Paper[] = ALL_RAW_PAPERS.map(hydratePaper);

export const PAPER_MAP: Record<string, Paper> = Object.fromEntries(
  CATALOG_PAPERS.map((p) => [p.id, p])
);

export const FEATURED_SHOWCASE_IDS: string[] = [
  '1706.03762', // Attention Is All You Need
  '2501.12948', // DeepSeek-R1
  '2006.11239', // DDPM
  '2106.09685', // LoRA
];

export const CATALOG_STATS = {
  asOf: '2026-12-24',
  count: CATALOG_PAPERS.length,
  peakTotalCites: PEAK_TOTAL_CITES,
  peak2026Cites: PEAK_2026_CITES,
  years: [2014, 2015, 2016, 2017, 2018, 2020, 2021, 2022, 2023, 2024, 2025],
};

export function getPaperById(id: string): Paper | undefined {
  return PAPER_MAP[id];
}
