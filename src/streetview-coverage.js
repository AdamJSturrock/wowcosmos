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

function appendLimbArc(out, fromPt, toPt, disc) {
  if (!disc || !(disc.r > 1)) return;
  const dist = Math.hypot(toPt[0] - fromPt[0], toPt[1] - fromPt[1]);
  if (dist < 18) return;
  const a0 = Math.atan2(fromPt[1] - disc.cy, fromPt[0] - disc.cx);
  const a1 = Math.atan2(toPt[1] - disc.cy, toPt[0] - disc.cx);
  let delta = a1 - a0;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  const steps = Math.max(4, Math.min(32, Math.ceil(Math.abs(delta) * disc.r / 14)));
  for (let s = 1; s < steps; s++) {
    const ang = a0 + (delta * s) / steps;
    out.push([disc.cx + Math.cos(ang) * disc.r, disc.cy + Math.sin(ang) * disc.r]);
  }
}

function clipProjectedRingFrontHemisphere(pts, zMin = 0.02, disc = null) {
  if (!pts.length) return [];
  const out = [];
  let prev = pts[pts.length - 1];
  let prevIn = prev[2] >= zMin;
  let exitPt = null;
  let firstEntryPt = null;
  let startedOutside = !prevIn;

  for (let i = 0; i < pts.length; i++) {
    const cur = pts[i];
    const curIn = cur[2] >= zMin;
    if (curIn !== prevIn) {
      const dz = cur[2] - prev[2];
      const t = Math.abs(dz) > 1e-6 ? clamp((zMin - prev[2]) / dz, 0, 1) : 0.5;
      const cross = [
        prev[0] + (cur[0] - prev[0]) * t,
        prev[1] + (cur[1] - prev[1]) * t,
      ];
      if (curIn) {
        // Re-entering front hemisphere: bridge along curved globe horizon if we exited earlier
        if (exitPt) {
          appendLimbArc(out, exitPt, cross, disc);
          exitPt = null;
        } else if (startedOutside && !firstEntryPt) {
          firstEntryPt = cross;
        }
        out.push(cross);
      } else {
        // Exiting front hemisphere
        out.push(cross);
        exitPt = cross;
      }
    }
    if (curIn) out.push([cur[0], cur[1]]);
    prev = cur;
    prevIn = curIn;
  }
  if (exitPt && firstEntryPt) {
    appendLimbArc(out, exitPt, firstEntryPt, disc);
  }
  return out;
}

function projectChartRing(ring, chartProject, disc = null) {
  if (!Array.isArray(ring) || ring.length < 3) return [];
  const projected = [];
  const count = ring.length;
  for (let i = 0; i < count; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % count];
    const pA = chartProject(a[0], a[1]);
    if (pA && Number.isFinite(pA[0]) && Number.isFinite(pA[1])) {
      projected.push(pA);
    }
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dist = Math.hypot(dx, dy);
    if (dist > 7) {
      const steps = Math.min(24, Math.ceil(dist / 7));
      const inv = 1 / steps;
      for (let s = 1; s < steps; s++) {
        const t = s * inv;
        const pMid = chartProject(a[0] + dx * t, a[1] + dy * t);
        if (pMid && Number.isFinite(pMid[0]) && Number.isFinite(pMid[1])) {
          projected.push(pMid);
        }
      }
    }
  }
  return clipProjectedRingFrontHemisphere(projected, 0.02, disc);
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
    landShapes = null,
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
    if (!visible) return;

    const zoomFactor = clamp(0.75 + Math.log2(Math.max(1, scale)) * 0.24, 0.75, 1.55);

    // -----------------------------------------------------------------------
    // 0. Google Street View Electric-Blue Explorable Landmass Regions
    //    Highlights every CASC-explorable continent & island along its true
    //    coastline with zero holes so players immediately see where Pegman can land!
    // -----------------------------------------------------------------------
    if (landShapes?.regions?.length && typeof landShapes.project === 'function') {
      const pulse = 0.92 + 0.08 * Math.sin(time * 0.0038);
      const projectedPolys = [];
      for (const reg of landShapes.regions) {
        for (const ring of reg.rings || []) {
          const poly = projectChartRing(ring, landShapes.project, landShapes.globeDisc);
          if (poly.length >= 3) projectedPolys.push(poly);
        }
      }

      if (projectedPolys.length) {
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // Soft outer sky-blue coastal aura
        ctx.strokeStyle = `rgba(14, 165, 233, ${(0.34 * pulse).toFixed(3)})`;
        ctx.lineWidth = clamp(7.5 * zoomFactor, 5, 11);
        for (const poly of projectedPolys) {
          ctx.beginPath();
          ctx.moveTo(poly[0][0], poly[0][1]);
          for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
          ctx.closePath();
          ctx.stroke();
        }

        // Solid translucent electric-blue land wash (nonzero rule -> zero holes!)
        ctx.fillStyle = `rgba(28, 162, 248, ${(0.30 * pulse).toFixed(3)})`;
        ctx.beginPath();
        for (const poly of projectedPolys) {
          ctx.moveTo(poly[0][0], poly[0][1]);
          for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
          ctx.closePath();
        }
        ctx.fill('nonzero');

        // Crisp glowing cyan shoreline edge
        ctx.strokeStyle = `rgba(125, 211, 252, ${(0.88 * pulse).toFixed(3)})`;
        ctx.lineWidth = clamp(1.9 * zoomFactor, 1.4, 2.8);
        for (const poly of projectedPolys) {
          ctx.beginPath();
          ctx.moveTo(poly[0][0], poly[0][1]);
          for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    if (!nodes.length) return;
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
