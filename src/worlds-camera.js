const depths = {
  azeroth: 0, sun: -.53, draenor: -.37, 'emerald-dream': .22, shadowlands: .26,
  outland: -.24, argus: -.47, deepholm: .31, predacea: -.12, karesh: .16, skywall: .20,
  'white-lady': -.14, 'blue-child': -.05,
};
const distance = 1.75;

export function projectWorldLayout(layout, { yaw, pitch, zoom, panX, panY }, aspect) {
  const [originX, originY] = layout.azeroth;
  const sy = Math.sin(yaw), cy = Math.cos(yaw);
  const sp = Math.sin(pitch), cp = Math.cos(pitch);
  return Object.fromEntries(Object.entries(layout).map(([id, [left, top, diameter]]) => {
    const z = depths[id] ?? -.54;
    const home = distance / (distance - z);
    const x = (left - originX) * aspect / home;
    const y = (top - originY) / home;
    const turnX = x * cy + z * sy;
    const turnZ = z * cy - x * sy;
    const turnY = y * cp - turnZ * sp;
    const depth = turnZ * cp + y * sp;
    const perspective = distance / Math.max(.30, distance - depth) * zoom;
    return [id, [originX + turnX * perspective / aspect + panX, originY + turnY * perspective + panY,
      diameter * perspective / home, depth]];
  }));
}

const astral = { 'emerald-dream': '127,230,161', shadowlands: '147,214,254' };

export function drawWorldConnections(context, width, height, layout, available, time) {
  context.clearRect(0, 0, width, height);
  const point = id => [layout[id][0] * width, layout[id][1] * height];
  const azeroth = point('azeroth');
  for (const id of available) {
    if (id === 'azeroth' || !layout[id]) continue;
    const start = id.startsWith('invasion-') ? point('argus') : id === 'predacea' && available.has('karesh') ? point('karesh') : azeroth;
    const end = point(id);
    const dx = end[0] - start[0], dy = end[1] - start[1];
    const rgb = astral[id];
    const span = Math.hypot(dx, dy) || 1;
    context.save();
    if (rgb) {
      context.lineCap = 'round';
      const reach = Math.min(27, span * .13);
      for (let strand = 0; strand < 6; strand++) {
        const light = context.createLinearGradient(...start, ...end);
        light.addColorStop(0, `rgba(${rgb},0)`);
        light.addColorStop(.40, `rgba(${rgb},${.15 - strand * .013})`);
        light.addColorStop(.68, `rgba(${rgb},${.21 - strand * .018})`);
        light.addColorStop(1, `rgba(${rgb},0)`);
        context.strokeStyle = light;
        context.lineWidth = strand === 0 ? Math.max(14, reach * .97) : 2.5 + strand * 1.7;
        context.shadowColor = `rgba(${rgb},.44)`;
        context.shadowBlur = 12;
        context.beginPath();
        for (let step = 0; step <= 24; step++) {
          const t = step / 24;
          const curve = Math.sin(t * Math.PI) * reach;
          const flow = curve * (.36 + .50 * Math.sin(strand * 1.4 + t * 7.3 - time / 2250));
          const x = start[0] + dx * t - dy / span * flow;
          const y = start[1] + dy * t + dx / span * flow;
          if (step) context.lineTo(x, y);
          else context.moveTo(x, y);
        }
        context.stroke();
      }
    } else {
      context.strokeStyle = id.startsWith('invasion-') ? '#92ad6d63' : '#91a7b53a';
      context.setLineDash([2, 8]);
      context.beginPath();
      context.moveTo(...start);
      context.quadraticCurveTo(start[0] + dx / 2, start[1] + dy / 2 - Math.min(46, span * .12), ...end);
      context.stroke();
    }
    context.restore();
  }
}
