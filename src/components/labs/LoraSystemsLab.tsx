import { useState } from 'react';

export function LoraSystemsLab() {
  const [sizeB, setSizeB] = useState<7 | 13 | 70>(13);
  const [rank, setRank] = useState<4 | 8 | 16 | 64>(8);
  const [precision, setPrecision] = useState<'fp16' | 'int4'>('fp16');
  const [flashAttn, setFlashAttn] = useState(true);

  const bytesPerParam = precision === 'fp16' ? 2 : 0.55;
  const fullWeights = sizeB * 2;
  const fullGradsOpt = sizeB * 12; // AdamW FP32 states + grads
  const fullActs = flashAttn ? sizeB * 0.45 : sizeB * 2.1;
  const fullTotal = fullWeights + fullGradsOpt + fullActs;

  const loraWeights = sizeB * bytesPerParam;
  const trainablePct = (rank / 8) * (sizeB === 70 ? 0.04 : 0.09);
  const loraAdapterGB = Math.max(0.15, (sizeB * (trainablePct / 100)) * 16);
  const loraActs = flashAttn ? sizeB * 0.35 : sizeB * 1.8;
  const loraTotal = loraWeights + loraAdapterGB + loraActs;

  const maxBar = Math.max(fullTotal, 1);
  const savingPct = Math.max(0, Math.round((1 - loraTotal / fullTotal) * 100));

  return (
    <div className="lab-body">
      <div className="lab-controls">
        <div className="lab-ctrl-group">
          <label>模型规模</label>
          <div className="lab-pill-group">
            {([7, 13, 70] as const).map((s) => (
              <button key={s} type="button" className={`lab-pill ${sizeB === s ? 'is-active' : ''}`} onClick={() => setSizeB(s)}>
                {s}B
              </button>
            ))}
          </div>
        </div>

        <div className="lab-ctrl-group">
          <label>LoRA 秩 r</label>
          <div className="lab-pill-group">
            {([4, 8, 16, 64] as const).map((r) => (
              <button key={r} type="button" className={`lab-pill ${rank === r ? 'is-active' : ''}`} onClick={() => setRank(r)}>
                r={r}
              </button>
            ))}
          </div>
        </div>

        <div className="lab-ctrl-group">
          <label>权重精度</label>
          <div className="lab-pill-group">
            <button type="button" className={`lab-pill ${precision === 'fp16' ? 'is-active' : ''}`} onClick={() => setPrecision('fp16')}>
              FP16
            </button>
            <button type="button" className={`lab-pill ${precision === 'int4' ? 'is-active' : ''}`} onClick={() => setPrecision('int4')}>
              INT4 (QLoRA)
            </button>
          </div>
        </div>

        <button type="button" className={`lab-pill ${flashAttn ? 'is-active' : ''}`} onClick={() => setFlashAttn((v) => !v)}>
          {flashAttn ? '⚡ FlashAttention 已开启' : '关闭 FlashAttention'}
        </button>
      </div>

      <div className="vram-compare">
        <div className="vram-row">
          <div className="vram-row-head">
            <span>全量微调 (Full Fine-Tuning · FP16/AdamW)</span>
            <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-rose)' }}>{fullTotal.toFixed(1)} GB</span>
          </div>
          <div className="vram-track">
            <div className="vram-seg" style={{ width: `${(fullWeights / maxBar) * 100}%`, background: '#0b7ea8' }} title="模型权重" />
            <div className="vram-seg" style={{ width: `${(fullGradsOpt / maxBar) * 100}%`, background: '#c73c58' }} title="梯度与优化器状态" />
            <div className="vram-seg" style={{ width: `${(fullActs / maxBar) * 100}%`, background: '#c47a16' }} title="激活值与注意力缓存" />
          </div>
        </div>

        <div className="vram-row">
          <div className="vram-row-head">
            <span>
              LoRA (r={rank}, {precision.toUpperCase()}) {flashAttn ? '+ FlashAttention' : ''}
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--brand)' }}>
              {loraTotal.toFixed(1)} GB（节省 {savingPct}% · 可训练参数仅 {trainablePct.toFixed(2)}%）
            </span>
          </div>
          <div className="vram-track">
            <div className="vram-seg" style={{ width: `${(loraWeights / maxBar) * 100}%`, background: '#0b7ea8' }} />
            <div className="vram-seg" style={{ width: `${Math.max(1.2, (loraAdapterGB / maxBar) * 100)}%`, background: 'var(--brand)' }} />
            <div className="vram-seg" style={{ width: `${(loraActs / maxBar) * 100}%`, background: '#c47a16' }} />
          </div>
        </div>

        <div className="vram-legend">
          <span><i className="vram-dot" style={{ background: '#0b7ea8' }} />基座权重</span>
          <span><i className="vram-dot" style={{ background: '#c73c58' }} />全量梯度 & AdamW 状态</span>
          <span><i className="vram-dot" style={{ background: 'var(--brand)' }} />LoRA 低秩适配器</span>
          <span><i className="vram-dot" style={{ background: '#c47a16' }} />前向激活与注意力缓冲</span>
        </div>
      </div>
    </div>
  );
}
