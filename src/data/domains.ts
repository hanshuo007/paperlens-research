import type { DisciplineFilter, DomainId, DomainInfo } from '../types/paper';

/* Restrained monochrome editorial inks — serene Swiss monograph discipline */
const M = { color: '#525866', darkColor: '#9ca3b0', softBg: 'rgba(29,29,31,0.045)', darkSoftBg: 'rgba(255,255,255,0.06)' };

export const DOMAINS: Record<DomainId, DomainInfo> = {
  llm: { id: 'llm', label: '大语言模型', shortLabel: 'LLM', ...M, description: '预训练、涌现能力、推理对齐与上下文学习' },
  nlp: { id: 'nlp', label: '自然语言处理', shortLabel: 'NLP', ...M, description: '表示学习、自注意力、机器翻译与检索增强' },
  cv: { id: 'cv', label: '计算机视觉', shortLabel: 'CV', ...M, description: '残差网络、视觉 Transformer 与通用图像分割' },
  multimodal: { id: 'multimodal', label: '多模态学习', shortLabel: 'VLM', ...M, description: '图文对比对齐、视觉指令微调与跨模态理解' },
  generative: { id: 'generative', label: '生成模型', shortLabel: 'GenAI', ...M, description: '去噪扩散、潜空间生成、DiT 与流匹配' },
  ml: { id: 'ml', label: '机器学习', shortLabel: 'ML', ...M, description: '优化算法、缩放定律与序列建模基础' },
  rl: { id: 'rl', label: '强化学习', shortLabel: 'RL', ...M, description: '策略优化、偏好对齐 DPO 与可验证推理奖励' },
  graph: { id: 'graph', label: '图学习', shortLabel: 'GNN', ...M, description: '图卷积消息传递、图注意力与分子社交建模' },
  systems: { id: 'systems', label: 'AI 系统', shortLabel: 'Systems', ...M, description: '显存优化、参数高效微调、IO 感知算子与推理引擎' },
  biomed: { id: 'biomed', label: '生物与医学', shortLabel: 'BioMed', ...M, description: '蛋白质结构、基因编辑、分子生物学与临床医学' },
  physics: { id: 'physics', label: '物理与天文', shortLabel: 'Physics', ...M, description: '量子计算、引力波、凝聚态与高能天体物理' },
  math: { id: 'math', label: '数学与信息论', shortLabel: 'Math', ...M, description: '信息论、概率统计、优化理论与基础数学' },
  chemistry: { id: 'chemistry', label: '化学与材料', shortLabel: 'Chem/Mat', ...M, description: '二维材料、能源电池、催化反应与纳米化学' },
  economics: { id: 'economics', label: '经济与社会', shortLabel: 'Econ/Soc', ...M, description: '行为经济学、因果推断、金融学与社会科学' },
  earth: { id: 'earth', label: '工程与地球科学', shortLabel: 'Earth/Eng', ...M, description: '气候系统、地球边界、能源工程与可持续发展' },
  philosophy: { id: 'philosophy', label: '哲学与伦理', shortLabel: 'Phil', ...M, description: '心智哲学、科学范式、政治伦理与认识论经典' },
  literature: { id: 'literature', label: '文学与比较文学', shortLabel: 'Lit', ...M, description: '叙事学、文本阐释、世界文学与批评理论' },
  psychology: { id: 'psychology', label: '心理学与认知', shortLabel: 'Psych', ...M, description: '认知偏差、工作记忆、动机心理与心流体验' },
  humanities: { id: 'humanities', label: '历史与艺术人文', shortLabel: 'Humanities', ...M, description: '艺术美学、媒介理论、思想史与文化研究' },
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
