import type { DisciplineFilter, DomainId, DomainInfo } from '../types/paper';

/* Harmonized Celestial Observatory & Louvre Bronze editorial ink tones */
export const DOMAINS: Record<DomainId, DomainInfo> = {
  llm: { id: 'llm', label: '大语言模型', shortLabel: 'LLM', color: '#7d5820', darkColor: '#ebd094', softBg: 'rgba(154,111,46,0.08)', darkSoftBg: 'rgba(212,176,106,0.12)', description: '预训练、涌现能力、推理对齐与上下文学习' },
  nlp: { id: 'nlp', label: '自然语言处理', shortLabel: 'NLP', color: '#355c78', darkColor: '#8fb4c9', softBg: 'rgba(53,92,120,0.08)', darkSoftBg: 'rgba(143,180,201,0.12)', description: '表示学习、自注意力、机器翻译与检索增强' },
  cv: { id: 'cv', label: '计算机视觉', shortLabel: 'CV', color: '#2b556e', darkColor: '#92bcd4', softBg: 'rgba(43,85,110,0.08)', darkSoftBg: 'rgba(146,188,212,0.12)', description: '残差网络、视觉 Transformer 与通用图像分割' },
  multimodal: { id: 'multimodal', label: '多模态学习', shortLabel: 'VLM', color: '#6f5128', darkColor: '#d9be86', softBg: 'rgba(111,81,40,0.08)', darkSoftBg: 'rgba(217,190,134,0.12)', description: '图文对比对齐、视觉指令微调与跨模态理解' },
  generative: { id: 'generative', label: '生成模型', shortLabel: 'GenAI', color: '#824046', darkColor: '#dfa0a4', softBg: 'rgba(130,64,70,0.08)', darkSoftBg: 'rgba(223,160,164,0.12)', description: '去噪扩散、潜空间生成、DiT 与流匹配' },
  ml: { id: 'ml', label: '机器学习', shortLabel: 'ML', color: '#4f4a6b', darkColor: '#bdb4dc', softBg: 'rgba(79,74,107,0.08)', darkSoftBg: 'rgba(189,180,220,0.12)', description: '优化算法、缩放定律与序列建模基础' },
  rl: { id: 'rl', label: '强化学习', shortLabel: 'RL', color: '#7e482b', darkColor: '#dfb08f', softBg: 'rgba(126,72,43,0.08)', darkSoftBg: 'rgba(223,176,143,0.12)', description: '策略优化、偏好对齐 DPO 与可验证推理奖励' },
  graph: { id: 'graph', label: '图学习', shortLabel: 'GNN', color: '#2f5954', darkColor: '#8fc4be', softBg: 'rgba(47,89,84,0.08)', darkSoftBg: 'rgba(143,196,190,0.12)', description: '图卷积消息传递、图注意力与分子社交建模' },
  systems: { id: 'systems', label: 'AI 系统', shortLabel: 'Systems', color: '#534e47', darkColor: '#c4bdb3', softBg: 'rgba(83,78,71,0.08)', darkSoftBg: 'rgba(196,189,179,0.12)', description: '显存优化、参数高效微调、IO 感知算子与推理引擎' },
  biomed: { id: 'biomed', label: '生物与医学', shortLabel: 'BioMed', color: '#335c4a', darkColor: '#98c7b1', softBg: 'rgba(51,92,74,0.08)', darkSoftBg: 'rgba(152,199,177,0.12)', description: '蛋白质结构、基因编辑、分子生物学与临床医学' },
  physics: { id: 'physics', label: '物理与天文', shortLabel: 'Physics', color: '#2e516e', darkColor: '#94b9d6', softBg: 'rgba(46,81,110,0.08)', darkSoftBg: 'rgba(148,185,214,0.12)', description: '量子计算、引力波、凝聚态与高能天体物理' },
  math: { id: 'math', label: '数学与信息论', shortLabel: 'Math', color: '#57466e', darkColor: '#c8b6df', softBg: 'rgba(87,70,110,0.08)', darkSoftBg: 'rgba(200,182,223,0.12)', description: '信息论、概率统计、优化理论与基础数学' },
  chemistry: { id: 'chemistry', label: '化学与材料', shortLabel: 'Chem/Mat', color: '#6b4f34', darkColor: '#d1b594', softBg: 'rgba(107,79,52,0.08)', darkSoftBg: 'rgba(209,181,148,0.12)', description: '二维材料、能源电池、催化反应与纳米化学' },
  economics: { id: 'economics', label: '经济与社会', shortLabel: 'Econ/Soc', color: '#6e5a31', darkColor: '#d4be8e', softBg: 'rgba(110,90,49,0.08)', darkSoftBg: 'rgba(212,190,142,0.12)', description: '行为经济学、因果推断、金融学与社会科学' },
  earth: { id: 'earth', label: '工程与地球科学', shortLabel: 'Earth/Eng', color: '#3f5c45', darkColor: '#a4c7ab', softBg: 'rgba(63,92,69,0.08)', darkSoftBg: 'rgba(164,199,171,0.12)', description: '气候系统、地球边界、能源工程与可持续发展' },
  philosophy: { id: 'philosophy', label: '哲学与伦理', shortLabel: 'Phil', color: '#7a5926', darkColor: '#e5c687', softBg: 'rgba(122,89,38,0.09)', darkSoftBg: 'rgba(229,198,135,0.13)', description: '心智哲学、科学范式、政治伦理与认识论经典' },
  literature: { id: 'literature', label: '文学与比较文学', shortLabel: 'Lit', color: '#7c3f49', darkColor: '#e2a3ad', softBg: 'rgba(124,63,73,0.09)', darkSoftBg: 'rgba(226,163,173,0.13)', description: '叙事学、文本阐释、世界文学与批评理论' },
  psychology: { id: 'psychology', label: '心理学与认知', shortLabel: 'Psych', color: '#375a6e', darkColor: '#98c4d9', softBg: 'rgba(55,90,110,0.09)', darkSoftBg: 'rgba(152,196,217,0.13)', description: '认知偏差、工作记忆、动机心理与心流体验' },
  humanities: { id: 'humanities', label: '历史与艺术人文', shortLabel: 'Humanities', color: '#5c4b69', darkColor: '#cab6da', softBg: 'rgba(92,75,105,0.09)', darkSoftBg: 'rgba(202,182,218,0.13)', description: '艺术美学、媒介理论、思想史与文化研究' },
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
