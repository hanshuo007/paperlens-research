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
        <div className="modal-body">
          <p>
            <strong>跨学科精选精读库（{CATALOG_STATS.count} 篇）+ 免费全学科实时检索：</strong>
            实时直连 <strong>Crossref</strong>（1.6亿+ 期刊文献）、<strong>DOAJ</strong>（千万级 100% 开放获取免费全文）与 <strong>Europe PMC</strong>（4500万+ 生命科学与医学免费文献），支持自动容灾切换，覆盖计算机、生物医学、物理、数学、化学、经济与地球科学。
          </p>

          <h4>综合影响力得分公式（0 – 10）</h4>
          <div className="formula-pill-box">
            Impact = 6 × ln(1 + 累计引用) / ln(1 + {CATALOG_STATS.peakTotalCites.toLocaleString()}) + 4 × ln(1 + 2026引用) / ln(1 + {CATALOG_STATS.peak2026Cites.toLocaleString()})
          </div>
          <p className="modal-note-text">
            采用对数归一化兼顾历史经典地位与当下前沿热度，避免超高引早期基础论文淹没近年新兴里程碑。
          </p>

          <h4>本地持久化</h4>
          <p className="modal-note-text">
            收藏列表、已读标记、对比队列、阅读路线图打卡、个人笔记与主题偏好全部安全保存在浏览器本地 <code>localStorage</code> 中，无需登录即可使用。
          </p>
        </div>
      </div>
    </div>
  );
}
