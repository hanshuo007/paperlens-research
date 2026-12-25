import type { TopicCollection } from '../types/paper';

export const TOPICS: TopicCollection[] = [
  {
    id: 'philosophy-and-mind',
    title: '哲学思辨与心智边界',
    subtitle: '跨越中文房间、科学范式转移、无知之幕与积极生活：在 AI 时代重审理解、公平与公共自由。',
    accent: '#9a6f2e',
    paperIds: ['W2125847683', 'W2008942963', 'W2319263844', 'W2132917208'],
  },
  {
    id: 'literature-and-psychology',
    title: '文学理论、美学与心理学经典',
    subtitle: '串联作者之死、远读、复调与灵晕消逝，以及神奇数字 7±2、认知偏差、自我效能与心流体验。',
    accent: '#7c3f49',
    paperIds: ['W2112349015', 'W2045198220', 'W2149081122', 'W2168421004', 'W2155245210', 'W2096411220', 'W2146205411', 'W2120856301'],
  },
  {
    id: 'nobel-milestones',
    title: '诺贝尔奖级跨学科里程碑',
    subtitle: '跨越生命科学、物理、材料与经济学的传世经典：CRISPR、mRNA、引力波、石墨烯、前景理论与因果推断。',
    accent: '#2145d6',
    paperIds: ['W2156607853', 'W2146970237', 'W2280200303', 'W2137888687', 'W2108818539', 'W2118290868'],
  },
  {
    id: 'science-frontiers',
    title: '信息论、量子与 AI4Science',
    subtitle: '从香农定义比特出发，串联 AlphaFold 2 蛋白质革命、量子优越性与行星生态边界。',
    accent: '#285c4d',
    paperIds: ['W2140190241', 'W3177828909', 'W2981859500', 'W2149927100'],
  },
  {
    id: 'transformer-to-llm',
    title: '从注意力到大语言模型',
    subtitle: '沿着缩放定律、上下文学习与开源基座三件套，完整建立现代 LLM 认知框架。',
    accent: '#2f4863',
    paperIds: ['1706.03762', '1810.04805', '2001.08361', '2005.14165', '2302.13971'],
  },
  {
    id: 'reasoning-and-alignment',
    title: '大模型的推理与对齐',
    subtitle: '从思维链出发，贯通 PPO、DPO 与免 Critic 的 GRPO，直达 DeepSeek-R1 反思涌现。',
    accent: '#43467a',
    paperIds: ['1707.06347', '2201.11903', '2305.18290', '2402.03300', '2501.12948'],
  },
  {
    id: 'diffusion-frontier',
    title: '图像生成与扩散革命',
    subtitle: '从像素噪声预测到潜空间 Stable Diffusion，再到 DiT 与笔直流匹配新范式。',
    accent: '#8f394c',
    paperIds: ['2006.11239', '2112.10752', '2212.09748', '2210.02747'],
  },
  {
    id: 'llm-systems',
    title: '让大模型用上更少显存',
    subtitle: '剖析现代 AI 系统的三大省显存神器：LoRA 低秩旁路、FlashAttention 分块与 vLLM 分页。',
    accent: '#4a4945',
    paperIds: ['2106.09685', '2205.14135', '2309.06180', '2312.00752'],
  },
  {
    id: 'vision-and-multimodal',
    title: '视觉骨干与多模态融合',
    subtitle: '从残差捷径与图像切块开始，理解 CLIP、SAM、BLIP 与 LLaVA 如何打通看与说。',
    accent: '#1f5e80',
    paperIds: ['1512.03385', '2010.11929', '2103.00020', '2201.12086', '2304.08485', '2304.02643'],
  },
  {
    id: 'graph-and-rag',
    title: '结构知识与检索增强',
    subtitle: '从图卷积与图注意力到 RAG 外挂向量知识库，补齐模型的结构关系与实时事实能力。',
    accent: '#345863',
    paperIds: ['1609.02907', '1710.10903', '2005.11401', '1412.6980'],
  },
];
