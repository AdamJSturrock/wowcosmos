import { drawNetherBodyDisc, netherSkyBodies } from './worlds-sky.js';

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
  const buttons = Array.from({ length: 3 }, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nether-body-hotspot';
    button.dataset.netherBody = index;
    button.hidden = true;
    button.setAttribute('aria-label', `Explore distant Outland world ${index + 1}`);
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', event => {
      event.stopPropagation();
      drawNetherBodyDisc(disc, index);
      if (!dialog.open) dialog.showModal();
    });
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
      const positions = netherSkyBodies(width, height, pose);
      for (const [index, button] of buttons.entries()) {
        const point = positions.find(point => point.index === index);
        button.hidden = !point || Boolean(visible && !visible(point));
        if (button.hidden) continue;
        button.style.left = `${100 * point.x / width}%`;
        button.style.top = `${100 * point.y / height}%`;
        button.style.width = `${200 * point.radiusX / width}%`;
        button.style.height = `${200 * point.radiusY / height}%`;
      }
    },
  };
}
