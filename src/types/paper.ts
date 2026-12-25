export type DomainId =
  | 'llm'
  | 'nlp'
  | 'cv'
  | 'multimodal'
  | 'generative'
  | 'ml'
  | 'rl'
  | 'graph'
  | 'systems'
  | 'biomed'
  | 'physics'
  | 'math'
  | 'chemistry'
  | 'economics'
  | 'earth'
  | 'literature'
  | 'philosophy'
  | 'psychology'
  | 'humanities';

export type Difficulty = '入门' | '进阶' | '深入';

export type LabType =
  | 'attention'
  | 'diffusion'
  | 'residual'
  | 'rag'
  | 'lora-systems'
  | 'clip'
  | 'rl-reasoning'
  | 'anatomy';

export interface DomainInfo {
  id: DomainId;
  label: string;
  shortLabel: string;
  color: string;
  softBg: string;
  darkSoftBg: string;
  darkColor: string;
  description: string;
}

export interface DisciplineFilter {
  id: string;
  label: string;
  conceptIds: string; // OpenAlex concept IDs joined by '|'
  domainFallback: DomainId;
}

export interface FormulaToken {
  text: string;
  symbol?: string;
  name?: string;
  meaning?: string;
  shape?: string;
}

export interface ArchitectureStage {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  detail: string;
  ioMeta: string;
}

export interface BenchmarkItem {
  task: string;
  score: string;
  delta: string;
}

export interface ReadingStep {
  id: string;
  chapter: string;
  minutes: number;
  priority: '必读' | '精读' | '选读';
  tip: string;
}

export interface ConstellationLink {
  id: string;
  title?: string;
  relation: 'foundation' | 'peer' | 'descendant';
  label: string;
}

export interface PaperCritique {
  strengths: string[];
  limitations: string[];
  evolution: string[];
}

export interface RawPaper {
  id: string;
  title: string;
  authors: string[];
  date: string;
  year: number;
  venue: string;
  category: DomainId;
  tags: string[];
  level: Difficulty;
  pages: number;
  brief: string;
  code?: string;
  openAlexId?: string;
  doi?: string;
  isOpenAccess?: boolean;
  oaUrl?: string;
  relatedWorkIds?: string[];
  pdfUrl?: string;
  absUrl?: string;
  source?: 'curated' | 'openalex';
  cites: number;
  history: Record<string, number>;
  labType: LabType;
  labCaption: string;
  intuition: string;
  paradigmShift: {
    beforeLabel?: string;
    before: string;
    afterLabel?: string;
    after: string;
  };
  keyTakeaways: string[];
  architecture: ArchitectureStage[];
  formula: {
    title: string;
    tokens: FormulaToken[];
    intuition: string;
  };
  benchmarks: BenchmarkItem[];
  critique: PaperCritique;
  readingRoadmap: ReadingStep[];
  constellation: ConstellationLink[];
}

export interface Paper extends RawPaper {
  impactScore: number;
  cites2026: number;
  readingMinutes: number;
}

export interface TopicCollection {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  paperIds: string[];
}

export interface SearchFilters {
  query: string;
  domains: DomainId[];
  disciplineId: string;
  yearFrom: number;
  yearTo: number;
  levels: Difficulty[];
  minCites: number;
  hasCode: boolean;
  openAccessOnly: boolean;
  sortBy: 'recommended' | 'impact' | 'cites' | 'cites2026' | 'newest' | 'fastest' | 'easiest';
}

export type RouteState =
  | { page: 'home' }
  | { page: 'explore'; query: string; mode: 'local' | 'openalex'; tag?: string; discipline?: string }
  | { page: 'paper'; id: string }
  | { page: 'topics' }
  | { page: 'topic'; id: string }
  | { page: 'saved' };
