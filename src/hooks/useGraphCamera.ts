import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';

type Point = { x: number; y: number };
type Camera = Point & { k: number };
export type GraphView = { camera: Camera; offsets: Record<string, Point> };
type GraphEvent = PointerEvent<SVGSVGElement>;

interface CameraOptions {
  resetKey: string;
  positions: Record<string, Point>;
  restored?: GraphView;
  onEdge: (index: number) => void;
  onSelect: (id: string) => void;
  onPivot: (id: string) => void;
  onClear: () => void;
}

const initial: GraphView = { camera: { x: 0, y: 0, k: 1 }, offsets: {} };
const clamp = (k: number) => Math.min(4, Math.max(0.45, k));
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// Keep the world point under the old cursor (or pinch midpoint) under the new one.
function anchored(camera: Camera, from: Point, to: Point, k: number): Camera {
  return {
    x: to.x - ((from.x - camera.x) * k) / camera.k,
    y: to.y - ((from.y - camera.y) * k) / camera.k,
    k,
  };
}

function localPoint(event: GraphEvent | WheelEvent, svg: SVGSVGElement): Point {
  const rect = svg.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

export function useGraphCamera({
  resetKey,
  positions,
  restored,
  onSelect,
  onPivot,
  onClear,
  onEdge,
}: CameraOptions) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [view, setView] = useState(initial);
  const [dragging, setDragging] = useState(false);
  const current = useRef(initial);
  const frame = useRef(0);
  const activeKey = useRef(resetKey);
  const layout = useRef(positions);
  layout.current = positions;
  const restore = useRef(restored);
  restore.current = restored;
  const targetZoom = useRef<number | null>(null);
  const contacts = useRef(new Map<number, Point>());
  const gesture = useRef<{ node?: string; edge?: string; moved: boolean }>({ moved: false });
  const tap = useRef<{ id: string; time: number; point: Point } | null>(null);

  // Multiple pointer events can arrive between two renders.
  const update = useCallback((next: GraphView) => {
    current.current = next;
    setView(next);
  }, []);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    targetZoom.current = null;
  }, []);

  // Leave part of the graph in reach at each edge. Allow crossing empty gaps
  // while dragging, then bring the nearest paper just inside an empty viewport.
  const constrain = useCallback((next: Camera, settle: boolean): Camera => {
    const svg = svgRef.current;
    if (!svg?.clientWidth || !svg.clientHeight) return next;
    const { clientWidth: w, clientHeight: h } = svg;
    const { offsets } = current.current;
    const { k } = next;
    const nodes = Object.entries(layout.current).map(([id, p]) => ({
      x: k * (p.x + (offsets[id]?.x ?? 0)),
      y: k * (p.y + (offsets[id]?.y ?? 0)),
    }));
    if (!nodes.length) return next;
    const limit = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi));
    const xs = nodes.map((p) => p.x),
      ys = nodes.map((p) => p.y);
    const x = limit(next.x, w * 0.18 - Math.max(...xs), w * 0.82 - Math.min(...xs));
    const y = limit(next.y, h * 0.18 - Math.max(...ys), h * 0.82 - Math.min(...ys));
    if (!settle) return { x, y, k };
    let best = Infinity;
    let nearest = { x, y, k };
    for (const point of nodes) {
      const dx = limit(x + point.x, w * 0.09, w * 0.91) - (x + point.x);
      const dy = limit(y + point.y, h * 0.09, h * 0.91) - (y + point.y);
      if (!dx && !dy) return { x, y, k };
      const distance = dx * dx + dy * dy;
      if (distance < best) {
        best = distance;
        nearest = { x: x + dx, y: y + dy, k };
      }
    }
    return nearest;
  }, []);

  const animate = useCallback(
    (camera: Camera, mode: 'reset' | 'focus' | 'zoom' | 'wheel') => {
      stop();
      tap.current = null;
      const start = current.current;
      if (mode !== 'reset') {
        camera = constrain(camera, true);
        if (camera.x === start.camera.x && camera.y === start.camera.y && camera.k === start.camera.k) return;
      }
      const end = { camera, offsets: mode === 'reset' ? {} : start.offsets };
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        update(end);
        return;
      }
      if (mode === 'zoom' || mode === 'wheel') targetZoom.current = camera.k;
      const duration = mode === 'wheel' ? 100 : 260;
      const startTime = performance.now();
      const tick = (time: number) => {
        const t = Math.max(0, time - startTime) / duration;
        if (t >= 1) {
          targetZoom.current = null;
          update(end);
          return;
        }
        const remaining = (1 - t) ** 3;
        const blend = (a: number, b: number) => b + (a - b) * remaining;
        const offsets =
          mode === 'reset'
            ? Object.fromEntries(
                Object.entries(start.offsets).map(([id, { x, y }]) => [
                  id,
                  { x: x * remaining, y: y * remaining },
                ])
              )
            : start.offsets;
        update({
          camera: {
            x: blend(start.camera.x, camera.x),
            y: blend(start.camera.y, camera.y),
            k: blend(start.camera.k, camera.k),
          },
          offsets,
        });
        frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    },
    [stop, update, constrain]
  );

  const zoomBy = useCallback(
    (factor: number, pointer?: Point) => {
      const svg = svgRef.current;
      if (!svg || contacts.current.size) return;
      const center = pointer ?? { x: svg.clientWidth / 2, y: svg.clientHeight / 2 };
      const { camera } = current.current;
      const k = clamp((targetZoom.current ?? camera.k) * factor);
      animate(anchored(camera, center, center, k), pointer ? 'wheel' : 'zoom');
    },
    [animate]
  );

  const restoreScale = useCallback(() => {
    stop();
    zoomBy(1 / current.current.camera.k);
  }, [stop, zoomBy]);

  const focusAt = useCallback(
    (x: number, y: number, k = current.current.camera.k, immediate = false) => {
      const svg = svgRef.current;
      if (!svg || contacts.current.size) return;
      k = clamp(k);
      const camera = { x: svg.clientWidth / 2 - x * k, y: svg.clientHeight / 2 - y * k, k };
      if (!immediate) return animate(camera, 'focus');
      stop();
      tap.current = null;
      update({ camera: constrain(camera, false), offsets: current.current.offsets });
    },
    [animate, stop, update, constrain]
  );

  const reset = useCallback(() => animate(initial.camera, 'reset'), [animate]);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    const pointers = contacts.current;
    activeKey.current = resetKey;
    tap.current = null;
    update(restore.current ?? initial);
    setDragging(false);
    function wheel(event: WheelEvent) {
      if (!svg || !event.deltaY) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? svg.clientHeight : 1;
      const delta = Math.max(-240, Math.min(240, event.deltaY * unit));
      zoomBy(Math.exp(-delta * (event.ctrlKey ? 0.01 : 0.002)), localPoint(event, svg));
    }
    svg?.addEventListener('wheel', wheel, { passive: false });
    return () => {
      stop();
      svg?.removeEventListener('wheel', wheel);
      pointers.clear();
    };
  }, [resetKey, stop, update, zoomBy]);

  function onPointerDown(event: GraphEvent) {
    const pointers = contacts.current;
    if (event.button !== 0 || pointers.size >= 2) return;
    stop();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, localPoint(event, event.currentTarget));
    if (pointers.size === 2) {
      // A remaining finger after a pinch should pan, never drag a node or tap it.
      gesture.current = { moved: true };
      tap.current = null;
      setDragging(true);
    } else {
      const node = (event.target as Element).closest('[data-node-id]')?.getAttribute('data-node-id');
      const edge = (event.target as Element).closest('[data-edge]')?.getAttribute('data-edge');
      gesture.current = { node: node ?? undefined, edge: edge ?? undefined, moved: false };
    }
  }

  function onPointerMove(event: GraphEvent) {
    const pointers = contacts.current;
    const from = pointers.get(event.pointerId);
    if (!from) return;
    const to = localPoint(event, event.currentTarget);
    const drag = gesture.current;
    if (!drag.moved) {
      if (distance(from, to) < (event.pointerType === 'touch' ? 7 : 4)) return;
      drag.moved = true;
      tap.current = null;
      setDragging(true);
    }
    pointers.set(event.pointerId, to);
    const { camera, offsets } = current.current;
    const other = [...pointers.values()].find((point) => point !== to);
    if (other) {
      const k = clamp((camera.k * distance(to, other)) / Math.max(1, distance(from, other)));
      update({
        camera: constrain(anchored(camera, midpoint(from, other), midpoint(to, other), k), false),
        offsets,
      });
    } else if (drag.node) {
      const offset = offsets[drag.node] ?? { x: 0, y: 0 };
      const x = offset.x + (to.x - from.x) / camera.k;
      const y = offset.y + (to.y - from.y) / camera.k;
      update({ camera, offsets: { ...offsets, [drag.node]: { x, y } } });
    } else {
      update({ camera: constrain(anchored(camera, from, to, camera.k), false), offsets });
    }
  }

  function finish(event: GraphEvent) {
    if (!contacts.current.delete(event.pointerId) || contacts.current.size) return;
    setDragging(false);
    const { node, edge, moved } = gesture.current;
    if (moved && !node) return animate(current.current.camera, 'focus');
    if (moved || event.type !== 'pointerup') return;
    const last = tap.current;
    tap.current = null;
    if (edge !== undefined) return onEdge(Number(edge));
    if (!node) return onClear();
    const point = localPoint(event, event.currentTarget);
    if (last?.id === node && event.timeStamp - last.time < 360 && distance(last.point, point) < 24) {
      onPivot(node);
    } else {
      tap.current = { id: node, time: event.timeStamp, point };
      onSelect(node);
    }
  }

  return {
    svgRef,
    // The parent records a visit during this layout pass. Do not expose the
    // previous graph's camera under a new key before the effect above runs.
    ...(activeKey.current === resetKey ? view : (restored ?? initial)),
    dragging,
    zoomBy,
    restoreScale,
    reset,
    focusAt,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finish,
      onPointerCancel: finish,
      onLostPointerCapture: finish,
    },
  };
}
