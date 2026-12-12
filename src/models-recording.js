const MIME_TYPES = [
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
  'video/mp4',
];

export function canRecordModelVideo(canvas) {
  return typeof MediaRecorder === 'function' && typeof canvas?.captureStream === 'function';
}

/** Record the composited stage and release its video track on every outcome. */
export async function recordModelVideo(canvas, { draw, signal, duration = 4000 }) {
  signal?.throwIfAborted();
  draw(0);
  const stream = canvas.captureStream(30);
  let recorder;
  try {
    const supportedType = MIME_TYPES.find(type => MediaRecorder.isTypeSupported?.(type));
    try {
      recorder = supportedType ? new MediaRecorder(stream, { mimeType: supportedType, videoBitsPerSecond: 4_500_000 })
        : new MediaRecorder(stream);
    } catch (error) {
      if (!supportedType) throw error;
      recorder = new MediaRecorder(stream);
    }

    const chunks = await new Promise((resolve, reject) => {
      const recorded = [];
      let frame = 0;
      let stopTimer;
      let finished = false;
      let complete = false;

      function finish(error) {
        if (finished) return;
        finished = true;
        cancelAnimationFrame(frame);
        clearTimeout(stopTimer);
        signal?.removeEventListener('abort', cancel);
        recorder.ondataavailable = null;
        recorder.onerror = null;
        recorder.onstop = null;
        if (error) reject(error);
        else resolve(recorded);
      }
      function cancel() {
        finish(signal.reason || new DOMException('Recording cancelled', 'AbortError'));
      }

      recorder.ondataavailable = ({ data }) => {
        if (data?.size) recorded.push(data);
      };
      recorder.onerror = event => finish(event.error || new Error('Video recording failed'));
      recorder.onstop = () => finish(complete ? undefined : new Error('Recording ended early'));
      signal?.addEventListener('abort', cancel, { once: true });
      if (signal?.aborted) {
        cancel();
        return;
      }

      const start = performance.now();
      function step(now) {
        if (finished) return;
        try {
          const progress = Math.max(0, Math.min(1, (now - start) / duration));
          draw(progress);
          if (progress < 1) {
            frame = requestAnimationFrame(step);
          } else {
            complete = true;
            stopTimer = setTimeout(() => finish(new Error('Recording could not finish')), 3000);
            recorder.stop();
          }
        } catch (error) {
          finish(error);
        }
      }

      try {
        recorder.start(100);
        if (!finished) frame = requestAnimationFrame(step);
      } catch (error) {
        finish(error);
      }
    });

    if (!chunks.length) throw new Error('No video frames were captured');
    const mimeType = chunks.find(chunk => chunk.type)?.type || recorder.mimeType || supportedType;
    const containerType = mimeType?.split(';')[0].toLowerCase();
    if (containerType !== 'video/webm' && containerType !== 'video/mp4') {
      throw new Error('Recording format unavailable');
    }
    return {
      blob: new Blob(chunks, { type: containerType }),
      extension: containerType === 'video/mp4' ? 'mp4' : 'webm',
    };
  } finally {
    if (recorder && recorder.state !== 'inactive') {
      try { recorder.stop(); } catch { /* The encoder may already have failed. */ }
    }
    for (const track of stream.getTracks()) track.stop();
  }
}
