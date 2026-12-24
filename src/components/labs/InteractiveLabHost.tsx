import { useState } from 'react';
import type { Paper } from '../../types/paper';
import { AttentionLab } from './AttentionLab';
import { ClipLab } from './ClipLab';
import { DiffusionLab } from './DiffusionLab';
import { LoraSystemsLab } from './LoraSystemsLab';
import { RagLab } from './RagLab';
import { ResidualLab } from './ResidualLab';
import { RlReasoningLab } from './RlReasoningLab';

const LAB_TITLES: Record<Paper['labType'], { title: string; subtitle: string }> = {
  attention: { title: '多头自注意力矩阵', subtitle: '调节温度 τ 与注意力头，观察词元间的权重路由' },
  diffusion: { title: '扩散去噪轨迹画布', subtitle: '拖动时间步 t 或播放动画，观察高斯噪声如何还原为结构' },
  residual: { title: '深层梯度流模拟器', subtitle: '切换残差跳连与网络深度，对比梯度衰减差异' },
  rag: { title: 'RAG 检索增强模拟', subtitle: '调整 Top-K 与相似度阈值，验证证据切片对幻觉的抑制' },
  'lora-systems': { title: '显存与参数效率对比', subtitle: '配置模型规模、LoRA 秩与精度，对比显存占用' },
  clip: { title: '图文对比对齐矩阵', subtitle: '调节温度系数 τ，观察跨模态零样本匹配分布' },
  'rl-reasoning': { title: '策略裁剪与推理树', subtitle: '拖动优势值 A 与裁剪半径 ε，查看组内相对奖励机制' },
  anatomy: { title: '论文结构拆解器', subtitle: '点击阶段卡片了解问题、方法与实验的递进关系' },
};

function AnatomyLab({ paper }: { paper: Paper }) {
  const [active, setActive] = useState(0);
  const stages = paper.architecture.slice(0, 3);
  return (
    <div className="lab-body">
      <div className="anatomy-flow">
        {stages.map((st, idx) => (
          <button
            key={st.id}
            type="button"
            className={`anatomy-card ${active === idx ? 'is-active' : ''}`}
            onClick={() => setActive(idx)}
          >
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--brand)', fontWeight: 700, marginBottom: 4 }}>
              STAGE {st.step}
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 4 }}>{st.title}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{st.subtitle}</div>
          </button>
        ))}
      </div>
      <div style={{ padding: 14, borderRadius: 12, background: 'var(--bg)', fontSize: '0.88rem', lineHeight: 1.65 }}>
        {stages[active]?.detail}
      </div>
    </div>
  );
}

export function InteractiveLabHost({ paper }: { paper: Paper }) {
  const meta = LAB_TITLES[paper.labType];

  const renderLab = () => {
    switch (paper.labType) {
      case 'attention':
        return <AttentionLab />;
      case 'diffusion':
        return <DiffusionLab />;
      case 'residual':
        return <ResidualLab />;
      case 'rag':
        return <RagLab />;
      case 'lora-systems':
        return <LoraSystemsLab />;
      case 'clip':
        return <ClipLab />;
      case 'rl-reasoning':
        return <RlReasoningLab />;
      case 'anatomy':
      default:
        return <AnatomyLab paper={paper} />;
    }
  };

  return (
    <div className="lab-shell">
      <div className="lab-topbar">
        <div>
          <h4>{meta.title}</h4>
          <p>{meta.subtitle}</p>
        </div>
      </div>
      {renderLab()}
      <div style={{ padding: '0 22px 18px' }}>
        <div className="lab-caption">{paper.labCaption}</div>
      </div>
    </div>
  );
}
