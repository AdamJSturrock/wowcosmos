import { outlandSkyEntries } from './celestial-catalog.js';
import { createCelestialDetail } from './celestial-detail.js';
import { getLocale, tr } from './i18n.js';
import { drawNetherBodyDisc, netherSkyBodies } from './worlds-sky.js';

const exposedSamples = [[0, 0], [-.8, 0], [.8, 0], [0, -.8], [0, .8],
  [-.56, -.56], [.56, -.56], [-.56, .56], [.56, .56]];

export const outlandBlueBody = 1;
export const outlandBlueId = 'outland-body-' + outlandBlueBody;

export function createUnknownNetherBodies(owner, { detail, onCompare, canCompare, onHistory } = {}) {
  const element = document.createElement('div');
  element.className = 'nether-body-layer';
  const ownDetail = !detail;
  detail ??= createCelestialDetail(owner);
  let canPick;
  function select(index, updateUrl = true) {
    const entry = outlandSkyEntries[index];
    if (!entry) return;
    const blue = index === outlandBlueBody;
    const onBack = onHistory?.('world', entry.id, updateUrl);
    detail.show({
      id: entry.id,
      name: entry.name,
      description: entry.description,
      category: entry.category,
      illustratedSurface: true,
      onBack,
      sources: entry.sources,
      comparison: blue ? {
        copy: 'The Pale Lady is known from Outland’s lore. The blue skybox body’s identity is unconfirmed.',
        label: 'Select the Pale Lady',
        select: canCompare?.() ? onCompare : undefined,
      } : undefined,
      render(canvas) {
        canvas.width = canvas.height = 440;
        drawNetherBodyDisc(canvas.getContext('2d'), index);
      },
    }, buttons[index]);
  }
  const buttons = outlandSkyEntries.map(({ name }, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nether-body-hotspot';
    button.dataset.netherBody = index;
    button.hidden = true;
    button.setAttribute('aria-label', tr(`${name} in Outland’s sky`, getLocale()));
    button.addEventListener('click', event => {
      if (event.detail && canPick && !canPick(event)) return;
      event.stopPropagation();
      select(index);
    });
    const preview = document.createElement('canvas');
    preview.width = preview.height = 140;
    preview.setAttribute('aria-hidden', 'true');
    preview.hidden = true;
    drawNetherBodyDisc(preview.getContext('2d'), index);
    button.append(preview);
    element.append(button);
    return button;
  });
  return {
    element,
    select,
    buttons,
    names: outlandSkyEntries.map(({ name }) => name),
    update(width, height, pose, visible) {
      if (ownDetail && (!width || !height)) detail.close();
      const positions = pose.localBodies || netherSkyBodies(width, height, pose);
      canPick = visible && (event => {
        const bounds = element.getBoundingClientRect();
        return visible({ x: (event.clientX - bounds.left) * width / bounds.width,
          y: (event.clientY - bounds.top) * height / bounds.height });
      });
      for (const [index, button] of buttons.entries()) {
        const point = positions.find(point => point.index === index);
        button.hidden = !point || Boolean(visible && !exposedSamples.some(([dx, dy]) => {
          const x = point.x + dx * point.radiusX;
          const y = point.y + dy * point.radiusY;
          return x >= 0 && x < width && y >= 0 && y < height && visible({ x, y });
        }));
        if (button.hidden) continue;
        button.firstElementChild.hidden = !pose.localBodies;
        button.style.left = `${100 * point.x / width}%`;
        button.style.top = `${100 * point.y / height}%`;
        button.style.width = `${200 * point.radiusX / width}%`;
        button.style.height = `${200 * point.radiusY / height}%`;
      }
    },
  };
}
