import { titanDistantEntries, titanEntries } from './celestial-catalog.js';
import { drawMoon } from './moon-surface.js';
import { loadOrbTexture } from './orb-textures.js';
import { drawOrbitingMoons, moonOrbits } from './orbital-moons.js';

// Positions group the Pantheon by story. They are illustrative sky coordinates.
export const pantheon = titanEntries.slice(0, -1).map(({ id }) => id);

export function titanLayout(compact) {
  const [x, y, width, height] = compact ? [.182, .670, .129, .172] : [.210, .607, .158, .188];
  const layout = Object.fromEntries(pantheon.map((id, index) => {
    const angle = (compact ? -.90 : -1.19) + index * (compact ? .57 : .559);
    return [id, [x - Math.cos(angle) * width, y + Math.sin(angle) * height, compact ? .050 : .052]];
  }));
  layout.aggramar = compact ? [.241, .776, .050] : [.240, .767, .052];
  layout.sargeras = compact ? [.790, .193, .057] : [.807, .156, .057];
  Object.assign(layout, compact ? {
    'fanlindeskor': [.059,.111,.062], nathreza: [.969,.281,.059],
    'pale-lady': [.233,.134,.033], 'draenor-small-moon': [.277,.174,.022],
  } : {
    'fanlindeskor': [.056,.091,.064], nathreza: [.944,.256,.073],
    'pale-lady': [.200,.088,.039], 'draenor-small-moon': [.252,.079,.023],
  });
  return layout;
}

export function addTitanAtlas(element, detail, inspector, onCompare, canCompare, onHistory) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let orbitFrame;
  const stop = () => {
    inspector.close();
    cancelAnimationFrame(orbitFrame);
  };
  const distantIds = new Set(titanDistantEntries.map(({ id }) => id));
  const bodies = [...titanEntries, ...titanDistantEntries].map(({ id, name, trait, category, context, description, note, sources, moons, model3d }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.titan = id;
    button.className = 'worlds-body titan-body';
    if (!moons && distantIds.has(id)) button.classList.add('draenor-moon');
    button.setAttribute('aria-label', name + ' · ' + trait);
    button.title = name + ' · ' + trait;
    const orb = document.createElement('canvas');
    orb.className = 'titan-orb';
    orb.width = orb.height = 144;
    orb.setAttribute('aria-hidden', 'true');
    const orbits = moonOrbits(id, moons || 0);
    const orbitCanvas = document.createElement('canvas');
    orbitCanvas.className = 'atlas-orbit-layer';
    orbitCanvas.width = orbitCanvas.height = 224;
    orbitCanvas.setAttribute('aria-hidden', 'true');
    if (orbits.length) button.append(orbitCanvas);
    let surface;
    let lastPaint = -Infinity;
    let lastYaw = NaN;
    let lastPitch = NaN;
    const paint = (time, yaw = 0, pitch = 0, light, force = false) => {
      if (button.hidden) return;
      const cameraChanged = Math.abs(yaw - lastYaw) > .012 || Math.abs(pitch - lastPitch) > .012;
      if (!force && !cameraChanged && time - lastPaint < 100) return;
      const orbPitch = Math.max(-1.15, Math.min(1.15, .08 - pitch * .45));
      if (surface) drawMoon(orb, surface, { yaw: yaw * .7 + time * .00009, pitch: orbPitch }, light);
      if (orbits.length) drawOrbitingMoons(orbitCanvas, orbits, time, 51, yaw);
      lastPaint = time;
      lastYaw = yaw;
      lastPitch = pitch;
    };
    const ready = loadOrbTexture(id).then(texture => {
      surface = texture;
      drawMoon(orb, surface, {});
      orb.classList.add('has-orb-texture');
    }).catch(() => {});
    if (orbits.length) drawOrbitingMoons(orbitCanvas, orbits, 0, 51);
    button.append(orb);
    if (id !== 'draenor-small-moon') {
      const label = document.createElement('span');
      label.className = 'titan-label';
      label.textContent = name;
      button.append(label);
    }
    const choose = (trigger = button, updateUrl = true) => {
      const onBack = onHistory?.('world', id, updateUrl);
      detail.show({
        id, name, trait, context, description, sources, stop, onBack, rotatable: true, orbits: orbits.length, refresh: inspector.refresh,
        illustratedSurface: true,
        note,
        category,
        model3d,
        comparison: id === 'pale-lady' ? {
          copy: 'The Pale Lady survived Draenor’s shattering. The blue body in Outland’s sky could be that moon.',
          label: 'Select Outland’s blue body',
          select: canCompare() ? onCompare : undefined,
        } : undefined,
        render(_canvas, orbitalCanvas) {
          inspector.open(id, trait === 'Draenor moon' ? [.24, .54, .81] : [-.4, .42, .77]);
          if (!orbits.length) return;
          const start = performance.now();
          const draw = time => {
            const size = Math.max(1, Math.round(orbitalCanvas.clientWidth * Math.min(2, devicePixelRatio)));
            if (orbitalCanvas.width !== size) orbitalCanvas.width = orbitalCanvas.height = size;
            drawOrbitingMoons(orbitalCanvas, orbits, motion.matches ? 0 : time - start, size * .254);
            if (!motion.matches) orbitFrame = requestAnimationFrame(draw);
          };
          draw(start);
        },
      }, trigger);
    };
    button.addEventListener('click', () => choose());
    element.append(button);
    return { id, name, trait, button, paint, choose, ready };
  });
  return { bodies, choose: (id, trigger, updateUrl = true) => bodies.find(body => body.id === id)?.choose(trigger, updateUrl) };
}
