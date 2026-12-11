import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createSpherePreviewRenderer, createSurface } from '../src/sphere-surface.js';

function createMockWebGLCanvas(tracker) {
  const listeners = new Map();
  let lost = false;
  let drawCalls = 0;
  let texUploads = 0;
  let loseCalls = 0;
  const gl = {
    VERTEX_SHADER: 0x8B31,
    FRAGMENT_SHADER: 0x8B30,
    COMPILE_STATUS: 0x8B81,
    LINK_STATUS: 0x8B82,
    ARRAY_BUFFER: 0x8892,
    STATIC_DRAW: 0x88E4,
    FLOAT: 0x1406,
    TEXTURE0: 0x84C0,
    TEXTURE_2D: 0x0DE1,
    RGBA: 0x1908,
    UNSIGNED_BYTE: 0x1401,
    TEXTURE_MIN_FILTER: 0x2801,
    TEXTURE_MAG_FILTER: 0x2800,
    TEXTURE_WRAP_S: 0x2802,
    TEXTURE_WRAP_T: 0x2803,
    LINEAR: 0x2601,
    CLAMP_TO_EDGE: 0x812F,
    UNPACK_PREMULTIPLY_ALPHA_WEBGL: 0x9241,
    TRIANGLE_STRIP: 0x0005,
    createProgram: () => ({}),
    createShader: () => ({}),
    shaderSource: () => {},
    compileShader: () => {},
    getShaderParameter: () => !tracker.rejectShaders,
    getShaderInfoLog: () => 'shader unsupported',
    attachShader: () => {},
    linkProgram: () => {},
    getProgramParameter: () => true,
    useProgram: () => {},
    createBuffer: () => ({}),
    bindBuffer: () => {},
    bufferData: () => {},
    getAttribLocation: () => 0,
    vertexAttribPointer: () => {},
    enableVertexAttribArray: () => {},
    getUniformLocation: (_p, name) => name,
    uniform1i: () => {},
    uniform1f: () => {},
    uniform2f: () => {},
    uniform2fv: () => {},
    uniform3f: () => {},
    uniform3fv: () => {},
    uniform4f: () => {},
    uniform4fv: () => {},
    createTexture: () => ({ id: ++tracker.texturesCreated }),
    deleteTexture: () => {},
    activeTexture: () => {},
    bindTexture: () => {},
    texParameteri: () => {},
    pixelStorei: () => {},
    texImage2D: (...args) => {
      if (args.length === 6) texUploads++;
    },
    viewport: () => {},
    drawArrays: () => { drawCalls++; },
    isContextLost: () => lost,
    getExtension: name => name === 'WEBGL_lose_context'
      ? { loseContext: () => { lost = true; loseCalls++; } }
      : null,
  };
  const canvas = {
    width: 0,
    height: 0,
    cloneNode: () => createMockWebGLCanvas(tracker),
    replaceWith: replacement => { tracker.replacement = replacement; },
    getContext: type => {
      if (type === 'webgl') {
        if (tracker.noWebGL) return null;
        tracker.webglContexts++;
        return gl;
      }
      if (type === '2d') {
        return {
          clearRect: () => {},
          drawImage: image => { tracker.blits++; tracker.lastBlit = image; },
          createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
          putImageData: () => {},
          getImageData: (x, y, w, h) => {
            tracker.readbacks?.push([w, h]);
            return { data: new Uint8ClampedArray(w * h * 4) };
          },
        };
      }
      return null;
    },
    addEventListener: (type, fn) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener: (type, fn) => {
      listeners.get(type)?.delete(fn);
    },
    dispatchEvent: event => {
      for (const fn of listeners.get(event.type) || []) fn(event);
    },
    triggerLost: () => {
      lost = true;
      let prevented = false;
      canvas.dispatchEvent({ type: 'webglcontextlost', preventDefault: () => { prevented = true; } });
      return prevented;
    },
    triggerRestored: () => {
      lost = false;
      canvas.dispatchEvent({ type: 'webglcontextrestored' });
    },
    stats: () => ({ drawCalls, texUploads, loseCalls, lost }),
  };
  return canvas;
}

function withMockDom(tracker, fn) {
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const created = [];
  globalThis.window = { devicePixelRatio: 1 };
  globalThis.document = {
    createElement: tag => {
      if (tag === 'canvas') {
        const c = createMockWebGLCanvas(tracker);
        created.push(c);
        return c;
      }
      return {};
    },
  };
  try {
    return fn(created);
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
  }
}

test('sphere surface intercepts webglcontextlost, restores cleanly, and releases context on dispose', () => {
  const tracker = { webglContexts: 0, texturesCreated: 0, blits: 0 };
  withMockDom(tracker, () => {
    const canvas = createMockWebGLCanvas(tracker);
    let lostCount = 0;
    let restoredCount = 0;
    const surface = createSurface(canvas, {
      onContextLost: () => { lostCount++; },
      onContextRestored: () => { restoredCount++; },
    });

    const baseImg = { width: 256, height: 128 };
    surface.texture(baseImg, [], 'unexplored');
    surface.draw(400, 300, [200, 150], 120, { yaw: 0, pitch: 0, scale: 1 }, -1, 0);
    assert.equal(canvas.stats().drawCalls, 1);
    assert.equal(surface.isLost(), false);

    // Context loss must call preventDefault() so browser can restore, and skip drawing while lost.
    const prevented = canvas.triggerLost();
    assert.equal(prevented, true);
    assert.equal(lostCount, 1);
    assert.equal(surface.isLost(), true);
    assert.ok(surface.lostSince() > 0);
    surface.draw(400, 300, [200, 150], 120, { yaw: 0, pitch: 0, scale: 1 }, -1, 0);
    assert.equal(canvas.stats().drawCalls, 1);

    // Context restoration must rebuild shaders, replay cached texture, and resume drawing.
    const uploadsBeforeRestore = canvas.stats().texUploads;
    canvas.triggerRestored();
    assert.equal(restoredCount, 1);
    assert.equal(surface.isLost(), false);
    assert.ok(canvas.stats().texUploads > uploadsBeforeRestore);
    surface.draw(400, 300, [200, 150], 120, { yaw: 0, pitch: 0, scale: 1 }, -1, 0);
    assert.equal(canvas.stats().drawCalls, 2);

    surface.dispose();
    assert.equal(canvas.stats().loseCalls, 1);
  });
});

test('terrain shader failure leaves the painted globe usable until context restoration', () => {
  const tracker = { webglContexts: 0, texturesCreated: 0, blits: 0 };
  withMockDom(tracker, () => {
    const canvas = createMockWebGLCanvas(tracker);
    let failures = 0;
    const surface = createSurface(canvas, { onTerrainUnavailable: () => { failures++; } });
    assert.equal(surface.supportsTerrain, true);
    tracker.rejectShaders = true;
    const draw = () => surface.draw(64, 64, [32, 32], 30, { yaw: 0, pitch: 0, scale: 2 },
      -1, 0, undefined, null, false, 0, null, 0, null, null, null, { tilt: 0.5 });
    draw();
    draw();
    assert.equal(surface.supportsTerrain, false);
    assert.equal(failures, 1);
    assert.equal(canvas.stats().drawCalls, 2);
    canvas.triggerLost();
    tracker.rejectShaders = false;
    canvas.triggerRestored();
    assert.equal(surface.supportsTerrain, true);
  });
});

test('software previews reuse downscaled pixels across alternating Worlds cards', () => {
  const tracker = { noWebGL: true, readbacks: [], blits: 0 };
  withMockDom(tracker, () => {
    const renderer = createSpherePreviewRenderer();
    const card = createMockWebGLCanvas(tracker);
    const a = { width: 2048, height: 1280 };
    const b = { width: 16, height: 16 };
    const draw = image => renderer.drawTo(card, [image], [16, 16, [8, 8], 7, { yaw: 0, pitch: 0, scale: 1 }, -1]);
    draw(a);
    draw(b);
    assert.deepEqual(tracker.readbacks.slice(-2), [[1024, 640], [16, 16]]);
    const count = tracker.readbacks.length;
    draw(a);
    draw(b);
    assert.equal(tracker.readbacks.length, count);
    renderer.dispose();
  });
});

test('world previews copy the replacement 2D canvas when the globe shader fails', () => {
  const tracker = { webglContexts: 0, texturesCreated: 0, blits: 0, rejectShaders: true };
  withMockDom(tracker, () => {
    const renderer = createSpherePreviewRenderer();
    const card = createMockWebGLCanvas(tracker);
    renderer.drawTo(card, [{ width: 8, height: 8 }], [16, 16, [8, 8], 7, { yaw: 0, pitch: 0, scale: 1 }, -1]);
    assert.equal(card.width, 16);
    assert.ok(tracker.replacement);
    assert.equal(tracker.lastBlit, tracker.replacement);
    renderer.dispose();
  });
});

test('shared sphere preview renderer pools one WebGL context across multiple worlds and recovers if lost', () => {
  const tracker = { webglContexts: 0, texturesCreated: 0, blits: 0 };
  withMockDom(tracker, created => {
    const previewRenderer = createSpherePreviewRenderer();
    const cardA = createMockWebGLCanvas(tracker);
    const cardB = createMockWebGLCanvas(tracker);
    const cardC = createMockWebGLCanvas(tracker);
    const texA = { id: 'azeroth' };
    const texB = { id: 'draenor' };
    const texC = { id: 'dream' };
    const drawArgs = [248, 248, [124, 124], 99, { yaw: 0, pitch: 0, scale: 1 }, -1, 0];

    previewRenderer.drawTo(cardA, [texA, [], 'unexplored'], drawArgs);
    previewRenderer.drawTo(cardB, [texB, [], 'draenor'], drawArgs);
    previewRenderer.drawTo(cardC, [texC, [], 'emerald-dream'], drawArgs);

    // Only ONE WebGL context created for all 3 world preview cards!
    assert.equal(tracker.webglContexts, 1);
    assert.equal(tracker.blits, 3);

    // Repeated animation frames hit cached textures without re-uploading texImage2D.
    const offscreen = created.find(c => c.stats().drawCalls > 0);
    assert.ok(offscreen);
    const uploadsAfterFirstPass = offscreen.stats().texUploads;
    previewRenderer.drawTo(cardA, [texA, [], 'unexplored'], drawArgs);
    previewRenderer.drawTo(cardB, [texB, [], 'draenor'], drawArgs);
    previewRenderer.drawTo(cardC, [texC, [], 'emerald-dream'], drawArgs);
    assert.equal(offscreen.stats().texUploads, uploadsAfterFirstPass);

    // If the shared offscreen context is evicted, the next draw recreates it cleanly.
    offscreen.triggerLost();
    previewRenderer.drawTo(cardA, [texA, [], 'unexplored'], drawArgs);
    assert.equal(tracker.webglContexts, 2);
    assert.equal(tracker.blits, 7);
    previewRenderer.dispose();
  });
});

test('3D viewers release WebGL contexts on dispose and globe pools previews with context recovery', () => {
  const viewerSrc = readFileSync(new URL('../src/boss-viewer-3d.js', import.meta.url), 'utf8');
  assert.match(viewerSrc, /renderer\.forceContextLoss\?\.\(\)/);
  assert.match(viewerSrc, /addEventListener\('webglcontextlost'/);

  const argusSrc = readFileSync(new URL('../src/argus-surface.js', import.meta.url), 'utf8');
  assert.match(argusSrc, /export function createCrustPreviewRenderer/);
  assert.match(argusSrc, /addEventListener\?\.\('webglcontextlost'/);
  assert.match(argusSrc, /addEventListener\?\.\('webglcontextrestored'/);

  const globeSrc = readFileSync(new URL('../src/globe.js', import.meta.url), 'utf8');
  assert.match(globeSrc, /createSpherePreviewRenderer/);
  assert.match(globeSrc, /createCrustPreviewRenderer/);
  assert.match(globeSrc, /function ensureMainSurface/);
  assert.match(globeSrc, /function ensureArgusSurface/);
  assert.match(globeSrc, /function scheduleCrustDispose/);
});
