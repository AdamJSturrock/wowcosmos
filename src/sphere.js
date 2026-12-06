const tau = Math.PI * 2;
const longitudeScale = .0031;
const latitudeScale = .0025;
const originX = 600;
const originY = 416;

export const textureBounds = [
  originX - Math.PI / longitudeScale,
  originY - Math.PI / (2 * latitudeScale),
  tau / longitudeScale,
  Math.PI / latitudeScale,
];

// Use the longitude equivalent nearest a particular unwrapped chart frame.
export function worldXNear(x, reference) {
  const span = textureBounds[2];
  return x + Math.round((reference - x) / span) * span;
}

export function wrappedLayerLefts(left, width, frameLeft, frameWidth) {
  const span = textureBounds[2];
  const first = Math.floor((frameLeft - left - width) / span) + 1;
  const last = Math.ceil((frameLeft + frameWidth - left) / span) - 1;
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => left + (first + index) * span);
}

// Inverse Mercator lets the two local axes shrink by the same factor as
// meridians converge. The chart finishes before the geographic poles.
const chartLatitude = y => Math.atan(Math.sinh((originY - y) * latitudeScale));
export const chartAxisRatio = longitudeScale / latitudeScale;

export const initialView = { yaw: .1, pitch: .04, scale: 1 };
export function centeredView(x, y, scale) {
  return {
    yaw: normalizeYaw((x - originX) * longitudeScale),
    pitch: Math.max(-1.3, Math.min(1.3, chartLatitude(y))),
    scale,
  };
}

export const normalizeYaw = yaw => Math.atan2(Math.sin(yaw), Math.cos(yaw));

// Rotate the chart’s unit vector into camera space and project the visible hemisphere.
export function projectSphere(x, y, view) {
  const lon = (x - originX) * longitudeScale - view.yaw;
  const lat = chartLatitude(y);
  const cosine = Math.cos(lat);
  const axisY = Math.sin(lat);
  const axisZ = cosine * Math.cos(lon);
  const pitchCosine = Math.cos(view.pitch);
  const pitchSine = Math.sin(view.pitch);
  return [
    cosine * Math.sin(lon),
    axisY * pitchCosine - axisZ * pitchSine,
    axisY * pitchSine + axisZ * pitchCosine,
  ];
}

export function unprojectSphere(x, y, view, cosine = Math.cos(view.pitch), sine = Math.sin(view.pitch)) {
  const squared = x * x + y * y;
  if (squared > 1) return null;
  const z = Math.sqrt(1 - squared);
  const north = Math.max(-.9999999, Math.min(.9999999, y * cosine + z * sine));
  const lon = normalizeYaw(Math.atan2(x, z * cosine - y * sine) + view.yaw);
  return [originX + lon / longitudeScale, originY - Math.atanh(north) / latitudeScale];
}

export function subdividePath(points, maxLength = 7) {
  const out = [];
  const last = points.length - 1;
  for (let index = 0; index <= last; index++) {
    const point = points[index];
    out.push(point);
    if (index === last) break;
    const next = points[index + 1];
    const dx = next[0] - point[0];
    const dy = next[1] - point[1];
    const dist = Math.hypot(dx, dy);
    if (dist > maxLength) {
      const steps = Math.ceil(dist / maxLength);
      const inv = 1 / steps;
      for (let i = 1; i < steps; i++) {
        const t = i * inv;
        out.push([point[0] + dx * t, point[1] + dy * t]);
      }
    }
  }
  return out;
}

export function visiblePath(points, project) {
  let drawing = false;
  return points.map(point => {
    const [x, y, z] = project(...point);
    if (z < .015) {
      drawing = false;
      return '';
    }
    const op = drawing ? 'L' : 'M';
    drawing = true;
    return `${op}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join('');
}
