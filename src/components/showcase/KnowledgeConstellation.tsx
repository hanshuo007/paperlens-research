import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { getPaperById } from '../../data/catalog';
import type { Paper } from '../../types/paper';
import { getCachedOpenAlexPaper } from '../../utils/search';

interface Props {
  paper: Paper;
  onOpenPaper: (id: string) => void;
}

export function KnowledgeConstellation({ paper, onOpenPaper }: Props) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const links = paper.constellation
    .map((l) => ({ ...l, target: getPaperById(l.id) || getCachedOpenAlexPaper(l.id) }))
    .filter((l) => Boolean(l.target));

  const foundations = links.filter((l) => l.relation === 'foundation');
  const others = links.filter((l) => l.relation !== 'foundation');

  const center = { x: 260, y: 150 };

  const leftNodes = foundations.map((item, i) => {
    const gap = foundations.length > 1 ? 170 / (foundations.length - 1) : 0;
    const y = foundations.length > 1 ? 65 + i * gap : 150;
    return { ...item, x: 76, y };
  });

  const rightNodes = others.map((item, i) => {
    const gap = others.length > 1 ? 190 / (others.length - 1) : 0;
    const y = others.length > 1 ? 55 + i * gap : 150;
    return { ...item, x: 444, y };
  });

  const allNodes = [...leftNodes, ...rightNodes];
  const activeNode = allNodes.find((n) => n.id === hoveredId) || allNodes[0];

  return (
    <div className="sc-card" style={{ padding: 20 }}>
      <div className="cite-chart-header">
        <div>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--brand)', fontFamily: 'var(--font-mono)' }}>
            KNOWLEDGE CONSTELLATION
          </div>
          <h4 style={{ margin: '2px 0 0', fontSize: '1.02rem', fontWeight: 750 }}>知识脉络星图</h4>
        </div>
        <span style={{ fontSize: '0.72rem', color: 'var(--faint)' }}>悬停预览 · 点击跳转</span>
      </div>

      {links.length === 0 ? (
        <div style={{ padding: 'var(--space-8) var(--space-4)', textAlign: 'center', fontSize: 'var(--text-sm)', color: 'var(--muted)' }}>
          暂无可展示的关联文献节点
        </div>
      ) : (
        <>
          <div className="constellation-svg-wrap">
        <svg viewBox="0 0 520 300" width="100%" height="260" aria-label="论文知识脉络关系星图">
          {/* Background concentric rings */}
          <circle cx={center.x} cy={center.y} r="76" fill="none" stroke="var(--divider)" strokeDasharray="3 4" />
          <circle cx={center.x} cy={center.y} r="134" fill="none" stroke="var(--divider)" strokeDasharray="3 5" />

          {/* Column labels */}
          <text x="76" y="24" textAnchor="middle" fontSize="10" fill="var(--faint)" fontWeight="600">前置基石</text>
          <text x={center.x} y="24" textAnchor="middle" fontSize="10" fill="var(--brand)" fontWeight="700">当前精读</text>
          <text x="444" y="24" textAnchor="middle" fontSize="10" fill="var(--faint)" fontWeight="600">衍生 / 同代</text>

          {/* Curved edges */}
          {allNodes.map((n) => {
            const isActive = activeNode?.id === n.id;
            const c1x = n.relation === 'foundation' ? (n.x + center.x) / 2 : (center.x + n.x) / 2;
            const d =
              n.relation === 'foundation'
                ? `M ${n.x} ${n.y} C ${c1x} ${n.y}, ${c1x} ${center.y}, ${center.x} ${center.y}`
                : `M ${center.x} ${center.y} C ${c1x} ${center.y}, ${c1x} ${n.y}, ${n.x} ${n.y}`;
            return (
              <path
                key={`edge-${n.id}`}
                d={d}
                fill="none"
                stroke={
                  n.relation === 'foundation'
                    ? 'var(--accent-cyan)'
                    : n.relation === 'descendant'
                      ? 'var(--brand)'
                      : 'var(--accent-violet)'
                }
                strokeWidth={isActive ? 2.8 : 1.6}
                strokeOpacity={isActive ? 0.95 : 0.42}
                style={{ transition: 'all 0.2s' }}
              />
            );
          })}

          {/* Center Paper Node */}
          <g>
            <circle cx={center.x} cy={center.y} r="36" fill="var(--brand)" opacity="0.16" />
            <circle cx={center.x} cy={center.y} r="24" fill="var(--brand)" />
            <text x={center.x} y={center.y + 4} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#fff">
              {paper.year}
            </text>
            <text x={center.x} y={center.y + 44} textAnchor="middle" fontSize="11" fontWeight="750" fill="var(--ink)">
              {paper.title.length > 20 ? `${paper.title.slice(0, 18)}…` : paper.title}
            </text>
          </g>

          {/* Neighbor nodes */}
          {allNodes.map((n) => {
            const isActive = activeNode?.id === n.id;
            const nodeColor =
              n.relation === 'foundation'
                ? 'var(--accent-cyan)'
                : n.relation === 'descendant'
                  ? 'var(--brand)'
                  : 'var(--accent-violet)';
            const shortName = n.target!.title.split(':')[0].split('(')[0].trim();
            return (
              <g
                key={n.id}
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHoveredId(n.id)}
                onClick={() => onOpenPaper(n.id)}
              >
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={isActive ? 17 : 13}
                  fill="var(--surface)"
                  stroke={nodeColor}
                  strokeWidth={isActive ? 3 : 2}
                  style={{ transition: 'all 0.18s' }}
                />
                <circle cx={n.x} cy={n.y} r="4.5" fill={nodeColor} />
                <text
                  x={n.x}
                  y={n.y + 29}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={isActive ? '700' : '500'}
                  fill={isActive ? 'var(--ink)' : 'var(--muted)'}
                >
                  {shortName.length > 16 ? `${shortName.slice(0, 14)}…` : shortName}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {activeNode?.target && (
        <div className="constellation-detail">
          <div style={{ minWidth: 0 }}>
            <strong style={{ color: 'var(--ink)' }}>{activeNode.target.title.split(':')[0]}</strong>
            <span style={{ marginLeft: 8, color: 'var(--brand)', fontWeight: 600 }}>· {activeNode.label}</span>
          </div>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '4px 10px', fontSize: '0.74rem', flexShrink: 0 }}
            onClick={() => onOpenPaper(activeNode.id)}
          >
            探索 <ArrowUpRight size={12} />
          </button>
        </div>
      )}
        </>
      )}
    </div>
  );
}
