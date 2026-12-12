/**
 * Great Dark Beyond — Fel Hammer 3D Holographic Star Map (EVE Online x Warcraft Scouting Table)
 * Interactive 3D WebGL holographic orrery resting atop the illuminated Fel Hammer Scouting Table,
 * with bespoke 3D mini-world nodes for all 12 star systems, glowing jump-lane arcs,
 * non-overlapping leader-tick labels, and an ornate gilded-filigree System Dossier drawer.
 * Receives `THREE` as a parameter (100% self-hosted ESM).
 */

import { getSectorThreat } from './sector-threat.js';
const THREAT_COLORS = ['', '#5ce6b8', '#78c8ff', '#ffd666', '#ff8c42', '#ff4d6d'];

const BODY_TYPE_LABELS = {
  pristine: 'World',
  'legion-corrupted': 'Legion World',
  'void-shattered': 'Void World',
  moon: 'Moon',
  titan: 'Titan Site',
  station: 'Orbital Station',
};

const STYLE_ID = 'gdb-holomap-styles';
const TABLE_TEXTURE_URL = '/src/space-sim/ui/fel-hammer-table.webp';
const CREST_IMAGE_URL = '/src/space-sim/ui/vindicaar-crest.webp';

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .gdb-starmap-root {
      position: fixed;
      inset: 0;
      z-index: 950;
      display: none;
      background:
        radial-gradient(circle at 38% 54%, rgba(7, 34, 26, 0.90) 0%, rgba(3, 12, 18, 0.95) 54%, rgba(2, 5, 11, 0.985) 100%);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      color: #e9f7f2;
      font-family: var(--space-sans, 'DM Sans', 'Inter', system-ui, -apple-system, sans-serif);
      user-select: none;
      overflow: hidden;
    }
    .gdb-starmap-root.is-open {
      display: block;
    }
    .gdb-starmap-canvas-wrap {
      position: absolute;
      inset: 0;
      cursor: grab;
      overflow: hidden;
    }
    .gdb-starmap-canvas-wrap:active {
      cursor: grabbing;
    }
    .gdb-starmap-canvas-wrap canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }
    .gdb-starmap-leaders {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      overflow: visible;
    }
    .gdb-starmap-labels {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
    }
    .gdb-starmap-label {
      position: absolute;
      transform: translate(-50%, -100%);
      padding: 5px 10px 4px;
      border-radius: 6px;
      background: linear-gradient(180deg, rgba(6, 20, 22, 0.86), rgba(3, 11, 16, 0.90));
      border: 1px solid rgba(72, 238, 162, 0.36);
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 224, 140, 0.14);
      pointer-events: auto;
      cursor: pointer;
      white-space: nowrap;
      transition: border-color 0.16s ease, background 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
    }
    .gdb-starmap-label:hover {
      background: linear-gradient(180deg, rgba(12, 34, 30, 0.94), rgba(6, 18, 22, 0.96));
      border-color: rgba(245, 206, 112, 0.78);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.72), 0 0 16px rgba(245, 204, 108, 0.22);
      z-index: 6;
    }
    .gdb-starmap-label.is-selected {
      background: linear-gradient(180deg, rgba(16, 40, 32, 0.96), rgba(7, 18, 20, 0.98));
      border-color: rgba(255, 218, 118, 0.94);
      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.75), 0 0 22px rgba(255, 214, 108, 0.32);
      z-index: 8;
    }
    .gdb-starmap-label.is-uncharted {
      border-color: rgba(132, 162, 190, 0.34);
      opacity: 0.82;
    }
    .gdb-starmap-label.is-uncharted.is-selected,
    .gdb-starmap-label.is-uncharted:hover {
      opacity: 1;
    }
    .gdb-starmap-label-top {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .gdb-starmap-label-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      flex-shrink: 0;
      box-shadow: 0 0 8px currentColor;
    }
    .gdb-starmap-label-name {
      font-family: var(--space-display, 'Cinzel', Georgia, serif);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #f6eed8;
    }
    .gdb-starmap-label-badges {
      display: flex;
      gap: 4px;
      margin-top: 3px;
      font-size: 8.5px;
      font-weight: 700;
      letter-spacing: 0.09em;
      text-transform: uppercase;
    }
    .gdb-starmap-badge {
      padding: 1px 5px;
      border-radius: 3px;
    }
    .gdb-starmap-badge.current {
      background: rgba(255, 214, 102, 0.22);
      color: #ffe494;
      border: 1px solid rgba(255, 214, 102, 0.62);
    }
    .gdb-starmap-badge.charted {
      background: rgba(62, 240, 154, 0.16);
      color: #7ef7bd;
      border: 1px solid rgba(62, 240, 154, 0.48);
    }
    .gdb-starmap-badge.mission {
      background: rgba(74, 240, 255, 0.2);
      color: #78f4ff;
      border: 1px solid rgba(74, 240, 255, 0.58);
    }
    .gdb-starmap-badge.uncharted {
      background: rgba(125, 145, 175, 0.14);
      color: #9cb0cc;
      border: 1px dashed rgba(145, 168, 200, 0.45);
    }

    /* ---- Top-Left Ornate Astrolabe Header & Toolbar ---- */
    .gdb-starmap-header {
      position: absolute;
      top: 16px;
      left: 20px;
      right: 392px;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 14px;
      pointer-events: none;
      z-index: 12;
    }
    .gdb-starmap-title-box {
      pointer-events: auto;
      position: relative;
      padding: 10px 18px 11px;
      border-radius: 10px;
      background: linear-gradient(155deg, rgba(8, 24, 22, 0.88), rgba(4, 11, 16, 0.92));
      border: 1px solid rgba(226, 188, 104, 0.46);
      box-shadow:
        0 10px 30px rgba(0, 0, 0, 0.56),
        inset 0 1px 0 rgba(255, 232, 168, 0.22),
        inset 0 0 20px rgba(46, 220, 138, 0.08);
    }
    .gdb-starmap-title-box::after {
      content: '';
      position: absolute;
      left: 14px;
      right: 14px;
      bottom: -1px;
      height: 2px;
      background: linear-gradient(90deg, transparent, rgba(78, 245, 162, 0.72), rgba(245, 204, 108, 0.85), rgba(78, 245, 162, 0.72), transparent);
    }
    .gdb-starmap-kicker {
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: #63f5ad;
    }
    .gdb-starmap-title {
      font-family: var(--space-display, 'Cinzel', Georgia, serif);
      font-size: 18px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #fff3d1;
      text-shadow: 0 0 18px rgba(245, 204, 108, 0.28);
      margin-top: 2px;
    }
    .gdb-starmap-hint {
      font-size: 11px;
      color: rgba(206, 232, 224, 0.76);
      margin-top: 3px;
    }
    .gdb-starmap-toolbar {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 8px;
      pointer-events: auto;
    }
    .gdb-starmap-tool-btn,
    .gdb-starmap-close {
      padding: 8px 13px;
      border-radius: 7px;
      border: 1px solid rgba(92, 238, 168, 0.42);
      background: linear-gradient(180deg, rgba(10, 28, 26, 0.90), rgba(5, 14, 18, 0.94));
      color: #d6fbe9;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.46), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      transition: background 0.15s ease, border-color 0.15s ease, transform 0.15s ease, color 0.15s ease;
    }
    .gdb-starmap-tool-btn:hover {
      background: linear-gradient(180deg, rgba(22, 64, 52, 0.94), rgba(10, 32, 28, 0.96));
      border-color: rgba(110, 255, 182, 0.78);
      color: #ffffff;
      transform: translateY(-1px);
    }
    .gdb-starmap-close {
      border-color: rgba(242, 200, 104, 0.56);
      color: #ffe8ad;
    }
    .gdb-starmap-close:hover {
      background: linear-gradient(180deg, rgba(78, 58, 22, 0.90), rgba(32, 22, 10, 0.94));
      border-color: rgba(255, 224, 138, 0.9);
      color: #fff8e2;
      transform: translateY(-1px);
    }

    /* ---- Ornate Warcraft Gilded-Filigree Right-Hand System Dossier ---- */
    .gdb-starmap-panel {
      position: absolute;
      top: 16px;
      right: 16px;
      bottom: 16px;
      width: 360px;
      max-width: calc(100vw - 32px);
      display: flex;
      flex-direction: column;
      border-radius: 12px;
      clip-path: polygon(
        14px 0%, calc(100% - 14px) 0%,
        100% 14px, 100% calc(100% - 14px),
        calc(100% - 14px) 100%, 14px 100%,
        0% calc(100% - 14px), 0% 14px
      );
      background:
        radial-gradient(circle at 50% 0%, rgba(56, 178, 124, 0.16), transparent 42%),
        linear-gradient(180deg, rgba(8, 22, 22, 0.94) 0%, rgba(4, 11, 17, 0.97) 100%);
      border: 1.5px solid rgba(228, 188, 102, 0.58);
      box-shadow:
        0 20px 56px rgba(0, 0, 0, 0.78),
        inset 0 0 0 1px rgba(72, 240, 162, 0.22),
        inset 0 1px 0 rgba(255, 232, 166, 0.34);
      overflow: hidden;
      z-index: 15;
    }
    .gdb-starmap-panel::before {
      content: '';
      position: absolute;
      inset: 5px;
      border: 1px solid rgba(78, 238, 162, 0.20);
      border-radius: 8px;
      pointer-events: none;
      z-index: 2;
    }
    .gdb-starmap-crest-bar {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 8px 14px 4px;
      background: linear-gradient(180deg, rgba(242, 198, 98, 0.14), rgba(14, 48, 38, 0.10) 70%, transparent);
      border-bottom: 1px solid rgba(228, 188, 102, 0.24);
    }
    .gdb-starmap-crest-img {
      height: 30px;
      width: auto;
      max-width: 86%;
      object-fit: contain;
      filter: drop-shadow(0 0 10px rgba(90, 232, 255, 0.38)) drop-shadow(0 2px 6px rgba(0, 0, 0, 0.8));
      pointer-events: none;
    }
    .gdb-starmap-dossier-kicker {
      margin-top: 2px;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 0.24em;
      text-transform: uppercase;
      color: #e9c97b;
    }
    .gdb-starmap-panel-head {
      padding: 12px 18px 12px;
      border-bottom: 1px solid rgba(90, 235, 170, 0.20);
      background: linear-gradient(135deg, rgba(36, 128, 92, 0.16), rgba(245, 200, 96, 0.08));
    }
    .gdb-starmap-sys-region {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #6df2b0;
    }
    .gdb-starmap-sys-name {
      font-family: var(--space-display, 'Cinzel', Georgia, serif);
      font-size: 20px;
      font-weight: 700;
      color: #fff5d8;
      margin: 4px 0 7px;
      letter-spacing: 0.04em;
      text-shadow: 0 0 14px rgba(245, 204, 108, 0.24);
    }
    .gdb-starmap-meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 11px;
      color: #c2e3d8;
      margin-top: 5px;
    }
    .gdb-starmap-threat-briefing {
      margin: 8px 0 0;
      color: #c2e3d8;
      font-size: 11px;
      line-height: 1.4;
    }
    .gdb-starmap-threat-bars {
      display: inline-flex;
      gap: 3px;
      vertical-align: middle;
      margin-left: 6px;
    }
    .gdb-starmap-threat-pip {
      width: 9px;
      height: 5px;
      border-radius: 2px;
      background: rgba(255, 255, 255, 0.14);
    }
    .gdb-starmap-links-row {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin-top: 9px;
    }
    .gdb-starmap-link-chip {
      padding: 2px 7px;
      border-radius: 4px;
      border: 1px solid rgba(235, 198, 114, 0.34);
      background: rgba(235, 198, 114, 0.08);
      color: #ebd397;
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.05em;
      cursor: pointer;
      transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;
    }
    .gdb-starmap-link-chip:hover {
      background: rgba(245, 204, 108, 0.22);
      border-color: rgba(255, 224, 140, 0.8);
      color: #fff8e2;
    }
    .gdb-starmap-mission-box {
      margin: 10px 16px 0;
      padding: 9px 12px;
      border-radius: 7px;
      background: linear-gradient(135deg, rgba(44, 210, 245, 0.14), rgba(24, 96, 128, 0.12));
      border: 1px solid rgba(90, 232, 255, 0.48);
      font-size: 11.5px;
      line-height: 1.42;
      color: #dafaff;
    }
    .gdb-starmap-mission-tag {
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #72f4ff;
      margin-bottom: 3px;
    }
    .gdb-starmap-body-list {
      flex: 1;
      overflow-y: auto;
      padding: 11px 16px;
      display: flex;
      flex-direction: column;
      gap: 7px;
      scrollbar-width: thin;
      scrollbar-color: rgba(228, 188, 102, 0.42) rgba(4, 12, 16, 0.4);
    }
    .gdb-starmap-section-label {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: rgba(232, 205, 142, 0.76);
      margin-bottom: 2px;
    }
    .gdb-starmap-body-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      border-radius: 8px;
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.042), rgba(40, 140, 102, 0.045));
      border: 1px solid rgba(110, 218, 178, 0.18);
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    .gdb-starmap-body-row:hover {
      border-color: rgba(242, 200, 106, 0.46);
      background: linear-gradient(135deg, rgba(242, 200, 106, 0.08), rgba(46, 170, 118, 0.09));
    }
    .gdb-starmap-body-info {
      min-width: 0;
      flex: 1;
    }
    .gdb-starmap-body-name-line {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .gdb-starmap-body-swatch {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
      box-shadow: 0 0 8px currentColor;
    }
    .gdb-starmap-body-name {
      font-size: 12.5px;
      font-weight: 700;
      color: #f3fbf7;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .gdb-starmap-body-sub {
      font-size: 10.5px;
      color: rgba(195, 222, 214, 0.70);
      margin-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .gdb-starmap-body-actions {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 4px;
      flex-shrink: 0;
    }
    .gdb-starmap-scan-pill {
      font-size: 8.5px;
      font-weight: 800;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      padding: 2px 6px;
      border-radius: 999px;
    }
    .gdb-starmap-scan-pill.scanned {
      background: rgba(82, 245, 165, 0.16);
      color: #74ffba;
      border: 1px solid rgba(82, 245, 165, 0.45);
    }
    .gdb-starmap-scan-pill.unscanned {
      background: rgba(255, 255, 255, 0.06);
      color: rgba(195, 210, 220, 0.65);
      border: 1px solid rgba(255, 255, 255, 0.14);
    }
    .gdb-starmap-body-warp-btn {
      padding: 3px 8px;
      border-radius: 5px;
      border: 1px solid rgba(242, 200, 108, 0.50);
      background: linear-gradient(135deg, rgba(44, 138, 96, 0.34), rgba(168, 126, 44, 0.24));
      color: #ffe9b0;
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      cursor: pointer;
      transition: background 0.14s ease, border-color 0.14s ease, transform 0.14s ease, color 0.14s ease;
    }
    .gdb-starmap-body-warp-btn:hover {
      background: linear-gradient(135deg, rgba(64, 198, 128, 0.56), rgba(226, 178, 72, 0.46));
      border-color: rgba(255, 228, 148, 0.92);
      color: #ffffff;
      transform: translateY(-1px);
    }
    .gdb-starmap-panel-foot {
      padding: 12px 16px 14px;
      border-top: 1px solid rgba(228, 188, 102, 0.26);
      background: linear-gradient(180deg, rgba(4, 12, 16, 0.80), rgba(3, 8, 12, 0.94));
    }
    .gdb-starmap-warp-btn {
      width: 100%;
      padding: 12px 16px;
      border-radius: 9px;
      border: 1.5px solid rgba(245, 206, 112, 0.72);
      background: linear-gradient(135deg, rgba(28, 158, 94, 0.92), rgba(16, 108, 86, 0.96));
      color: #fff9e8;
      font-family: var(--space-display, 'Cinzel', Georgia, serif);
      font-size: 12.5px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      cursor: pointer;
      box-shadow: 0 0 24px rgba(62, 240, 142, 0.34), inset 0 1px 0 rgba(255, 238, 178, 0.36);
      transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
    }
    .gdb-starmap-warp-btn:hover:not(:disabled) {
      transform: translateY(-1px);
      box-shadow: 0 0 32px rgba(92, 255, 165, 0.55), 0 0 16px rgba(245, 204, 108, 0.32);
      filter: brightness(1.1);
    }
    .gdb-starmap-warp-btn:disabled {
      cursor: not-allowed;
      background: rgba(36, 52, 56, 0.5);
      border-color: rgba(150, 180, 185, 0.25);
      color: rgba(195, 215, 215, 0.55);
      box-shadow: none;
    }
    @media (max-width: 820px) {
      .gdb-starmap-header {
        right: 16px;
        flex-direction: column;
        align-items: stretch;
      }
      .gdb-starmap-toolbar {
        justify-content: flex-start;
      }
      .gdb-starmap-panel {
        top: auto;
        height: 45vh;
        width: calc(100vw - 32px);
      }
    }
  `;
  document.head.appendChild(style);
}

function setTextureSRGB(THREE, tex) {
  if ('colorSpace' in tex && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

function createGlowSpriteTexture(THREE, innerHex, outerHex) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d');
  const grad = c.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.24, innerHex);
  grad.addColorStop(0.58, outerHex);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = grad;
  c.fillRect(0, 0, size, size);
  const tex = setTextureSRGB(THREE, new THREE.CanvasTexture(canvas));
  tex.needsUpdate = true;
  return tex;
}

function createProjectorBeamTexture(THREE, hexColor) {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  const grad = c.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0, hexColor);
  grad.addColorStop(0.32, 'rgba(56, 240, 158, 0.34)');
  grad.addColorStop(0.74, 'rgba(42, 210, 148, 0.08)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);

  // Delicate holographic vertical light ribs
  for (let i = 0; i < 16; i++) {
    const x = (i / 16) * w;
    const ribGrad = c.createLinearGradient(0, h, 0, 0);
    ribGrad.addColorStop(0, 'rgba(130, 255, 200, 0.32)');
    ribGrad.addColorStop(0.65, 'rgba(90, 240, 180, 0.06)');
    ribGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = ribGrad;
    c.fillRect(x, 0, 2, h);
  }
  const tex = setTextureSRGB(THREE, new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createVortexTexture(THREE, primaryHex, secondaryHex) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const baseGrad = c.createRadialGradient(cx, cy, 4, cx, cy, cx);
  baseGrad.addColorStop(0, '#ffffff');
  baseGrad.addColorStop(0.18, primaryHex);
  baseGrad.addColorStop(0.56, secondaryHex);
  baseGrad.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = baseGrad;
  c.fillRect(0, 0, size, size);

  // Swirling spiral arms
  c.save();
  c.translate(cx, cy);
  for (let arm = 0; arm < 5; arm++) {
    c.beginPath();
    const baseAngle = (arm / 5) * Math.PI * 2;
    for (let s = 0; s < 56; s++) {
      const t = s / 55;
      const r = 8 + t * (cx - 12);
      const ang = baseAngle + t * 4.4;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (s === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.strokeStyle = arm % 2 === 0 ? 'rgba(255, 198, 255, 0.65)' : 'rgba(155, 92, 255, 0.55)';
    c.lineWidth = 4.5;
    c.lineCap = 'round';
    c.stroke();
  }
  c.restore();

  const tex = setTextureSRGB(THREE, new THREE.CanvasTexture(canvas));
  tex.needsUpdate = true;
  return tex;
}

function createPlanetHoloTexture(THREE, style, baseHex) {
  const w = 160;
  const h = 80;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');

  // Seeded deterministic pseudo-random helper
  let seed = 1337;
  for (let i = 0; i < style.length; i++) seed = (seed * 31 + style.charCodeAt(i)) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  if (style === 'azeroth') {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#9ae6ff');
    g.addColorStop(0.18, '#1a7ad8');
    g.addColorStop(0.5, '#135eb8');
    g.addColorStop(0.82, '#1d7ee0');
    g.addColorStop(1, '#9be8ff');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);

    // Emerald-jade continents + swirling cyan maelstrom
    const blobs = [
      [34, 34, 20, 14, '#39df96'],
      [76, 42, 16, 12, '#2ec986'],
      [118, 36, 22, 16, '#48e69a'],
      [74, 18, 18, 7, '#a8efff'],
      [104, 60, 14, 8, '#3ed68e'],
    ];
    for (const [bx, by, rx, ry, col] of blobs) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(bx, by, rx, ry, 0.25, 0, Math.PI * 2);
      c.fill();
    }
    // Cloud wisps
    c.strokeStyle = 'rgba(225, 252, 255, 0.42)';
    c.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      const y = 12 + i * 7;
      c.moveTo(0, y);
      c.bezierCurveTo(w * 0.33, y - 4, w * 0.66, y + 4, w, y);
      c.stroke();
    }
  } else if (style === 'argus-cracked') {
    c.fillStyle = '#0e1d19';
    c.fillRect(0, 0, w, h);
    // Dark emerald-tinted fractured crust plates
    for (let i = 0; i < 24; i++) {
      c.fillStyle = i % 2 === 0 ? '#182b26' : '#101f1b';
      c.beginPath();
      c.ellipse(rand() * w, rand() * h, 10 + rand() * 18, 6 + rand() * 12, rand() * 3, 0, Math.PI * 2);
      c.fill();
    }
    // Blazing emerald fel fissures
    c.strokeStyle = '#4eff96';
    c.lineWidth = 2.4;
    for (let i = 0; i < 12; i++) {
      c.beginPath();
      let x = rand() * w;
      let y = rand() * h;
      c.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += (rand() - 0.5) * 34;
        y += (rand() - 0.5) * 20;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  } else if (style === 'infernal') {
    c.fillStyle = '#240f12';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      c.strokeStyle = i % 3 === 0 ? '#52ff88' : '#ff6b38';
      c.lineWidth = 2.2;
      c.beginPath();
      let x = rand() * w;
      let y = rand() * h;
      c.moveTo(x, y);
      for (let s = 0; s < 3; s++) {
        x += (rand() - 0.5) * 30;
        y += (rand() - 0.5) * 18;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  } else if (style === 'draenor') {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#c8d6eb');
    g.addColorStop(0.22, '#c8683a');
    g.addColorStop(0.55, '#9e472b');
    g.addColorStop(0.84, '#d98948');
    g.addColorStop(1, '#a99cb8');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) {
      c.fillStyle = i % 2 === 0 ? 'rgba(62, 138, 92, 0.55)' : 'rgba(255, 178, 96, 0.45)';
      c.beginPath();
      c.ellipse(rand() * w, 14 + rand() * 52, 8 + rand() * 18, 5 + rand() * 10, rand(), 0, Math.PI * 2);
      c.fill();
    }
  } else if (style === 'dead-worlds') {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#8d7a7c');
    g.addColorStop(0.5, '#7a3c3c');
    g.addColorStop(1, '#54464e');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 === 0 ? 'rgba(218, 128, 110, 0.52)' : 'rgba(48, 32, 38, 0.55)';
      c.beginPath();
      c.ellipse(rand() * w, rand() * h, 7 + rand() * 16, 4 + rand() * 10, rand(), 0, Math.PI * 2);
      c.fill();
    }
  } else if (style === 'emerald-sanctuary') {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#c8fff2');
    g.addColorStop(0.35, '#34c49e');
    g.addColorStop(0.7, '#268ca0');
    g.addColorStop(1, '#b6f8ee');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i % 2 === 0 ? 'rgba(128, 255, 198, 0.52)' : 'rgba(220, 245, 255, 0.36)';
      c.beginPath();
      c.ellipse(rand() * w, rand() * h, 10 + rand() * 16, 5 + rand() * 9, rand(), 0, Math.PI * 2);
      c.fill();
    }
  } else if (style === 'frontier-rings') {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffe2a6');
    g.addColorStop(0.32, '#5a88c8');
    g.addColorStop(0.64, '#d99a48');
    g.addColorStop(1, '#f2cc84');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) {
      c.fillStyle = 'rgba(255, 224, 146, 0.28)';
      c.fillRect(0, i * 8, w, 3);
    }
  } else {
    c.fillStyle = baseHex || '#88e8d0';
    c.fillRect(0, 0, w, h);
  }

  // Subtle holographic horizontal scanlines on every mini-world
  c.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let y = 0; y < h; y += 4) {
    c.fillRect(0, y, w, 1);
  }

  const tex = setTextureSRGB(THREE, new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createHoloStarMap({
  THREE,
  container,
  systems = [],
  currentSystemId = null,
  chartedSystems = null,
  discoveredBodies = null,
  activeMission = null,
  onSelectWarp = null,
  onSelectBodyWarp = null,
  onClose = null,
  audio = null,
}) {
  ensureStyles();

  let stateCurrentSystemId = currentSystemId || (systems[0]?.id ?? null);
  let stateCharted = new Set(
    chartedSystems
      ? Array.from(chartedSystems)
      : systems.filter(s => s.chartedByDefault).map(s => s.id),
  );
  let stateDiscovered = new Set(discoveredBodies ? Array.from(discoveredBodies) : []);
  let stateMission = activeMission || null;
  let selectedSystemId = stateCurrentSystemId;
  let hoveredSystemId = null;
  let openFlag = false;
  let disposed = false;
  let rafId = 0;

  // ---- Root DOM Overlay ----
  const root = document.createElement('div');
  root.className = 'gdb-starmap-root';
  root.innerHTML = `
    <div class="gdb-starmap-canvas-wrap"></div>
    <svg class="gdb-starmap-leaders" aria-hidden="true"></svg>
    <div class="gdb-starmap-labels"></div>
    <div class="gdb-starmap-header">
      <div class="gdb-starmap-title-box">
        <div class="gdb-starmap-kicker">The Fel Hammer · Astral Scouting Table</div>
        <div class="gdb-starmap-title">Great Dark Beyond Star Map</div>
        <div class="gdb-starmap-hint">Left-Drag Orbit · Right-Drag Pan · Scroll Zoom · Click any Star System to Inspect &amp; Warp</div>
      </div>
      <div class="gdb-starmap-toolbar">
        <button type="button" class="gdb-starmap-tool-btn" data-action="reset-galaxy" title="Frame all 12 star systems above the Fel Hammer table">Reset Galaxy</button>
        <button type="button" class="gdb-starmap-tool-btn" data-action="center-ship" title="Glide camera to your current star system">Center Ship</button>
        <button type="button" class="gdb-starmap-close">Close [M / Esc]</button>
      </div>
    </div>
    <aside class="gdb-starmap-panel">
      <div class="gdb-starmap-crest-bar">
        <img class="gdb-starmap-crest-img" src="${CREST_IMAGE_URL}" alt="" />
        <div class="gdb-starmap-dossier-kicker">System Dossier</div>
      </div>
      <div class="gdb-starmap-panel-head">
        <div class="gdb-starmap-sys-region"></div>
        <div class="gdb-starmap-sys-name"></div>
        <div class="gdb-starmap-meta-row">
          <span class="gdb-starmap-threat"></span>
          <span class="gdb-starmap-charted"></span>
        </div>
        <p class="gdb-starmap-threat-briefing"></p>
        <div class="gdb-starmap-links-row"></div>
      </div>
      <div class="gdb-starmap-mission-box" style="display:none"></div>
      <div class="gdb-starmap-body-list"></div>
      <div class="gdb-starmap-panel-foot">
        <button type="button" class="gdb-starmap-warp-btn">Engage Warp Rings</button>
      </div>
    </aside>
  `;
  container.appendChild(root);

  const canvasWrap = root.querySelector('.gdb-starmap-canvas-wrap');
  const leadersSvg = root.querySelector('.gdb-starmap-leaders');
  const labelsLayer = root.querySelector('.gdb-starmap-labels');
  const resetGalaxyBtn = root.querySelector('[data-action="reset-galaxy"]');
  const centerShipBtn = root.querySelector('[data-action="center-ship"]');
  const closeBtn = root.querySelector('.gdb-starmap-close');
  const elRegion = root.querySelector('.gdb-starmap-sys-region');
  const elName = root.querySelector('.gdb-starmap-sys-name');
  const elThreat = root.querySelector('.gdb-starmap-threat');
  const elThreatBriefing = root.querySelector('.gdb-starmap-threat-briefing');
  const elCharted = root.querySelector('.gdb-starmap-charted');
  const elLinksRow = root.querySelector('.gdb-starmap-links-row');
  const elMissionBox = root.querySelector('.gdb-starmap-mission-box');
  const elBodyList = root.querySelector('.gdb-starmap-body-list');
  const warpBtn = root.querySelector('.gdb-starmap-warp-btn');

  // ---- WebGL Scene, Camera & Renderer ----
  const TABLE_Y = -9.5;
  const TABLE_CENTER_X = 0;
  const TABLE_CENTER_Z = -3.5;
  const DEFAULT_TARGET = new THREE.Vector3(TABLE_CENTER_X, 0.2, TABLE_CENTER_Z);
  const DEFAULT_CAM_POS = new THREE.Vector3(0, 36, 54);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 450);
  camera.position.copy(DEFAULT_CAM_POS);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  // Fix Retina/HiDPI 200% CSS canvas offset bug explicitly!
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
  canvasWrap.appendChild(renderer.domElement);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.minDistance = 14;
  controls.maxDistance = 95;
  controls.minPolarAngle = 0.16;
  controls.maxPolarAngle = Math.PI * 0.78;
  controls.target.copy(DEFAULT_TARGET);

  // Smooth camera & target glide state (cancelled automatically on manual drag/zoom)
  let glideActive = false;
  let glideMovesCamera = false;
  const glideTarget = DEFAULT_TARGET.clone();
  const glideCamPos = DEFAULT_CAM_POS.clone();

  function startGlideTo(targetVec, camPosVec = null) {
    glideTarget.copy(targetVec);
    if (camPosVec) {
      glideCamPos.copy(camPosVec);
      glideMovesCamera = true;
    } else {
      glideMovesCamera = false;
    }
    glideActive = true;
  }

  controls.addEventListener('start', () => {
    glideActive = false;
  });

  // Scene Lights (warm gold + emerald holographic illumination)
  scene.add(new THREE.AmbientLight(0x98ffe0, 0.85));
  const keyLight = new THREE.PointLight(0x66ffaa, 2.4, 150);
  keyLight.position.set(0, 22, 16);
  scene.add(keyLight);
  const goldLight = new THREE.PointLight(0xffd778, 1.8, 140);
  goldLight.position.set(-22, 12, -16);
  scene.add(goldLight);
  const underLight = new THREE.PointLight(0x36f598, 2.0, 90);
  underLight.position.set(TABLE_CENTER_X, TABLE_Y + 3.5, TABLE_CENTER_Z);
  scene.add(underLight);

  // Resource tracking for clean disposal
  const disposableGeos = [];
  const disposableMats = [];
  const disposableTex = [];
  function trackGeo(g) { disposableGeos.push(g); return g; }
  function trackMat(m) { disposableMats.push(m); return m; }
  function trackTex(t) { disposableTex.push(t); return t; }

  // =========================================================================
  // TRUE IN-GAME FEL HAMMER SCOUTING TABLE
  // =========================================================================
  const tableGroup = new THREE.Group();
  tableGroup.position.set(TABLE_CENTER_X, TABLE_Y, TABLE_CENTER_Z);
  scene.add(tableGroup);

  // 1. Dark Carved Obsidian Base Pedestal
  const pedestalCylinderGeo = trackGeo(new THREE.CylinderGeometry(35.0, 36.8, 1.65, 96));
  const pedestalCylinderMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0x071012,
    emissive: 0x031810,
    emissiveIntensity: 0.75,
    roughness: 0.72,
    metalness: 0.48,
  }));
  const pedestalBase = new THREE.Mesh(pedestalCylinderGeo, pedestalCylinderMat);
  pedestalBase.position.y = -0.88;
  tableGroup.add(pedestalBase);

  // Burnished-gold bevelled rim collar framing the obsidian plinth
  const bevelRimGeo = trackGeo(new THREE.RingGeometry(33.85, 35.25, 96));
  bevelRimGeo.rotateX(-Math.PI / 2);
  const bevelRimMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x8d6c34,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
  }));
  const bevelRim = new THREE.Mesh(bevelRimGeo, bevelRimMat);
  bevelRim.position.y = -0.02;
  tableGroup.add(bevelRim);

  // Deep obsidian top backing surface so additive runes glow brightly with zero washout
  const obsidianCapGeo = trackGeo(new THREE.CircleGeometry(34.0, 96));
  obsidianCapGeo.rotateX(-Math.PI / 2);
  const obsidianCapMat = trackMat(new THREE.MeshBasicMaterial({
    color: 0x030a0c,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
  }));
  const obsidianCap = new THREE.Mesh(obsidianCapGeo, obsidianCapMat);
  obsidianCap.position.y = -0.03;
  tableGroup.add(obsidianCap);

  // 2. Bespoke Painted Fel Hammer Scouting Table Disc (CircleGeometry(34, 96))
  const texLoader = new THREE.TextureLoader();
  const tableTex = trackTex(texLoader.load(TABLE_TEXTURE_URL));
  setTextureSRGB(THREE, tableTex);
  tableTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4);

  const tableDiscGeo = trackGeo(new THREE.CircleGeometry(34, 96));
  tableDiscGeo.rotateX(-Math.PI / 2);
  const tableDiscMat = trackMat(new THREE.MeshBasicMaterial({
    map: tableTex,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const tableDisc = new THREE.Mesh(tableDiscGeo, tableDiscMat);
  tableDisc.position.y = 0.04;
  tableGroup.add(tableDisc);

  // 3. Counter-Rotating Emerald & Burnished-Gold Arcane Coordinate Rings
  const ringSpecs = [
    { r1: 34.45, r2: 34.85, color: 0x3ef098, opacity: 0.34, speed: 0.055, y: 0.12 },
    { r1: 27.6, r2: 27.95, color: 0xeec46a, opacity: 0.28, speed: -0.085, y: 0.14 },
    { r1: 21.4, r2: 21.66, color: 0x38eb9e, opacity: 0.22, speed: 0.11, y: 0.16 },
    { r1: 14.2, r2: 14.48, color: 0xffd778, opacity: 0.26, speed: -0.15, y: 0.18 },
    { r1: 6.2, r2: 6.52, color: 0x4effa6, opacity: 0.36, speed: 0.22, y: 0.20 },
  ];
  const spinningRings = [];
  for (const spec of ringSpecs) {
    const geo = trackGeo(new THREE.RingGeometry(spec.r1, spec.r2, 96));
    geo.rotateX(-Math.PI / 2);
    const mat = trackMat(new THREE.MeshBasicMaterial({
      color: spec.color,
      transparent: true,
      opacity: spec.opacity,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const ring = new THREE.Mesh(geo, mat);
    ring.position.y = spec.y;
    tableGroup.add(ring);
    spinningRings.push({ mesh: ring, speed: spec.speed });
  }

  // Crisp outer degree tick marks rotating gently with the astrolabe rim
  const tickPts = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const major = i % 4 === 0;
    const rIn = major ? 32.8 : 33.7;
    const rOut = major ? 35.1 : 34.6;
    tickPts.push(
      Math.cos(a) * rIn, 0.14, Math.sin(a) * rIn,
      Math.cos(a) * rOut, 0.14, Math.sin(a) * rOut,
    );
  }
  const tickGeo = trackGeo(new THREE.BufferGeometry());
  tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickPts, 3));
  const tickRing = new THREE.LineSegments(
    tickGeo,
    trackMat(new THREE.LineBasicMaterial({
      color: 0xf0c96d,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  );
  tableGroup.add(tickRing);
  spinningRings.push({ mesh: tickRing, speed: -0.03 });

  // 4. Soft Upward-Rising Holographic Projector Light Cone Beams
  const beamTex = trackTex(createProjectorBeamTexture(THREE, 'rgba(72, 255, 168, 0.72)'));
  const innerConeGeo = trackGeo(new THREE.CylinderGeometry(14.5, 3.6, 17.5, 64, 1, true));
  const innerConeMat = trackMat(new THREE.MeshBasicMaterial({
    map: beamTex,
    color: 0x4effa6,
    transparent: true,
    opacity: 0.19,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const innerCone = new THREE.Mesh(innerConeGeo, innerConeMat);
  innerCone.position.y = 8.75;
  tableGroup.add(innerCone);

  const outerConeGeo = trackGeo(new THREE.CylinderGeometry(31.5, 24.5, 14.0, 64, 1, true));
  const outerConeMat = trackMat(new THREE.MeshBasicMaterial({
    map: beamTex,
    color: 0x38e89e,
    transparent: true,
    opacity: 0.085,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  const outerCone = new THREE.Mesh(outerConeGeo, outerConeMat);
  outerCone.position.y = 7.0;
  tableGroup.add(outerCone);

  // Glowing central crystal projector flare on the table surface
  const centerFlareTex = trackTex(createGlowSpriteTexture(THREE, '#72ffb8', 'rgba(32, 180, 118, 0.18)'));
  const centerFlare = new THREE.Sprite(trackMat(new THREE.SpriteMaterial({
    map: centerFlareTex,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })));
  centerFlare.position.set(0, 0.55, 0);
  centerFlare.scale.set(11.5, 11.5, 1);
  tableGroup.add(centerFlare);

  // 5. Subtle Starfield Dust (Holographic Rising Motes + Deep Ambient Stars)
  const dustCount = 300;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSpeed = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    const r = 3 + Math.random() * 35;
    const a = Math.random() * Math.PI * 2;
    dustPos[i * 3] = TABLE_CENTER_X + Math.cos(a) * r;
    dustPos[i * 3 + 1] = TABLE_Y + 0.6 + Math.random() * 21;
    dustPos[i * 3 + 2] = TABLE_CENTER_Z + Math.sin(a) * r;
    dustSpeed[i] = 0.25 + Math.random() * 0.55;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    trackMat(new THREE.PointsMaterial({
      color: 0x82fbd0,
      size: 0.24,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  );
  scene.add(dustPoints);

  // Distant ambient starfield dome for deep atmospheric perspective
  const bgStarCount = 420;
  const bgStarPos = new Float32Array(bgStarCount * 3);
  for (let i = 0; i < bgStarCount; i++) {
    const rad = 115 + Math.random() * 95;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    bgStarPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
    bgStarPos[i * 3 + 1] = rad * Math.cos(phi);
    bgStarPos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
  }
  const bgStarGeo = trackGeo(new THREE.BufferGeometry());
  bgStarGeo.setAttribute('position', new THREE.BufferAttribute(bgStarPos, 3));
  const bgStars = new THREE.Points(
    bgStarGeo,
    trackMat(new THREE.PointsMaterial({
      color: 0xd8ecff,
      size: 0.55,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })),
  );
  scene.add(bgStars);

  // =========================================================================
  // ICONIC 3D MINI-PLANET / PHENOMENON NODES FOR ALL 12 STAR SYSTEMS
  // =========================================================================
  const systemById = new Map(systems.map(s => [s.id, s]));
  const nodeEntries = new Map();
  const pickTargets = [];

  const hitGeo = trackGeo(new THREE.SphereGeometry(2.65, 12, 10));
  const miniPlanetGeo = trackGeo(new THREE.SphereGeometry(0.22, 12, 10));
  const shardGeo = trackGeo(new THREE.DodecahedronGeometry(0.16, 0));
  const selectRingGeo = trackGeo(new THREE.RingGeometry(2.05, 2.34, 48));
  selectRingGeo.rotateX(-Math.PI / 2);
  const currentRingGeo = trackGeo(new THREE.RingGeometry(2.50, 2.78, 48));
  currentRingGeo.rotateX(-Math.PI / 2);
  const missionRingGeo = trackGeo(new THREE.RingGeometry(2.85, 3.14, 4));
  missionRingGeo.rotateX(-Math.PI / 2);
  const shroudRingGeo = trackGeo(new THREE.RingGeometry(1.78, 1.94, 32));
  shroudRingGeo.rotateX(-Math.PI / 2);
  const shipBeaconGeo = trackGeo(new THREE.OctahedronGeometry(0.32, 0));

  function buildSystemPhenomenon(sys) {
    const style = sys.starMapStyle || 'azeroth';
    const primaryColor = new THREE.Color(sys.starMapColor || sys.sun?.color || '#78f2c8');
    const visualGroup = new THREE.Group();
    const spinParts = [];
    const orbitShards = [];
    let builtMoons = 0;

    if (style === 'azeroth') {
      const tex = trackTex(createPlanetHoloTexture(THREE, 'azeroth', sys.starMapColor));
      const globe = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.22, 28, 20)),
        trackMat(new THREE.MeshBasicMaterial({ map: tex })),
      );
      visualGroup.add(globe);
      spinParts.push({ mesh: globe, axis: 'y', speed: 0.34 });

      // Luminous azure atmospheric shell
      const atmo = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.36, 20, 16)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0x48c4ff,
          transparent: true,
          opacity: 0.24,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      visualGroup.add(atmo);

      // Emerald & burnished-gold astrolabe rings
      const goldRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.72, 0.04, 10, 64)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0xffd978,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      goldRing.rotation.set(Math.PI * 0.44, 0.2, 0.15);
      visualGroup.add(goldRing);
      spinParts.push({ mesh: goldRing, axis: 'z', speed: 0.42 });

      const emRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.96, 0.032, 10, 64)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0x46f5a4,
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      emRing.rotation.set(Math.PI * 0.56, -0.25, -0.18);
      visualGroup.add(emRing);
      spinParts.push({ mesh: emRing, axis: 'z', speed: -0.32 });

      // Twin canonical moons: White Lady (silver) & Blue Child (sapphire)
      const whiteLady = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.24, 14, 10)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0xebf4ff })),
      );
      visualGroup.add(whiteLady);
      orbitShards.push({ mesh: whiteLady, radius: 2.15, speed: 0.78, phase: 0.4, tilt: 0.22, yOff: 0.12 });

      const blueChild = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.16, 12, 10)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0x56b6ff })),
      );
      visualGroup.add(blueChild);
      orbitShards.push({ mesh: blueChild, radius: 2.48, speed: 1.18, phase: 2.8, tilt: -0.26, yOff: -0.08 });
      builtMoons = 2;
    } else if (style === 'argus-cracked') {
      // Glowing emerald fel core
      const core = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.92, 20, 16)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0x56ff98 })),
      );
      visualGroup.add(core);

      // Cracked emerald-veined outer crust
      const tex = trackTex(createPlanetHoloTexture(THREE, 'argus-cracked', sys.starMapColor));
      const crust = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.18, 24, 18)),
        trackMat(new THREE.MeshBasicMaterial({ map: tex })),
      );
      visualGroup.add(crust);
      spinParts.push({ mesh: crust, axis: 'y', speed: 0.26 });

      // Bright fel aura ring
      const felRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(1.52, 1.88, 48)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0x36f586,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      felRing.rotation.set(Math.PI * 0.42, 0.18, 0.22);
      visualGroup.add(felRing);
      spinParts.push({ mesh: felRing, axis: 'z', speed: -0.52 });

      // Orbiting fractured rock shards
      for (let i = 0; i < 10; i++) {
        const sMesh = new THREE.Mesh(
          shardGeo,
          trackMat(new THREE.MeshBasicMaterial({
            color: i % 3 === 0 ? 0x5eff9a : 0x2c4a3e,
          })),
        );
        const sc = 0.65 + (i % 3) * 0.35;
        sMesh.scale.set(sc * 1.2, sc * 0.7, sc);
        visualGroup.add(sMesh);
        orbitShards.push({
          mesh: sMesh,
          radius: 1.55 + (i % 4) * 0.24,
          speed: 0.55 + (i % 5) * 0.16,
          phase: (i / 10) * Math.PI * 2,
          tilt: (i % 2 === 0 ? 1 : -1) * (0.18 + (i % 3) * 0.08),
          yOff: ((i % 3) - 1) * 0.18,
          tumble: true,
        });
      }
    } else if (style === 'nether-vortex') {
      // Swirling purple-magenta Twisting Nether vortex spiral disc
      const vortexTex = trackTex(createVortexTexture(THREE, '#e080ff', 'rgba(130, 44, 215, 0.55)'));
      const vortexDisc = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(2.15, 48)),
        trackMat(new THREE.MeshBasicMaterial({
          map: vortexTex,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      vortexDisc.rotation.x = -Math.PI * 0.44;
      vortexDisc.position.y = -0.18;
      visualGroup.add(vortexDisc);
      spinParts.push({ mesh: vortexDisc, axis: 'z', speed: 0.85 });

      // Floating Outland continental slab silhouette hovering over the vortex
      const slab = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.02, 0.42, 0.48, 7)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0x9b5ce6 })),
      );
      slab.position.y = 0.28;
      slab.rotation.z = 0.12;
      visualGroup.add(slab);
      spinParts.push({ mesh: slab, axis: 'y', speed: 0.35 });

      // Luminous crystalline rim atop the Outland slab
      const slabRim = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(0.65, 1.08, 7)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0xf09eff,
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      slabRim.rotation.x = -Math.PI / 2;
      slabRim.position.y = 0.53;
      visualGroup.add(slabRim);
      spinParts.push({ mesh: slabRim, axis: 'z', speed: -0.35 });

      // Drifting floating island fragments
      for (let i = 0; i < 6; i++) {
        const frag = new THREE.Mesh(
          shardGeo,
          trackMat(new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xd48cff : 0x5c3688 })),
        );
        frag.scale.set(0.95, 0.45, 0.8);
        visualGroup.add(frag);
        orbitShards.push({
          mesh: frag,
          radius: 1.5 + (i % 3) * 0.32,
          speed: 0.62 + i * 0.08,
          phase: (i / 6) * Math.PI * 2,
          tilt: 0.14,
          yOff: 0.2 + (i % 2) * 0.22,
          tumble: true,
        });
      }
    } else if (style === 'titan-rings') {
      // Gleaming golden Titan orb
      const orb = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.06, 24, 18)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0xffe48c })),
      );
      visualGroup.add(orb);

      const innerGlow = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.22, 18, 14)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0xffd262,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      visualGroup.add(innerGlow);

      // Twin tilted interlocking Titan armillary rings
      const armillaryA = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.62, 0.068, 12, 64)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0xffde7d,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      armillaryA.rotation.set(Math.PI * 0.32, 0.4, 0.2);
      visualGroup.add(armillaryA);
      spinParts.push({ mesh: armillaryA, axis: 'y', speed: 0.55 });

      const armillaryB = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.92, 0.052, 12, 64)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0xfff0b2,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      armillaryB.rotation.set(-Math.PI * 0.36, -0.35, Math.PI * 0.25);
      visualGroup.add(armillaryB);
      spinParts.push({ mesh: armillaryB, axis: 'x', speed: -0.45 });
    } else if (style === 'cleaved') {
      // Split glowing violet-crimson mini-hemispheres!
      const cleavedAssembly = new THREE.Group();
      cleavedAssembly.rotation.z = 0.42;
      visualGroup.add(cleavedAssembly);

      const topHemiGeo = trackGeo(new THREE.SphereGeometry(1.04, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5));
      const botHemiGeo = trackGeo(new THREE.SphereGeometry(1.04, 24, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5));
      const cutCapGeo = trackGeo(new THREE.CircleGeometry(1.03, 28));

      const crustMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x8b46cc }));
      const moltenCapMat = trackMat(new THREE.MeshBasicMaterial({
        color: 0xff6248,
        side: THREE.DoubleSide,
      }));

      const upperHalf = new THREE.Group();
      upperHalf.position.y = 0.28;
      upperHalf.add(new THREE.Mesh(topHemiGeo, crustMat));
      const upperCap = new THREE.Mesh(cutCapGeo, moltenCapMat);
      upperCap.rotation.x = Math.PI / 2;
      upperHalf.add(upperCap);
      cleavedAssembly.add(upperHalf);

      const lowerHalf = new THREE.Group();
      lowerHalf.position.y = -0.28;
      lowerHalf.add(new THREE.Mesh(botHemiGeo, crustMat));
      const lowerCap = new THREE.Mesh(cutCapGeo, moltenCapMat);
      lowerCap.rotation.x = -Math.PI / 2;
      lowerHalf.add(lowerCap);
      cleavedAssembly.add(lowerHalf);

      // Blazing crimson-violet blade-cleave rift disc between halves
      const cleftGlow = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(0.18, 1.48, 36)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0xff6e54,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      cleftGlow.rotation.x = -Math.PI / 2;
      cleavedAssembly.add(cleftGlow);

      spinParts.push({ mesh: cleavedAssembly, axis: 'y', speed: 0.36 });
    } else if (style === 'void-rift') {
      // Deep dark indigo-violet singularity orb
      const singularity = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.95, 24, 18)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0x120624 })),
      );
      visualGroup.add(singularity);

      // Luminous violet event-horizon rim
      const horizonShell = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.08, 20, 16)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0x9b58ff,
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      visualGroup.add(horizonShell);

      // Glowing magenta accretion halo
      const accretionTex = trackTex(createVortexTexture(THREE, '#ff68e8', 'rgba(136, 56, 255, 0.55)'));
      const accretionDisc = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(1.08, 2.28, 64)),
        trackMat(new THREE.MeshBasicMaterial({
          map: accretionTex,
          color: 0xe672ff,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      accretionDisc.rotation.set(Math.PI * 0.38, 0.25, 0.12);
      visualGroup.add(accretionDisc);
      spinParts.push({ mesh: accretionDisc, axis: 'z', speed: 1.05 });
    } else if (style === 'fel-world') {
      // Fractured Mardum fel-abyssal orb + glowing wireframe cage
      const core = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.84, 18, 14)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0x4eff6e })),
      );
      visualGroup.add(core);

      const cage = new THREE.Mesh(
        trackGeo(new THREE.IcosahedronGeometry(1.16, 1)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0x224628,
          transparent: true,
          opacity: 0.85,
        })),
      );
      visualGroup.add(cage);
      spinParts.push({ mesh: cage, axis: 'y', speed: 0.38 });

      const wire = new THREE.Mesh(
        trackGeo(new THREE.IcosahedronGeometry(1.22, 1)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0x5cff7a,
          wireframe: true,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      visualGroup.add(wire);
      spinParts.push({ mesh: wire, axis: 'y', speed: -0.44 });

      for (let i = 0; i < 6; i++) {
        const sMesh = new THREE.Mesh(shardGeo, trackMat(new THREE.MeshBasicMaterial({ color: 0x62ff7e })));
        sMesh.scale.setScalar(0.75);
        visualGroup.add(sMesh);
        orbitShards.push({
          mesh: sMesh,
          radius: 1.62 + (i % 2) * 0.25,
          speed: 0.8 + i * 0.1,
          phase: (i / 6) * Math.PI * 2,
          tilt: 0.28,
          yOff: 0,
          tumble: true,
        });
      }
    } else if (style === 'frontier-rings') {
      const tex = trackTex(createPlanetHoloTexture(THREE, 'frontier-rings', sys.starMapColor));
      const globe = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.06, 24, 18)),
        trackMat(new THREE.MeshBasicMaterial({ map: tex })),
      );
      visualGroup.add(globe);
      spinParts.push({ mesh: globe, axis: 'y', speed: 0.34 });

      const outerRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(1.38, 2.15, 64)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0xf5c86e,
          transparent: true,
          opacity: 0.62,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      outerRing.rotation.set(Math.PI * 0.42, 0.24, -0.18);
      visualGroup.add(outerRing);
      spinParts.push({ mesh: outerRing, axis: 'z', speed: 0.26 });
    } else if (style === 'emerald-sanctuary') {
      const tex = trackTex(createPlanetHoloTexture(THREE, 'emerald-sanctuary', sys.starMapColor));
      const globe = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.10, 24, 18)),
        trackMat(new THREE.MeshBasicMaterial({ map: tex })),
      );
      visualGroup.add(globe);
      spinParts.push({ mesh: globe, axis: 'y', speed: 0.3 });

      const lunarRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.62, 0.045, 10, 64)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0xa6ffec,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      lunarRing.rotation.set(Math.PI * 0.48, 0.22, 0.14);
      visualGroup.add(lunarRing);
      spinParts.push({ mesh: lunarRing, axis: 'z', speed: -0.38 });
    } else if (style === 'dead-worlds') {
      const tex = trackTex(createPlanetHoloTexture(THREE, 'dead-worlds', sys.starMapColor));
      const globe = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.02, 22, 16)),
        trackMat(new THREE.MeshBasicMaterial({ map: tex })),
      );
      visualGroup.add(globe);
      spinParts.push({ mesh: globe, axis: 'y', speed: 0.22 });

      const debrisRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(1.38, 1.78, 48)),
        trackMat(new THREE.MeshBasicMaterial({
          color: 0xd98c7c,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      debrisRing.rotation.set(Math.PI * 0.44, -0.2, 0.28);
      visualGroup.add(debrisRing);
    } else {
      // draenor, infernal, or any future style
      const tex = trackTex(createPlanetHoloTexture(THREE, style, sys.starMapColor));
      const globe = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(1.10, 24, 18)),
        trackMat(new THREE.MeshBasicMaterial({ map: tex })),
      );
      visualGroup.add(globe);
      spinParts.push({ mesh: globe, axis: 'y', speed: 0.32 });

      const auraRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.56, 0.038, 10, 64)),
        trackMat(new THREE.MeshBasicMaterial({
          color: primaryColor,
          transparent: true,
          opacity: 0.56,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })),
      );
      auraRing.rotation.set(Math.PI * 0.46, 0.18, -0.15);
      visualGroup.add(auraRing);
      spinParts.push({ mesh: auraRing, axis: 'z', speed: 0.34 });
    }

    return { visualGroup, spinParts, orbitShards, builtMoons, primaryColor };
  }

  for (const sys of systems) {
    const pos = new THREE.Vector3(sys.starMapPos[0], sys.starMapPos[1], sys.starMapPos[2]);
    const group = new THREE.Group();
    group.position.copy(pos);
    scene.add(group);

    const { visualGroup, spinParts, orbitShards, builtMoons, primaryColor } = buildSystemPhenomenon(sys);
    group.add(visualGroup);

    // Distinct colored holographic glow halo sprite
    const hexStr = `#${primaryColor.getHexString()}`;
    const haloTex = trackTex(createGlowSpriteTexture(THREE, hexStr, 'rgba(36, 180, 130, 0.20)'));
    const haloMat = trackMat(new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const haloSprite = new THREE.Sprite(haloMat);
    haloSprite.scale.set(6.4, 6.4, 1);
    visualGroup.add(haloSprite);

    // Invisible generous click/hover sphere
    const hitMesh = new THREE.Mesh(hitGeo, trackMat(new THREE.MeshBasicMaterial({ visible: false })));
    hitMesh.userData.systemId = sys.id;
    group.add(hitMesh);
    pickTargets.push(hitMesh);

    // Miniature orbiting planets representing companion bodies in this star system
    const miniPlanets = [];
    const companionBodies = (sys.bodies || []).slice(1 + builtMoons, 4);
    for (let i = 0; i < companionBodies.length; i++) {
      const b = companionBodies[i];
      const orbitR = 1.72 + (i + builtMoons) * 0.42;
      const pColor = new THREE.Color(b.atmosphereColor || sys.starMapColor || '#88d8ff');
      const pMesh = new THREE.Mesh(miniPlanetGeo, trackMat(new THREE.MeshBasicMaterial({ color: pColor })));
      const pScale = i === 0 ? 1.0 : 0.74;
      pMesh.scale.setScalar(pScale);
      visualGroup.add(pMesh);
      miniPlanets.push({
        mesh: pMesh,
        radius: orbitR,
        speed: 0.5 + (3 - i) * 0.22,
        phase: (i * 2.1) + sys.id.length * 0.65,
        tilt: (i % 2 === 0 ? 1 : -1) * 0.2,
      });
    }

    // Selection reticle ring
    const selMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0xffdf80,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const selectRing = new THREE.Mesh(selectRingGeo, selMat);
    group.add(selectRing);

    // Current-location golden beacon ring + floating ship diamond marker
    const curMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0xffd25a,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const currentRing = new THREE.Mesh(currentRingGeo, curMat);
    currentRing.visible = false;
    group.add(currentRing);

    const shipBeacon = new THREE.Mesh(
      shipBeaconGeo,
      trackMat(new THREE.MeshBasicMaterial({
        color: 0xffe896,
        transparent: true,
        opacity: 0.95,
      })),
    );
    shipBeacon.position.y = 2.35;
    shipBeacon.visible = false;
    group.add(shipBeacon);

    // Mission-objective diamond ring
    const misMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x52f2ff,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const missionRing = new THREE.Mesh(missionRingGeo, misMat);
    missionRing.visible = false;
    group.add(missionRing);

    // Fog-of-war shroud ring for uncharted frontier systems
    const shroudMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x8da6c2,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    }));
    const shroudRing = new THREE.Mesh(shroudRingGeo, shroudMat);
    shroudRing.visible = false;
    group.add(shroudRing);

    // Vertical Holographic Drop-Line + Glowing Anchor Foot on the Fel Hammer Table
    const dropY = TABLE_Y - pos.y;
    const dropGeo = trackGeo(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, dropY, 0),
    ]));
    const dropMat = trackMat(new THREE.LineBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const dropLine = new THREE.Line(dropGeo, dropMat);
    group.add(dropLine);

    const footDotGeo = trackGeo(new THREE.CircleGeometry(0.42, 20));
    footDotGeo.rotateX(-Math.PI / 2);
    const footDotMat = trackMat(new THREE.MeshBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const footDot = new THREE.Mesh(footDotGeo, footDotMat);
    footDot.position.y = dropY + 0.08;
    group.add(footDot);

    const footRingGeo = trackGeo(new THREE.RingGeometry(0.64, 0.84, 24));
    footRingGeo.rotateX(-Math.PI / 2);
    const footRingMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x52f2b4,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    const footRing = new THREE.Mesh(footRingGeo, footRingMat);
    footRing.position.y = dropY + 0.08;
    group.add(footRing);

    // SVG leader line & anchor dot
    const svgNs = 'http://www.w3.org/2000/svg';
    const leaderLine = document.createElementNS(svgNs, 'line');
    leaderLine.setAttribute('stroke-width', '1');
    leaderLine.setAttribute('stroke-linecap', 'round');
    leadersSvg.appendChild(leaderLine);

    const leaderDot = document.createElementNS(svgNs, 'circle');
    leaderDot.setAttribute('r', '2.4');
    leadersSvg.appendChild(leaderDot);

    // Projected HTML label pill
    const labelEl = document.createElement('div');
    labelEl.className = 'gdb-starmap-label';
    labelEl.innerHTML = `
      <div class="gdb-starmap-label-top">
        <span class="gdb-starmap-label-dot" style="background:${hexStr};color:${hexStr}"></span>
        <span class="gdb-starmap-label-name">${escHtml(sys.name)}</span>
      </div>
      <div class="gdb-starmap-label-badges"></div>
    `;
    labelEl.addEventListener('click', (e) => {
      e.stopPropagation();
      selectSystem(sys.id, { focus: true });
    });
    labelEl.addEventListener('pointerenter', () => {
      hoveredSystemId = sys.id;
    });
    labelEl.addEventListener('pointerleave', () => {
      if (hoveredSystemId === sys.id) hoveredSystemId = null;
    });
    labelsLayer.appendChild(labelEl);

    nodeEntries.set(sys.id, {
      sys,
      pos,
      group,
      visualGroup,
      spinParts,
      orbitShards,
      primaryColor,
      haloSprite,
      haloMat,
      miniPlanets,
      selectRing,
      selMat,
      currentRing,
      shipBeacon,
      missionRing,
      shroudRing,
      dropLine,
      dropMat,
      leaderLine,
      leaderDot,
      labelEl,
      badgesEl: labelEl.querySelector('.gdb-starmap-label-badges'),
    });
  }

  // ---- Glowing Hyperlane Jump Arcs + Animated Energy Pulse Beads ----
  const laneEntries = [];
  const builtPairs = new Set();
  const pulseGeo = trackGeo(new THREE.SphereGeometry(0.19, 10, 8));

  for (const sys of systems) {
    for (const targetId of sys.connections || []) {
      const targetSys = systemById.get(targetId);
      if (!targetSys) continue;
      const pairKey = [sys.id, targetId].sort().join('::');
      if (builtPairs.has(pairKey)) continue;
      builtPairs.add(pairKey);

      const pA = new THREE.Vector3(...sys.starMapPos);
      const pB = new THREE.Vector3(...targetSys.starMapPos);
      const mid = pA.clone().add(pB).multiplyScalar(0.5);
      const dist = pA.distanceTo(pB);
      mid.y += Math.min(4.4, dist * 0.14);

      const curve = new THREE.CatmullRomCurve3([pA, mid, pB]);
      const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 38, 0.072, 6, false));
      const tubeMat = trackMat(new THREE.MeshBasicMaterial({
        color: 0x3ef09e,
        transparent: true,
        opacity: 0.30,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      scene.add(tubeMesh);

      const pulseMat = trackMat(new THREE.MeshBasicMaterial({
        color: 0xb8ffdf,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      const pulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
      scene.add(pulseMesh);

      const pulseMeshB = new THREE.Mesh(pulseGeo, pulseMat);
      scene.add(pulseMeshB);

      laneEntries.push({
        a: sys.id,
        b: targetId,
        curve,
        tubeMat,
        pulseMesh,
        pulseMeshB,
        pulseMat,
        t: Math.random(),
        speed: 0.15 + Math.random() * 0.09,
      });
    }
  }

  // Faint constellation wireframe lines connecting nearby systems (ambient astrolabe lattice)
  const constellationPts = [];
  for (let i = 0; i < systems.length; i++) {
    for (let j = i + 1; j < systems.length; j++) {
      const sA = systems[i];
      const sB = systems[j];
      const pairKey = [sA.id, sB.id].sort().join('::');
      if (builtPairs.has(pairKey)) continue;
      const pA = new THREE.Vector3(...sA.starMapPos);
      const pB = new THREE.Vector3(...sB.starMapPos);
      if (pA.distanceTo(pB) <= 21.5) {
        constellationPts.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
      }
    }
  }
  if (constellationPts.length > 0) {
    const constGeo = trackGeo(new THREE.BufferGeometry());
    constGeo.setAttribute('position', new THREE.Float32BufferAttribute(constellationPts, 3));
    const constLines = new THREE.LineSegments(
      constGeo,
      trackMat(new THREE.LineBasicMaterial({
        color: 0x52e8b8,
        transparent: true,
        opacity: 0.09,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })),
    );
    scene.add(constLines);
  }

  // =========================================================================
  // TELEMETRY PANEL & VISUAL STATE SYNC
  // =========================================================================
  function refreshVisualStates() {
    const missionTargetSys = stateMission?.targetSystemId || stateMission?.systemId || null;

    for (const [id, entry] of nodeEntries) {
      const isCurrent = id === stateCurrentSystemId;
      const isSelected = id === selectedSystemId;
      const isCharted = stateCharted.has(id);
      const isMission = Boolean(missionTargetSys && missionTargetSys === id);

      entry.currentRing.visible = isCurrent;
      entry.shipBeacon.visible = isCurrent;
      entry.missionRing.visible = isMission;
      entry.shroudRing.visible = !isCharted;
      entry.haloMat.opacity = isSelected ? 1.0 : isCharted ? 0.88 : 0.44;
      entry.dropMat.opacity = isSelected ? 0.72 : isCharted ? 0.34 : 0.18;
      entry.visualGroup.scale.setScalar(isSelected ? 1.22 : isCharted ? 1.0 : 0.84);

      entry.labelEl.classList.toggle('is-selected', isSelected);
      entry.labelEl.classList.toggle('is-uncharted', !isCharted);

      const badges = [];
      if (isCurrent) {
        badges.push('<span class="gdb-starmap-badge current">Current</span>');
      } else if (isCharted) {
        badges.push('<span class="gdb-starmap-badge charted">Charted</span>');
      } else {
        badges.push('<span class="gdb-starmap-badge uncharted">Uncharted</span>');
      }
      if (isMission) badges.push('<span class="gdb-starmap-badge mission">Mission</span>');
      entry.badgesEl.innerHTML = badges.join('');
    }

    for (const lane of laneEntries) {
      const touchesSelected = lane.a === selectedSystemId || lane.b === selectedSystemId;
      lane.tubeMat.color.setHex(touchesSelected ? 0xffdf7e : 0x3ef09e);
      lane.tubeMat.opacity = touchesSelected ? 0.88 : 0.26;
      lane.pulseMat.color.setHex(touchesSelected ? 0xfff6c8 : 0x8ef5cb);
      lane.pulseMat.opacity = touchesSelected ? 0.98 : 0.36;
      const ps = touchesSelected ? 1.45 : 0.82;
      lane.pulseMesh.scale.setScalar(ps);
      lane.pulseMeshB.scale.setScalar(ps * 0.85);
    }

    renderTelemetryPanel();
  }

  function renderTelemetryPanel() {
    const sys = systemById.get(selectedSystemId) || systems[0];
    if (!sys) return;

    const isCurrent = sys.id === stateCurrentSystemId;
    const isCharted = stateCharted.has(sys.id);
    const { level: threat, name: threatName, briefing } = getSectorThreat(sys.threatLevel);
    const threatColor = THREAT_COLORS[threat];

    elRegion.textContent = isCharted ? sys.regionTag : `${sys.regionTag} · Uncharted Frontier`;
    elName.textContent = sys.name;

    let pipsHtml = '';
    for (let i = 1; i <= 5; i++) {
      pipsHtml += `<span class="gdb-starmap-threat-pip" style="${i <= threat ? `background:${threatColor}` : ''}"></span>`;
    }
    elThreat.innerHTML = `Threat: <strong style="color:${threatColor}">${threatName}</strong><span class="gdb-starmap-threat-bars">${pipsHtml}</span>`;

    elThreatBriefing.textContent = briefing;

    const scannedCount = sys.bodies.filter(b => stateDiscovered.has(b.id)).length;
    elCharted.textContent = `Charted: ${scannedCount} / ${sys.bodies.length}`;

    // Connected Jump-Lane Quick-Select Chips
    const connected = (sys.connections || [])
      .map(cid => systemById.get(cid))
      .filter(Boolean);
    elLinksRow.innerHTML = connected.length
      ? connected
          .map(
            c =>
              `<button type="button" class="gdb-starmap-link-chip" data-jump-link="${escHtml(c.id)}" title="Inspect connected system ${escHtml(c.name)}">⟶ ${escHtml(c.name)}</button>`,
          )
          .join('')
      : '';

    // Mission objective banner if active mission targets this system
    const missionSys = stateMission?.targetSystemId || stateMission?.systemId || null;
    if (stateMission && (!missionSys || missionSys === sys.id)) {
      elMissionBox.style.display = 'block';
      elMissionBox.innerHTML = `
        <div class="gdb-starmap-mission-tag">Active Mission · ${escHtml(stateMission.title)}</div>
        <div>${escHtml(stateMission.briefing)}</div>
      `;
    } else {
      elMissionBox.style.display = 'none';
    }

    // Celestial bodies list with direct orbital Fly To / Warp buttons
    const bodyRows = sys.bodies.map((b) => {
      const scanned = stateDiscovered.has(b.id);
      const typeLabel = BODY_TYPE_LABELS[b.type] || 'Celestial Body';
      const swatchColor = b.atmosphereColor || sys.starMapColor || '#78e6c8';
      const btnLabel = isCurrent ? 'Fly To' : 'Warp';
      const btnTitle = isCurrent
        ? `Engage orbital micro-warp straight to ${b.name}`
        : `Warp to ${sys.name} and lock orbital approach on ${b.name}`;
      return `
        <div class="gdb-starmap-body-row">
          <div class="gdb-starmap-body-info">
            <div class="gdb-starmap-body-name-line">
              <span class="gdb-starmap-body-swatch" style="background:${escHtml(swatchColor)};color:${escHtml(swatchColor)}"></span>
              <span class="gdb-starmap-body-name">${escHtml(b.name)}</span>
            </div>
            <div class="gdb-starmap-body-sub">${escHtml(typeLabel)} · ${escHtml(b.subtitle || '')}</div>
          </div>
          <div class="gdb-starmap-body-actions">
            <span class="gdb-starmap-scan-pill ${scanned ? 'scanned' : 'unscanned'}">
              ${scanned ? 'Lore Charted' : 'Unscanned'}
            </span>
            <button
              type="button"
              class="gdb-starmap-body-warp-btn"
              data-warp-body="${escHtml(b.id)}"
              data-warp-system="${escHtml(sys.id)}"
              title="${escHtml(btnTitle)}"
            >${btnLabel}</button>
          </div>
        </div>
      `;
    }).join('');
    elBodyList.innerHTML = `<div class="gdb-starmap-section-label">Celestial Bodies (${sys.bodies.length})</div>${bodyRows}`;

    if (isCurrent) {
      warpBtn.disabled = true;
      warpBtn.textContent = 'Current System Station';
      warpBtn.title = 'Your vessel is already stationed in this star system. Use Fly To on any world above.';
    } else {
      warpBtn.disabled = false;
      warpBtn.textContent = `Engage Warp Rings → ${sys.name}`;
      warpBtn.title = `Open Dimensional Warp Rings to ${sys.name}`;
    }
  }

  function focusOnSystem(systemId, { zoomToInspect = false } = {}) {
    const entry = nodeEntries.get(systemId);
    if (!entry) return;
    const targetPos = entry.pos.clone();

    // Maintain user's current orbit azimuth/elevation while smoothly gliding toward the system
    const viewDir = camera.position.clone().sub(controls.target);
    const currentDist = viewDir.length();
    if (currentDist < 0.001) {
      viewDir.set(0, 22, 28);
    }
    const desiredDist = zoomToInspect
      ? Math.min(34, Math.max(22, currentDist))
      : Math.min(46, Math.max(20, currentDist));
    viewDir.normalize().multiplyScalar(desiredDist);
    const desiredCamPos = targetPos.clone().add(viewDir);
    desiredCamPos.y = Math.max(TABLE_Y + 6, desiredCamPos.y);
    startGlideTo(targetPos, desiredCamPos);
  }

  function selectSystem(systemId, { focus = true } = {}) {
    if (!systemById.has(systemId)) return;
    selectedSystemId = systemId;
    audio?.playUiClick?.();
    refreshVisualStates();
    if (focus && openFlag) {
      focusOnSystem(systemId);
    }
  }

  // ---- Event Delegation for Panel Controls ----
  elLinksRow.addEventListener('click', (ev) => {
    const chip = ev.target.closest('[data-jump-link]');
    if (!chip) return;
    const linkId = chip.getAttribute('data-jump-link');
    if (linkId) selectSystem(linkId, { focus: true });
  });

  elBodyList.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-warp-body]');
    if (!btn) return;
    const bodyId = btn.getAttribute('data-warp-body');
    const sysId = btn.getAttribute('data-warp-system') || selectedSystemId;
    if (!bodyId || !sysId) return;
    audio?.playUiClick?.();
    close();
    if (typeof onSelectBodyWarp === 'function') {
      onSelectBodyWarp(sysId, bodyId);
    } else if (sysId !== stateCurrentSystemId) {
      onSelectWarp?.(sysId);
    } else {
      onClose?.();
    }
  });

  resetGalaxyBtn.addEventListener('click', () => {
    audio?.playUiClick?.();
    startGlideTo(DEFAULT_TARGET, DEFAULT_CAM_POS);
  });

  centerShipBtn.addEventListener('click', () => {
    if (!stateCurrentSystemId || !nodeEntries.has(stateCurrentSystemId)) return;
    selectedSystemId = stateCurrentSystemId;
    audio?.playUiClick?.();
    refreshVisualStates();
    focusOnSystem(stateCurrentSystemId, { zoomToInspect: true });
  });

  closeBtn.addEventListener('click', () => {
    audio?.playUiClick?.();
    close();
    onClose?.();
  });

  warpBtn.addEventListener('click', () => {
    if (!selectedSystemId || selectedSystemId === stateCurrentSystemId) return;
    const targetId = selectedSystemId;
    audio?.playUiClick?.();
    close();
    onSelectWarp?.(targetId);
  });

  // ---- Raycasting (Hover & Click without colliding with OrbitControls drag) ----
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const projVec = new THREE.Vector3();
  let downX = 0;
  let downY = 0;

  function updatePointer(ev) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  }

  function onPointerDown(ev) {
    if (ev.button !== 0) return;
    downX = ev.clientX;
    downY = ev.clientY;
  }

  function onPointerMove(ev) {
    if (!openFlag) return;
    updatePointer(ev);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickTargets, false);
    hoveredSystemId = hits.length > 0 ? hits[0].object.userData.systemId : null;
    renderer.domElement.style.cursor = hoveredSystemId ? 'pointer' : '';
  }

  function onPointerUp(ev) {
    if (!openFlag || ev.button !== 0) return;
    const moved = Math.hypot(ev.clientX - downX, ev.clientY - downY);
    if (moved > 6) return;
    updatePointer(ev);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickTargets, false);
    if (hits.length > 0) {
      selectSystem(hits[0].object.userData.systemId, { focus: true });
    }
  }

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  // =========================================================================
  // VIEWPORT SIZING (DEAD-CENTER OPEN MAP PROJECTION + RETINA FIX)
  // =========================================================================
  let lastViewportW = 0;
  let lastViewportH = 0;

  function resize() {
    const w = Math.max(1, root.clientWidth || window.innerWidth);
    const h = Math.max(1, root.clientHeight || window.innerHeight);
    lastViewportW = w;
    lastViewportH = h;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);

    // Shift frustum optical center cleanly into the open map viewport
    // Desktop: right-hand 360px dossier panel (+16px margin = 376px) -> shift left by 188px
    // Mobile: bottom 45vh panel -> shift up into upper open half
    const isDesktop = w > 820;
    const rightReserve = isDesktop ? 376 : 0;
    const bottomReserve = isDesktop ? 0 : Math.round(h * 0.45);
    const viewOffsetX = Math.round(rightReserve * 0.5);
    const viewOffsetY = Math.round(bottomReserve * 0.5);

    camera.aspect = w / h;
    camera.setViewOffset(w, h, viewOffsetX, viewOffsetY, w, h);
    camera.updateProjectionMatrix();
  }

  // =========================================================================
  // ANIMATION LOOP (RUNS ONLY WHILE STAR MAP IS OPEN)
  // =========================================================================
  let lastTs = 0;
  let elapsed = 0;

  function animate(ts) {
    if (!openFlag || disposed) return;
    rafId = requestAnimationFrame(animate);

    const w = Math.max(1, root.clientWidth || window.innerWidth);
    const h = Math.max(1, root.clientHeight || window.innerHeight);
    if (w !== lastViewportW || h !== lastViewportH) {
      resize();
    }

    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    elapsed += dt;

    // Smooth click-to-glide / toolbar camera focus
    if (glideActive) {
      const alpha = 1 - Math.exp(-5.4 * dt);
      controls.target.lerp(glideTarget, alpha);
      if (glideMovesCamera) {
        camera.position.lerp(glideCamPos, alpha);
      }
      const targetErr = controls.target.distanceTo(glideTarget);
      const camErr = glideMovesCamera ? camera.position.distanceTo(glideCamPos) : 0;
      if (targetErr < 0.06 && camErr < 0.12) {
        controls.target.copy(glideTarget);
        if (glideMovesCamera) camera.position.copy(glideCamPos);
        glideActive = false;
      }
    }

    controls.update();

    // Animate Fel Hammer Table rings & projector beams
    for (const r of spinningRings) {
      r.mesh.rotation.y += r.speed * dt;
    }
    innerCone.rotation.y += dt * 0.09;
    outerCone.rotation.y -= dt * 0.05;
    centerFlare.material.opacity = 0.68 + Math.sin(elapsed * 2.4) * 0.12;
    bgStars.rotation.y += dt * 0.008;

    // Gently rising holographic stardust motes
    const dAttr = dustGeo.getAttribute('position');
    const dArr = dAttr.array;
    for (let i = 0; i < dustCount; i++) {
      let y = dArr[i * 3 + 1] + dustSpeed[i] * dt;
      if (y > TABLE_Y + 22) y = TABLE_Y + 0.6;
      dArr[i * 3 + 1] = y;
    }
    dAttr.needsUpdate = true;

    const isDesktop = w > 820;
    const minLabelX = 92;
    const maxLabelX = isDesktop ? Math.max(220, w - 418) : Math.max(180, w - 92);
    const minLabelY = isDesktop ? 104 : 144;
    const maxLabelY = isDesktop ? h - 24 : Math.max(190, Math.round(h * 0.53));

    const visibleLabels = [];
    for (const [id, entry] of nodeEntries) {
      // Spin individual mini-world parts (globes, armillary rings, vortices)
      for (const sp of entry.spinParts) {
        sp.mesh.rotation[sp.axis] += sp.speed * dt;
      }

      // Orbit shattered shards & canonical moons
      for (const sh of entry.orbitShards) {
        const ang = elapsed * sh.speed + sh.phase;
        sh.mesh.position.set(
          Math.cos(ang) * sh.radius,
          sh.yOff + Math.sin(ang) * sh.radius * sh.tilt,
          Math.sin(ang) * sh.radius,
        );
        if (sh.tumble) {
          sh.mesh.rotation.x += dt * 0.9;
          sh.mesh.rotation.y += dt * 1.1;
        }
      }

      // Orbit companion mini-planets
      for (const mp of entry.miniPlanets) {
        const ang = elapsed * mp.speed + mp.phase;
        mp.mesh.position.set(
          Math.cos(ang) * mp.radius,
          Math.sin(ang) * mp.radius * mp.tilt,
          Math.sin(ang) * mp.radius,
        );
      }

      // Hover & selection reticle pulse
      const highlight = id === selectedSystemId || id === hoveredSystemId;
      const targetOp = id === selectedSystemId ? 0.94 : id === hoveredSystemId ? 0.56 : 0;
      entry.selMat.opacity += (targetOp - entry.selMat.opacity) * Math.min(1, dt * 10);
      if (highlight) {
        entry.selectRing.rotation.y += dt * 1.15;
        entry.selectRing.scale.setScalar(1 + Math.sin(elapsed * 4.0) * 0.06);
      }

      if (entry.currentRing.visible) {
        entry.currentRing.rotation.y -= dt * 0.72;
        entry.currentRing.scale.setScalar(1 + Math.sin(elapsed * 3.2) * 0.07);
        entry.shipBeacon.rotation.y += dt * 1.8;
        entry.shipBeacon.position.y = 2.35 + Math.sin(elapsed * 3.4) * 0.22;
      }
      if (entry.missionRing.visible) {
        entry.missionRing.rotation.y += dt * 1.3;
        entry.missionRing.scale.setScalar(1 + Math.cos(elapsed * 4.2) * 0.09);
      }

      // Project 3D star node to 2D viewport screen coordinates (matches setViewOffset 100%)
      projVec.copy(entry.pos).project(camera);
      if (projVec.z > -1 && projVec.z < 1) {
        const anchorX = (projVec.x * 0.5 + 0.5) * w;
        const anchorY = (-projVec.y * 0.5 + 0.5) * h;
        const inOpenArea =
          anchorX >= -40 &&
          anchorX <= (isDesktop ? w - 340 : w + 40) &&
          anchorY >= -40 &&
          anchorY <= (isDesktop ? h + 40 : h * 0.62);

        if (inOpenArea) {
          visibleLabels.push({
            id,
            entry,
            anchorX,
            anchorY,
            lx: Math.max(minLabelX, Math.min(maxLabelX, anchorX)),
            ly: Math.max(minLabelY, Math.min(maxLabelY, anchorY - 30)),
          });
        } else {
          entry.labelEl.style.display = 'none';
          entry.leaderLine.style.display = 'none';
          entry.leaderDot.style.display = 'none';
        }
      } else {
        entry.labelEl.style.display = 'none';
        entry.leaderLine.style.display = 'none';
        entry.leaderDot.style.display = 'none';
      }
    }

    // Iterative 2D label collision separation pass so NO two system callouts ever overlap
    visibleLabels.sort((a, b) => a.ly - b.ly);
    const minSepW = 204;
    const minSepH = 54;
    for (let iter = 0; iter < 10; iter++) {
      for (let i = 0; i < visibleLabels.length; i++) {
        for (let j = i + 1; j < visibleLabels.length; j++) {
          const a = visibleLabels[i];
          const b = visibleLabels[j];
          const dx = Math.abs(a.lx - b.lx);
          const dy = b.ly - a.ly;
          if (dx < minSepW && dy < minSepH) {
            const pushY = (minSepH - dy) * 0.56;
            a.ly = Math.max(minLabelY, a.ly - pushY);
            b.ly = Math.min(maxLabelY, b.ly + pushY);
            // Gentle horizontal nudge if nearly vertically stacked
            if (dx < 68) {
              const dir = a.anchorX <= b.anchorX ? -1 : 1;
              a.lx = Math.max(minLabelX, Math.min(maxLabelX, a.lx + dir * 8));
              b.lx = Math.max(minLabelX, Math.min(maxLabelX, b.lx - dir * 8));
            }
          }
        }
      }
    }

    for (const item of visibleLabels) {
      const clampedX = Math.max(minLabelX, Math.min(maxLabelX, item.lx));
      const clampedY = Math.max(minLabelY, Math.min(maxLabelY, item.ly));
      item.entry.labelEl.style.display = 'block';
      item.entry.labelEl.style.left = `${clampedX.toFixed(1)}px`;
      item.entry.labelEl.style.top = `${clampedY.toFixed(1)}px`;

      // Crisp thin holographic leader tick from bottom of label pill to exact 3D star node
      const isSelected = item.id === selectedSystemId;
      const isHovered = item.id === hoveredSystemId;
      const isCharted = stateCharted.has(item.id);
      const strokeColor = isSelected
        ? 'rgba(255, 218, 118, 0.92)'
        : isHovered
          ? 'rgba(245, 206, 118, 0.72)'
          : isCharted
            ? 'rgba(78, 240, 168, 0.44)'
            : 'rgba(140, 170, 198, 0.30)';

      item.entry.leaderLine.style.display = '';
      item.entry.leaderLine.setAttribute('x1', clampedX.toFixed(1));
      item.entry.leaderLine.setAttribute('y1', clampedY.toFixed(1));
      item.entry.leaderLine.setAttribute('x2', item.anchorX.toFixed(1));
      item.entry.leaderLine.setAttribute('y2', item.anchorY.toFixed(1));
      item.entry.leaderLine.setAttribute('stroke', strokeColor);
      item.entry.leaderLine.setAttribute('stroke-width', isSelected ? '1.5' : '1');

      item.entry.leaderDot.style.display = '';
      item.entry.leaderDot.setAttribute('cx', item.anchorX.toFixed(1));
      item.entry.leaderDot.setAttribute('cy', item.anchorY.toFixed(1));
      item.entry.leaderDot.setAttribute('fill', strokeColor);
    }

    // Animate hyperlane energy pulse beads
    for (const lane of laneEntries) {
      lane.t = (lane.t + lane.speed * dt) % 1;
      lane.curve.getPoint(lane.t, lane.pulseMesh.position);
      lane.curve.getPoint((lane.t + 0.5) % 1, lane.pulseMeshB.position);
    }

    renderer.render(scene, camera);
  }

  // =========================================================================
  // PUBLIC API
  // =========================================================================
  function updateState(patch = {}) {
    if (patch.currentSystemId) stateCurrentSystemId = patch.currentSystemId;
    if (patch.chartedSystems) {
      stateCharted = new Set([
        ...systems.filter(s => s.chartedByDefault).map(s => s.id),
        ...Array.from(patch.chartedSystems),
      ]);
    }
    if (patch.discoveredBodies) stateDiscovered = new Set(Array.from(patch.discoveredBodies));
    if ('activeMission' in patch) stateMission = patch.activeMission;
    if (!systemById.has(selectedSystemId)) {
      selectedSystemId = stateCurrentSystemId;
    }
    refreshVisualStates();
  }

  function open(statePatch = null) {
    if (disposed) return;
    if (statePatch) updateState(statePatch);
    if (!selectedSystemId) selectedSystemId = stateCurrentSystemId;
    openFlag = true;
    root.classList.add('is-open');
    resize();
    refreshVisualStates();
    lastTs = 0;
    if (!rafId) rafId = requestAnimationFrame(animate);
  }

  function close() {
    if (!openFlag) return;
    openFlag = false;
    glideActive = false;
    root.classList.remove('is-open');
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function onWindowResize() {
    if (openFlag) resize();
  }
  window.addEventListener('resize', onWindowResize);

  function dispose() {
    disposed = true;
    close();
    window.removeEventListener('resize', onWindowResize);
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    renderer.domElement.removeEventListener('pointermove', onPointerMove);
    renderer.domElement.removeEventListener('pointerup', onPointerUp);
    controls.dispose();
    for (const g of disposableGeos) g.dispose();
    for (const m of disposableMats) m.dispose();
    for (const t of disposableTex) t.dispose();
    renderer.dispose();
    root.remove();
  }

  refreshVisualStates();

  return {
    open,
    show: open,
    close,
    hide: close,
    isOpen: () => openFlag,
    updateState,
    selectSystem,
    resize,
    dispose,
  };
}
