import { X } from 'lucide-react';
import { CATALOG_STATS } from '../data/catalog';

export function MetricsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="数据与指标说明">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>数据来源与指标说明</h3>
          <button type="button" className="pl-icon-btn" onClick={onClose} aria-label="关闭">
            <X size={16} />
          </button>
        </div>
        <div className="modal-body" style={{ fontSize: '0.9rem', lineHeight: 1.72, color: 'var(--ink-secondary)' }}>
          <p style={{ marginTop: 0 }}>
            <strong>精选交互库（{CATALOG_STATS.count} 篇）+ OpenAlex 全球在线检索：</strong>
            首页搜索同时支持毫秒级本地精选库检索与实时 OpenAlex 公共学术 API（覆盖超过 2.5 亿篇论文）。精选库每篇论文均配备中文直觉解读、架构拆解、ScholarPhi 式可交互公式、批判性评注、章节阅读路线图与可动手操控的交互原理实验室。
          </p>

          <h4 style={{ margin: '18px 0 6px', color: 'var(--ink)' }}>综合影响力得分公式（0 – 10）</h4>
          <div className="formula-pill-box">
            Impact = 6 × ln(1 + 累计引用) / ln(1 + {CATALOG_STATS.peakTotalCites.toLocaleString()}) + 4 × ln(1 + 2026引用) / ln(1 + {CATALOG_STATS.peak2026Cites.toLocaleString()})
          </div>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--muted)' }}>
            采用对数归一化兼顾历史经典地位与当下前沿热度，避免超高引早期基础论文彻底淹没近年新兴里程碑（如 DeepSeek-R1、DiT、Flow Matching 等）。
          </p>

          <h4 style={{ margin: '18px 0 6px', color: 'var(--ink)' }}>数据持久化</h4>
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--muted)' }}>
            您的收藏列表、已读标记、对比队列、阅读路线图打卡进度、个人论文笔记以及深浅主题偏好全部安全保存在浏览器本地 <code>localStorage</code> 中，无需登录即刻使用。
          </p>
        </div>
      </div>
    </div>
  );
}
