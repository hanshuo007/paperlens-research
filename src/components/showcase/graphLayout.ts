import type { Paper } from '../../types/paper';
import type { StarLinkNode } from '../../utils/search';

export type Layout = 'orbit' | 'time';
export type Point = { x: number; y: number };
export type Positions = Record<string, Point>;

export function graphFrame(width: number, height: number) {
  const narrow = width < 600;
  const cx = width / 2;
  const cy = height / 2 - (height < 280 ? 5 : narrow ? 12 : 16);
  const rx = Math.max(1, cx - (narrow ? 36 : 86));
  const ry = Math.max(1, cy - (height < 280 ? 20 : narrow ? 32 : 38));
  return { cx, cy, rx, ry, narrow };
}

// Put the strongest relations on the inner orbit. The differing angles keep
// the outer papers visible from the center even for a dense bibliography.
export function layoutGraph(
  origin: Paper,
  nodes: StarLinkNode[],
  layout: Layout,
  width: number,
  height: number
): Positions {
  const { cx, cy, rx, ry, narrow } = graphFrame(width, height);
  const points: Positions = { [origin.id]: { x: cx, y: cy } };
  if (layout === 'time') {
    const sorted = [origin, ...nodes.map((n) => n.paper)].sort((a, b) => a.year - b.year);
    // Rank spacing keeps dates legible when many publications share a year.
    const lanes = narrow ? [-0.8, 0, 0.8] : [-0.64, 0.2, -0.14, 0.78];
    sorted.forEach((paper, index) => {
      const order = sorted.length === 1 ? 0 : (2 * index) / (sorted.length - 1) - 1;
      const lane = sorted.length === 1 ? 0 : lanes[index % lanes.length];
      points[paper.id] = {
        x: cx + (narrow ? lane : order) * rx,
        y: cy + (narrow ? order : lane) * ry,
      };
    });
    return points;
  }
  // A wide, short viewport needs distinct horizontal slots for both arms
  // of the ellipse. Keep a central lane free for the origin.
  if (height < 280 && width > 2 * height && nodes.length >= 5) {
    nodes.forEach((node, i) => {
      const row = i % 2;
      const count = Math.ceil((nodes.length - row) / 2);
      const u = (2 * Math.floor(i / 2)) / (count - 1) - 1;
      points[node.id] = { x: cx + rx * u, y: cy + (row ? -1 : 1) * ry * (1 - 0.51 * u * u) };
    });
    return points;
  }
  const innerCount = nodes.length < 7 ? 0 : Math.round(nodes.length * 0.36);
  nodes.forEach((node, i) => {
    const inner = i < innerCount;
    const index = inner ? i : i - innerCount;
    const total = inner ? innerCount : nodes.length - innerCount;
    const angle = (2 * Math.PI * index) / total + (inner ? 0.34 : -0.13) - Math.PI / 2;
    const radius = inner ? 0.51 : 1;
    points[node.id] = { x: cx + rx * radius * Math.cos(angle), y: cy + ry * radius * Math.sin(angle) };
  });
  return points;
}

export function edgePath(a: Point, b: Point, bend: number) {
  const mx = (a.x + b.x) / 2 - (b.y - a.y) * bend;
  const my = (a.y + b.y) / 2 + (b.x - a.x) * bend;
  return `M${a.x} ${a.y}Q${mx} ${my} ${b.x} ${b.y}`;
}

// At a fraction t along the chord, a quadratic arc is displaced sideways by
// 2t(1-t) * bend * length. Test the shallowest curves first to keep a reading
// path away from unrelated papers without moving the graph underneath it.
export function readingCurve(
  a: Point,
  b: Point,
  obstacles: (Point & { w: number })[],
  width: number,
  height: number
) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.max(1, Math.hypot(dx, dy));
  let best = 0;
  let lowest = Infinity;
  for (const bend of [0.07, -0.07, 0.16, -0.16, 0.28, -0.28, 0.42, -0.42]) {
    let cost = Math.abs(bend);
    for (const p of obstacles) {
      const x = p.x - a.x;
      const y = p.y - a.y;
      const t = (x * dx + y * dy) / (length * length);
      if (t <= 0 || t >= 1) continue;
      const distance = Math.abs((y * dx - x * dy) / length - 2 * t * (1 - t) * bend * length);
      cost += Math.max(0, p.w + 4 - distance);
    }
    const mx = (a.x + b.x - dy * bend) / 2;
    const my = (a.y + b.y + dx * bend) / 2;
    if (mx < 0 || my < 0 || mx > width || my > height) cost += length;
    if (cost < lowest) {
      lowest = cost;
      best = bend;
    }
    if (cost === 0.07) break;
  }
  return best;
}
