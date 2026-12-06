// Google Earth-inspired Blue Street View Coverage Overlay Canvas for the 3D Azeroth Globe.
// Renders translucent cyan-blue area washes, glowing connected road splines, crisp photosphere
// nodes, and animated cyan+gold target rings with proper far-side depth culling & crisp DPR scaling.

import { deriveStreetViewRoads, projectStreetViewNode } from './streetview-data.js';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalizeRoadEndpoints(road, nodeById) {
  if (!road) return null;
  if (Array.isArray(road) && road.length >= 2) {
    const a = typeof road[0] === 'string' ? nodeById.get(road[0]) : road[0];
    const b = typeof road[1] === 'string' ? nodeById.get(road[1]) : road[1];
    return a && b ? [a, b] : null;
  }
  const fromId = typeof road.from === 'string' ? road.from : road.from?.id;
  const toId = typeof road.to === 'string' ? road.to : road.to?.id;
  const a = nodeById.get(fromId);
  const b = nodeById.get(toId);
  return a && b ? [a, b] : null;
}

export function createStreetViewCoverageLayer({ container } = {}) {
  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  let ctx = null;
  let visible = false;
  let disposed = false;
  let lastCssWidth = 0;
  let lastCssHeight = 0;
  let lastDpr = 1;

  if (canvas) {
    canvas.className = 'streetview-coverage-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.dataset.visible = 'false';
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '2';
    canvas.style.opacity = '0';
    canvas.style.transition = 'opacity 220ms cubic-bezier(0.22, 1, 0.36, 1)';
    ctx = canvas.getContext('2d');
    if (container && typeof container.appendChild === 'function') {
      container.appendChild(canvas);
    }
  }

  function setVisible(nextVisible) {
    if (disposed) return;
    visible = Boolean(nextVisible);
    if (canvas) {
      canvas.dataset.visible = visible ? 'true' : 'false';
      canvas.style.opacity = visible ? '1' : '0';
    }
  }

  function isVisible() {
    return visible && !disposed;
  }

  function clear() {
    if (!ctx || !canvas) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function syncSize(width, height) {
    if (!canvas || !ctx) return false;
    const w = Math.max(1, Math.round(width || container?.clientWidth || 0));
    const h = Math.max(1, Math.round(height || container?.clientHeight || 0));
    if (w <= 1 || h <= 1) return false;
    const dpr = Math.min(typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1, 2);
    if (w !== lastCssWidth || h !== lastCssHeight || dpr !== lastDpr) {
      lastCssWidth = w;
      lastCssHeight = h;
      lastDpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }

  function render({
    nodes = [],
    roads = null,
    project,
    width,
    height,
    scale = 1,
    hoveredNodeId = null,
    snappedNodeId = null,
    activeNodeId = null,
    time = typeof performance !== 'undefined' ? performance.now() : Date.now(),
  } = {}) {
    if (disposed || !canvas || !ctx || typeof project !== 'function') return;
    if (!syncSize(width, height)) return;

    ctx.clearRect(0, 0, lastCssWidth, lastCssHeight);
    if (!visible || !nodes.length) return;

    const zoomFactor = clamp(0.75 + Math.log2(Math.max(1, scale)) * 0.24, 0.75, 1.55);
    const nodeById = new Map();
    const projected = new Map();
    const visibleItems = [];

    // Project all nodes & cull far-side globe points (depth < 0.08)
    for (const node of nodes) {
      nodeById.set(node.id, node);
      const pt = projectStreetViewNode(project, node);
      if (!pt || pt.depth < 0.08) continue;
      if (pt.x < -80 || pt.x > lastCssWidth + 80 || pt.y < -80 || pt.y > lastCssHeight + 80) continue;
      const limbAlpha = clamp((pt.depth - 0.08) / 0.16, 0.08, 1);
      const item = { node, x: pt.x, y: pt.y, depth: pt.depth, alpha: limbAlpha };
      projected.set(node.id, item);
      visibleItems.push(item);
    }

    if (!visibleItems.length) return;

    const roadList = Array.isArray(roads) && roads.length ? roads : deriveStreetViewRoads(nodes);
    const visibleRoads = [];
    const maxChordPx = Math.max(lastCssWidth, lastCssHeight) * 0.52;

    for (const road of roadList) {
      const pair = normalizeRoadEndpoints(road, nodeById);
      if (!pair) continue;
      const a = projected.get(pair[0].id);
      const b = projected.get(pair[1].id);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist > maxChordPx) continue;
      // Subtle perpendicular curve offset for organic road spline feel
      const bend = clamp(dist * 0.08, 2, 16) * (pair[0].id < pair[1].id ? 1 : -1);
      const invDist = dist > 0.001 ? 1 / dist : 0;
      const cx = (a.x + b.x) * 0.5 - dy * invDist * bend;
      const cy = (a.y + b.y) * 0.5 + dx * invDist * bend;
      const alpha = Math.min(a.alpha, b.alpha);
      visibleRoads.push({ a, b, cx, cy, alpha, dist });
    }

    // -----------------------------------------------------------------------
    // 1. Translucent Cyan-Blue Area Wash (Google Earth Street View Coverage)
    // -----------------------------------------------------------------------
    ctx.save();
    // Wide corridor wash along connected roads
    if (visibleRoads.length) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(36, 152, 232, 0.24)';
      ctx.lineWidth = clamp(24 * zoomFactor, 16, 38);
      for (const seg of visibleRoads) {
        ctx.globalAlpha = seg.alpha;
        ctx.beginPath();
        ctx.moveTo(seg.a.x, seg.a.y);
        ctx.quadraticCurveTo(seg.cx, seg.cy, seg.b.x, seg.b.y);
        ctx.stroke();
      }
    }

    // Soft radial area blanket around each cluster/node
    const washRadius = clamp(24 * zoomFactor, 18, 42);
    for (const item of visibleItems) {
      const r = item.node.links?.length ? washRadius * 1.15 : washRadius * 0.85;
      const grad = ctx.createRadialGradient(item.x, item.y, r * 0.1, item.x, item.y, r);
      grad.addColorStop(0, 'rgba(36, 152, 232, 0.24)');
      grad.addColorStop(0.55, 'rgba(36, 152, 232, 0.14)');
      grad.addColorStop(1, 'rgba(36, 152, 232, 0)');
      ctx.globalAlpha = item.alpha;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(item.x, item.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // -----------------------------------------------------------------------
    // 2. Glowing Cyan Connected Road Splines
    // -----------------------------------------------------------------------
    if (visibleRoads.length) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Outer cyan glow pass
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = clamp(6.4 * zoomFactor, 4.5, 9.5);
      for (const seg of visibleRoads) {
        ctx.globalAlpha = seg.alpha;
        ctx.beginPath();
        ctx.moveTo(seg.a.x, seg.a.y);
        ctx.quadraticCurveTo(seg.cx, seg.cy, seg.b.x, seg.b.y);
        ctx.stroke();
      }

      // Bright inner core spline
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.92)';
      ctx.lineWidth = clamp(2.1 * zoomFactor, 1.5, 3.2);
      for (const seg of visibleRoads) {
        ctx.globalAlpha = seg.alpha;
        ctx.beginPath();
        ctx.moveTo(seg.a.x, seg.a.y);
        ctx.quadraticCurveTo(seg.cx, seg.cy, seg.b.x, seg.b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // 3. Crisp Photosphere Circular Nodes (r = 4.5..7px)
    // -----------------------------------------------------------------------
    const baseRadius = clamp(4.5 + Math.log2(Math.max(1, scale)) * 0.95, 4.5, 7);
    ctx.save();
    for (const item of visibleItems) {
      const id = item.node.id;
      const isTarget = id === snappedNodeId || id === hoveredNodeId || id === activeNodeId;
      const r = isTarget ? Math.min(8, baseRadius + 1.4) : baseRadius;

      ctx.globalAlpha = item.alpha;

      // Subtle outer aura
      ctx.fillStyle = isTarget ? 'rgba(56, 189, 248, 0.55)' : 'rgba(14, 165, 233, 0.36)';
      ctx.beginPath();
      ctx.arc(item.x, item.y, r + 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Solid cyan photosphere body
      ctx.fillStyle = isTarget ? '#38bdf8' : '#0ea5e9';
      ctx.beginPath();
      ctx.arc(item.x, item.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Inner bright glint
      ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.beginPath();
      ctx.arc(item.x - r * 0.25, item.y - r * 0.25, r * 0.34, 0, Math.PI * 2);
      ctx.fill();

      // Bright white/silver ring
      ctx.strokeStyle = isTarget ? '#fff7e0' : 'rgba(240, 249, 255, 0.94)';
      ctx.lineWidth = isTarget ? 2.1 : 1.6;
      ctx.beginPath();
      ctx.arc(item.x, item.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // -----------------------------------------------------------------------
    // 4. Animated Pulsing Cyan + Gold Target Ring for Snapped / Hovered / Active
    // -----------------------------------------------------------------------
    const targetIds = new Set([snappedNodeId, hoveredNodeId, activeNodeId].filter(Boolean));
    if (targetIds.size) {
      const pulsePhase = ((time % 1400) / 1400);
      const pulseRadius = baseRadius + 6 + pulsePhase * 15;
      const pulseAlpha = (1 - pulsePhase) * 0.85;
      const breathe = 1 + Math.sin(time * 0.007) * 0.08;

      ctx.save();
      for (const targetId of targetIds) {
        const item = projected.get(targetId);
        if (!item) continue;
        const isSnapped = targetId === snappedNodeId;

        // Expanding cyan sonar ring
        ctx.globalAlpha = item.alpha * pulseAlpha;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.95)';
        ctx.lineWidth = isSnapped ? 2.4 : 1.8;
        ctx.beginPath();
        ctx.arc(item.x, item.y, pulseRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp Warcraft gold target ring
        ctx.globalAlpha = item.alpha;
        ctx.strokeStyle = '#efc98e';
        ctx.lineWidth = isSnapped ? 2.4 : 1.9;
        ctx.beginPath();
        ctx.arc(item.x, item.y, (baseRadius + 5.5) * breathe, 0, Math.PI * 2);
        ctx.stroke();

        // Subtle dotted cyan landing ring when snapped
        if (isSnapped) {
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.95)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(item.x, item.y, baseRadius + 10.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      ctx.restore();
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    visible = false;
    clear();
    canvas?.remove?.();
  }

  return {
    canvas,
    setVisible,
    isVisible,
    render,
    clear,
    dispose,
  };
}
