import type { TopicCollection } from '../types/paper';

export const TOPICS: TopicCollection[] = [
  {
    id: 'transformer-to-llm',
    title: '从注意力到大语言模型',
    subtitle: '沿着缩放定律、上下文学习与开源基座三件套，完整建立现代 LLM 认知框架。',
    accent: '#007c67',
    paperIds: ['1706.03762', '1810.04805', '2001.08361', '2005.14165', '2302.13971'],
  },
  {
    id: 'reasoning-and-alignment',
    title: '大模型的推理与对齐',
    subtitle: '从思维链草稿纸出发，贯通 PPO、DPO 与免 Critic 的 GRPO，直达 DeepSeek-R1 反思涌现。',
    accent: '#6b4ce6',
    paperIds: ['1707.06347', '2201.11903', '2305.18290', '2402.03300', '2501.12948'],
  },
  {
    id: 'diffusion-frontier',
    title: '图像生成与扩散革命',
    subtitle: '从像素噪声预测到潜空间 Stable Diffusion，再到 DiT 与笔直流匹配新范式。',
    accent: '#c73c58',
    paperIds: ['2006.11239', '2112.10752', '2212.09748', '2210.02747'],
  },
  {
    id: 'llm-systems',
    title: '让大模型用上更少显存',
    subtitle: '剖析现代 AI 系统的三大省显存神器：LoRA 低秩旁路、FlashAttention 分块与 vLLM 分页。',
    accent: '#485a6a',
    paperIds: ['2106.09685', '2205.14135', '2309.06180', '2312.00752'],
  },
  {
    id: 'vision-and-multimodal',
    title: '视觉骨干与多模态融合',
    subtitle: '从残差捷径与图像切块开始，理解 CLIP、SAM、BLIP 与 LLaVA 如何打通看与说。',
    accent: '#0b7ea8',
    paperIds: ['1512.03385', '2010.11929', '2103.00020', '2201.12086', '2304.08485', '2304.02643'],
  },
  {
    id: 'graph-and-rag',
    title: '结构知识与检索增强',
    subtitle: '从图卷积与图注意力到 RAG 外挂向量知识库，补齐模型的结构关系与实时事实能力。',
    accent: '#0e8585',
    paperIds: ['1609.02907', '1710.10903', '2005.11401', '1412.6980'],
  },
];
