import { drawNetherBodyDisc, netherSkyBodies } from './worlds-sky.js';

const exposedSamples = [[0, 0], [-.8, 0], [.8, 0], [0, -.8], [0, .8],
  [-.56, -.56], [.56, -.56], [-.56, .56], [.56, .56]];

export function createUnknownNetherBodies(owner) {
  const element = document.createElement('div');
  element.className = 'nether-body-layer';
  const dialog = document.createElement('dialog');
  dialog.className = 'nether-body-details';
  dialog.setAttribute('aria-label', 'Unknown world');
  dialog.innerHTML = `<form method="dialog"><button type="submit" aria-label="Close world details" autofocus>×</button></form>
    <canvas width="224" height="224" aria-hidden="true"></canvas>
    <h2>Unknown</h2>
    <p>This distant world is visible from Outland.</p>`;
  const disc = dialog.querySelector('canvas').getContext('2d');
  let canPick;
  const buttons = Array.from({ length: 3 }, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nether-body-hotspot';
    button.dataset.netherBody = index;
    button.hidden = true;
    button.setAttribute('aria-label', `Explore distant Outland world ${index + 1}`);
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', event => {
      if (event.detail && canPick && !canPick(event)) return;
      event.stopPropagation();
      drawNetherBodyDisc(disc, index);
      if (!dialog.open) dialog.showModal();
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
  dialog.addEventListener('click', event => {
    event.stopPropagation();
    if (event.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    }
  });
  for (const action of ['pointerdown', 'pointermove', 'keydown', 'wheel']) {
    dialog.addEventListener(action, event => event.stopPropagation());
  }
  owner.append(dialog);

  return {
    element,
    update(width, height, pose, visible) {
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
