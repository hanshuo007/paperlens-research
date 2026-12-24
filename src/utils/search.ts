import { hydratePaper } from '../data/catalog';
import type { DomainId, LabType, Paper, RawPaper, SearchFilters } from '../types/paper';

const SYNONYMS: Record<string, string[]> = {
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
};

export const POPULAR_QUERIES = [
  { label: 'Transformer', query: 'Transformer' },
  { label: 'DeepSeek-R1 推理', query: 'DeepSeek-R1' },
  { label: '扩散模型', query: '扩散模型' },
  { label: 'RAG 检索增强', query: 'RAG' },
  { label: 'LoRA 显存优化', query: 'LoRA' },
  { label: '多模态 CLIP', query: 'CLIP' },
];

export function normalizeQuery(raw: string): string {
  const trimmed = raw.trim();
  const arxivMatch = trimmed.match(/(?:arxiv\.org\/(?:abs|pdf)\/)?(\d{4}\.\d{4,5})/i);
  if (arxivMatch) return arxivMatch[1];
  return trimmed.toLowerCase();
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
  if (paper.id.toLowerCase() === norm) return 100;
  if (paper.id.toLowerCase().includes(norm)) return 80;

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

/* OpenAlex Live Academic Search Integration */
interface OpenAlexWork {
  id: string;
  title?: string;
  publication_year?: number;
  publication_date?: string;
  cited_by_count?: number;
  authorships?: Array<{ author?: { display_name?: string } }>;
  primary_location?: {
    landing_page_url?: string;
    pdf_url?: string;
    source?: { display_name?: string };
  };
  concepts?: Array<{ display_name?: string; score?: number }>;
  abstract_inverted_index?: Record<string, number[]>;
  counts_by_year?: Array<{ year: number; cited_by_count: number }>;
  ids?: { arxiv?: string };
}

function reconstructAbstract(index?: Record<string, number[]>): string {
  if (!index) return '';
  const words: string[] = [];
  for (const [word, positions] of Object.entries(index)) {
    for (const pos of positions) {
      words[pos] = word;
    }
  }
  return words.filter(Boolean).join(' ').slice(0, 620);
}

function inferDomainAndLab(concepts: string[], title: string): { domain: DomainId; labType: LabType } {
  const text = `${title} ${concepts.join(' ')}`.toLowerCase();
  if (/diffusion|flow matching|generative|image synthesis/.test(text)) return { domain: 'generative', labType: 'diffusion' };
  if (/reinforcement learning|ppo|dpo|grpo|policy/.test(text)) return { domain: 'rl', labType: 'rl-reasoning' };
  if (/retrieval|rag|question answering/.test(text)) return { domain: 'nlp', labType: 'rag' };
  if (/graph neural|gcn|gat|node classification/.test(text)) return { domain: 'graph', labType: 'attention' };
  if (/multimodal|vision-language|clip|vlm/.test(text)) return { domain: 'multimodal', labType: 'clip' };
  if (/flashattention|quantization|lora|serving|memory|kernel/.test(text)) return { domain: 'systems', labType: 'lora-systems' };
  if (/computer vision|image|segmentation|object detection|resnet/.test(text)) return { domain: 'cv', labType: 'residual' };
  if (/large language model|llm|gpt|llama|reasoning/.test(text)) return { domain: 'llm', labType: 'attention' };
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

  const raw: RawPaper = {
    id: shortId,
    title,
    authors: (work.authorships || [])
      .slice(0, 8)
      .map((a) => a.author?.display_name || '')
      .filter(Boolean),
    date: work.publication_date || `${year}-01-01`,
    year,
    venue: work.primary_location?.source?.display_name || 'OpenAlex 索引文献',
    category: domain,
    tags: concepts.length ? concepts.slice(0, 3) : ['OpenAlex', '在线检索'],
    level: cites > 1000 ? '进阶' : '深入',
    pages: 12,
    brief: abstract ? `${abstract.slice(0, 150)}...` : '来自 OpenAlex 全球开放学术索引的实时检索文献，可点击查看完整交互式结构导读与引用趋势。',
    openAlexId: shortId,
    pdfUrl: work.primary_location?.pdf_url || work.primary_location?.landing_page_url,
    absUrl: work.primary_location?.landing_page_url || `https://openalex.org/${shortId}`,
    source: 'openalex',
    cites,
    history,
    labType,
    labCaption: '基于该文献所属研究主题匹配的交互原理实验室，帮助你直观理解核心方法直觉。',
    intuition: abstract || `这篇发表于 ${year} 年的文献（${title}）已实时拉取自 OpenAlex。建议配合右侧的 PDF 原文与引用趋势一起研读，快速把握其研究定位。`,
    paradigmShift: {
      before: '检索前的传统方法或既有基线受限于当时数据、算力或建模假设。',
      after: '本文通过新颖建模与实证检验，在对应子领域推动性能或效率边界向前迈进。',
    },
    keyTakeaways: [
      `学术影响力参考：截至抓取时累计被引用 ${cites.toLocaleString()} 次。`,
      `核心主题标签：${concepts.join(' / ') || '跨学科前沿研究'}。`,
      '可切换“阅读原文”链接或查看近六年引用增长趋势判断是否值得精读。',
    ],
    architecture: [
      { id: 'o1', step: '01', title: '问题定义', subtitle: 'Research Question', detail: `基于 ${concepts[0] || '该研究领域'} 梳理现有方法痛点并提出核心假设。`, ioMeta: 'Introduction' },
      { id: 'o2', step: '02', title: '核心方法', subtitle: 'Proposed Method', detail: abstract ? abstract.slice(0, 160) : '详见原文 Methodology 章节的模型设计与算法流程。', ioMeta: 'Methodology' },
      { id: 'o3', step: '03', title: '实证评估', subtitle: 'Empirical Evidence', detail: '通过对比实验与消融研究验证方法在目标指标上的有效性。', ioMeta: 'Experiments' },
    ],
    formula: {
      title: '文献核心概念索引 · Concept Anchor',
      tokens: [
        { text: 'Paper( ' },
        { text: concepts[0] || 'Method', symbol: 'C₁', name: '第一核心主题', meaning: 'OpenAlex 语义分类器提取的最强研究主题概念。' },
        { text: ' , ' },
        { text: concepts[1] || 'Evidence', symbol: 'C₂', name: '第二核心主题', meaning: '与主方法交叉关联的应用场景或理论基石。' },
        { text: ' ) → Impact(' },
        { text: cites.toLocaleString(), symbol: 'Cites', name: '累计引用数', meaning: '实时来自 OpenAlex 全球学术引文网络。' },
        { text: ')' },
      ],
      intuition: 'OpenAlex 在线论文自动生成的结构化概览；精读核心公式请点击下方“阅读原文”。',
    },
    benchmarks: [
      { task: 'OpenAlex 累计引用', score: cites.toLocaleString(), delta: `发表年份 ${year}` },
      { task: '2026 年引用热度', score: String(history['2026'] ?? 0), delta: '实时引文索引统计' },
    ],
    critique: {
      strengths: ['实时来自全球开放学术数据库 OpenAlex', `覆盖主题：${concepts.slice(0, 2).join('、') || '前沿学术方向'}`],
      limitations: ['在线拉取结果不包含人工精校中文公式批注，建议对照 PDF 核验细节'],
      evolution: ['可收藏并添加个人阅读笔记，或加入对比表与库内经典论文横向比较'],
    },
    readingRoadmap: [
      { id: 'r1', chapter: '摘要与引言', minutes: 4, priority: '必读', tip: '确认本文解决的问题是否与你当前研究痛点高度重合。' },
      { id: 'r2', chapter: '核心方法与架构图', minutes: 10, priority: '精读', tip: '先浏览论文主图再回看公式细节。' },
      { id: 'r3', chapter: '实验表格与局限性', minutes: 6, priority: '选读', tip: '重点关注消融实验和作者承认的边界条件。' },
    ],
    constellation: [
      { id: '1706.03762', relation: 'foundation', label: '现代深度学习代表基石' },
      { id: '2005.14165', relation: 'peer', label: '大模型范式横向参考' },
    ],
  };

  return hydratePaper(raw);
}

const openAlexCache = new Map<string, Paper>();

export function getCachedOpenAlexPaper(id: string): Paper | undefined {
  return openAlexCache.get(id);
}

export async function searchOpenAlex(query: string, signal?: AbortSignal): Promise<Paper[]> {
  const q = query.trim();
  if (!q) return [];
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(q)}&per-page=12&sort=cited_by_count:desc`;
  const resp = await fetch(url, { signal });
  if (!resp.ok) throw new Error(`OpenAlex HTTP ${resp.status}`);
  const data = (await resp.json()) as { results?: OpenAlexWork[] };
  const papers = (data.results || []).map(mapOpenAlexWork);
  papers.forEach((p) => openAlexCache.set(p.id, p));
  return papers;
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
