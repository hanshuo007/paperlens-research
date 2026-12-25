import type { DisciplineFilter, DomainId, DomainInfo } from '../types/paper';

/* Clean cool optical inks harmonized with Pure White & Apple Liquid Glass */
export const DOMAINS: Record<DomainId, DomainInfo> = {
  llm: { id: 'llm', label: '大语言模型', shortLabel: 'LLM', color: '#005bb8', darkColor: '#75bfff', softBg: 'rgba(0,113,227,0.08)', darkSoftBg: 'rgba(56,161,255,0.14)', description: '预训练、涌现能力、推理对齐与上下文学习' },
  nlp: { id: 'nlp', label: '自然语言处理', shortLabel: 'NLP', color: '#1d4ed8', darkColor: '#93b4ff', softBg: 'rgba(29,78,216,0.08)', darkSoftBg: 'rgba(147,180,255,0.14)', description: '表示学习、自注意力、机器翻译与检索增强' },
  cv: { id: 'cv', label: '计算机视觉', shortLabel: 'CV', color: '#0369a1', darkColor: '#7dd3fc', softBg: 'rgba(3,105,161,0.08)', darkSoftBg: 'rgba(125,211,252,0.14)', description: '残差网络、视觉 Transformer 与通用图像分割' },
  multimodal: { id: 'multimodal', label: '多模态学习', shortLabel: 'VLM', color: '#4338ca', darkColor: '#a5b4fc', softBg: 'rgba(67,56,202,0.08)', darkSoftBg: 'rgba(165,180,252,0.14)', description: '图文对比对齐、视觉指令微调与跨模态理解' },
  generative: { id: 'generative', label: '生成模型', shortLabel: 'GenAI', color: '#6d28d9', darkColor: '#c4b5fd', softBg: 'rgba(109,40,217,0.08)', darkSoftBg: 'rgba(196,181,253,0.14)', description: '去噪扩散、潜空间生成、DiT 与流匹配' },
  ml: { id: 'ml', label: '机器学习', shortLabel: 'ML', color: '#334155', darkColor: '#cbd5e1', softBg: 'rgba(51,65,85,0.08)', darkSoftBg: 'rgba(203,213,225,0.14)', description: '优化算法、缩放定律与序列建模基础' },
  rl: { id: 'rl', label: '强化学习', shortLabel: 'RL', color: '#0f766e', darkColor: '#5eead4', softBg: 'rgba(15,118,110,0.08)', darkSoftBg: 'rgba(94,234,212,0.14)', description: '策略优化、偏好对齐 DPO 与可验证推理奖励' },
  graph: { id: 'graph', label: '图学习', shortLabel: 'GNN', color: '#0e7490', darkColor: '#67e8f9', softBg: 'rgba(14,116,144,0.08)', darkSoftBg: 'rgba(103,232,249,0.14)', description: '图卷积消息传递、图注意力与分子社交建模' },
  systems: { id: 'systems', label: 'AI 系统', shortLabel: 'Systems', color: '#475569', darkColor: '#94a3b8', softBg: 'rgba(71,85,105,0.08)', darkSoftBg: 'rgba(148,163,184,0.14)', description: '显存优化、参数高效微调、IO 感知算子与推理引擎' },
  biomed: { id: 'biomed', label: '生物与医学', shortLabel: 'BioMed', color: '#0f766e', darkColor: '#6ee7b7', softBg: 'rgba(15,118,110,0.08)', darkSoftBg: 'rgba(110,231,183,0.14)', description: '蛋白质结构、基因编辑、分子生物学与临床医学' },
  physics: { id: 'physics', label: '物理与天文', shortLabel: 'Physics', color: '#1e40af', darkColor: '#93c5fd', softBg: 'rgba(30,64,175,0.08)', darkSoftBg: 'rgba(147,197,253,0.14)', description: '量子计算、引力波、凝聚态与高能天体物理' },
  math: { id: 'math', label: '数学与信息论', shortLabel: 'Math', color: '#4f46e5', darkColor: '#a5b4fc', softBg: 'rgba(79,70,229,0.08)', darkSoftBg: 'rgba(165,180,252,0.14)', description: '信息论、概率统计、优化理论与基础数学' },
  chemistry: { id: 'chemistry', label: '化学与材料', shortLabel: 'Chem/Mat', color: '#0284c7', darkColor: '#7dd3fc', softBg: 'rgba(2,132,199,0.08)', darkSoftBg: 'rgba(125,211,252,0.14)', description: '二维材料、能源电池、催化反应与纳米化学' },
  economics: { id: 'economics', label: '经济与社会', shortLabel: 'Econ/Soc', color: '#3b506b', darkColor: '#b0c4de', softBg: 'rgba(59,80,107,0.08)', darkSoftBg: 'rgba(176,196,222,0.14)', description: '行为经济学、因果推断、金融学与社会科学' },
  earth: { id: 'earth', label: '工程与地球科学', shortLabel: 'Earth/Eng', color: '#15803d', darkColor: '#86efac', softBg: 'rgba(21,128,61,0.08)', darkSoftBg: 'rgba(134,239,172,0.14)', description: '气候系统、地球边界、能源工程与可持续发展' },
  philosophy: { id: 'philosophy', label: '哲学与伦理', shortLabel: 'Phil', color: '#4338ca', darkColor: '#a5b4fc', softBg: 'rgba(67,56,202,0.08)', darkSoftBg: 'rgba(165,180,252,0.14)', description: '心智哲学、科学范式、政治伦理与认识论经典' },
  literature: { id: 'literature', label: '文学与比较文学', shortLabel: 'Lit', color: '#9d174d', darkColor: '#f9a8d4', softBg: 'rgba(157,23,77,0.07)', darkSoftBg: 'rgba(249,168,212,0.14)', description: '叙事学、文本阐释、世界文学与批评理论' },
  psychology: { id: 'psychology', label: '心理学与认知', shortLabel: 'Psych', color: '#0369a1', darkColor: '#7dd3fc', softBg: 'rgba(3,105,161,0.08)', darkSoftBg: 'rgba(125,211,252,0.14)', description: '认知偏差、工作记忆、动机心理与心流体验' },
  humanities: { id: 'humanities', label: '历史与艺术人文', shortLabel: 'Humanities', color: '#5b21b6', darkColor: '#c4b5fd', softBg: 'rgba(91,33,182,0.08)', darkSoftBg: 'rgba(196,181,253,0.14)', description: '艺术美学、媒介理论、思想史与文化研究' },
};

export const DOMAIN_LIST: DomainInfo[] = Object.values(DOMAINS);

export const OPENALEX_DISCIPLINES: DisciplineFilter[] = [
  { id: 'all', label: '全部学科', conceptIds: '', domainFallback: 'nlp' },
  { id: 'philosophy', label: '哲学', conceptIds: 'C138885662', domainFallback: 'philosophy' },
  { id: 'literature', label: '文学', conceptIds: 'C124952713', domainFallback: 'literature' },
  { id: 'psychology', label: '心理学', conceptIds: 'C15744967', domainFallback: 'psychology' },
  { id: 'humanities', label: '历史与艺术', conceptIds: 'C95457728|C142362112', domainFallback: 'humanities' },
  { id: 'cs', label: '计算机与 AI', conceptIds: 'C41008148|C154945302', domainFallback: 'llm' },
  { id: 'biomed', label: '生物与医学', conceptIds: 'C71924100|C86803240', domainFallback: 'biomed' },
  { id: 'physics', label: '物理与天文', conceptIds: 'C121332964', domainFallback: 'physics' },
  { id: 'economics', label: '经济与社会', conceptIds: 'C162324750', domainFallback: 'economics' },
  { id: 'chemistry', label: '化学与材料', conceptIds: 'C185592680|C192562407', domainFallback: 'chemistry' },
  { id: 'math', label: '数学与统计', conceptIds: 'C33923547', domainFallback: 'math' },
  { id: 'earth', label: '工程与地球', conceptIds: 'C127413603|C39432304', domainFallback: 'earth' },
];
