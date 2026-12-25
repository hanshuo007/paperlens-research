import { CATALOG_PAPERS, hydratePaper } from '../data/catalog';
import { OPENALEX_DISCIPLINES } from '../data/domains';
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
  心理学: ['psychology', 'cognitive', 'heuristics', 'flow', 'bandura', 'memory', 'kahneman'],
  认知偏差: ['heuristics', 'biases', 'kahneman', 'tversky', 'psychology'],
  启发式: ['heuristics', 'biases', 'kahneman'],
  工作记忆: ['working memory', 'magical number', 'miller', 'chunking'],
  神奇数字: ['magical number', 'miller'],
  自我效能: ['self-efficacy', 'bandura'],
  心流: ['flow', 'csikszentmihalyi', 'optimal experience'],
  哲学: ['philosophy', 'ethics', 'epistemology', 'chinese room', 'searle', 'kuhn', 'rawls', 'arendt'],
  中文房间: ['chinese room', 'searle', 'minds brains'],
  范式转移: ['paradigm', 'kuhn', 'scientific revolutions'],
  科学范式: ['paradigm', 'kuhn', 'scientific revolutions'],
  正义论: ['justice', 'rawls', 'veil of ignorance'],
  伦理学: ['ethics', 'justice', 'philosophy', 'rawls'],
  阿伦特: ['arendt', 'human condition'],
  文学: ['literature', 'literary', 'barthes', 'moretti', 'bakhtin', 'narrative'],
  比较文学: ['world literature', 'comparative literature', 'moretti'],
  作者之死: ['death of the author', 'barthes'],
  远读: ['distant reading', 'moretti', 'world literature'],
  复调: ['dialogic', 'bakhtin', 'heteroglossia'],
  杂语: ['heteroglossia', 'bakhtin'],
  艺术: ['art', 'benjamin', 'aura', 'aesthetics'],
  美学: ['aesthetics', 'benjamin', 'aura', 'mechanical reproduction'],
  灵晕: ['aura', 'benjamin', 'mechanical reproduction'],
  历史: ['history', 'humanities', 'benjamin', 'kuhn'],
  气候变化: ['climate change', 'global warming'],
  行星边界: ['planetary boundaries'],
  新能源: ['renewable energy', 'solar', 'battery'],
};

const ZH_TO_EN_MAP: Array<[RegExp, string]> = [
  [/alphafold|蛋白质折叠|蛋白质结构/i, 'AlphaFold protein structure'],
  [/蛋白质/i, 'protein structure prediction'],
  [/crispr|基因编辑/i, 'CRISPR Cas9 gene editing'],
  [/mrna\s*疫苗|核糖核酸疫苗/i, 'mRNA vaccine modified nucleoside'],
  [/癌症免疫|肿瘤免疫/i, 'cancer immunotherapy'],
  [/癌症|肿瘤/i, 'cancer therapy oncology'],
  [/阿尔茨海默/i, 'Alzheimer disease'],
  [/量子计算|量子优越性/i, 'quantum computing'],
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
  [/心理学|认知偏差|启发式|工作记忆|自我效能|心流/i, 'psychology cognitive heuristics memory'],
  [/哲学|伦理学|认识论|现象学|存在主义|中文房间|正义论|范式转移/i, 'philosophy ethics epistemology mind'],
  [/文学|比较文学|叙事学|诗学|作者之死|远读/i, 'literature literary theory narrative'],
  [/历史学|艺术史|美学|媒介理论|灵晕|机械复制/i, 'art history aesthetics media theory humanities'],
  [/扩散模型/i, 'diffusion probabilistic models'],
  [/大语言模型/i, 'large language models'],
  [/检索增强/i, 'retrieval augmented generation'],
  [/多模态/i, 'multimodal vision language model'],
  [/强化学习/i, 'reinforcement learning policy optimization'],
  [/显存优化/i, 'LLM memory optimization FlashAttention'],
  [/图神经网络/i, 'graph neural network'],
];

const DISCIPLINE_KEYWORDS: Record<string, string> = {
  all: '',
  cs: 'computer science artificial intelligence machine learning',
  biomed: 'medicine biology protein gene clinical',
  physics: 'physics quantum gravitational optics',
  math: 'mathematics theorem probability statistics',
  chemistry: 'chemistry materials graphene catalyst battery',
  economics: 'economics finance causal inference psychology',
  earth: 'climate earth environment ecology engineering',
  philosophy: 'philosophy ethics epistemology metaphysics phenomenology',
  literature: 'literature literary theory comparative poetry narrative',
  psychology: 'psychology cognitive behavior memory emotion neuroscience',
  humanities: 'history art aesthetics culture media philosophy',
};

export const POPULAR_QUERIES = [
  { label: '哲学', query: 'philosophy' },
  { label: '心理学', query: 'psychology' },
  { label: '文学', query: 'literature' },
  { label: '历史与艺术', query: 'art history aesthetics' },
  { label: 'AlphaFold 蛋白质', query: 'AlphaFold' },
  { label: 'Transformer', query: 'Transformer' },
  { label: 'CRISPR 基因编辑', query: 'CRISPR' },
  { label: '量子计算', query: 'quantum computing' },
];

export function normalizeQuery(raw: string): string {
  const trimmed = raw.trim();
  const doiMatch = trimmed.match(/(?:https?:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/[-._;()/:A-Z0-9]+)/i);
  if (doiMatch) return doiMatch[1].toLowerCase();
  const arxivMatch = trimmed.match(/(?:arxiv\.org\/(?:abs|pdf)\/)?(\d{4}\.\d{4,5})/i);
  if (arxivMatch) return arxivMatch[1];
  return trimmed.toLowerCase();
}

export function translateForGlobalSearch(raw: string): string {
  const trimmed = raw.trim();
  for (const [re, en] of ZH_TO_EN_MAP) {
    if (re.test(trimmed)) return en;
  }
  return trimmed;
}

function stripTags(html?: string): string {
  if (!html) return '';
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, ' ')
    .trim();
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

function inferDomainAndLab(text: string): { domain: DomainId; labType: LabType } {
  const lower = text.toLowerCase();
  if (/literature|literary|novel|poetry|poem|narrative|barthes|bakhtin|moretti|shakespeare|comparative literature|fiction/.test(lower)) {
    return { domain: 'literature', labType: 'anatomy' };
  }
  if (/philosophy|philosophical|epistemology|ethics|metaphysics|ontology|phenomenology|rawls|kuhn|searle|arendt|kant|hegel|plato|aristotle/.test(lower)) {
    return { domain: 'philosophy', labType: 'anatomy' };
  }
  if (/psychology|psychological|cognitive|behavior|heuristic|bias|memory|emotion|personality|clinical psychology|kahneman|bandura|freud/.test(lower)) {
    return { domain: 'psychology', labType: 'anatomy' };
  }
  if (/history|historical|art history|aesthetics|media theory|benjamin|archaeology|museum|architecture|humanities|cultural studies/.test(lower)) {
    return { domain: 'humanities', labType: 'anatomy' };
  }
  if (/protein|alphafold|crispr|cancer|medicine|clinical|biology|gene|rna|cell|neuron|disease|drug|health|vaccine|autophagy|patient/.test(lower)) {
    return { domain: 'biomed', labType: 'anatomy' };
  }
  if (/quantum|gravity|gravitational|relativity|physics|photon|particle|black hole|astronomy|cosmology/.test(lower)) {
    return { domain: 'physics', labType: 'anatomy' };
  }
  if (/chemistry|graphene|catalyst|polymer|nanomaterial|battery|electrode|materials science|crystal/.test(lower)) {
    return { domain: 'chemistry', labType: 'anatomy' };
  }
  if (/economics|finance|monetary|market|causal inference|psychology|sociology|policy|decision|behavior/.test(lower)) {
    return { domain: 'economics', labType: 'anatomy' };
  }
  if (/climate|earth|ecology|carbon|planetary|geology|atmosphere|sustainability|environmental/.test(lower)) {
    return { domain: 'earth', labType: 'anatomy' };
  }
  if (/mathematics|theorem|topology|algebra|probability|entropy|statistics|optimization|equation/.test(lower)) {
    return { domain: 'math', labType: 'anatomy' };
  }
  if (/diffusion|flow matching|generative|image synthesis/.test(lower)) return { domain: 'generative', labType: 'diffusion' };
  if (/reinforcement learning|ppo|dpo|grpo|policy gradient/.test(lower)) return { domain: 'rl', labType: 'rl-reasoning' };
  if (/retrieval|rag|question answering/.test(lower)) return { domain: 'nlp', labType: 'rag' };
  if (/graph neural|gcn|gat|node classification/.test(lower)) return { domain: 'graph', labType: 'attention' };
  if (/multimodal|vision-language|clip|vlm/.test(lower)) return { domain: 'multimodal', labType: 'clip' };
  if (/flashattention|quantization|lora|serving|memory|kernel/.test(lower)) return { domain: 'systems', labType: 'lora-systems' };
  if (/computer vision|image|segmentation|object detection|resnet/.test(lower)) return { domain: 'cv', labType: 'residual' };
  if (/large language model|llm|gpt|llama|transformer|attention/.test(lower)) return { domain: 'llm', labType: 'attention' };
  return { domain: 'nlp', labType: 'anatomy' };
}

function buildRemoteHistory(year: number, cites: number): Record<string, number> {
  const history: Record<string, number> = {
    '2021': 0,
    '2022': 0,
    '2023': 0,
    '2024': 0,
    '2025': 0,
    '2026': 0,
  };
  if (cites <= 0) return history;
  const activeYears = ['2021', '2022', '2023', '2024', '2025', '2026'].filter((y) => Number(y) >= Math.min(year, 2026));
  if (activeYears.length === 0) return history;
  const weights = activeYears.map((_, i) => i + 1);
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const base = Math.round(cites * Math.min(1, activeYears.length / 8));
  activeYears.forEach((y, i) => {
    history[y] = Math.round((base * weights[i]) / weightSum);
  });
  return history;
}

function createRemotePaper(params: {
  id: string;
  title: string;
  authors: string[];
  year: number;
  date?: string;
  venue: string;
  abstract: string;
  cites: number;
  doi?: string;
  isOpenAccess: boolean;
  pdfUrl?: string;
  absUrl?: string;
  tags: string[];
  sourceLabel: string;
}): Paper {
  const { domain, labType } = inferDomainAndLab(`${params.title} ${params.tags.join(' ')} ${params.abstract}`);
  const cleanVenue = stripTags(params.venue) || params.sourceLabel;
  const cleanAbs = stripTags(params.abstract);
  const brief = cleanAbs
    ? cleanAbs.length > 180
      ? `${cleanAbs.slice(0, 180)}…`
      : cleanAbs
    : `来自 ${params.sourceLabel} 公共学术索引，发表于 ${cleanVenue || params.year}，点击查看完整信息与原文链接。`;

  const raw: RawPaper = {
    id: params.id,
    title: stripTags(params.title) || 'Untitled Paper',
    authors: params.authors.length ? params.authors.slice(0, 10) : ['Unknown Author'],
    date: params.date || `${params.year}-01-01`,
    year: params.year || 2025,
    venue: stripTags(params.venue) || params.sourceLabel,
    category: domain,
    tags: params.tags.length ? params.tags.slice(0, 3) : [params.sourceLabel],
    level: params.cites > 500 ? '进阶' : '深入',
    pages: 12,
    brief,
    doi: params.doi,
    isOpenAccess: params.isOpenAccess,
    pdfUrl: params.pdfUrl,
    absUrl: params.absUrl || (params.doi ? `https://doi.org/${params.doi}` : undefined),
    source: 'openalex',
    cites: params.cites,
    history: buildRemoteHistory(params.year, params.cites),
    labType,
    labCaption: `来自 ${params.sourceLabel} 的实时检索文献；可根据学科主题辅助理解核心研究结构。`,
    intuition: cleanAbs || `本篇文献（${params.title}）实时获取自 ${params.sourceLabel}，累计引用 ${params.cites.toLocaleString()} 次。请点击底部“原文 PDF”查看完整内容。`,
    paradigmShift: {
      before: '检索前的相关研究或基线方法在特定场景、精度或效率上存在局限。',
      after: `本文于 ${params.year} 年发表在 ${params.venue || params.sourceLabel}，在该方向提供新的方法、实验或证据。`,
    },
    keyTakeaways: [
      `数据来源：${params.sourceLabel}（免费公开 API，CORS 直连）。`,
      `累计引用：${params.cites.toLocaleString()} 次${params.doi ? ` · DOI: ${params.doi}` : ''}。`,
      params.isOpenAccess ? '开放获取：提供合法免费全文 / PDF 阅读地址。' : '版权提示：可点击 DOI 前往出版商页面查阅摘要与全文权限。',
    ],
    architecture: [
      { id: 'r1', step: '01', title: '研究来源与主题', subtitle: params.sourceLabel, detail: `发表于 ${params.venue || params.year}，核心标签：${params.tags.join('、') || '综合学科'}。`, ioMeta: params.doi ? `DOI ${params.doi}` : `${params.year}` },
      { id: 'r2', step: '02', title: '核心摘要内容', subtitle: 'Abstract Overview', detail: cleanAbs || '源站未提供纯文本摘要，请直接打开原文页面浏览全文。', ioMeta: 'Primary Evidence' },
      { id: 'r3', step: '03', title: '学术影响与获取', subtitle: params.isOpenAccess ? 'Open Access' : 'Publisher Link', detail: `截至目前累计被引用 ${params.cites.toLocaleString()} 次。`, ioMeta: `Citations: ${params.cites.toLocaleString()}` },
    ],
    formula: {
      title: '文献元数据锚点 · Metadata Anchor',
      tokens: [
        { text: 'Paper( ' },
        { text: params.sourceLabel, symbol: 'Source', name: '开放学术数据源', meaning: '当前记录实时检索自免费公共学术数据库，无须付费墙或登录。' },
        { text: ' , ' },
        { text: String(params.year), symbol: 'Year', name: '发表年份', meaning: `期刊 / 平台：${params.venue || params.sourceLabel}` },
        { text: ' ) → ' },
        { text: `${params.cites.toLocaleString()} Cites`, symbol: 'Impact', name: '被引用次数', meaning: '用于衡量该成果在学术共同体中的传播与参考频次。' },
      ],
      intuition: '实时检索文献自动生成结构化导读卡片；如需查看原文推导和完整图表请点击底部“原文 PDF”。',
    },
    benchmarks: [
      { task: '被引用次数', score: params.cites.toLocaleString(), delta: `发表于 ${params.year}` },
      { task: '获取方式', score: params.isOpenAccess ? '免费全文' : '出版商页', delta: params.sourceLabel },
    ],
    critique: {
      strengths: [`实时来自 ${params.sourceLabel} 权威学术索引`, params.isOpenAccess ? '支持合法免费直读全文' : '支持 DOI 一键直达出版商'],
      limitations: ['自动拉取文献暂不含人工精校中文公式解读'],
      evolution: ['可收藏并记下个人笔记，或加入横向对比与经典文献并排查看'],
    },
    readingRoadmap: [
      { id: 'r1', chapter: '摘要与研究背景', minutes: 4, priority: '必读', tip: '判断研究问题是否贴合自身课题需求。' },
      { id: 'r2', chapter: '方法设计与主图表', minutes: 10, priority: '精读', tip: '打开原文优先浏览核心示意图与主表。' },
      { id: 'r3', chapter: '讨论与结论', minutes: 6, priority: '选读', tip: '核对实验假设、样本边界与后续方向。' },
    ],
    constellation: [],
  };

  return hydratePaper(raw);
}

/* Global Remote Paper Cache */
const remoteCache = new Map<string, Paper>();

export function getCachedOpenAlexPaper(id: string): Paper | undefined {
  return remoteCache.get(id);
}

/* ---------------- Crossref (160M+ Multidisciplinary, CORS=*) ---------------- */
interface CrossrefItem {
  DOI?: string;
  title?: string[];
  author?: Array<{ given?: string; family?: string; name?: string }>;
  'container-title'?: string[];
  abstract?: string;
  'is-referenced-by-count'?: number;
  issued?: { 'date-parts'?: number[][] };
  published?: { 'date-parts'?: number[][] };
  subject?: string[];
  URL?: string;
  link?: Array<{ URL?: string; 'content-type'?: string }>;
}

function mapCrossrefItem(item: CrossrefItem): Paper {
  const doi = item.DOI || '';
  const id = doi ? `doi:${doi}` : `cr:${Math.random().toString(36).slice(2, 10)}`;
  const dateParts = item.published?.['date-parts']?.[0] || item.issued?.['date-parts']?.[0] || [2024];
  const year = dateParts[0] || 2024;
  const date = `${year}-${String(dateParts[1] || 1).padStart(2, '0')}-${String(dateParts[2] || 1).padStart(2, '0')}`;
  const authors = (item.author || [])
    .map((a) => a.name || [a.given, a.family].filter(Boolean).join(' '))
    .filter(Boolean);
  const pdfLink = (item.link || []).find((l) => /pdf/i.test(l['content-type'] || '') || /\.pdf$/i.test(l.URL || ''))?.URL;
  const venue = item['container-title']?.[0] || 'Crossref 期刊文献';
  const tags = (item.subject || []).slice(0, 3);

  const paper = createRemotePaper({
    id,
    title: item.title?.[0] || 'Untitled Paper',
    authors,
    year,
    date,
    venue,
    abstract: item.abstract || '',
    cites: item['is-referenced-by-count'] || 0,
    doi: doi || undefined,
    isOpenAccess: Boolean(pdfLink),
    pdfUrl: pdfLink,
    absUrl: item.URL || (doi ? `https://doi.org/${doi}` : undefined),
    tags: tags.length ? tags : ['Crossref'],
    sourceLabel: 'Crossref',
  });
  remoteCache.set(paper.id, paper);
  return paper;
}

async function searchCrossref(options: GlobalSearchOptions, signal?: AbortSignal): Promise<GlobalSearchResult> {
  const { query, disciplineId = 'all', yearFrom = 1900, yearTo = 2026, minCites = 0, sortBy = 'recommended', page = 1, perPage = 12 } = options;
  const trimmed = query.trim();
  const translated = trimmed ? translateForGlobalSearch(trimmed) : '';
  const discHint = DISCIPLINE_KEYWORDS[disciplineId] || '';
  const combinedQuery = [translated, discHint].filter(Boolean).join(' ') || 'artificial intelligence OR medicine OR physics';

  const params = new URLSearchParams();
  params.set('query', combinedQuery);
  params.set('rows', String(perPage));
  params.set('offset', String((page - 1) * perPage));

  const filterParts: string[] = ['type:journal-article'];
  if (yearFrom > 1900) filterParts.push(`from-pub-date:${yearFrom}-01-01`);
  if (yearTo < 2026) filterParts.push(`until-pub-date:${yearTo}-12-31`);
  params.set('filter', filterParts.join(','));

  if (sortBy === 'cites') {
    params.set('sort', 'is-referenced-by-count');
    params.set('order', 'desc');
  } else if (sortBy === 'newest') {
    params.set('sort', 'published');
    params.set('order', 'desc');
  } else {
    params.set('sort', 'relevance');
    params.set('order', 'desc');
  }

  const resp = await fetch(`https://api.crossref.org/works?${params.toString()}`, { signal });
  if (!resp.ok) throw new Error(`Crossref HTTP ${resp.status}`);
  const data = (await resp.json()) as { message?: { 'total-results'?: number; items?: CrossrefItem[] } };
  let papers = (data.message?.items || []).map(mapCrossrefItem);
  if (minCites > 0) papers = papers.filter((p) => p.cites >= minCites);
  const totalCount = data.message?.['total-results'] ?? papers.length;

  return {
    papers,
    totalCount,
    page,
    totalPages: Math.max(1, Math.min(100, Math.ceil(totalCount / perPage))),
    sourceName: 'Crossref',
    translatedQuery: trimmed && translated !== trimmed ? translated : undefined,
  };
}

/* ---------------- DOAJ (10M+ 100% Free Open Access, CORS=*) ---------------- */
interface DoajItem {
  id: string;
  bibjson?: {
    title?: string;
    abstract?: string;
    year?: string;
    author?: Array<{ name?: string }>;
    journal?: { title?: string };
    identifier?: Array<{ type?: string; id?: string }>;
    link?: Array<{ url?: string; type?: string }>;
    keywords?: string[];
  };
}

function mapDoajItem(item: DoajItem): Paper {
  const b = item.bibjson || {};
  const doi = b.identifier?.find((x) => x.type?.toLowerCase() === 'doi')?.id;
  const fulltextUrl = b.link?.find((l) => l.type === 'fulltext')?.url || b.link?.[0]?.url;
  const year = parseInt(b.year || '2024', 10) || 2024;
  const paper = createRemotePaper({
    id: doi ? `doi:${doi}` : `doaj:${item.id}`,
    title: b.title || 'Untitled Open Access Paper',
    authors: (b.author || []).map((a) => a.name || '').filter(Boolean),
    year,
    venue: b.journal?.title || 'DOAJ 开放获取期刊',
    abstract: b.abstract || '',
    cites: 0,
    doi,
    isOpenAccess: true,
    pdfUrl: fulltextUrl,
    absUrl: fulltextUrl || (doi ? `https://doi.org/${doi}` : undefined),
    tags: (b.keywords || []).slice(0, 3),
    sourceLabel: 'DOAJ',
  });
  remoteCache.set(paper.id, paper);
  return paper;
}

async function searchDOAJ(options: GlobalSearchOptions, signal?: AbortSignal): Promise<GlobalSearchResult> {
  const { query, disciplineId = 'all', page = 1, perPage = 12 } = options;
  const trimmed = query.trim();
  const translated = trimmed ? translateForGlobalSearch(trimmed) : '';
  const discHint = DISCIPLINE_KEYWORDS[disciplineId] || '';
  const q = [translated, discHint].filter(Boolean).join(' ') || 'science';

  const url = `https://doaj.org/api/search/articles/${encodeURIComponent(q)}?pageSize=${perPage}&page=${page}`;
  const resp = await fetch(url, { signal });
  if (!resp.ok) throw new Error(`DOAJ HTTP ${resp.status}`);
  const data = (await resp.json()) as { total?: number; results?: DoajItem[] };
  const papers = (data.results || []).map(mapDoajItem);
  const totalCount = data.total ?? papers.length;

  return {
    papers,
    totalCount,
    page,
    totalPages: Math.max(1, Math.min(100, Math.ceil(totalCount / perPage))),
    sourceName: 'DOAJ 免费全文库',
    translatedQuery: trimmed && translated !== trimmed ? translated : undefined,
  };
}

/* ---------------- Europe PMC (45M+ BioMed / Life Science / OA, CORS=*) ---------------- */
interface EpmcItem {
  id: string;
  pmid?: string;
  pmcid?: string;
  doi?: string;
  title?: string;
  authorString?: string;
  pubYear?: string;
  journalTitle?: string;
  abstractText?: string;
  citedByCount?: number;
  isOpenAccess?: string;
  fullTextUrlList?: { fullTextUrl?: Array<{ url?: string; documentStyle?: string; availabilityCode?: string }> };
}

function mapEpmcItem(item: EpmcItem): Paper {
  const isOA = item.isOpenAccess === 'Y' || Boolean(item.pmcid);
  const pdfEntry = item.fullTextUrlList?.fullTextUrl?.find((u) => u.documentStyle === 'pdf' && u.availabilityCode === 'OA')?.url;
  const pdfUrl = pdfEntry || (item.pmcid ? `https://europepmc.org/articles/${item.pmcid}?pdf=render` : undefined);
  const absUrl = item.doi
    ? `https://doi.org/${item.doi}`
    : item.pmcid
      ? `https://europepmc.org/article/PMC/${item.pmcid.replace(/^PMC/, '')}`
      : `https://europepmc.org/article/MED/${item.id}`;
  const year = parseInt(item.pubYear || '2024', 10) || 2024;
  const paper = createRemotePaper({
    id: item.doi ? `doi:${item.doi}` : `epmc:${item.id}`,
    title: stripTags(item.title),
    authors: (item.authorString || '').split(',').map((s) => s.trim().replace(/\.$/, '')).filter(Boolean),
    year,
    venue: item.journalTitle || 'Europe PMC',
    abstract: item.abstractText || '',
    cites: item.citedByCount || 0,
    doi: item.doi,
    isOpenAccess: isOA,
    pdfUrl,
    absUrl,
    tags: isOA ? ['Open Access', 'Europe PMC'] : ['Europe PMC'],
    sourceLabel: 'Europe PMC',
  });
  remoteCache.set(paper.id, paper);
  return paper;
}

async function searchEuropePMC(options: GlobalSearchOptions, signal?: AbortSignal): Promise<GlobalSearchResult> {
  const { query, yearFrom = 1900, yearTo = 2026, openAccessOnly = false, sortBy = 'recommended', page = 1, perPage = 12 } = options;
  const trimmed = query.trim();
  const translated = trimmed ? translateForGlobalSearch(trimmed) : 'AlphaFold OR CRISPR OR medicine';
  const clauses = [translated];
  if (openAccessOnly) clauses.push('OPEN_ACCESS:y');
  if (yearFrom > 1900 || yearTo < 2026) {
    clauses.push(`PUB_YEAR:[${Math.max(1900, yearFrom)} TO ${Math.min(2026, yearTo)}]`);
  }

  const params = new URLSearchParams();
  params.set('query', clauses.join(' AND '));
  params.set('format', 'json');
  params.set('resultType', 'core');
  params.set('pageSize', String(perPage));
  params.set('page', String(page));
  if (sortBy === 'cites') params.set('sort', 'CITED desc');
  else if (sortBy === 'newest') params.set('sort', 'P_PDATE_D desc');

  const resp = await fetch(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?${params.toString()}`, { signal });
  if (!resp.ok) throw new Error(`Europe PMC HTTP ${resp.status}`);
  const data = (await resp.json()) as { hitCount?: number; resultList?: { result?: EpmcItem[] } };
  const papers = (data.resultList?.result || []).map(mapEpmcItem);
  const totalCount = data.hitCount ?? papers.length;

  return {
    papers,
    totalCount,
    page,
    totalPages: Math.max(1, Math.min(100, Math.ceil(totalCount / perPage))),
    sourceName: 'Europe PMC',
    translatedQuery: trimmed && translated !== trimmed ? translated : undefined,
  };
}

/* ---------------- Unified Multi-Source Orchestrator ---------------- */
export interface GlobalSearchOptions {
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

export interface GlobalSearchResult {
  papers: Paper[];
  totalCount: number;
  page: number;
  totalPages: number;
  sourceName: string;
  translatedQuery?: string;
}

export async function searchOpenAlex(options: GlobalSearchOptions): Promise<GlobalSearchResult> {
  const { query, disciplineId = 'all', openAccessOnly = false, page = 1, signal } = options;
  const trimmed = query.trim();

  // Direct DOI lookup via Crossref
  const doiMatch = trimmed.match(/(?:https?:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/[-._;()/:A-Z0-9]+)/i);
  if (doiMatch) {
    const doi = doiMatch[1];
    const resp = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, { signal });
    if (!resp.ok) throw new Error(`DOI 查询失败 (HTTP ${resp.status})`);
    const data = (await resp.json()) as { message: CrossrefItem };
    const paper = mapCrossrefItem(data.message);
    return { papers: [paper], totalCount: 1, page: 1, totalPages: 1, sourceName: 'Crossref DOI' };
  }

  // Pick optimal primary source based on discipline & OA preference
  const engines: Array<() => Promise<GlobalSearchResult>> =
    disciplineId === 'biomed'
      ? [
          () => searchEuropePMC(options, signal),
          () => searchDOAJ(options, signal),
          () => searchCrossref(options, signal),
        ]
      : openAccessOnly
        ? [
            () => searchDOAJ(options, signal),
            () => searchEuropePMC({ ...options, openAccessOnly: true }, signal),
            () => searchCrossref(options, signal),
          ]
        : ['literature', 'philosophy', 'psychology', 'humanities', 'economics'].includes(disciplineId)
          ? [
              () => searchCrossref(options, signal),
              () => searchDOAJ(options, signal),
            ]
          : [
              () => searchCrossref(options, signal),
              () => searchDOAJ(options, signal),
              () => searchEuropePMC(options, signal),
            ];

  let lastErr: unknown;
  let result: GlobalSearchResult | null = null;
  for (const run of engines) {
    try {
      result = await run();
      if (result.papers.length > 0) break;
    } catch (err) {
      if (signal?.aborted) throw err;
      lastErr = err;
    }
  }

  if (!result) {
    // Graceful fallback to curated classics for the requested discipline
    const discObj = OPENALEX_DISCIPLINES.find((d) => d.id === disciplineId);
    const localHits = CATALOG_PAPERS.filter((p) => {
      if (discObj && discObj.id !== 'all' && p.category !== discObj.domainFallback) return false;
      if (trimmed) return scorePaperMatch(p, trimmed) > 0;
      return true;
    }).sort((a, b) => b.impactScore - a.impactScore);
    if (localHits.length > 0) {
      return {
        papers: localHits.slice(0, 12),
        totalCount: localHits.length,
        page: 1,
        totalPages: 1,
        sourceName: '典藏精选（在线源暂缓）',
      };
    }
    throw lastErr instanceof Error ? lastErr : new Error('所有免费学术检索源暂时无响应');
  }

  // On page 1, prepend up to 2–3 matching curated interactive showcases
  if (page === 1 && !options.openAccessOnly) {
    const discObj = OPENALEX_DISCIPLINES.find((d) => d.id === disciplineId);
    const matches = trimmed
      ? CATALOG_PAPERS.map((p) => ({ p, s: scorePaperMatch(p, trimmed) }))
          .filter((x) => x.s >= 28)
          .filter((x) => !discObj || discObj.id === 'all' || x.p.category === discObj.domainFallback || disciplineId === 'cs')
          .sort((a, b) => b.s - a.s)
          .slice(0, 2)
          .map((x) => x.p)
      : discObj && discObj.id !== 'all'
        ? CATALOG_PAPERS.filter((p) => p.category === discObj.domainFallback)
            .sort((a, b) => b.impactScore - a.impactScore)
            .slice(0, 3)
        : [];

    if (matches.length > 0) {
      const seenDois = new Set(matches.map((m) => m.doi?.toLowerCase()).filter(Boolean));
      const deduped = result.papers.filter((rp) => !rp.doi || !seenDois.has(rp.doi.toLowerCase()));
      result = {
        ...result,
        papers: [...matches, ...deduped],
      };
    }
  }

  return result;
}

export async function fetchOpenAlexWork(id: string): Promise<Paper | null> {
  const cached = remoteCache.get(id);
  if (cached) return cached;

  try {
    if (id.startsWith('doi:')) {
      const doi = id.slice(4);
      const resp = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
      if (!resp.ok) return null;
      const data = (await resp.json()) as { message: CrossrefItem };
      return mapCrossrefItem(data.message);
    }
    if (id.startsWith('doaj:')) {
      const doajId = id.slice(5);
      const resp = await fetch(`https://doaj.org/api/articles/${encodeURIComponent(doajId)}`);
      if (!resp.ok) return null;
      const data = (await resp.json()) as DoajItem;
      return mapDoajItem(data);
    }
    if (id.startsWith('epmc:')) {
      const epmcId = id.slice(5);
      const resp = await fetch(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:${encodeURIComponent(epmcId)}&format=json&resultType=core&pageSize=1`);
      if (!resp.ok) return null;
      const data = (await resp.json()) as { resultList?: { result?: EpmcItem[] } };
      return data.resultList?.result?.[0] ? mapEpmcItem(data.resultList.result[0]) : null;
    }
  } catch {
    return null;
  }
  return null;
}

export async function fetchRelatedOpenAlexWorks(_ids: string[]): Promise<Paper[]> {
  return [];
}

export interface StarLinkNode {
  id: string;
  paper: Paper;
  relation: 'foundation' | 'peer' | 'descendant' | 'cross';
  label: string;
  sharedConcepts: string[];
  strength: number; // 0.35 - 1.0
}

export interface StarGraphEdge {
  source: string;
  target: string;
  weight: number; // 0.25 - 1.0
  kind: 'origin' | 'cluster';
}

function getTopKeywords(title: string): string[] {
  const stop = new Set(['with', 'from', 'that', 'this', 'using', 'into', 'for', 'and', 'the', 'are', 'via', 'based', 'towards', 'learning', 'neural', 'model', 'models', 'study', 'analysis', 'method', 'approach', 'paper', 'high', 'deep', 'large']);
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stop.has(w))
    .slice(0, 5);
}

/**
 * Builds rich, Connected-Papers-density star graph nodes (12–14 satellites)
 * for ANY paper (curated or live remote).
 */
export function buildCuratedStarNodes(paper: Paper): StarLinkNode[] {
  const map = new Map<string, StarLinkNode>();
  const curatedById = new Map(CATALOG_PAPERS.map((p) => [p.id, p]));

  // 1. Explicit outgoing links
  for (const link of paper.constellation) {
    const target = curatedById.get(link.id) || remoteCache.get(link.id);
    if (!target || target.id === paper.id) continue;
    const shared = paper.tags.filter((t) => target.tags.some((tt) => tt.toLowerCase() === t.toLowerCase()));
    map.set(target.id, {
      id: target.id,
      paper: target,
      relation: link.relation,
      label: link.label,
      sharedConcepts: shared.length ? shared : target.tags.slice(0, 3),
      strength: 0.94,
    });
  }

  // 2. Automatic reverse links from other catalog papers pointing to this paper
  for (const other of CATALOG_PAPERS) {
    if (other.id === paper.id || map.has(other.id)) continue;
    const rev = other.constellation.find((c) => c.id === paper.id);
    if (rev) {
      const flippedRel: StarLinkNode['relation'] =
        rev.relation === 'foundation' ? 'descendant' : rev.relation === 'descendant' ? 'foundation' : 'peer';
      map.set(other.id, {
        id: other.id,
        paper: other,
        relation: flippedRel,
        label:
          flippedRel === 'descendant'
            ? `基于本文演进：${rev.label}`
            : flippedRel === 'foundation'
              ? `为本文奠基：${rev.label}`
              : rev.label,
        sharedConcepts: other.tags.slice(0, 3),
        strength: 0.84,
      });
    }
  }

  // 3. Shared-tag, keyword, and same-domain neighbors to form a lush 12–14 node cluster
  if (map.size < 13) {
    const paperWords = new Set(getTopKeywords(paper.title));
    const scored = CATALOG_PAPERS.filter((c) => c.id !== paper.id && !map.has(c.id))
      .map((c) => {
        const sharedTags = paper.tags.filter((t) =>
          c.tags.some((tt) => tt.toLowerCase().includes(t.toLowerCase()) || t.toLowerCase().includes(tt.toLowerCase()))
        );
        const sharedWords = getTopKeywords(c.title).filter((w) => paperWords.has(w));
        const sameDomain = c.category === paper.category ? 1 : 0;
        const yearGap = Math.abs(c.year - paper.year);
        return {
          c,
          sharedTags,
          sharedWords,
          sameDomain,
          yearGap,
          score: sharedTags.length * 4 + sharedWords.length * 3 + sameDomain * 3.5 + Math.log10(c.cites + 10) * 0.4 - yearGap * 0.08,
        };
      })
      .sort((a, b) => b.score - a.score);

    for (const item of scored) {
      if (map.size >= 13) break;
      const isCross = item.sameDomain === 0 && item.sharedTags.length === 0 && item.sharedWords.length === 0;
      const rel: StarLinkNode['relation'] = isCross
        ? 'cross'
        : item.c.year < paper.year - 1
          ? 'foundation'
          : item.c.year > paper.year + 1
            ? 'descendant'
            : 'peer';
      const concepts = Array.from(new Set([...item.sharedTags, ...item.sharedWords, ...item.c.tags.slice(0, 2)])).slice(0, 3);
      const reason = isCross
        ? `跨学科方法共振 · 可与「${item.c.tags[0]}」形成跨领域对照`
        : item.sharedTags.length
          ? `围绕「${item.sharedTags.slice(0, 2).join('、')}」展开的${rel === 'foundation' ? '前置基础研究' : rel === 'descendant' ? '后续演进推进' : '同期对照研究'}`
          : item.sharedWords.length
            ? `标题核心概念重合（${item.sharedWords.slice(0, 2).join(' / ')}）· 相差 ${item.yearGap} 年`
            : `同领域关键坐标文献（${item.c.venue.split(' ')[0]} · ${item.c.year}）`;
      map.set(item.c.id, {
        id: item.c.id,
        paper: item.c,
        relation: rel,
        label: reason,
        sharedConcepts: concepts,
        strength: isCross ? 0.42 : Math.min(0.82, 0.52 + (item.sharedTags.length + item.sharedWords.length) * 0.09),
      });
    }
  }

  return Array.from(map.values()).slice(0, 14);
}

/**
 * Generates authentic origin + inter-satellite edges for the force-directed layout.
 */
export function buildStarGraphEdges(origin: Paper, nodes: StarLinkNode[]): StarGraphEdge[] {
  const edges: StarGraphEdge[] = [];
  const edgeKeys = new Set<string>();
  const addEdge = (a: string, b: string, weight: number, kind: 'origin' | 'cluster') => {
    const key = a < b ? `${a}::${b}` : `${b}::${a}`;
    if (a === b || edgeKeys.has(key)) return;
    edgeKeys.add(key);
    edges.push({ source: a, target: b, weight, kind });
  };

  // Origin edges
  for (const n of nodes) {
    addEdge(origin.id, n.id, Math.max(0.42, n.strength), 'origin');
  }

  // Satellite-to-satellite semantic & citation cluster edges
  const candidates: Array<{ a: string; b: string; weight: number }> = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const na = nodes[i];
      const nb = nodes[j];
      const explicitLink =
        na.paper.constellation.some((c) => c.id === nb.id) ||
        nb.paper.constellation.some((c) => c.id === na.id);
      const sharedTags = na.paper.tags.filter((t) =>
        nb.paper.tags.some((tt) => tt.toLowerCase() === t.toLowerCase())
      ).length;
      const sharedConcepts = na.sharedConcepts.filter((c) =>
        nb.sharedConcepts.some((cc) => cc.toLowerCase() === c.toLowerCase())
      ).length;
      const sameCat = na.paper.category === nb.paper.category;
      const sameRel = na.relation === nb.relation && na.relation !== 'cross';
      const closeYears = Math.abs(na.paper.year - nb.paper.year) <= 4;

      let score = 0;
      if (explicitLink) score += 0.9;
      score += sharedTags * 0.25 + sharedConcepts * 0.2;
      if (sameCat) score += 0.24;
      if (sameRel && closeYears) score += 0.16;

      if (score >= 0.38) {
        candidates.push({ a: na.id, b: nb.id, weight: Math.min(0.95, score) });
      }
    }
  }

  candidates
    .sort((x, y) => y.weight - x.weight)
    .slice(0, 26)
    .forEach((c) => addEdge(c.a, c.b, c.weight, 'cluster'));

  return edges;
}

/**
 * Fetches live satellite papers from Crossref / Europe PMC for non-curated papers
 * and merges them with same-discipline curated anchors for a rich 12–13 node graph.
 */
export async function fetchLiveRelatedPapers(paper: Paper): Promise<StarLinkNode[]> {
  const baseNodes = buildCuratedStarNodes(paper);
  if (paper.source === 'curated' && baseNodes.length >= 10) {
    return baseNodes;
  }

  const keywords = getTopKeywords(paper.title);
  const query = keywords.length >= 2 ? keywords.slice(0, 3).join(' ') : paper.tags.slice(0, 2).join(' ') || paper.title.slice(0, 40);

  const liveSatellites: StarLinkNode[] = [];
  try {
    const res =
      paper.category === 'biomed'
        ? await searchEuropePMC({ query, perPage: 10, sortBy: 'cites' })
        : await searchCrossref({ query, perPage: 10, sortBy: 'recommended' });

    for (const candidate of res.papers) {
      if (candidate.id === paper.id) continue;
      if (paper.doi && candidate.doi && candidate.doi.toLowerCase() === paper.doi.toLowerCase()) continue;
      const candWords = getTopKeywords(candidate.title);
      const overlap = keywords.filter((w) => candWords.includes(w));
      const rel: StarLinkNode['relation'] =
        candidate.year < paper.year - 1
          ? 'foundation'
          : candidate.year > paper.year + 1
            ? 'descendant'
            : 'peer';
      const label = overlap.length
        ? `核心概念重合（${overlap.slice(0, 2).join(' / ')}）· ${rel === 'foundation' ? '前期相关研究' : rel === 'descendant' ? '后续延伸工作' : '同期对照研究'}`
        : `同主题检索邻近 · 发表于 ${candidate.venue}（${candidate.year}）`;

      liveSatellites.push({
        id: candidate.id,
        paper: candidate,
        relation: rel,
        label,
        sharedConcepts: overlap.length ? overlap : candidate.tags.slice(0, 3),
        strength: Math.min(0.95, 0.56 + overlap.length * 0.14),
      });
      if (liveSatellites.length >= 9) break;
    }
  } catch {
    // gracefully fall back to curated anchors below
  }

  // Merge live satellites + top 4 curated anchors for cross-era context
  const merged = new Map<string, StarLinkNode>();
  for (const s of liveSatellites) merged.set(s.id, s);
  for (const anchor of baseNodes.slice(0, 5)) {
    if (!merged.has(anchor.id) && merged.size < 13) {
      merged.set(anchor.id, {
        ...anchor,
        relation: anchor.paper.category === paper.category ? anchor.relation : 'cross',
      });
    }
  }
  return Array.from(merged.values()).slice(0, 14);
}
