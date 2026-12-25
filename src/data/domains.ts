import type { DisciplineFilter, DomainId, DomainInfo } from '../types/paper';

/* Quiet archival editorial inks — harmonized with Cotton Rag Paper (#f3efe6) & Inkstone (#121110) */
export const DOMAINS: Record<DomainId, DomainInfo> = {
  llm: { id: 'llm', label: '大语言模型', shortLabel: 'LLM', color: '#8f2514', darkColor: '#e58b7a', softBg: 'transparent', darkSoftBg: 'transparent', description: '预训练、涌现能力、推理对齐与上下文学习' },
  nlp: { id: 'nlp', label: '自然语言处理', shortLabel: 'NLP', color: '#1f3a52', darkColor: '#98b6d0', softBg: 'transparent', darkSoftBg: 'transparent', description: '表示学习、自注意力、机器翻译与检索增强' },
  cv: { id: 'cv', label: '计算机视觉', shortLabel: 'CV', color: '#2b4a5e', darkColor: '#9dc0d6', softBg: 'transparent', darkSoftBg: 'transparent', description: '残差网络、视觉 Transformer 与通用图像分割' },
  multimodal: { id: 'multimodal', label: '多模态学习', shortLabel: 'VLM', color: '#6b4c26', darkColor: '#d4b386', softBg: 'transparent', darkSoftBg: 'transparent', description: '图文对比对齐、视觉指令微调与跨模态理解' },
  generative: { id: 'generative', label: '生成模型', shortLabel: 'GenAI', color: '#7a2f32', darkColor: '#de9598', softBg: 'transparent', darkSoftBg: 'transparent', description: '去噪扩散、潜空间生成、DiT 与流匹配' },
  ml: { id: 'ml', label: '机器学习', shortLabel: 'ML', color: '#3f3d56', darkColor: '#b5b2cf', softBg: 'transparent', darkSoftBg: 'transparent', description: '优化算法、缩放定律与序列建模基础' },
  rl: { id: 'rl', label: '强化学习', shortLabel: 'RL', color: '#783f22', darkColor: '#dba284', softBg: 'transparent', darkSoftBg: 'transparent', description: '策略优化、偏好对齐 DPO 与可验证推理奖励' },
  graph: { id: 'graph', label: '图学习', shortLabel: 'GNN', color: '#2e4a47', darkColor: '#95bdb8', softBg: 'transparent', darkSoftBg: 'transparent', description: '图卷积消息传递、图注意力与分子社交建模' },
  systems: { id: 'systems', label: 'AI 系统', shortLabel: 'Systems', color: '#47433c', darkColor: '#bfb8ac', softBg: 'transparent', darkSoftBg: 'transparent', description: '显存优化、参数高效微调、IO 感知算子与推理引擎' },
  biomed: { id: 'biomed', label: '生物与医学', shortLabel: 'BioMed', color: '#2d4e3f', darkColor: '#94bfab', softBg: 'transparent', darkSoftBg: 'transparent', description: '蛋白质结构、基因编辑、分子生物学与临床医学' },
  physics: { id: 'physics', label: '物理与天文', shortLabel: 'Physics', color: '#1f3a52', darkColor: '#98b6d0', softBg: 'transparent', darkSoftBg: 'transparent', description: '量子计算、引力波、凝聚态与高能天体物理' },
  math: { id: 'math', label: '数学与信息论', shortLabel: 'Math', color: '#4a3f5c', darkColor: '#c2b4d6', softBg: 'transparent', darkSoftBg: 'transparent', description: '信息论、概率统计、优化理论与基础数学' },
  chemistry: { id: 'chemistry', label: '化学与材料', shortLabel: 'Chem/Mat', color: '#5c4632', darkColor: '#ccb096', softBg: 'transparent', darkSoftBg: 'transparent', description: '二维材料、能源电池、催化反应与纳米化学' },
  economics: { id: 'economics', label: '经济与社会', shortLabel: 'Econ/Soc', color: '#5c4c2e', darkColor: '#cbb890', softBg: 'transparent', darkSoftBg: 'transparent', description: '行为经济学、因果推断、金融学与心理学' },
  earth: { id: 'earth', label: '工程与地球科学', shortLabel: 'Earth/Eng', color: '#394f3e', darkColor: '#a2bfaa', softBg: 'transparent', darkSoftBg: 'transparent', description: '气候系统、地球边界、能源工程与可持续发展' },
};

export const DOMAIN_LIST: DomainInfo[] = Object.values(DOMAINS);

export const OPENALEX_DISCIPLINES: DisciplineFilter[] = [
  { id: 'all', label: '全部学科', conceptIds: '', domainFallback: 'nlp' },
  { id: 'cs', label: '计算机与 AI', conceptIds: 'C41008148|C154945302', domainFallback: 'llm' },
  { id: 'biomed', label: '生物与医学', conceptIds: 'C71924100|C86803240', domainFallback: 'biomed' },
  { id: 'physics', label: '物理与天文', conceptIds: 'C121332964', domainFallback: 'physics' },
  { id: 'math', label: '数学与统计', conceptIds: 'C33923547', domainFallback: 'math' },
  { id: 'chemistry', label: '化学与材料', conceptIds: 'C185592680|C192562407', domainFallback: 'chemistry' },
  { id: 'economics', label: '经济与社会', conceptIds: 'C162324750|C15744967', domainFallback: 'economics' },
  { id: 'earth', label: '工程与地球科学', conceptIds: 'C127413603|C39432304', domainFallback: 'earth' },
];
