import { createPlanarCrust, drawCrustPreview, rotateCrustPoint } from './argus-surface.js';
import { argusCrustRadius } from './argus-crust.js';

const netherLight = [.16, .77, .38];
const fleet = [
  {
    id: 'mardum', action: 'region', name: 'Mardum', title: 'Mardum, the Shattered Abyss · Twisting Nether',
    anchor: [.86, .89, -.25], diameter: .36, rate: .055, drift: .085,
  },
  {
    id: 'the-vindicaar', action: 'zone', name: 'The Vindicaar', title: 'The Vindicaar · Lightforged vessel',
    anchor: [-.83, .55, .65], diameter: .29, rate: .21, drift: .085,
  },
];

// Outer hull in Blizzard’s Argus press image at the reference width of 800 px.
const shipOutline = 'M157 298 178 303 179 293 194 286 208 278 220 256 228 234 245 216 ' +
  '255 211 269 199 274 199 279 190 284 199 289 211 310 211 323 205 331 179 342 155 ' +
  '349 168 358 192 361 209 Q398 199 440 213 Q500 235 535 278 L538 288 524 315 ' +
  '528 320 537 323 537 331 527 336 533 341 518 342 503 357 494 373 475 390 451 407 ' +
  '438 405 412 414 398 420 379 425 372 424 365 419 349 416 333 420 328 418 306 405 ' +
  '285 400 276 391 261 416 250 402 249 390 241 394 237 385 230 357 228 344 231 326 ' +
  '195 323 167 316Z';

function paintShip(canvas, image, time, view) {
  const context = canvas.getContext('2d');
  const bank = -.10 + Math.sin(time * .75) * .06 - Math.sin(view.yaw) * .09;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.save();
  context.translate(canvas.width / 2, canvas.height / 2 - 4);
  context.rotate(bank);
  context.scale(.48, .48);
  context.translate(-347, -292);
  context.clip(new Path2D(shipOutline));
  context.filter = 'brightness(1.18) contrast(1.07)';
  context.drawImage(image, 0, 0, 800, 483.75);
  context.restore();
}

export function createArgusFormation(element, schedule) {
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
    label.className = 'argus-formation-label';
    label.setAttribute('aria-hidden', 'true');
    label.hidden = true;
    label.textContent = body.name;
    button.append(canvas);
    element.append(button, label);
    return { ...body, button, canvas, label };
  });
  let time = 0;
  let last;
  let lastPaint = -Infinity;
  let mardum;
  let mardumImage;
  let shipArtwork;
  return {
    texture(image) {
      mardumImage = image;
      mardum ??= createPlanarCrust(bodies[0].canvas, 'mardum');
      lastPaint = -Infinity;
    },
    update(now, active, motion, center, radius, view) {
      if (active && motion && last !== undefined) time += Math.min(60, now - last) / 1000;
      last = active && motion ? now : undefined;
      if (active && !shipArtwork) {
        shipArtwork = new Image();
        shipArtwork.onload = () => {
          lastPaint = -Infinity;
          schedule();
        };
        shipArtwork.src = new URL('./vindicaar-exterior.webp', import.meta.url);
      }
      const repaint = !motion || now - lastPaint > 42;
      for (const body of bodies) {
        const isMardum = body.id === 'mardum';
        body.button.hidden = !active || (isMardum ? !mardumImage : !shipArtwork.naturalWidth);
        body.label.hidden = body.button.hidden;
        if (body.button.hidden) continue;
        const orbit = Math.sin(time * body.rate);
        const [u, v, w] = body.anchor;
        const [x, y, depth] = rotateCrustPoint([u, v + .025 * orbit, w],
          { yaw: view.yaw + body.drift * orbit, pitch: view.pitch });
        const behind = depth < 0;
        const limbDistance = Math.hypot(x, y) - argusCrustRadius;
        const opacity = behind ? Math.max(0, Math.min(1, (limbDistance + .12) / .12)) : 1;
        const worldSize = body.diameter * (1 + depth * .15);
        const size = radius * worldSize;
        const screenX = center[0] + x * radius;
        const screenY = center[1] - y * radius;
        const labelDrop = size * .282;
        const labelClearance = Math.hypot(x, y - worldSize * .282) - argusCrustRadius;
        const labelOpacity = behind ? Math.max(0, Math.min(opacity, labelClearance / .06)) : opacity;
        body.button.classList.toggle('behind', behind);
        body.button.style.opacity = opacity;
        body.button.disabled = opacity < .4;
        body.button.style.transform = `translate(${screenX}px,${screenY}px) translate(-50%, -50%)`;
        body.button.style.width = `${size}px`;
        body.label.style.transform = `translate(${screenX}px,${screenY + labelDrop}px) translateX(-50%)`;
        body.label.style.opacity = labelOpacity;
        if (!repaint) continue;
        if (isMardum) {
          drawCrustPreview(mardum, mardumImage, 224, 156,
            { yaw: -.16 + view.yaw * .73 + .30 * orbit, pitch: -.43 + view.pitch * .65, scale: 1 },
            netherLight, 'mardum');
        } else paintShip(body.canvas, shipArtwork, time, view);
      }
      if (active && repaint) lastPaint = now;
      return active && motion;
    },
  };
}
