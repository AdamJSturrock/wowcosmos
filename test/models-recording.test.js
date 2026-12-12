import assert from 'node:assert/strict';
import test from 'node:test';
import { recordModelVideo } from '../src/models-recording.js';

function recorderHarness(t, MockRecorder) {
  const previous = new Map();
  for (const [key, value] of Object.entries({
    MediaRecorder: MockRecorder,
    requestAnimationFrame: cb => setTimeout(() => cb(performance.now() + 10), 0),
    cancelAnimationFrame: clearTimeout,
  })) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true });
  }
  t.after(() => {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  let tracksStopped = 0;
  return {
    canvas: { captureStream: () => ({ getTracks: () => [{ stop() { tracksStopped++; } }] }) },
    tracksStopped: () => tracksStopped,
  };
}

test('turntable recording uses the encoder container and releases the stream', async t => {
  class Mp4Recorder {
    static isTypeSupported(type) { return type === 'video/mp4'; }
    constructor(stream, options) { this.mimeType = options.mimeType; }
    state = 'inactive';
    start() { this.state = 'recording'; }
    stop() {
      this.state = 'inactive';
      this.ondataavailable({ data: new Blob(['frame data'], { type: 'video/mp4' }) });
      this.onstop();
    }
  }
  const { canvas, tracksStopped } = recorderHarness(t, Mp4Recorder);
  const progress = [];
  const result = await recordModelVideo(canvas, { draw: value => progress.push(value), duration: 1 });
  assert.equal(result.extension, 'mp4');
  assert.equal(result.blob.type, 'video/mp4');
  assert.deepEqual(progress, [0, 1]);
  assert.equal(tracksStopped(), 1);
});

test('encoder startup and frame errors release the video track', async t => {
  let denyStart = true;
  class Recorder {
    state = 'inactive';
    start() {
      if (denyStart) throw new Error('Encoder unavailable');
      this.state = 'recording';
    }
    stop() { this.state = 'inactive'; }
  }
  const { canvas, tracksStopped } = recorderHarness(t, Recorder);
  await assert.rejects(recordModelVideo(canvas, { draw() {} }), /Encoder unavailable/);
  assert.equal(tracksStopped(), 1);
  denyStart = false;
  await assert.rejects(recordModelVideo(canvas, {
    duration: 1,
    draw(progress) {
      if (progress) throw new Error('Canvas unavailable');
    },
  }), /Canvas unavailable/);
  assert.equal(tracksStopped(), 2);
});

test('cancelling a turntable recording settles immediately and stops its recorder', async t => {
  let stopped = false;
  class Recorder {
    state = 'inactive';
    start() { this.state = 'recording'; }
    stop() { stopped = true; this.state = 'inactive'; }
  }
  const { canvas, tracksStopped } = recorderHarness(t, Recorder);
  const controller = new AbortController();
  const progress = [];
  const work = recordModelVideo(canvas, { draw: value => progress.push(value), signal: controller.signal });
  controller.abort();
  await assert.rejects(work, { name: 'AbortError' });
  assert.equal(stopped, true);
  assert.equal(tracksStopped(), 1);
  assert.deepEqual(progress, [0]);
});
