const targetSize = 46;
const minSpriteSize = 55;
const maxSpriteSize = 95;
const viewportGutter = 7;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function placeMarker([x, y], width, height, size, headerInset = true) {
  const reach = size / 2;
  if (!Number.isFinite(x) || !Number.isFinite(y) ||
    x < -reach || x > width + reach || y < -reach || y > height + reach) return null;

  const margin = reach + viewportGutter;
  // Keep the whole target below the atlas header on map views, including on touch screens.
  const top = headerInset
    ? Math.max(margin, Math.min(height * .48, margin + (width < 580 ? 68 : 53)))
    : margin;
  return [clamp(x, margin, width - margin), clamp(y, top, height - margin)];
}

function showFlare(layer, position) {
  const flare = document.createElement('span');
  flare.className = 'celestial-sighting-flare';
  flare.setAttribute('aria-hidden', 'true');
  for (const [property, value] of position) flare.style.setProperty(property, value);
  layer.append(flare);
  flare.animate([
    { scale: '.22', opacity: .95, rotate: '-18deg' },
    { scale: '1.08', opacity: .8, offset: .3 },
    { scale: '1.85', opacity: 0, rotate: '17deg' },
  ], { duration: 780, easing: 'cubic-bezier(.14,.75,.35,1)' }).finished.then(() => flare.remove(), () => flare.remove());
}

export function createSightingMarkers(globeElement, { onCollect, headerInset = true }) {
  const layer = document.createElement('div');
  layer.className = 'celestial-sighting-layer';
  layer.hidden = true;
  globeElement.append(layer);

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let button;
  let sprite;
  let currentSighting;

  function createMarker() {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'celestial-sighting-marker';
    button.title = 'Discover an uncharted starship';
    button.setAttribute('aria-label', button.title);
    sprite = document.createElement('img');
    sprite.alt = '';
    sprite.draggable = false;
    sprite.decoding = 'async';
    button.append(sprite);
    button.addEventListener('pointerdown', event => event.stopPropagation());
    button.addEventListener('click', event => {
      event.stopPropagation();
      if (!currentSighting) return;
      const position = ['--sighting-x', '--sighting-y', '--sighting-accent']
        .map(property => [property, button.style.getPropertyValue(property)]);
      if (!onCollect(currentSighting.id, button)) return;
      if (document.activeElement === button) globeElement.focus({ preventScroll: true });
      button.hidden = true;
      if (!reducedMotion.matches) showFlare(layer, position);
    });
    layer.append(button);
  }

  return {
    update({ sighting, anchor, position, width, height, size, visible }) {
      // Keep the layer visible when a ship is collected so its flare can finish.
      layer.hidden = !visible || width < targetSize * 2 || height < targetSize * 2;
      const spriteSize = clamp(size || 72, minSpriteSize, Math.min(maxSpriteSize, width * .3, height * .3));
      const spot = !layer.hidden && sighting && position && placeMarker(position, width, height, spriteSize, headerInset);
      if (!spot) {
        if (button) button.hidden = true;
        return;
      }

      if (!button) createMarker();
      if (currentSighting !== sighting) {
        currentSighting = sighting;
        button.dataset.sighting = sighting.id;
        button.style.setProperty('--sighting-accent', sighting.accent || '#bcaaf0');
        sprite.src = sighting.art;
      }
      const [x, y] = spot;
      button.dataset.anchor = anchor;
      button.style.setProperty('--sighting-x', `${Math.round(x)}px`);
      button.style.setProperty('--sighting-y', `${Math.round(y)}px`);
      button.style.setProperty('--sighting-size', `${Math.round(spriteSize)}px`);
      button.hidden = false;
    },
  };
}
