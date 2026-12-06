import { worldDepthIndex } from './worlds-camera.js';
import { worldSkyRecord } from './worlds-sky-catalog.js';

const comets = [
  { id: 'anshuul', label: 'An’shuul', gate: 'emerald-dream', tint: '#bc6ff7', core: '#ffe4ff', angle: -.27, speed: 6700,
    desktop: [.550, .864, .106], compact: [.468, .846, .112] },
  { id: 'anxoth', label: 'An’xoth', gate: 'karesh', tint: '#817cff', core: '#d5ecff', angle: -.52, speed: 8400,
    desktop: [.829, .901, .102], compact: [.817, .958, .121] },
  { id: 'anzuq', label: 'An’zuq', gate: 'karesh', tint: '#d751ad', core: '#ffd2f6', angle: -.94, speed: 7600,
    desktop: [.926, .902, .101], compact: [.915, .907, .121] },
  { id: 'draenor-comet', label: 'Draenor’s comet', gate: 'draenor', tint: '#66cbd3', core: '#fff6ca', angle: .32, speed: 7900,
    desktop: [.122, .047, .124], compact: [.155, .116, .129] },
];

export function cometLayout(narrow) {
  return Object.fromEntries(comets.map(comet => [comet.id, narrow ? comet.compact : comet.desktop]));
}

const staff = [[-.095,-.37], [.002,-.425], [.11,-.38], [.040,-.28], [.012,-.10], [-.024,.09], [-.058,.27], [-.077,.37]];

function drawStaff(ink, x, y, unit) {
  ink.strokeStyle = '#b7d6ef84';
  ink.lineWidth = Math.max(.6, unit / 240);
  ink.beginPath();
  for (const [u, v] of staff) ink.lineTo(x + u * unit, y + v * unit);
  ink.stroke();
  for (const [u, v] of staff) {
    ink.beginPath();
    ink.fillStyle = '#c8e8ff';
    ink.arc(x + u * unit, y + v * unit, Math.max(1, unit / 128), 0, Math.PI * 2);
    ink.fill();
  }
}

function drawComet(canvas, comet, time, focus = false) {
  const ink = canvas.getContext('2d');
  const { width, height } = canvas;
  ink.clearRect(0, 0, width, height);
  const phase = time === null ? .56 : (time / comet.speed + comets.indexOf(comet) * .173) % 1;
  const blend = time === null ? 1 : Math.min(1, phase * 11, (1 - phase) * 11);
  const alignment = comet.id === 'draenor-comet';
  const track = width * (focus ? .60 : .55);
  const u = width * (focus ? .55 : .63) + (phase - .55) * track * Math.cos(comet.angle);
  const v = height * .5 + (phase - .55) * track * Math.sin(comet.angle);
  const stroke = width * (focus ? .40 : .43);
  const size = Math.max(2, width * (focus ? .015 : .022));
  if (alignment) drawStaff(ink, width * (focus ? .55 : .63), height * .5, height * .80);
  ink.save();
  ink.translate(u, v);
  ink.rotate(comet.angle);
  ink.globalAlpha = blend;
  const tail = ink.createLinearGradient(-stroke, 0, 0, 0);
  tail.addColorStop(0, comet.tint + '00');
  tail.addColorStop(.42, comet.tint + '36');
  tail.addColorStop(.80, comet.tint + 'bc');
  tail.addColorStop(1, comet.core);
  for (const bend of [-.10, .025, .09]) {
    ink.strokeStyle = tail;
    ink.lineWidth = size * (bend === .025 ? 1.23 : .48);
    ink.shadowColor = comet.tint;
    ink.shadowBlur = size * 1.5;
    ink.beginPath();
    ink.moveTo(-stroke, stroke * bend);
    ink.quadraticCurveTo(-stroke * .44, stroke * bend * -.30, 0, 0);
    ink.stroke();
  }
  ink.shadowBlur = 0;
  for (let index = 1; index < 12; index++) {
    const x = -stroke * index / 13;
    const y = Math.sin(index * 2.8 + phase * 10) * size * 1.8 * index / 12;
    ink.globalAlpha = blend * (.7 - index / 22);
    ink.fillStyle = index % 3 === 0 ? comet.core : comet.tint;
    ink.beginPath();
    ink.arc(x, y, size * (index % 3 + 1) * .19, 0, Math.PI * 2);
    ink.fill();
  }
  ink.globalAlpha = blend;
  const head = ink.createRadialGradient(0, 0, 0, 0, 0, size * 3);
  head.addColorStop(0, '#fffdf0');
  head.addColorStop(.24, comet.core);
  head.addColorStop(.42, comet.tint + 'bb');
  head.addColorStop(1, comet.tint + '00');
  ink.fillStyle = head;
  ink.fillRect(-size * 3, -size * 3, size * 6, size * 6);
  ink.restore();
}

export function addWorldsComets(element, detail, motion, onHistory) {
  const markers = comets.map(comet => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'stellar-anchor stellar-comet';
    button.dataset.comet = comet.id;
    const record = worldSkyRecord(comet.id);
    button.setAttribute('aria-label', record.name);
    button.title = record.name;
    button.hidden = true;
    const art = document.createElement('canvas');
    art.width = 270;
    art.height = 136;
    art.className = 'stellar-comet-art';
    art.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'stellar-caption';
    label.textContent = comet.label;
    button.append(art, label);
    element.append(button);
    drawComet(art, comet, null);
    let frame;
    const choose = (trigger = button, updateUrl = true) => {
      const onBack = onHistory?.('world', comet.id, updateUrl);
      detail.show({
        ...record, id: comet.id, onBack,
        note: comet.id === 'draenor-comet'
          ? 'The Staff’s shape is illustrative. The comet crosses it from Draenor’s point of view.'
          : 'The atlas illustrates a track at the edge of the Void.',
        render(canvas) {
          const start = performance.now();
          let lastPaint = -Infinity;
          const paint = now => {
            if (now - lastPaint >= 32) {
              drawComet(canvas, comet, motion.matches ? null : now - start + comet.speed * .53, true);
              lastPaint = now;
            }
            if (!motion.matches) frame = requestAnimationFrame(paint);
          };
          paint(start);
        },
        stop: () => cancelAnimationFrame(frame),
      }, trigger);
    };
    button.addEventListener('click', () => choose());
    return { comet, button, art, choose };
  });
  return {
    select(id, trigger, updateUrl = true) {
      const marker = markers.find(({ comet }) => comet.id === id);
      if (!marker) return false;
      marker.choose(trigger || marker.button, updateUrl);
      return true;
    },
    position(positions, unit, available, retail, cinematic, clipDepth = Infinity) {
      for (const { comet, button, art } of markers) {
        const [x, y, size, depth] = positions[comet.id];
        const nearEdge = x < .02 || x > .985 || y < .04 || y > .969;
        button.hidden = !retail || !available.has(comet.gate) || (!cinematic && nearEdge) || depth > clipDepth;
        if (button.hidden) continue;
        button.style.zIndex = String(worldDepthIndex(depth));
        button.style.setProperty('--stellar-x', x * 100 + '%');
        button.style.setProperty('--stellar-y', y * 100 + '%');
        button.style.setProperty('--stellar-size', Math.round(size * unit) + 'px');
        if (motion.matches) drawComet(art, comet, null);
      }
    },
    paint(time) {
      for (const { comet, button, art } of markers) if (!button.hidden) drawComet(art, comet, time);
    },
  };
}
