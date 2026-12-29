import records from './edition.json';
import topics from './topics.json';
import type { DomainId, RawPaper } from '../types/paper';

/** Crossref snapshot. Each note has a Chinese working title, explanation and reading question.
 * The topic index is editorial. Only the DOI matches in references are bibliographic links.
 */
export const EDITION_DATE = '2026-12-29';
export const TOPICS: Record<string, string[]> = topics;
export const topicNames = Object.keys(TOPICS);

const subjects = new Map<string, string[]>();
for (const [name, members] of Object.entries(TOPICS)) {
  for (const id of members) subjects.set(id, [...(subjects.get(id) ?? []), name]);
}
export function topicsFor(id: string) {
  return subjects.get(id) ?? [];
}

export const ADDITIONS: RawPaper[] = records.map((record) => {
  const { doi, title, authors, date, venue, category, titleZh, keywords, brief, example, question, cites } =
    record;
  const id = 'doi:' + doi.toLowerCase();
  return {
    id,
    doi,
    title,
    authors,
    date,
    venue,
    year: Number(date.slice(0, 4)),
    category: category as DomainId,
    tags: keywords,
    brief,
    intuition: example,
    digest: { titleZh, question, references: record.references ?? [], topics: topicsFor(id) },
    cites,
    history: {},
    isOpenAccess: record.open ?? false,
    pages: record.pages ?? 0,
    level: '进阶',
    source: 'curated',
    // Short readings have no interactive lab, formula panels or estimated yearly citations.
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
  };
});
