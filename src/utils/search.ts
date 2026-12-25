import { hydratePaper } from '../data/catalog';
import { OPENALEX_DISCIPLINES } from '../data/domains';
import type { DomainId, LabType, Paper, RawPaper, SearchFilters } from '../types/paper';

const SYNONYMS: Record<string, string[]> = {
  // CS & AI
  注意力: ['attention', 'transformer', 'self-attention'],
  transformer: ['attention', '注意力', 'vit', 'dit'],
  大模型: ['llm', 'gpt', 'llama', 'deepseek', 'language model'],
  llm: ['大模型', 'gpt', 'llama', 'deepseek', 'language'],
  推理: ['reasoning', 'cot', 'chain-of-thought', 'grpo', 'deepseek-r1'],
  思维链: ['chain-of-thought', 'cot', 'reasoning'],
  扩散: ['diffusion', 'ddpm', 'stable diffusion', 'latent', 'dit', 'flow'],
  生成: ['diffusion', 'generative', 'ddpm', 'flow matching'],
  多模态: ['multimodal', 'clip', 'llava', 'blip', 'vlm', 'vision'],
  显存: ['lora', 'flashattention', 'pagedattention', 'vllm', 'memory', 'systems'],
  微调: ['lora', 'peft', 'dpo', 'instruction'],
  对齐: ['dpo', 'ppo', 'rlhf', 'alignment', 'preference'],
  强化学习: ['rl', 'ppo', 'dpo', 'grpo', 'deepseek-r1'],
  检索: ['rag', 'retrieval', 'knowledge'],
  rag: ['retrieval', '检索', '知识库'],
  视觉: ['vision', 'resnet', 'vit', 'sam', 'cv', 'image'],
  分割: ['segment', 'sam', 'mask'],
  图: ['graph', 'gnn', 'gcn', 'gat'],
  优化器: ['adam', 'optimizer', 'gradient'],
  缩放: ['scaling', 'laws', 'power-law'],
  // Multidisciplinary Chinese -> English mapping for OpenAlex live search
  蛋白质: ['protein', 'alphafold', 'folding'],
  基因编辑: ['crispr', 'cas9', 'gene editing'],
  癌症: ['cancer', 'tumor', 'oncology'],
  阿尔茨海默: ['alzheimer', 'dementia', 'neurodegenerative'],
  疫苗: ['vaccine', 'mrna', 'immunology'],
  量子计算: ['quantum computing', 'qubit', 'quantum'],
  量子: ['quantum'],
  引力波: ['gravitational wave', 'ligo', 'black hole'],
  黑洞: ['black hole'],
  石墨烯: ['graphene', '2d material'],
  材料: ['material', 'crystal', 'catalyst'],
  电池: ['battery', 'lithium', 'solid state'],
  信息论: ['information theory', 'shannon', 'entropy'],
  香农: ['shannon', 'information theory'],
  经济学: ['economics', 'economic'],
  前景理论: ['prospect theory', 'kahneman'],
  因果推断: ['causal inference', 'instrumental variables'],
  心理学: ['psychology', 'cognitive'],
  气候变化: ['climate change', 'global warming'],
  行星边界: ['planetary boundaries'],
  新能源: ['renewable energy', 'solar', 'battery'],
};

/* Exact Chinese-to-English hints sent to OpenAlex so Chinese queries return rich global papers */
const ZH_TO_EN_MAP: Array<[RegExp, string]> = [
  [/alphafold|蛋白质折叠|蛋白质结构/i, 'AlphaFold protein structure'],
  [/蛋白质/i, 'protein structure prediction'],
  [/crispr|基因编辑/i, 'CRISPR Cas9 gene editing'],
  [/mrna\s*疫苗|核糖核酸疫苗/i, 'mRNA vaccine modified nucleoside'],
  [/癌症免疫|肿瘤免疫/i, 'cancer immunotherapy'],
  [/癌症|肿瘤/i, 'cancer therapy oncology'],
  [/阿尔茨海默/i, 'Alzheimer disease'],
  [/量子计算|量子优越性/i, 'quantum computing supremacy'],
  [/量子/i, 'quantum physics'],
  [/引力波/i, 'gravitational waves LIGO'],
  [/黑洞/i, 'black hole merger'],
  [/石墨烯/i, 'graphene electric field effect'],
  [/固态电池|锂电池/i, 'solid state lithium battery'],
  [/因果推断|工具变量/i, 'causal inference instrumental variables'],
  [/前景理论|行为经济学/i, 'prospect theory behavioral economics'],
  [/信息论|香农熵/i, 'Shannon information theory entropy'],
  [/气候变化|全球变暖/i, 'climate change planetary boundaries'],
  [/行星边界/i, 'planetary boundaries'],
  [/心理学|认知偏差/i, 'cognitive psychology decision making'],
  [/扩散模型/i, 'diffusion probabilistic models'],
  [/大语言模型/i, 'large language models'],
  [/检索增强/i, 'retrieval augmented generation'],
  [/多模态/i, 'multimodal vision language model'],
  [/强化学习/i, 'reinforcement learning policy optimization'],
  [/显存优化/i, 'LLM memory optimization FlashAttention'],
  [/图神经网络/i, 'graph neural network'],
];

export const POPULAR_QUERIES = [
  { label: 'AlphaFold 蛋白质', query: 'AlphaFold' },
  { label: 'Transformer', query: 'Transformer' },
  { label: 'CRISPR 基因编辑', query: 'CRISPR' },
  { label: '量子计算', query: 'quantum computing' },
  { label: 'DeepSeek-R1', query: 'DeepSeek-R1' },
  { label: '因果推断', query: 'causal inference' },
  { label: '气候变化', query: 'climate change' },
  { label: '石墨烯', query: 'graphene' },
];

export function normalizeQuery(raw: string): string {
  const trimmed = raw.trim();
  const doiMatch = trimmed.match(/(?:https?:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/[-._;()/:A-Z0-9]+)/i);
  if (doiMatch) return doiMatch[1].toLowerCase();
  const arxivMatch = trimmed.match(/(?:arxiv\.org\/(?:abs|pdf)\/)?(\d{4}\.\d{4,5})/i);
  if (arxivMatch) return arxivMatch[1];
  return trimmed.toLowerCase();
}

export function translateForOpenAlex(raw: string): string {
  const trimmed = raw.trim();
  for (const [re, en] of ZH_TO_EN_MAP) {
    if (re.test(trimmed)) return en;
  }
  return trimmed;
}

function expandTerms(query: string): string[] {
  const norm = normalizeQuery(query);
  if (!norm) return [];
  const baseTokens = norm.split(/\s+/).filter(Boolean);
  const terms = new Set<string>(baseTokens);
  for (const token of baseTokens) {
    for (const [k, vals] of Object.entries(SYNONYMS)) {
      if (token.includes(k) || k.includes(token)) {
        vals.forEach((v) => terms.add(v.toLowerCase()));
      }
    }
  }
  return Array.from(terms);
}

export function scorePaperMatch(paper: Paper, query: string): number {
  const norm = normalizeQuery(query);
  if (!norm) return 1;
  if (paper.id.toLowerCase() === norm || paper.doi?.toLowerCase() === norm) return 120;
  if (paper.id.toLowerCase().includes(norm)) return 90;

  const title = paper.title.toLowerCase();
  const brief = paper.brief.toLowerCase();
  const tags = paper.tags.join(' ').toLowerCase();
  const authors = paper.authors.join(' ').toLowerCase();
  const venue = paper.venue.toLowerCase();

  let score = 0;
  if (title.includes(norm)) score += 60;
  if (tags.includes(norm)) score += 52;
  if (brief.includes(norm)) score += 28;
  if (authors.includes(norm)) score += 26;

  const terms = expandTerms(norm);
  for (const t of terms) {
    if (title.includes(t)) score += 16;
    if (tags.includes(t)) score += 14;
    if (brief.includes(t)) score += 8;
    if (authors.includes(t)) score += 6;
    if (venue.includes(t)) score += 4;
  }
  return score > 0 ? score + paper.impactScore * 2.2 : 0;
}

export function filterAndSortPapers(papers: Paper[], filters: SearchFilters): Paper[] {
  const hasQuery = filters.query.trim().length > 0;
  const scored = papers
    .map((paper) => ({ paper, relevance: scorePaperMatch(paper, filters.query) }))
    .filter(({ paper, relevance }) => {
      if (hasQuery && relevance <= 0) return false;
      if (filters.domains.length > 0 && !filters.domains.includes(paper.category)) return false;
      if (paper.year < filters.yearFrom || paper.year > filters.yearTo) return false;
      if (filters.levels.length > 0 && !filters.levels.includes(paper.level)) return false;
      if (paper.cites < filters.minCites) return false;
      if (filters.hasCode && !paper.code) return false;
      if (filters.openAccessOnly && !paper.isOpenAccess && !paper.pdfUrl) return false;
      return true;
    });

  const levelRank = { 入门: 1, 进阶: 2, 深入: 3 };

  scored.sort((a, b) => {
    switch (filters.sortBy) {
      case 'impact':
        return b.paper.impactScore - a.paper.impactScore;
      case 'cites':
        return b.paper.cites - a.paper.cites;
      case 'cites2026':
        return b.paper.cites2026 - a.paper.cites2026;
      case 'newest':
        return b.paper.date.localeCompare(a.paper.date);
      case 'fastest':
        return a.paper.readingMinutes - b.paper.readingMinutes;
      case 'easiest':
        return levelRank[a.paper.level] - levelRank[b.paper.level];
      case 'recommended':
      default:
        if (hasQuery && b.relevance !== a.relevance) return b.relevance - a.relevance;
        return b.paper.impactScore - a.paper.impactScore;
    }
  });

  return scored.map((item) => item.paper);
}

/* OpenAlex Live Global Academic Search (250M+ works across all disciplines) */
interface OpenAlexWork {
  id: string;
  doi?: string;
  title?: string;
  publication_year?: number;
  publication_date?: string;
  cited_by_count?: number;
  authorships?: Array<{ author?: { display_name?: string } }>;
  open_access?: {
    is_oa?: boolean;
    oa_url?: string;
  };
  best_oa_location?: {
    pdf_url?: string;
    landing_page_url?: string;
  };
  primary_location?: {
    landing_page_url?: string;
    pdf_url?: string;
    source?: { display_name?: string };
  };
  concepts?: Array<{ display_name?: string; score?: number }>;
  abstract_inverted_index?: Record<string, number[]>;
  counts_by_year?: Array<{ year: number; cited_by_count: number }>;
  related_works?: string[];
}

function reconstructAbstract(index?: Record<string, number[]>): string {
  if (!index) return '';
  const words: string[] = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const pos of positions) {
      words[pos] = word;
    }
  }
  return words.filter(Boolean).join(' ').slice(0, 1400);
}

function inferDomainAndLab(concepts: string[], title: string): { domain: DomainId; labType: LabType } {
  const text = `${title} ${concepts.join(' ')}`.toLowerCase();
  if (/protein|crispr|cancer|medicine|clinical|biology|gene|rna|cell|neuron|disease|drug|health|vaccine/.test(text)) {
    return { domain: 'biomed', labType: 'anatomy' };
  }
  if (/quantum|gravity|gravitational|relativity|physics|photon|particle|black hole|astronomy|cosmology/.test(text)) {
    return { domain: 'physics', labType: 'anatomy' };
  }
  if (/chemistry|graphene|catalyst|polymer|nanomaterial|battery|electrode|materials science|crystal/.test(text)) {
    return { domain: 'chemistry', labType: 'anatomy' };
  }
  if (/economics|finance|monetary|market|causal inference|psychology|sociology|policy|decision|behavior/.test(text)) {
    return { domain: 'economics', labType: 'anatomy' };
  }
  if (/climate|earth|ecology|carbon|planetary|geology|atmosphere|sustainability|environmental/.test(text)) {
    return { domain: 'earth', labType: 'anatomy' };
  }
  if (/mathematics|theorem|topology|algebra|probability|entropy|statistics|optimization|equation/.test(text)) {
    return { domain: 'math', labType: 'anatomy' };
  }
  if (/diffusion|flow matching|generative|image synthesis/.test(text)) return { domain: 'generative', labType: 'diffusion' };
  if (/reinforcement learning|ppo|dpo|grpo|policy gradient/.test(text)) return { domain: 'rl', labType: 'rl-reasoning' };
  if (/retrieval|rag|question answering/.test(text)) return { domain: 'nlp', labType: 'rag' };
  if (/graph neural|gcn|gat|node classification/.test(text)) return { domain: 'graph', labType: 'attention' };
  if (/multimodal|vision-language|clip|vlm/.test(text)) return { domain: 'multimodal', labType: 'clip' };
  if (/flashattention|quantization|lora|serving|memory|kernel/.test(text)) return { domain: 'systems', labType: 'lora-systems' };
  if (/computer vision|image|segmentation|object detection|resnet/.test(text)) return { domain: 'cv', labType: 'residual' };
  if (/large language model|llm|gpt|llama|transformer|attention/.test(text)) return { domain: 'llm', labType: 'attention' };
  return { domain: 'nlp', labType: 'anatomy' };
}

function mapOpenAlexWork(work: OpenAlexWork): Paper {
  const shortId = work.id.replace('https://openalex.org/', '');
  const title = work.title || 'Untitled Research Paper';
  const abstract = reconstructAbstract(work.abstract_inverted_index);
  const concepts = (work.concepts || []).slice(0, 4).map((c) => c.display_name || '').filter(Boolean);
  const { domain, labType } = inferDomainAndLab(concepts, title);
  const year = work.publication_year || 2024;
  const cites = work.cited_by_count || 0;
  const doi = work.doi ? work.doi.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '') : undefined;
  const isOpenAccess = Boolean(work.open_access?.is_oa || work.best_oa_location?.pdf_url);
  const pdfUrl =
    work.best_oa_location?.pdf_url ||
    work.primary_location?.pdf_url ||
    work.open_access?.oa_url ||
    undefined;
  const absUrl =
    work.best_oa_location?.landing_page_url ||
    work.primary_location?.landing_page_url ||
    (doi ? `https://doi.org/${doi}` : `https://openalex.org/${shortId}`);
  const relatedWorkIds = (work.related_works || [])
    .slice(0, 5)
    .map((u) => u.replace('https://openalex.org/', ''));

  const history: Record<string, number> = {
    '2021': 0,
    '2022': 0,
    '2023': 0,
    '2024': 0,
    '2025': 0,
    '2026': 0,
  };
  for (const item of work.counts_by_year || []) {
    const key = String(item.year);
    if (key in history) history[key] = item.cited_by_count;
  }

  const brief = abstract
    ? abstract.length > 170
      ? `${abstract.slice(0, 170)}…`
      : abstract
    : `发表于 ${work.primary_location?.source?.display_name || year} 的跨学科学术文献，点击查看完整摘要、引用趋势与关联文献星图。`;

  const raw: RawPaper = {
    id: shortId,
    title,
    authors: (work.authorships || [])
      .slice(0, 8)
      .map((a) => a.author?.display_name || '')
      .filter(Boolean),
    date: work.publication_date || `${year}-01-01`,
    year,
    venue: work.primary_location?.source?.display_name || 'OpenAlex 收录文献',
    category: domain,
    tags: concepts.length ? concepts.slice(0, 3) : ['OpenAlex'],
    level: cites > 1000 ? '进阶' : '深入',
    pages: 12,
    brief,
    openAlexId: shortId,
    doi,
    isOpenAccess,
    oaUrl: work.open_access?.oa_url,
    relatedWorkIds,
    pdfUrl,
    absUrl,
    source: 'openalex',
    cites,
    history,
    labType,
    labCaption: '根据文献主题自动匹配的交互原理模型，辅助理解该领域核心方法框架。',
    intuition: abstract || `该文献（${title}）实时来自 OpenAlex 全球开放学术索引，累计引用 ${cites.toLocaleString()} 次。`,
    paradigmShift: {
      before: '检索前的传统方法或既有理论在特定假设、数据规模或实验条件下存在瓶颈。',
      after: '本文在对应研究方向给出新颖理论、方法或实证结果，并通过同行或引文网络广泛验证。',
    },
    keyTakeaways: [
      `累计被引用 ${cites.toLocaleString()} 次，近一年新增 ${history['2026'] ?? 0} 次引用。`,
      `核心主题：${concepts.join(' / ') || '跨学科综合研究'}。`,
      isOpenAccess ? '该文献提供合法开放获取（Open Access）免费阅读地址。' : '可通过 DOI 或落地页查看出版商原文信息。',
    ],
    architecture: [
      { id: 'o1', step: '01', title: '问题与背景', subtitle: 'Introduction', detail: `基于 ${concepts[0] || '该学科'} 梳理既有研究局限与本文研究问题。`, ioMeta: 'Context' },
      { id: 'o2', step: '02', title: '核心方法与摘要', subtitle: 'Abstract / Method', detail: abstract ? abstract.slice(0, 260) : '详见原文 Methodology 章节的模型设计与实验方案。', ioMeta: 'Methodology' },
      { id: 'o3', step: '03', title: '实证结论与影响', subtitle: 'Evidence & Impact', detail: `发表于 ${work.primary_location?.source?.display_name || year}，目前累计引用 ${cites.toLocaleString()} 次。`, ioMeta: 'Results' },
    ],
    formula: {
      title: '文献主题概念索引 · Concept Anchor',
      tokens: [
        { text: 'Paper( ' },
        { text: concepts[0] || 'Method', symbol: 'C₁', name: '核心概念', meaning: 'OpenAlex 语义分类器提取的最强研究主题。' },
        { text: ' , ' },
        { text: concepts[1] || 'Domain', symbol: 'C₂', name: '交叉主题', meaning: '与主方法关联的应用领域或理论支柱。' },
        { text: ' ) → ' },
        { text: cites.toLocaleString(), symbol: 'Cites', name: '累计引用', meaning: '实时统计自 OpenAlex 全球引文网络。' },
      ],
      intuition: '在线检索文献由 OpenAlex 实时生成结构化导读；精读完整公式请打开下方 PDF 原文。',
    },
    benchmarks: [
      { task: 'OpenAlex 累计引用', score: cites.toLocaleString(), delta: `发表于 ${year}` },
      { task: '获取权限', score: isOpenAccess ? '免费全文' : '出版商页', delta: doi ? `DOI ${doi}` : '实时索引' },
    ],
    critique: {
      strengths: ['实时覆盖全球 2.5 亿+ 跨学科文献', `关联主题：${concepts.slice(0, 2).join('、') || '综合学科'}`],
      limitations: ['在线拉取结果不包含人工中文精校公式批注，建议结合原文 PDF 核验细节'],
      evolution: ['下方“脉络与引用”会自动加载该文献的真实相关研究节点'],
    },
    readingRoadmap: [
      { id: 'r1', chapter: '摘要与研究问题', minutes: 4, priority: '必读', tip: '确认本文结论与自身课题痛点是否直接相关。' },
      { id: 'r2', chapter: '核心方法与主图表', minutes: 10, priority: '精读', tip: '先浏览方法图和关键实验图再读推导细节。' },
      { id: 'r3', chapter: '讨论与局限性', minutes: 6, priority: '选读', tip: '留意作者明确指出的边界条件与后续研究方向。' },
    ],
    constellation: relatedWorkIds.slice(0, 4).map((rid, idx) => ({
      id: rid,
      relation: idx < 2 ? 'foundation' : 'peer',
      label: idx < 2 ? '高关联参考研究' : '同主题前沿文献',
    })),
  };

  return hydratePaper(raw);
}

const openAlexCache = new Map<string, Paper>();

export function getCachedOpenAlexPaper(id: string): Paper | undefined {
  return openAlexCache.get(id);
}

export interface OpenAlexSearchOptions {
  query: string;
  disciplineId?: string;
  yearFrom?: number;
  yearTo?: number;
  openAccessOnly?: boolean;
  minCites?: number;
  sortBy?: 'recommended' | 'cites' | 'newest';
  page?: number;
  perPage?: number;
  signal?: AbortSignal;
}

export interface OpenAlexSearchResult {
  papers: Paper[];
  totalCount: number;
  page: number;
  totalPages: number;
  translatedQuery?: string;
}

export async function searchOpenAlex(options: OpenAlexSearchOptions): Promise<OpenAlexSearchResult> {
  const {
    query,
    disciplineId = 'all',
    yearFrom = 1900,
    yearTo = 2026,
    openAccessOnly = false,
    minCites = 0,
    sortBy = 'recommended',
    page = 1,
    perPage = 12,
    signal,
  } = options;

  const trimmed = query.trim();
  const doiMatch = trimmed.match(/(?:https?:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/[-._;()/:A-Z0-9]+)/i);
  if (doiMatch) {
    const doi = doiMatch[1];
    const resp = await fetch(`https://api.openalex.org/works/https://doi.org/${encodeURIComponent(doi)}`, { signal });
    if (!resp.ok) throw new Error(`DOI 查询失败 (HTTP ${resp.status})`);
    const data = (await resp.json()) as OpenAlexWork;
    const mapped = mapOpenAlexWork(data);
    openAlexCache.set(mapped.id, mapped);
    return { papers: [mapped], totalCount: 1, page: 1, totalPages: 1 };
  }

  const filterParts: string[] = [];
  const disc = OPENALEX_DISCIPLINES.find((d) => d.id === disciplineId);
  if (disc && disc.conceptIds) {
    filterParts.push(`concepts.id:${disc.conceptIds}`);
  }
  if (yearFrom > 1900 || yearTo < 2026) {
    filterParts.push(`publication_year:${Math.max(1900, yearFrom)}-${Math.min(2026, yearTo)}`);
  }
  if (openAccessOnly) {
    filterParts.push('is_oa:true');
  }
  if (minCites > 0) {
    filterParts.push(`cited_by_count:>${minCites - 1}`);
  }

  const params = new URLSearchParams();
  let translatedQuery: string | undefined;
  if (trimmed) {
    const translated = translateForOpenAlex(trimmed);
    if (translated !== trimmed) translatedQuery = translated;
    params.set('search', translated);
  }
  if (filterParts.length > 0) {
    params.set('filter', filterParts.join(','));
  }

  const sortMap: Record<string, string> = {
    recommended: trimmed ? 'relevance_score:desc' : 'cited_by_count:desc',
    cites: 'cited_by_count:desc',
    newest: 'publication_date:desc',
  };
  params.set('sort', sortMap[sortBy] || 'cited_by_count:desc');
  params.set('page', String(page));
  params.set('per-page', String(perPage));

  const url = `https://api.openalex.org/works?${params.toString()}`;
  const resp = await fetch(url, { signal });
  if (!resp.ok) throw new Error(`OpenAlex HTTP ${resp.status}`);
  const data = (await resp.json()) as { meta?: { count?: number }; results?: OpenAlexWork[] };
  const papers = (data.results || []).map(mapOpenAlexWork);
  papers.forEach((p) => openAlexCache.set(p.id, p));
  const totalCount = data.meta?.count ?? papers.length;
  const totalPages = Math.max(1, Math.min(200, Math.ceil(totalCount / perPage)));

  return { papers, totalCount, page, totalPages, translatedQuery };
}

export async function fetchOpenAlexWork(workId: string): Promise<Paper | null> {
  const cached = openAlexCache.get(workId);
  if (cached) return cached;
  try {
    const resp = await fetch(`https://api.openalex.org/works/${encodeURIComponent(workId)}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as OpenAlexWork;
    const paper = mapOpenAlexWork(data);
    openAlexCache.set(paper.id, paper);
    return paper;
  } catch {
    return null;
  }
}

export async function fetchRelatedOpenAlexWorks(ids: string[]): Promise<Paper[]> {
  const missing = ids.filter((id) => id.startsWith('W') && !openAlexCache.has(id)).slice(0, 5);
  if (missing.length > 0) {
    try {
      const resp = await fetch(
        `https://api.openalex.org/works?filter=openalex:${missing.join('|')}&per-page=5`
      );
      if (resp.ok) {
        const data = (await resp.json()) as { results?: OpenAlexWork[] };
        (data.results || []).forEach((w) => {
          const p = mapOpenAlexWork(w);
          openAlexCache.set(p.id, p);
        });
      }
    } catch {
      // silent fallback
    }
  }
  return ids.map((id) => openAlexCache.get(id)).filter((p): p is Paper => Boolean(p));
}
