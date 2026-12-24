import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';

interface RagScenario {
  id: string;
  label: string;
  query: string;
  chunks: Array<{ id: string; source: string; score: number; text: string }>;
  groundedAnswer: string;
  hallucinatedAnswer: string;
}

const SCENARIOS: RagScenario[] = [
  {
    id: 'flash',
    label: 'FlashAttention 显存',
    query: '为什么 FlashAttention 能降低显存却不损失精度？',
    chunks: [
      { id: '1', source: 'Dao et al. (2022) §3', score: 0.94, text: '通过 Tiling 将 Q/K/V 分块放入高速片上 SRAM，杜绝将完整的 N×N 注意力矩阵写入慢速 HBM。' },
      { id: '2', source: 'Dao et al. (2022) §3.1', score: 0.89, text: '利用 Online Softmax 动态更新最大值与归一化分母，分块计算结果在数学上与标准注意力精确等价。' },
      { id: '3', source: 'Vaswani et al. (2017) §3.2', score: 0.62, text: '标准多头注意力通过 8 个子空间并行点积计算词元权重。' },
      { id: '4', source: 'Hu et al. (2021) §4', score: 0.34, text: 'LoRA 冻结预训练矩阵，仅训练低秩旁路 B·A 降低微调显存。' },
    ],
    groundedAnswer: 'FlashAttention 利用分块（Tiling）将中间计算保留在片上 SRAM，避免落盘 N×N 矩阵 [1]，同时借助 Online Softmax 动态重缩放保证与标准注意力数学上精确等价 [2]，因此显存从 O(N²) 降至 O(N) 且无损精度。',
    hallucinatedAnswer: 'FlashAttention 通过随机丢弃 50% 的注意力头并采用 4-bit 近似量化压缩矩阵，从而在牺牲少量精度的前提下节省显存。（典型未检索导致的事实幻觉！）',
  },
  {
    id: 'r1',
    label: 'DeepSeek-R1 优势',
    query: 'GRPO 相比 PPO 最大的系统级节省是什么？',
    chunks: [
      { id: '1', source: 'DeepSeek-R1 (2025) §2.1', score: 0.96, text: 'GRPO 直接对同一问题采样的 G 条回答计算组内奖励均值和标准差，彻底移除了价值网络 Critic。' },
      { id: '2', source: 'DeepSeekMath (2024) §4', score: 0.91, text: '移除与策略模型等大的 Critic 网络，可节约近一半的训练显存与通信开销。' },
      { id: '3', source: 'Schulman et al. (2017)', score: 0.68, text: 'PPO 使用裁剪代理函数与广义优势估计 GAE 维持策略更新稳定性。' },
      { id: '4', source: 'Rafailov et al. (2023)', score: 0.41, text: 'DPO 是免在线采样的离线偏好优化算法。' },
    ],
    groundedAnswer: 'GRPO 最大的系统节省是彻底砍掉了与策略模型等大的 Critic 价值网络，改用组内多条采样的均值与标准差直接估计相对优势 [1]，从而省去接近一半的训练显存与算力开销 [2]。',
    hallucinatedAnswer: 'GRPO 通过只保留 1 层线性输出头并彻底关闭 KL 散度约束来加快收敛速度。（典型凭空捏造！）',
  },
];

export function RagLab() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [topK, setTopK] = useState(2);
  const [threshold, setThreshold] = useState(0.55);

  const scenario = SCENARIOS[scenarioIdx];
  const retrieved = scenario.chunks
    .filter((c) => c.score >= threshold)
    .slice(0, topK);

  const isGrounded = retrieved.length > 0;

  return (
    <div className="lab-body">
      <div className="lab-controls">
        <div className="lab-ctrl-group">
          <label>示例提问</label>
          <div className="lab-pill-group">
            {SCENARIOS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`lab-pill ${scenarioIdx === i ? 'is-active' : ''}`}
                onClick={() => setScenarioIdx(i)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lab-ctrl-group">
          <label htmlFor="rag-k">Top-K = {topK}</label>
          <input
            id="rag-k"
            type="range"
            min="0"
            max="4"
            step="1"
            value={topK}
            onChange={(e) => setTopK(parseInt(e.target.value, 10))}
          />
        </div>

        <div className="lab-ctrl-group">
          <label htmlFor="rag-th">相似度阈值 ≥ {threshold.toFixed(2)}</label>
          <input
            id="rag-th"
            type="range"
            min="0.2"
            max="0.98"
            step="0.02"
            value={threshold}
            onChange={(e) => setThreshold(parseFloat(e.target.value))}
          />
        </div>
      </div>

      <div className="rag-flow">
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: 8, color: 'var(--muted)' }}>
            外部向量库召回切片（按余弦相似度排序）
          </div>
          {scenario.chunks.map((c) => {
            const active = retrieved.some((r) => r.id === c.id);
            return (
              <div key={c.id} className={`rag-chunk ${active ? 'is-retrieved' : ''}`} style={{ opacity: active ? 1 : 0.55 }}>
                <div className="rag-chunk-head">
                  <span>[{c.id}] {c.source}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', color: active ? 'var(--brand)' : 'var(--faint)' }}>
                    sim = {c.score.toFixed(2)}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>{c.text}</div>
                <div className="rag-sim-bar">
                  <div className="rag-sim-fill" style={{ width: `${c.score * 100}%`, opacity: active ? 1 : 0.35 }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="rag-answer-box">
          <div style={{ fontSize: '0.76rem', color: 'var(--faint)', fontWeight: 600 }}>用户提问</div>
          <div style={{ fontSize: '0.94rem', fontWeight: 700 }}>{scenario.query}</div>

          {isGrounded ? (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--brand)', fontSize: '0.78rem', fontWeight: 650 }}>
              <CheckCircle2 size={15} /> 已召回 {retrieved.length} 条证据切片 · 可溯源低幻觉生成
            </div>
          ) : (
            <div className="rag-warn">
              <AlertTriangle size={15} /> 无切片通过阈值（尝试调大 Top-K 或调低阈值）· 退回纯参数瞎编风险！
            </div>
          )}

          <div style={{ fontSize: '0.88rem', lineHeight: 1.7, color: 'var(--ink)' }}>
            {isGrounded ? (
              scenario.groundedAnswer.split(/(\[\d+\])/).map((part, idx) =>
                /^\[\d+\]$/.test(part) ? (
                  <span key={idx} className="rag-cite-badge">
                    {part}
                  </span>
                ) : (
                  <span key={idx}>{part}</span>
                )
              )
            ) : (
              <span style={{ color: 'var(--accent-rose)' }}>{scenario.hallucinatedAnswer}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
