import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCinematicMode } from '../src/cinematic-mode.js';

function createFakeDom() {
  const listeners = new Map();
  const attrs = new Set();
  const dataset = {};

  function addListener(target, type, fn) {
    const key = `${target}:${type}`;
    if (!listeners.has(key)) listeners.set(key, []);
    listeners.get(key).push(fn);
  }
  function dispatch(target, type, event = {}) {
    const key = `${target}:${type}`;
    for (const fn of listeners.get(key) || []) fn(event);
  }

  const fakeWindow = {
    matchMedia: () => ({ matches: false }),
    setTimeout,
    clearTimeout,
    performance: { now: () => performance.now() },
  };
  const fakeDocument = {
    defaultView: fakeWindow,
    hidden: false,
    activeElement: null,
    addEventListener: (type, fn) => addListener('document', type, fn),
  };
  const shell = {
    ownerDocument: fakeDocument,
    dataset,
    toggleAttribute(name, force) {
      const next = force === undefined ? !attrs.has(name) : Boolean(force);
      if (next) attrs.add(name);
      else attrs.delete(name);
      return next;
    },
    hasAttribute: name => attrs.has(name),
  };
  const buttons = {
    pause: { textContent: 'Pause', focus() {} },
    explore: { disabled: false, focus() {} },
    exit: { focus() {} },
  };
  const controls = {
    querySelector: selector => {
      if (selector.includes('pause')) return buttons.pause;
      if (selector.includes('explore')) return buttons.explore;
      if (selector.includes('exit')) return buttons.exit;
      return null;
    },
    addEventListener: (type, fn) => addListener('controls', type, fn),
  };

  return { shell, controls, dispatch };
}

test('cinematic mode hides library, videos, and language switcher buttons in CSS', () => {
  const cinematicCss = readFileSync(new URL('../src/cinematic-mode.css', import.meta.url), 'utf8');
  const placeLoreCss = readFileSync(new URL('../src/place-lore.css', import.meta.url), 'utf8');
  assert.match(cinematicCss, /\.workspace\[data-cinematic\][\s\S]*\.atlas-library/);
  assert.match(cinematicCss, /\.workspace\[data-cinematic\][\s\S]*\.atlas-videos/);
  assert.match(cinematicCss, /\.workspace\[data-cinematic\][\s\S]*\.lang-switcher--atlas/);
  assert.doesNotMatch(placeLoreCss, /\.workspace\[data-cinematic\]\s+\.atlas-library/);
  assert.doesNotMatch(placeLoreCss, /\.workspace\[data-cinematic\]\s+\.atlas-videos/);
  assert.doesNotMatch(placeLoreCss, /\.workspace\[data-cinematic\]\s+\.lang-switcher--atlas/);
});

test('cinematic mode fades controls after pointer idle and wakes on movement or stop', async () => {
  const { shell, controls, dispatch } = createFakeDom();
  const cinematic = createCinematicMode({
    shell,
    controls,
    idleDelay: 35,
    async playShot(_shot, { shown }) { shown(); },
  });

  cinematic.start([{ id: 'azeroth', duration: 60000 }]);
  assert.equal(shell.hasAttribute('data-cinematic-idle'), false);

  await new Promise(resolve => setTimeout(resolve, 60));
  assert.equal(shell.hasAttribute('data-cinematic-idle'), true);

  // Moving the pointer wakes the UI.
  dispatch('document', 'pointermove', { clientX: 120, clientY: 240 });
  assert.equal(shell.hasAttribute('data-cinematic-idle'), false);

  // Repeated pointermove at the exact same coordinates should not keep waking it.
  await new Promise(resolve => setTimeout(resolve, 20));
  dispatch('document', 'pointermove', { clientX: 120, clientY: 240 });
  await new Promise(resolve => setTimeout(resolve, 35));
  assert.equal(shell.hasAttribute('data-cinematic-idle'), true);

  // Keydown wakes the UI again.
  dispatch('document', 'keydown', { key: 'Shift', defaultPrevented: false, target: { closest: () => null } });
  assert.equal(shell.hasAttribute('data-cinematic-idle'), false);

  // Exiting cinematic mode clears the idle state and timer.
  await new Promise(resolve => setTimeout(resolve, 60));
  assert.equal(shell.hasAttribute('data-cinematic-idle'), true);
  cinematic.stop();
  assert.equal(shell.hasAttribute('data-cinematic-idle'), false);
});
