import { CATALOG_PAPERS, hydratePaper } from '../data/catalog';
import { topicsFor } from '../data/edition';
import { DOMAINS, OPENALEX_DISCIPLINES } from '../data/domains';
import type { DomainId, LabType, Paper, RawPaper, SearchFilters } from '../types/paper';

const SYNONYMS: Record<string, string[]> = {
  ai: ['人工智能', 'artificial intelligence', 'neural network', 'machine learning', '强化学习', '深度学习','大语言模型','神经网络'],
  人工智能: ['artificial intelligence','ai','神经网络','机器学习','大语言模型','强化学习'],
  相对论: ['relativity','爱因斯坦','einstein'],
  图灵: ['turing'],
  黑洞成像: ['m87'],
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
      if (token === k || (k.length > 1 && /[一-龥]/.test(k) && token.includes(k))) {
        vals.forEach((v) => terms.add(v.toLowerCase()));
      }
    }
  }
  return Array.from(terms);
}

// Cache normalized fields so the three search surfaces can rank a long author list
// on each keystroke without repeatedly stripping accents or joining strings.
const authorAliases = new Map(
  Object.entries({
    爱因斯坦: 'einstein',
    图灵: 'turing',
    香农: 'shannon',
    纳什: 'nash',
    罗素: 'russell',
    杨立昆: 'lecun',
    辛顿: 'hinton',
    卡尼曼: 'kahneman',
    班杜拉: 'bandura',
    库恩: 'kuhn',
    巴特: 'barthes',
    罗尔斯: 'rawls',
    塞尔: 'searle',
    阿伦特: 'arendt',
  })
);
const searchEntries = new WeakMap<Paper, string[]>();
const simplify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[‐‑–—]/g, '-');
const queries = new Map<string, string[]>();
function termsFor(query: string) {
  if (queries.has(query)) return queries.get(query)!;
  if (queries.size >= 64) queries.clear();
  const terms = expandTerms(query).map(simplify);
  queries.set(query, terms);
  return terms;
}
function containsTerm(text: string, term: string) {
  // Avoid treating the initials AI as a match in words such as air or trial.
  if (/^[a-z]{2,3}$/.test(term)) return text.split(/[^a-z0-9]+/).includes(term);
  return text.includes(term);
}
export function scorePaperMatch(paper: Paper, query: string): number {
  const norm = simplify(normalizeQuery(query));
  if (!norm) return 1;
  if (paper.id.toLowerCase() === norm || paper.doi?.toLowerCase() === norm) return 280;
  if (/^\d{4}$/.test(norm)) return paper.year === Number(norm) ? 150 : 0;
  if (norm.startsWith('10.') && norm.includes('/')) return 0;
  let fields = searchEntries.get(paper);
  if (!fields) {
    fields = [
      paper.title,
      paper.digest?.titleZh ?? '',
      [...paper.tags, ...topicsFor(paper.id), DOMAINS[paper.category].label].join(' '),
      paper.authors.join(' '),
      paper.brief,
      paper.venue,
    ].map(simplify);
    searchEntries.set(paper, fields);
  }
  const [title, zh, tags, authors, brief, venue] = fields;
  if (title === norm || zh === norm) return 240;
  if (paper.id.toLowerCase().includes(norm) && norm.length >= 5) return 135;
  let score = 0;
  if (paper.tags.some((t) => t.toLowerCase() === norm)) score += 50;
  const alias = authorAliases.get(norm);
  if (alias && authors.includes(alias)) score += 130;
  if (containsTerm(title, norm) || containsTerm(zh, norm)) score += 84;
  if (containsTerm(tags, norm)) score += 54;
  if (containsTerm(authors, norm)) score += 50;
  if (containsTerm(brief, norm)) score += 24;
  if (containsTerm(venue, norm)) score += 12;
  if (!score && norm.includes(' ')) {
    const tokens = norm.split(/\s+/).filter(Boolean);
    if (!tokens.every((t) => t === String(paper.year) || fields!.some((text) => containsTerm(text, t))))
      return 0;
    score = 45;
  }
  if (!score && norm.length > 1) {
    for (const term of termsFor(norm)) {
      if (term === norm) continue;
      const contains = (text: string) => containsTerm(text, term);
      if (contains(title) || contains(zh)) score += 12;
      if (contains(tags)) score += 9;
      if (contains(brief) || contains(authors)) score += 5;
    }
    score = Math.min(score, 36);
  }
  return score ? score + paper.impactScore : 0;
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
    pdfUrl: params.pdfUrl && /^https?:\/\//i.test(params.pdfUrl) ? params.pdfUrl : undefined,
    absUrl: params.absUrl && /^https?:\/\//i.test(params.absUrl) ? params.absUrl : (params.doi ? `https://doi.org/${params.doi}` : undefined),
    source: 'openalex',
    cites: params.cites,
    history: {},
    labType,
    labCaption: `来自 ${params.sourceLabel} 的实时检索文献；可根据学科主题辅助理解核心研究结构。`,
    intuition: cleanAbs || `${params.sourceLabel} 暂未收录摘要，请前往出版商网站阅读原文。`,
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
      evolution: ['可点击星图中的关联节点切换中心文献，沿引用脉络继续探索'],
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

// A connection is a reading recommendation. Neither chronology nor the number
// of citations establishes that two papers cite one another.
const graphStopWords = new Set([
  'with',
  'from',
  'that',
  'this',
  'using',
  'into',
  'based',
  'towards',
  'learning',
  'neural',
  'model',
  'models',
  'modeling',
  'study',
  'analysis',
  'method',
  'approach',
  'paper',
  'high',
  'deep',
  'large',
  'theory',
  'under',
  'through',
  'need',
  'review',
  'their',
  'between',
  'than',
  'have',
  'more',
  'without',
  'using',
  'also',
  'there',
  'over',
  'about',
  'some',
  'these',
  'beyond',
  'evidence',
  'first',
  'systems',
  'which',
  'when',
  'what',
  'data',
  'principles',
  'impact',
  'different',
  'like',
  'years',
  'people',
  'general',
  'based',
  'global',
  'science',
  'power',
  'single',
  'physical',
  'social',
  'from',
  'point',
  'process',
  'problem',
  'systematic',
  'effects',
  'programmable',
  'toward',
  'role',
  'research',
  'case',
  'other',
]);

function getTopKeywords(title: string): string[] {
  const lower = title.toLowerCase();
  const hasHan = /\p{Script=Han}/u;
  const tokens =
    hasHan.test(lower) && typeof Intl.Segmenter === 'function'
      ? [...new Intl.Segmenter('zh', { granularity: 'word' }).segment(lower)]
          .filter((s) => s.isWordLike)
          .map((s) => s.segment)
      : lower.match(/[\p{L}\p{N}]+/gu) || [];
  return [
    ...new Set(
      tokens.filter((w) => w.length >= (hasHan.test(w) ? 2 : 4) && !graphStopWords.has(w) && !/^\d+$/.test(w))
    ),
  ];
}

// Publisher names, access flags and awards are not subject terms.
const metadataTags = new Set(['crossref', 'europe pmc', 'doaj', 'open access', '诺贝尔奖']);
const termCache = new WeakMap<Paper, Map<string, string>>();
function graphTerms(p: Paper): Map<string, string> {
  const cached = termCache.get(p);
  if (cached) return cached;
  const terms = new Map<string, string>();
  for (const term of [...getTopKeywords(p.title), ...p.tags]) {
    const key = term.trim().toLowerCase();
    if (key && !metadataTags.has(key)) terms.set(key, term);
  }
  termCache.set(p, terms);
  return terms;
}

function commonTerms(a: Paper, b: Paper): string[] {
  const terms = graphTerms(b);
  const shared = [...graphTerms(a)].filter(([key]) => terms.has(key)).map(([, term]) => term);
  // Avoid merging unrelated senses of a lone keyword across collections
  // (for example, power transformers and neural transformers).
  if (
    (a.digest || b.digest) &&
    shared.length === 1 &&
    a.category !== b.category &&
    !a.tags.some((t) => t.toLowerCase() === shared[0].toLowerCase()) &&
    !b.tags.some((t) => t.toLowerCase() === shared[0].toLowerCase())
  )
    return [];
  if (shared.length === 1 && (a.source !== 'curated' || b.source !== 'curated')) {
    if (a.source !== b.source || a.category !== b.category) return [];
    if (/^(transformers?|attention|networks?|systems?|agent|language|memory|design)$/i.test(shared[0]))
      return [];
  }
  return shared;
}

export { commonTerms as sharedGraphTerms };

function termLabel(terms: string[]): string {
  return '共同关键词：' + terms.slice(0, 3).join('、');
}

function sameWork(a: Paper, b: Paper): boolean {
  if (a.id === b.id || (a.doi && b.doi && a.doi.toLowerCase() === b.doi.toLowerCase())) return true;
  const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const title = normalize(a.title);
  return Boolean(title) && title === normalize(b.title);
}

function takeUnique(origin: Paper, candidates: StarLinkNode[]): StarLinkNode[] {
  const result: StarLinkNode[] = [];
  for (const node of candidates) {
    if (sameWork(origin, node.paper) || result.some((n) => sameWork(n.paper, node.paper))) continue;
    result.push(node);
    if (result.length === 14) break;
  }
  return result;
}

const humanStudies = new Set<DomainId>(['humanities', 'literature', 'philosophy', 'psychology', 'economics']);
const computing = new Set<DomainId>([
  'nlp',
  'llm',
  'ml',
  'cv',
  'systems',
  'graph',
  'generative',
  'multimodal',
  'rl',
]);

function relationOf(a: Paper, b: Paper): StarLinkNode['relation'] {
  if (a.category !== b.category && !(computing.has(a.category) && computing.has(b.category))) return 'cross';
  const gap = b.year - a.year;
  return gap < -1 ? 'foundation' : gap > 1 ? 'descendant' : 'peer';
}

// A few cross-readings need context that can't be inferred from title words.
// Notes are symmetric so they also make sense when a reader changes the center.
const readingNotes: [string, string, string][] = [
  ['W2112349015', 'W2125847683', '读者如何赋予文本意义？程序能否理解它处理的符号？'],
  ['W2112349015', 'W2149081122', '巴特讨论作者的权威，巴赫金关注小说中的多种声音。'],
  ['W2112349015', 'W2045198220', '对读巴特的文本阐释与莫雷蒂的文学远读。'],
  ['W2112349015', 'W2168421004', '巴特质疑作者的权威，本雅明讨论原作的独特性。'],
  ['W2125847683', 'W2155245210', '对读符号理解的思想实验与短时记忆的容量研究。'],
  ['W2125847683', '1706.03762', '结合 Transformer 的语言处理方式，重读塞尔的中文房间论证。'],
  ['W2125847683', '2501.12948', '生成推理步骤是否意味着理解？可用中文房间论证检视这一问题。'],
  ['W2125847683', 'W2140190241', '香农把语义排除在通信模型之外，塞尔追问语义从何而来。'],
  ['W2125847683', 'W2008942963', '两种哲学方法：塞尔用思想实验，库恩考察科学史。'],
  ['W2096411220', 'W2108818539', '特沃斯基和卡尼曼从判断偏差进一步研究风险决策。'],
  ['W2096411220', 'W2155245210', '结合记忆容量的限制，思考人为何依赖判断捷径。'],
  ['W2096411220', 'W2146205411', '对读两种判断：对事件概率的估计和对自身能力的评估。'],
];

function pairKey(a: string, b: string): string {
  return a < b ? a + '|' + b : b + '|' + a;
}
const notes = new Map(readingNotes.map(([a, b, note]) => [pairKey(a, b), note]));
function directNote(a: Paper, b: Paper): string | undefined {
  const cites = (from: Paper, to: Paper) => from.digest?.references.includes(to.id);
  if (cites(a, b) || cites(b, a)) {
    const [from, to] = cites(a, b) ? [a, b] : [b, a];
    return (
      'Crossref 参考文献 · 《' +
      (from.digest?.titleZh || from.title) +
      '》引用了《' +
      (to.digest?.titleZh || to.title) +
      '》。'
    );
  }
  return (
    notes.get(pairKey(a.id, b.id)) ||
    a.constellation.find((c) => c.id === b.id)?.label ||
    b.constellation.find((c) => c.id === a.id)?.label ||
    sharedTopic(a, b)
  );
}

function sharedTopic(a: Paper, b: Paper) {
  if (!a.digest && !b.digest) return;
  const names = topicsFor(b.id);
  const shared = topicsFor(a.id).find((t) => names.includes(t));
  return shared ? '主题对读 · ' + shared : undefined;
}

export function buildCuratedStarNodes(paper: Paper): StarLinkNode[] {
  // Recover editorial links when a search result is also in the catalog.
  const origin = CATALOG_PAPERS.find((c) => sameWork(paper, c)) || paper;
  const direct = CATALOG_PAPERS.filter((c) => directNote(origin, c));
  const candidates: StarLinkNode[] = [];

  for (const candidate of CATALOG_PAPERS) {
    if (candidate.id === origin.id) continue;
    const sharedConcepts = commonTerms(origin, candidate);
    const relation = relationOf(origin, candidate);
    const outgoing = origin.constellation.findIndex((c) => c.id === candidate.id);
    const note = directNote(origin, candidate);
    let label: string;
    let strength: number;
    if (note) {
      label = note;
      const verified =
        origin.digest?.references.includes(candidate.id) || candidate.digest?.references.includes(origin.id);
      strength = verified
        ? 1
        : outgoing >= 0
          ? 0.98 - outgoing * 0.01
          : note.startsWith('主题对读')
            ? 0.84
            : 0.86;
    } else if (sharedConcepts.length) {
      label = termLabel(sharedConcepts);
      strength = Math.min(0.8, 0.6 + sharedConcepts.length * 0.06);
    } else {
      // Only follow an actual two-step path. Never fill a sparse graph by
      // assuming that papers of similar age or popularity are related.
      const bridges = direct.filter((p) => directNote(p, candidate));
      if (!bridges.length) continue;
      const via = bridges[0];
      const author = via.authors[0].split(' ').at(-1);
      label = '延伸阅读 · 经由 ' + author + '（' + via.year + '）的《' + via.title.split(':')[0] + '》相连。';
      const adjacent =
        relation !== 'cross' || (humanStudies.has(origin.category) && humanStudies.has(candidate.category));
      strength = Math.min(0.62, 0.4 + bridges.length * 0.05 + (adjacent ? 0.1 : 0));
    }
    candidates.push({ id: candidate.id, paper: candidate, relation, label, sharedConcepts, strength });
  }
  return takeUnique(
    paper,
    candidates.sort((a, b) => b.strength - a.strength)
  );
}

export function buildStarGraphEdges(origin: Paper, nodes: StarLinkNode[]): StarGraphEdge[] {
  const edges: StarGraphEdge[] = [];
  const clusters: StarGraphEdge[] = [];
  const unique = takeUnique(origin, nodes);
  for (const [i, node] of unique.entries()) {
    edges.push({ source: origin.id, target: node.id, weight: node.strength, kind: 'origin' });
    for (const other of unique.slice(0, i)) {
      const direct = directNote(node.paper, other.paper);
      const count = commonTerms(node.paper, other.paper).length;
      if (!direct && !count) continue;
      clusters.push({
        source: node.id, target: other.id, kind: 'cluster',
        weight: direct ? 0.92 : Math.min(0.8, 0.32 + count * 0.12),
      });
    }
  }
  return edges.concat(clusters.sort((a, b) => b.weight - a.weight).slice(0, 26));
}

export interface ReadingPathStep {
  from: Paper;
  to: Paper;
  label: string;
}

/** Follow only links drawn on this graph, including its cluster-edge limit. */
export function findReadingPath(
  origin: Paper, nodes: StarLinkNode[], from: string, to: string
): ReadingPathStep[] {
  if (from === to) return [];
  const papers = [origin, ...nodes.map((node) => node.paper)];
  const start = papers.find((p) => p.id === from);
  const end = papers.find((p) => p.id === to);
  if (!start || !end) return [];

  const edges = buildStarGraphEdges(origin, nodes);
  function neighbors(id: string) {
    const adjacent = new Map<string, number>();
    for (const { source, target, weight } of edges) {
      if (source === id) adjacent.set(target, weight);
      if (target === id) adjacent.set(source, weight);
    }
    return adjacent;
  }
  function step(a: Paper, b: Paper): ReadingPathStep {
    const satellite = a === origin ? b : b === origin ? a : undefined;
    const note = satellite && nodes.find((node) => node.id === satellite.id)?.label;
    return { from: a, to: b, label: note || directNote(a, b) || termLabel(commonTerms(a, b)) };
  }

  // Every satellite touches the center. The shortest route is either a direct
  // edge or two hops. Prefer the strongest sum of weights among equal routes.
  const left = neighbors(from);
  if (left.has(to)) return [step(start, end)];
  const right = neighbors(to);
  let bridge: Paper | undefined;
  let best = -Infinity;
  for (const candidate of papers) {
    const first = left.get(candidate.id);
    const second = right.get(candidate.id);
    if (first !== undefined && second !== undefined && first + second > best) {
      best = first + second;
      bridge = candidate;
    }
  }
  return bridge ? [step(start, bridge), step(bridge, end)] : [];
}

export async function fetchLiveRelatedPapers(paper: Paper, signal?: AbortSignal): Promise<StarLinkNode[]> {
  const local = buildCuratedStarNodes(paper);
  if (paper.source === 'curated') return local;

  const query = getTopKeywords(paper.title).slice(0, 4).join(' ') || paper.title.slice(0, 80);
  const online: StarLinkNode[] = [];
  try {
    const search = paper.category === 'biomed' ? searchEuropePMC : searchCrossref;
    const result = await search({ query, perPage: 16, sortBy: 'recommended' }, signal);
    for (const candidate of result.papers) {
      if (candidate.title.startsWith('Untitled ')) continue;
      const sharedConcepts = commonTerms(paper, candidate);
      if (!sharedConcepts.length) continue;
      online.push({
        id: candidate.id, paper: candidate, relation: relationOf(paper, candidate),
        label: termLabel(sharedConcepts),
        sharedConcepts, strength: Math.min(0.84, 0.56 + sharedConcepts.length * 0.08),
      });
    }
  } catch {
    return local;
  }
  return takeUnique(paper, [...local, ...online].sort((a, b) => b.strength - a.strength));
}
