import { worldDepthIndex } from './worlds-camera.js';

const artwork = new URL('./uluu-everdrifter.webp', import.meta.url);
const sprite = new URL('./uluu-cutout.webp', import.meta.url);
const card = new URL('./uluu-hearthstone-card.webp', import.meta.url);
const cardSource = 'https://hearthstone.blizzard.com/en-us/news/24242740/34-6-patch-notes';
const driftDuration = 44000;

export const everdrifter = {
  id: 'uluu',
  name: 'Uluu, the Everdrifter',
  category: 'Hearthstone sighting',
  description: 'An ancient alien turtle carries a planetary ecosystem on his back and drifts through the Great Dark Beyond without a fixed orbit.',
  note: 'The image of a world carried through space by a turtle echoes Great A’Tuin in Terry Pratchett’s Discworld.',
  art: 'src/uluu-everdrifter.webp',
  portrait: sprite.href,
  frames: [
    {
      image: artwork.href, name: 'Uluu carrying a world on his back',
      credit: 'Illustration by Nicola Saviori · Blizzard Entertainment',
    },
    {
      image: card.href, name: 'Uluu, the Everdrifter Hearthstone card',
      credit: 'Hearthstone card · Blizzard Entertainment', url: cardSource,
    },
  ],
  sources: [
    ['Uluu’s lore · Hearthstone Wiki', 'https://hearthstone.wiki.gg/wiki/Uluu,_the_Everdrifter'],
    ['The Great Dark Beyond · Hearthstone', 'https://hearthstone.blizzard.com/en-us/expansions-adventures/the-great-dark-beyond'],
    ['Great A’Tuin · Discworld', 'https://terrypratchett.com/explore-discworld/great-atuin-and-the-discworld/'],
  ],
};

export function everdrifterPose(elapsed, compact) {
  const phase = (elapsed % driftDuration) / driftDuration * 2 * Math.PI;
  const speed = Math.cos(phase);
  // The compact map puts Bonich and the red sun higher along the west edge.
  const y = (compact ? .312 : .285) + Math.sin(phase) * (compact ? .029 : .036);
  return {
    placement: [compact ? .033 : .044, y, compact ? .086 : .072],
    bank: speed * 4,
    wakeAngle: speed >= 0 ? 90 : -90,
    wakeOpacity: Math.abs(speed),
  };
}

export function addEverdrifter(scene, onSelect) {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = 'worlds-everdrifter';
  node.hidden = true;
  node.setAttribute('aria-label', everdrifter.name);
  const portrait = new Image();
  portrait.className = 'everdrifter-portrait';
  portrait.alt = '';
  const label = document.createElement('span');
  label.className = 'everdrifter-label';
  label.textContent = 'Uluu';
  node.append(portrait, label);
  node.addEventListener('click', () => onSelect(node));
  scene.append(node);

  let elapsed = 0;
  let previousClock;

  function move(clock, width, height, unit, compact, enabled, project, clipDepth = Infinity) {
    if (!enabled) {
      node.hidden = true;
      previousClock = undefined;
      return;
    }
    if (!portrait.src) portrait.src = sprite.href;
    // Keep the moving target still while a visitor points to it or tabs to it.
    if (previousClock !== undefined && !node.matches(':hover, :focus-visible')) elapsed += clock - previousClock;
    previousClock = clock;
    const { placement, bank, wakeAngle, wakeOpacity } = everdrifterPose(elapsed, compact);
    const [x, y, diameter, depth] = project(placement);
    const left = x * width, top = y * height, size = unit * diameter;
    // Let the viewport clip the sprite and its wake before hiding the button.
    const reach = size * 1.5;
    node.hidden = depth > clipDepth || left < -reach || left > width + reach || top < -reach || top > height + reach;
    node.style.zIndex = String(worldDepthIndex(depth));
    node.style.setProperty('--uluu-x', `${left}px`);
    node.style.setProperty('--uluu-y', `${top}px`);
    node.style.setProperty('--uluu-size', `${size}px`);
    node.style.setProperty('--uluu-bank', `${bank}deg`);
    node.style.setProperty('--uluu-wake-angle', `${wakeAngle}deg`);
    node.style.setProperty('--uluu-wake-opacity', wakeOpacity);
  }

  return { node, portrait, move };
}
