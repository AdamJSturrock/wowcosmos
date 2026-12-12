export function createInstanceRouteOverlay(canvas) {
  const context = canvas.getContext('2d');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let scene;
  let frame = 0;

  function draw(time = 0) {
    frame = 0;
    if (!scene || !context) return;
    const { width, height, lines } = scene;
    const ratio = Math.min(devicePixelRatio || 1, 2.5);
    const w = Math.ceil(width * ratio);
    const h = Math.ceil(height * ratio);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.lineJoin = 'round';
    context.lineCap = 'round';

    for (const { points, active, passage } of lines) {
      if (points.length < 2) continue;
      context.beginPath();
      context.moveTo(...points[0]);
      for (const point of points.slice(1)) context.lineTo(...point);
      context.setLineDash([]);
      context.strokeStyle = active ? '#102826ee' : '#102826b0';
      context.lineWidth = passage ? 4 : 6;
      context.stroke();
      context.strokeStyle = active ? '#9affdf' : '#62d5b2b8';
      context.lineWidth = passage ? 1.8 : active ? 3.2 : 2.4;
      context.setLineDash(passage ? [3, 6] : [8, 7]);
      context.lineDashOffset = reducedMotion.matches ? 0 : -(time * .04) % 90;
      context.stroke();
    }
    if (!reducedMotion.matches) frame = requestAnimationFrame(draw);
  }

  return {
    update(width, height, lines) {
      canvas.hidden = !lines.length || !context;
      if (canvas.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
        scene = null;
        return;
      }
      scene = { width, height, lines };
      if (!frame) frame = requestAnimationFrame(draw);
    },
    close() {
      cancelAnimationFrame(frame);
      frame = 0;
      scene = null;
    },
  };
}
