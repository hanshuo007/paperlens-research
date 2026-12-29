import type { Paper, RawPaper } from '../types/paper';
import { ADDITIONS, EDITION_DATE } from './edition';
import { PAPERS_PART_1 } from './papersPart1';
import { PAPERS_PART_2 } from './papersPart2';
import { PAPERS_PART_3 } from './papersPart3';
import { PAPERS_PART_4 } from './papersPart4';

const ALL_RAW_PAPERS: RawPaper[] = [
  ...PAPERS_PART_1,
  ...PAPERS_PART_2,
  ...PAPERS_PART_3,
  ...PAPERS_PART_4,
  ...ADDITIONS,
];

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
  const isExternalId = raw.id.startsWith('W') || raw.id.startsWith('doi:') || raw.source === 'openalex';
  return {
    ...raw,
    cites2026,
    impactScore: computeImpactScore(raw.cites, cites2026),
    readingMinutes: Math.max(8, Math.round(raw.pages * 1.8)),
    source: raw.source ?? 'curated',
    isOpenAccess: raw.isOpenAccess ?? !isExternalId,
    pdfUrl: raw.pdfUrl ?? (isExternalId ? undefined : `https://arxiv.org/pdf/${raw.id}`),
    absUrl:
      raw.absUrl ??
      (raw.doi
        ? `https://doi.org/${raw.doi}`
        : raw.source === 'openalex'
          ? undefined
          : isExternalId
            ? `https://openalex.org/${raw.id}`
            : `https://arxiv.org/abs/${raw.id}`),
  };
}

export const CATALOG_PAPERS: Paper[] = ALL_RAW_PAPERS.map(hydratePaper);

export const PAPER_MAP: Record<string, Paper> = Object.fromEntries(CATALOG_PAPERS.map((p) => [p.id, p]));

/* Multidisciplinary flagship picks shown cleanly on the standalone homepage dock */
export const FEATURED_SHOWCASE_IDS: string[] = [
  '1706.03762', // Attention Is All You Need (CS/NLP)
  'W3177828909', // AlphaFold 2 (BioMed / AI4Science)
  '2501.12948', // DeepSeek-R1 (LLM)
  'W2280200303', // Gravitational Waves LIGO (Physics)
];

const YEAR_SET = new Set(CATALOG_PAPERS.map((p) => p.year).filter((y) => y >= 2012));
const SORTED_YEARS = Array.from(YEAR_SET).sort((a, b) => a - b);

export const CATALOG_STATS = {
  asOf: EDITION_DATE,
  additions: ADDITIONS.length,
  count: CATALOG_PAPERS.length,
  peakTotalCites: PEAK_TOTAL_CITES,
  peak2026Cites: PEAK_2026_CITES,
  years: SORTED_YEARS.length
    ? SORTED_YEARS
    : [2014, 2015, 2016, 2017, 2018, 2020, 2021, 2022, 2023, 2024, 2025],
};

export function getPaperById(id: string): Paper | undefined {
  return PAPER_MAP[id];
}
