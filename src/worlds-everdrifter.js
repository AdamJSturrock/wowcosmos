const artwork = new URL('./uluu-everdrifter.webp', import.meta.url);
const sprite = new URL('./uluu-cutout.webp', import.meta.url);
const crossingDuration = 62000;
const crossings = [
  { from: .36, to: .485, height: .659, rise: -.016 },
  { from: .48, to: .36, height: .669, rise: -.018 },
  { from: .36, to: .47, height: .647, rise: .012 },
  { from: .47, to: .37, height: .659, rise: .014 },
];

export const everdrifter = {
  id: 'uluu',
  name: 'Uluu, the Everdrifter',
  category: 'Hearthstone sighting',
  description: 'An ancient alien turtle carries a planetary ecosystem on his back and drifts through the Great Dark Beyond without a fixed orbit.',
  note: 'The image of a world carried through space by a turtle echoes Great A’Tuin in Terry Pratchett’s Discworld.',
  art: 'src/uluu-everdrifter.webp',
  frames: [{
    image: artwork.href, name: 'Uluu carrying a world on his back',
    credit: 'Illustration by Nicola Saviori · Blizzard Entertainment',
  }],
  sources: [
    ['Uluu’s lore · Hearthstone Wiki', 'https://hearthstone.wiki.gg/wiki/Uluu,_the_Everdrifter'],
    ['The Great Dark Beyond · Hearthstone', 'https://hearthstone.blizzard.com/en-us/expansions-adventures/the-great-dark-beyond'],
    ['Great A’Tuin · Discworld', 'https://terrypratchett.com/explore-discworld/great-atuin-and-the-discworld/'],
  ],
};

export function everdrifterPose(elapsed, compact) {
  const journey = (elapsed + .27 * crossingDuration) / crossingDuration;
  const index = Math.floor(journey);
  const progress = journey - index;
  const { from, to, height, rise } = crossings[index % crossings.length];
  const direction = Math.sign(to - from);
  const x = from + (to - from) * progress;
  const y = height + Math.sin(Math.PI * progress) * rise + Math.sin(progress * 2 * Math.PI) * .008;
  return {
    placement: [compact ? .44 + (x - .44) * .78 : x, compact ? y + .012 : y, compact ? .086 : .072],
    opacity: Math.min(1, progress * 18, (1 - progress) * 18),
    bank: Math.sin(elapsed / 3400) * 4,
    direction,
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

  function move(clock, width, height, unit, compact, enabled, project) {
    if (!enabled) {
      node.hidden = true;
      previousClock = undefined;
      return;
    }
    if (!portrait.src) portrait.src = sprite.href;
    // Keep the moving target still while a visitor points to it or tabs to it.
    if (previousClock !== undefined && !node.matches(':hover, :focus-visible')) elapsed += clock - previousClock;
    previousClock = clock;
    const { placement, opacity, bank, direction } = everdrifterPose(elapsed, compact);
    const [x, y, diameter] = project(placement);
    node.hidden = opacity < .08 || x < .045 || x > .955 || y < .055 || y > .945;
    node.style.setProperty('--uluu-x', `${x * width}px`);
    node.style.setProperty('--uluu-y', `${y * height}px`);
    node.style.setProperty('--uluu-size', `${Math.max(compact ? 27 : 34, Math.min(compact ? 38 : 52, unit * diameter))}px`);
    node.style.setProperty('--uluu-opacity', opacity);
    node.style.setProperty('--uluu-bank', `${bank}deg`);
    node.style.setProperty('--uluu-direction', direction);
  }

  return { node, move };
}
