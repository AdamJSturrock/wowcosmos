import { createPlanarCrust, drawCrustPreview, rotateCrustPoint } from './argus-surface.js';

const netherLight = [.16, .77, .38];
const fleet = [
  {
    id: 'mardum', action: 'region', name: 'Mardum', title: 'Mardum, the Shattered Abyss · Twisting Nether',
    anchor: [-.61, .69, -.38], diameter: .38, rate: .055, drift: .10,
  },
  {
    id: 'the-vindicaar', action: 'zone', name: 'The Vindicaar', title: 'The Vindicaar · Lightforged vessel',
    anchor: [.64, .625, .68], diameter: .31, rate: .21, drift: .15,
  },
];

// Faceted hull and recessed engine, in coordinates relative to the ship.
const hullNose = [.85, 0, 0];
const hullTop = [.05, 0, .27];
const hullKeel = [-.11, 0, -.22];
const engine = [-.54, 0, .07];
const shipFins = [1, -1].flatMap(side => {
  const root = [.22, side * .12, .10];
  const shoulder = [-.19, side * .21, .13];
  const fin = [-.64, side * .65, .07];
  const finJoint = [-.32, side * .36, -.06];
  const engineRim = [-.47, side * .23, -.02];
  const chine = [-.04, side * .26, -.04];
  return [
    ['#493655', hullKeel, chine, engineRim, engine],
    ['#6a495d', root, chine, finJoint, fin],
    ['#bb915f', root, fin, shoulder],
    ['#fde0a4', shoulder, fin, [-.40, side * .40, .10]],
    ['#ae8156', hullNose, root, chine, hullKeel],
    ['#dcbd86', hullTop, shoulder, root, hullNose],
    ['#87719a', shoulder, hullTop, engine],
    ['#376787', [-.33, side * .13, .18], [.22, side * .06, .27], [.45, 0, .19], [-.43, 0, .21]],
    ['#c6f5ff', [-.33, side * .044, .206], [.22, side * .027, .28], [.45, 0, .20], [-.43, 0, .217]],
  ];
});

function paintShip(canvas, time, view) {
  const context = canvas.getContext('2d');
  const pose = { yaw: view.yaw * .65 + .19 + Math.sin(time * .53) * .20, pitch: view.pitch + .59 };
  const transformed = point => rotateCrustPoint(point, pose);
  const screen = ([x, y, z]) => [112 + 68 * (.85 * x + .53 * y), 76 - 68 * (.85 * y - .53 * x) - z * 10];
  context.clearRect(0, 0, canvas.width, canvas.height);
  const [x, y] = screen(transformed(engine));
  const [backX, backY] = screen(transformed([-1.30, 0, .02]));
  const plume = context.createLinearGradient(x, y, backX, backY);
  plume.addColorStop(0, '#c8f5ff');
  plume.addColorStop(.27, '#7ce4ff9a');
  plume.addColorStop(1, '#51a3ff00');
  context.fillStyle = plume;
  context.beginPath();
  context.moveTo(x, y - 5);
  context.quadraticCurveTo(backX + 17, backY - 2, backX, backY);
  context.quadraticCurveTo(backX + 19, backY + 5, x, y + 5);
  context.fill();
  const faces = shipFins.map(([color, ...points]) => {
    const rotated = points.map(transformed);
    return { color, rotated, depth: rotated.reduce((sum, vertex) => sum + vertex[2], 0) / rotated.length };
  }).sort((a, b) => a.depth - b.depth);
  for (const { color, rotated } of faces) {
    context.beginPath();
    for (const vertex of rotated) context.lineTo(...screen(vertex));
    context.closePath();
    context.fillStyle = color;
    context.fill();
  }
}

export function createArgusFormation(element) {
  const bodies = fleet.map(body => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'argus-formation-body';
    button.dataset.action = body.action;
    button.dataset.id = body.id;
    button.setAttribute('aria-label', body.name);
    button.title = body.title;
    button.hidden = true;
    const canvas = document.createElement('canvas');
    canvas.width = 224;
    canvas.height = 156;
    canvas.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = body.name;
    button.append(canvas, label);
    element.append(button);
    return { ...body, button, canvas };
  });
  let time = 0;
  let last;
  let lastPaint = -Infinity;
  let mardum;
  let mardumImage;
  return {
    texture(image) {
      mardumImage = image;
      mardum ??= createPlanarCrust(bodies[0].canvas, 'mardum');
      lastPaint = -Infinity;
    },
    update(now, active, motion, center, radius, view, surface) {
      if (active && motion && last !== undefined) time += Math.min(60, now - last) / 1000;
      last = active && motion ? now : undefined;
      const repaint = !motion || now - lastPaint > 42;
      for (const body of bodies) {
        const isMardum = body.id === 'mardum';
        body.button.hidden = !active || isMardum && !mardumImage;
        if (body.button.hidden) continue;
        const orbit = Math.sin(time * body.rate);
        const [x, y, depth] = rotateCrustPoint(body.anchor,
          { yaw: view.yaw + body.drift * orbit, pitch: view.pitch });
        const sy = y + .025 * orbit;
        const behind = depth < .45;
        body.button.hidden = Boolean(behind && surface.pick(x, sy, view));
        body.button.classList.toggle('behind', behind);
        body.button.style.transform = `translate(${center[0] + x * radius}px,${center[1] - sy * radius}px) translate(-50%, -50%)`;
        body.button.style.width = `${radius * body.diameter * (1 + depth * .15)}px`;
        if (!repaint || body.button.hidden) continue;
        if (isMardum) {
          drawCrustPreview(mardum, mardumImage, 224, 156,
            { yaw: -.16 + view.yaw * .73 + .30 * orbit, pitch: -.43 + view.pitch * .65, scale: 1 },
            netherLight, 'mardum');
        } else paintShip(body.canvas, time, view);
      }
      if (active && repaint) lastPaint = now;
      return active && motion;
    },
  };
}
