import assert from 'node:assert/strict';
import test from 'node:test';
import { unlockGameAchievement } from '../src/achievement-toast.js';
import { createPegmanController } from '../src/streetview-pegman.js';
import { createStandalonePanoStage, createStreetViewViewer } from '../src/streetview-viewer.js';

function dom(t, { width = 1000, hostname = 'wowcosmos.com' } = {}) {
  class Element extends EventTarget {
    constructor(tagName = 'DIV') {
      super();
      this.tagName = tagName.toUpperCase();
    }
    children = [];
    selectors = new Map();
    dataset = {};
    attributes = new Map();
    style = {};
    classList = new Set();
    isConnected = true;
    open = false;
    hidden = false;
    querySelector(selector) { return this.selectors.get(selector) ?? null; }
    querySelectorAll() { return []; }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    hasAttribute(name) { return this.attributes.has(name); }
    appendChild(child) { this.children.push(child); child.parentElement = this; }
    replaceChildren() { this.children = []; }
    remove() {}
    showModal() { this.open = true; }
    close() {
      this.open = false;
      // Like the browser, deliver the native close event after open has had
      // a chance to run again in the same turn.
      queueMicrotask(() => this.dispatchEvent(new Event('close')));
    }
    click() { this.dispatchEvent(new Event('click')); }
    focus() { document.activeElement = this; }
    getClientRects() { return this.hidden ? [] : [this.getBoundingClientRect()]; }
    getBoundingClientRect() { return { left: 0, top: 0, width, height: 500 }; }
  }
  const makeElement = tag => {
    const el = new Element(tag);
    el.classList.remove = key => el.classList.delete(key);
    el.classList.toggle = (key, force = !el.classList.has(key)) => {
      if (force) el.classList.add(key);
      else el.classList.delete(key);
      return force;
    };
    return el;
  };
  const fakeWindow = Object.assign(new EventTarget(), { innerWidth: width, innerHeight: 500, location: { hostname, search: '' } });
  const fakeDocument = Object.assign(new EventTarget(), {
    body: makeElement('body'),
    head: makeElement('head'),
    createElement: makeElement,
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
  });
  const originals = {};
  for (const [key, value] of Object.entries({
    HTMLElement: Element,
    document: fakeDocument,
    window: fakeWindow,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
  })) {
    originals[key] = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  t.after(() => {
    for (const [key, original] of Object.entries(originals)) {
      if (original) Object.defineProperty(globalThis, key, original);
      else delete globalThis[key];
    }
  });
  return makeElement;
}

function emit(el, type, detail = {}) {
  const event = Object.assign(new Event(type, { cancelable: true }), detail);
  el.dispatchEvent(event);
  return event;
}

const pano = (id, extras = {}) => ({
  id, name: id, hasLivePano: true, worldUv: [0.3, 0.3], regionId: 'eastern-kingdoms',
  assets: { mid: `/${id}.webp` }, ...extras,
});

test('Pegman stays dismissible after a touch pick-up and ignores pinch, pan, and other pointers', t => {
  const element = dom(t, { width: 390 });
  const globe = element();
  const dock = element('button');
  const node = pano('first');
  const entered = [];
  const pegman = createPegmanController({
    globeElement: globe, buttonElement: dock, getNodes: () => [node],
    getProjector: () => () => [20, 40, 1], onEnterStreetView: n => entered.push(n.id),
  });
  try {
    const touch = { pointerId: 1, pointerType: 'touch', clientX: 20, clientY: 40, button: 0, isPrimary: true };
    pegman.startDragFromButton(touch);
    emit(window, 'pointercancel', { ...touch, pointerId: 2 });
    assert.equal(pegman.getMode(), 'dragging');
    emit(window, 'pointerup', touch);
    assert.equal(pegman.getMode(), 'coverage');
    emit(window, 'keydown', { key: 'Escape' });
    assert.equal(pegman.getMode(), 'idle');

    const mouse = { ...touch, pointerType: 'mouse' };
    pegman.toggleCoverageMode(true, { mode: 'coverage' });
    emit(globe, 'pointerdown', mouse);
    emit(globe, 'pointerup', { ...mouse, pointerId: 9 });
    assert.deepEqual(entered, []);
    emit(globe, 'pointerdown', { ...touch, pointerId: 2, isPrimary: false });
    emit(globe, 'pointerup', mouse);
    assert.deepEqual(entered, []);

    emit(globe, 'pointerdown', mouse);
    emit(globe, 'pointermove', { ...mouse, clientX: 90 });
    emit(globe, 'pointerup', mouse);
    assert.deepEqual(entered, []);

    emit(globe, 'pointerdown', mouse);
    emit(globe, 'pointerup', mouse);
    assert.deepEqual(entered, ['first']);
  } finally {
    pegman.dispose();
  }
});

test('an interrupted panorama walk settles, and a newer jump invalidates the next pending walk', async t => {
  const element = dom(t);
  const host = element();
  const loaded = [];
  const requestedImages = [];
  class Renderer {
    domElement = element('canvas');
    setPixelRatio() {}
    setSize() {}
    render() {}
  }
  const loadEngine = async () => ({
    WebGLRenderer: Renderer,
    Scene: class { add() {} },
    PerspectiveCamera: class {
      position = { set() {} };
      lookAt() {}
      updateProjectionMatrix() {}
      updateMatrixWorld() {}
    },
    SphereGeometry: class { scale() {} },
    MeshBasicMaterial: class {},
    Mesh: class {},
    TextureLoader: class {
      setCrossOrigin() {}
      load(url, success, progress, failure) {
        requestedImages.push(url);
        if (url === '/missing.webp') failure(new Error('Missing image'));
        else success({ dispose() {} });
      }
    },
  });
  const stage = createStandalonePanoStage(host, {
    loadEngine,
    onLoadStateChange: ({ status, node }) => {
      if (status === 'mid' || status === 'full') loaded.push(node.id);
    },
  });
  try {
    await stage.init();
    const walk = stage.walkToNode(pano('walk'), 40);
    await Promise.resolve();
    const curtain = host.children.find(el => el.className === 'sv-stage-crossfade');
    assert.equal(curtain.classList.has('is-active'), true);
    stage.nudgeLook(9);
    await walk;
    assert.deepEqual(loaded, ['walk']);

    const staleWalk = stage.walkToNode(pano('stale'), 80);
    await Promise.resolve();
    await stage.loadNode(pano('jump', { assets: { mid: '/missing.webp', full: '/jump-full.webp' } }));
    await staleWalk;
    assert.deepEqual(loaded, ['walk', 'jump']);
    assert.deepEqual(requestedImages, ['/walk.webp', '/missing.webp', '/jump-full.webp']);
    assert.equal(curtain.classList.has('is-active'), false);
  } finally {
    stage.dispose();
  }
});

function fakeDialog(t, options) {
  const element = dom(t, options);
  unlockGameAchievement(['streetview-first-walk', 'streetview-vista:old', 'streetview-vista:new', 'streetview-vista:pano'], { silent: true });
  const dialog = element('dialog');
  const host = element();
  const error = element('section');
  const message = element('p');
  const trigger = element('button');
  const search = element('input');
  const selectors = [
    ['.sv-stage-host', host],
    ['[data-sv-stage-error]', error],
    ['[data-sv-stage-error-text]', message],
    ['[data-sv-action="teleport"]', trigger],
    ['[data-sv-teleport-search]', search],
  ];
  for (const [selector, el] of selectors) dialog.selectors.set(selector, el);
  return { dialog, error, message, trigger, search };
}

function makeStage(loadNode, onDispose = () => {}, camera = []) {
  return {
    loadNode,
    getOrientation: () => ({ yawDeg: 0, pitchDeg: 0 }),
    setOrientation: (...args) => camera.push(args),
    dispose: onDispose,
    setGyroEnabled: async () => false,
    prewarmNeighbors() {},
    resize() {},
  };
}

test('closing and reopening does not let the native close event or old load modify the new view', async t => {
  const { dialog, error } = fakeDialog(t);
  let finishOld;
  const oldLoad = new Promise(resolve => { finishOld = resolve; });
  const callbacks = [];
  const camera = [];
  const viewer = createStreetViewViewer({
    dialog,
    createPanoStage: () => makeStage(
      node => node.id === 'old' ? oldLoad : Promise.resolve(),
      () => callbacks.push('dispose'),
      camera,
    ),
    onClose: node => callbacks.push(`close:${node.id}`),
  });
  try {
    const pending = viewer.open(pano('old'), { mode: 'pano', initialYawDeg: 90 });
    viewer.close();
    await viewer.open(pano('new'), { mode: 'pano', initialYawDeg: 25 });
    finishOld();
    await pending;
    assert.equal(viewer.isOpen(), true);
    assert.equal(viewer.getCurrentNode().id, 'new');
    assert.deepEqual(camera.map(args => args[0]), [25]);
    assert.deepEqual(callbacks, ['dispose', 'close:old']);
    assert.equal(error.hidden, true);
  } finally {
    viewer.dispose();
  }
});

test('viewer falls back to 360° when Live 3D cannot load, and Vistas restores focus on Escape', async t => {
  const { dialog, trigger, search, error } = fakeDialog(t, { hostname: 'localhost' });
  const { createStreetViewViewer: createLocalViewer } = await import('../src/streetview-viewer.js?test-local-viewer');
  let disposedLive = false;
  const loaded = [];
  const viewer = createLocalViewer({
    dialog,
    createPanoStage: () => makeStage(async node => loaded.push(node.id)),
    loadLive3D: async () => ({
      createLive3DWorldStage: () => ({
        setNavMode() {},
        loadLocation: async () => false,
        dispose() { disposedLive = true; },
      }),
    }),
  });
  try {
    await viewer.open(pano('pano'), { mode: 'live3d' });
    assert.equal(viewer.getViewMode(), 'pano');
    assert.deepEqual(loaded, ['pano']);
    assert.equal(disposedLive, true);
    assert.equal(error.hidden, true);
    trigger.focus();
    trigger.click();
    assert.equal(trigger.attributes.get('aria-expanded'), 'true');
    assert.equal(document.activeElement, search);
    assert.equal(emit(dialog, 'keydown', { key: 'Escape' }).defaultPrevented, true);
    assert.equal(document.activeElement, trigger);
    assert.equal(viewer.isOpen(), true);
  } finally {
    viewer.dispose();
  }
});
