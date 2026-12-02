import { tr } from './i18n.js';

const targetSize = 46;
const minSpriteSize = 55;
const maxSpriteSize = 95;
const minPersistentSpriteSize = 42;
const maxPersistentSpriteSize = 112;
const viewportGutter = 7;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function placeMarker([x, y], width, height, size, headerInset = true, clampToViewport = true) {
  const reach = size / 2;
  if (!Number.isFinite(x) || !Number.isFinite(y) ||
    x < -reach || x > width + reach || y < -reach || y > height + reach) return null;

  if (!clampToViewport) return [x, y];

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
  flare.animate?.([
    { scale: '.22', opacity: .95, rotate: '-18deg' },
    { scale: '1.08', opacity: .8, offset: .3 },
    { scale: '1.85', opacity: 0, rotate: '17deg' },
  ], { duration: 780, easing: 'cubic-bezier(.14,.75,.35,1)' }).finished.then(() => flare.remove(), () => flare.remove());
}

export function createSightingMarkers(globeElement, { onCollect, onInspect, headerInset = true }) {
  const layer = document.createElement('div');
  layer.className = 'celestial-sighting-layer';
  layer.hidden = true;
  globeElement.append(layer);

  const reducedMotion = typeof matchMedia === 'function'
    ? matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };
  const buttons = new Map();

  function getOrCreateMarker(id) {
    if (buttons.has(id)) return buttons.get(id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'celestial-sighting-marker';
    const sprite = document.createElement('img');
    sprite.alt = '';
    sprite.draggable = false;
    sprite.decoding = 'async';
    const caption = document.createElement('span');
    caption.className = 'celestial-sighting-label';
    caption.setAttribute('aria-hidden', 'true');
    caption.hidden = true;
    button.append(sprite, caption);

    const record = { button, sprite, caption, sighting: null, collected: false, persistent: false };
    button.addEventListener('pointerdown', event => event.stopPropagation());
    button.addEventListener('click', event => {
      event.stopPropagation();
      if (!record.sighting) return;
      if (record.collected && record.persistent) {
        onInspect?.(record.sighting, button);
        return;
      }
      const position = ['--sighting-x', '--sighting-y', '--sighting-accent']
        .map(property => [property, button.style.getPropertyValue(property)]);
      if (!onCollect(record.sighting.id, button)) {
        if (record.persistent) onInspect?.(record.sighting, button);
        return;
      }
      if (!reducedMotion.matches) showFlare(layer, position);
      if (record.persistent) {
        record.collected = true;
        applyState(record);
      } else {
        if (typeof document !== 'undefined' && document.activeElement === button) {
          globeElement.focus?.({ preventScroll: true });
        }
        button.hidden = true;
      }
    });
    layer.append(button);
    buttons.set(id, record);
    return record;
  }

  function applyState(record) {
    const { button, caption, sighting, collected, persistent } = record;
    const discoverTitle = tr('Discover an uncharted starship');
    const name = sighting ? tr(sighting.name) : '';
    const labelText = collected && persistent ? name : discoverTitle;
    const stateKey = `${sighting?.id || ''}|${collected ? 1 : 0}|${persistent ? 1 : 0}|${labelText}`;
    if (record.stateKey === stateKey) return;
    record.stateKey = stateKey;
    button.title = labelText;
    button.setAttribute('aria-label', labelText);
    button.toggleAttribute('data-persistent', Boolean(persistent));
    button.toggleAttribute('data-collected', Boolean(collected));
    button.toggleAttribute('data-uncollected', Boolean(persistent && !collected));
    if (persistent && collected) {
      caption.textContent = name;
      caption.hidden = false;
    } else {
      caption.textContent = '';
      caption.hidden = true;
    }
  }

  return {
    layer,
    update({ markers, sighting, anchor, position, width, height, size, visible }) {
      // Keep the layer visible when a ship is collected so its flare can finish.
      layer.hidden = !visible || width < targetSize * 2 || height < targetSize * 2;
      const list = Array.isArray(markers)
        ? markers
        : (sighting && position ? [{ sighting, anchor, position, size, collected: false, persistent: false, clampToViewport: true }] : []);

      const activeIds = new Set();
      if (!layer.hidden) {
        for (const item of list) {
          if (!item?.sighting || !item.position) continue;
          const persistent = Boolean(item.persistent);
          const minSize = persistent ? minPersistentSpriteSize : minSpriteSize;
          const maxSize = persistent ? maxPersistentSpriteSize : maxSpriteSize;
          const spriteSize = clamp(item.size || (persistent ? 64 : 72), minSize, Math.min(maxSize, width * .32, height * .32));
          const spot = placeMarker(item.position, width, height, spriteSize, headerInset, item.clampToViewport !== false);
          if (!spot) continue;

          const record = getOrCreateMarker(item.sighting.id);
          activeIds.add(item.sighting.id);
          const { button, sprite } = record;
          if (record.sighting !== item.sighting) {
            record.sighting = item.sighting;
            button.dataset.sighting = item.sighting.id;
            button.style.setProperty('--sighting-accent', item.sighting.accent || '#bcaaf0');
            sprite.src = item.sighting.art;
          }
          record.collected = Boolean(item.collected);
          record.persistent = persistent;
          applyState(record);

          const [x, y] = spot;
          button.dataset.anchor = item.anchor || '';
          button.style.setProperty('--sighting-x', `${Math.round(x)}px`);
          button.style.setProperty('--sighting-y', `${Math.round(y)}px`);
          button.style.setProperty('--sighting-size', `${Math.round(spriteSize)}px`);
          button.style.setProperty('--sighting-delay', `${item.delay || 0}s`);
          button.hidden = false;
        }
      }

      for (const [id, record] of buttons) {
        if (!activeIds.has(id)) record.button.hidden = true;
      }
    },
  };
}
