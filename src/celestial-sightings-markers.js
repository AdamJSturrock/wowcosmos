const targetSize = 46;
const targetRadius = targetSize / 2;
const viewportGutter = 7;
const directions = [
  [0, -1], [-.62, -.86], [.62, -.86], [-1, -.43], [1, -.43],
  [-1, .34], [1, .34], [-.67, .85], [.67, .85], [0, 1],
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function bodyFootprint([x, y, diameter], width, height, unit) {
  return {
    x: x * width,
    y: y * height,
    radius: Math.max(14, diameter * unit / 2),
  };
}

function findMarkerSpot(host, width, height, obstacles, placed) {
  // Let ships leave the viewport with their worlds when the atlas pans or orbits.
  const reach = host.radius + targetSize;
  if (host.x < -reach || host.x > width + reach || host.y < -reach || host.y > height + reach) return null;
  const gutter = targetRadius + viewportGutter;
  const top = height < 320 ? gutter : Math.min(88, height * .2);
  const bottom = height - gutter;
  const distance = host.radius + targetRadius + 9;
  let best = null;
  let bestCost = Infinity;

  for (const ring of [1, 1.38, 1.76, 2.14]) {
    for (const [index, [dx, dy]] of directions.entries()) {
      const x = clamp(host.x + dx * distance * ring, gutter, width - gutter);
      const y = clamp(host.y + dy * distance * ring, top, bottom);
      // Respect the full square button even when the painted sprite is small.
      let cost = index * .46 + (ring - 1) * 10;
      for (const other of placed) {
        const overlapX = targetSize + 3 - Math.abs(x - other.x);
        const overlapY = targetSize + 3 - Math.abs(y - other.y);
        if (overlapX > 0 && overlapY > 0) cost += 2600 + overlapX * overlapY;
      }
      for (const obstacle of obstacles) {
        const overlap = obstacle.radius + targetRadius + 3 - Math.hypot(x - obstacle.x, y - obstacle.y);
        if (overlap > 0) cost += overlap ** 2;
      }
      if (cost >= bestCost) continue;
      best = { x, y };
      bestCost = cost;
    }
  }
  return best;
}

export function createSightingMarkers(scene, { onCollect }) {
  const layer = document.createElement('div');
  layer.className = 'celestial-sighting-layer';
  layer.hidden = true;
  scene.append(layer);
  const markers = new Map();
  const worldNames = new Map();

  function buttonFor(sighting, anchorId) {
    let button = markers.get(sighting.id);
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'celestial-sighting-marker';
      button.dataset.sighting = sighting.id;
      button.title = 'Discover an uncharted starship';
      button.style.setProperty('--sighting-accent', sighting.accent || '#bcaaf0');
      button.style.setProperty('--sighting-phase', `${-1.17 * markers.size}s`);
      const sprite = document.createElement('img');
      sprite.alt = '';
      sprite.draggable = false;
      sprite.decoding = 'async';
      sprite.src = sighting.art;
      button.append(sprite);
      button.addEventListener('click', () => {
        if (!onCollect(sighting.id, button) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const flare = document.createElement('span');
        flare.className = 'celestial-sighting-flare';
        flare.setAttribute('aria-hidden', 'true');
        for (const property of ['--sighting-x', '--sighting-y', '--sighting-accent']) {
          flare.style.setProperty(property, button.style.getPropertyValue(property));
        }
        layer.append(flare);
        flare.animate([
          { scale: '.22', opacity: .95, rotate: '-18deg' },
          { scale: '1.08', opacity: .8, offset: .3 },
          { scale: '1.85', opacity: 0, rotate: '17deg' },
        ], { duration: 780, easing: 'cubic-bezier(.14,.75,.35,1)' }).finished.then(() => flare.remove(), () => flare.remove());
      });
      layer.append(button);
      markers.set(sighting.id, button);
    }
    if (button.dataset.anchor !== anchorId) {
      if (!worldNames.has(anchorId)) {
        const name = scene.querySelector(`[data-world="${anchorId}"] .worlds-name`)?.textContent?.trim();
        if (name) worldNames.set(anchorId, name);
      }
      const name = worldNames.get(anchorId);
      button.dataset.anchor = anchorId;
      button.setAttribute('aria-label', name ? `Discover an uncharted starship near ${name}` : button.title);
    }
    return button;
  }

  return {
    update({ positions, available, width, height, unit, visible, sightings, placements, found }) {
      layer.hidden = !visible || width < targetSize || height < targetSize;
      if (layer.hidden) return;

      const bodies = new Map();
      for (const [id, position] of Object.entries(positions)) {
        if (id === 'sun' || available.has(id)) bodies.set(id, bodyFootprint(position, width, height, unit));
      }
      const obstacles = [...bodies.values()];
      const placed = [];
      const displayed = new Set();
      for (const sighting of sightings) {
        if (sighting.anchor) continue;
        const anchorId = placements[sighting.id];
        const host = bodies.get(anchorId);
        if (!host) continue;
        const spot = findMarkerSpot(host, width, height, obstacles, placed);
        if (!spot) continue;
        // Reserve collected slots so collecting one ship leaves its neighbours in place.
        placed.push(spot);
        if (found.includes(sighting.id)) continue;

        const button = buttonFor(sighting, anchorId);
        button.style.setProperty('--sighting-x', `${Math.round(spot.x)}px`);
        button.style.setProperty('--sighting-y', `${Math.round(spot.y)}px`);
        button.hidden = false;
        displayed.add(sighting.id);
      }

      for (const [id, button] of markers) button.hidden = !displayed.has(id);
    },
  };
}
