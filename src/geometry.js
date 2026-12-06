export const regions = [
  { id: 'kalimdor', name: 'Kalimdor', subtitle: 'Across the western sea', world: [135, 95, .68], focus: [110, 0, 805, 900] },
  { id: 'eastern-kingdoms', name: 'Eastern Kingdoms', subtitle: 'Beyond the Great Sea', world: [491, 91, .69], focus: [110, 0, 805, 900] },
  { id: 'zephras-isle', name: 'Zephras Isle', subtitle: 'Skyborne starting zone', world: [782, 621, .17], focus: [100, 85, 800, 720] },
];

export const worldBounds = [0, 0, 1200, 870];
export const detailBounds = [0, 0, 1000, 760];

export const terrain = {
  forest:   ['#52654a', '#a3af6c', '#313f30'],
  desert:   ['#9d774b', '#cbb478', '#624533'],
  snow:     ['#889ba0', '#e1eddf', '#455e68'],
  grass:    ['#767b4b', '#c7c180', '#454e35'],
  swamp:    ['#536956', '#98aa74', '#304f48'],
  volcanic: ['#704b44', '#d68d5d', '#48393b'],
  coast:    ['#687d62', '#b8c18d', '#364d4b'],
  blight:   ['#636252', '#b5a986', '#3f4540'],
  jungle:   ['#455e45', '#9eaf6d', '#2b493c'],
  arcane:   ['#676782', '#bcc6c4', '#405361'],
  alpine:   ['#818e92', '#d3d2b4', '#444e5b'],
  undercity:['#6b6659', '#b7ad86', '#343e36'],
  plateau:  ['#917251', '#cbad77', '#513d31'],
};

export const factions = {
  alliance: { label: 'Alliance', color: '#95bdf4' },
  horde: { label: 'Horde', color: '#ef8d80' },
  contested: { label: 'Contested', color: '#e6c37d' },
  neutral: { label: 'Neutral', color: '#a9cfaa' },
};

export const routeKinds = {
  boat: { label: 'Ship', glyph: '⚓', dash: '', color: '#e65f4c', highlight: '#ffb29d' },
  zeppelin: { label: 'Zeppelin', glyph: '◉', dash: '6 5', color: '#8bbded', highlight: '#d9ecf8' },
  tram: { label: 'Tram', glyph: '▤', dash: '2 4', color: '#e2bb7e', highlight: '#ffe4a7' },
  airship: { label: 'Airship', glyph: '✦', dash: '6 5', color: '#a6c8e3', highlight: '#d9ecf8' },
};

const coastlines = {
  kalimdor: [
    [[430,107],[477,127],[520,105],[555,111],[602,142],[650,162],[668,214],[675,243],[690,276],[741,302],[734,352],[689,363],[681,409],[701,443],[684,480],[689,529],[657,573],[641,623],[654,664],[630,713],[652,769],[609,821],[554,833],[510,815],[462,834],[417,803],[364,817],[326,790],[294,748],[315,704],[276,686],[258,654],[287,625],[285,587],[304,553],[282,518],[302,479],[321,444],[298,413],[326,375],[341,335],[361,303],[357,264],[377,224],[393,197],[398,153]],
    [[257,84],[287,56],[326,58],[361,78],[371,113],[346,140],[308,155],[265,145],[240,118]],
    [[276,638],[258,659],[222,668],[201,646],[211,616],[241,605]],
    [[684,590],[719,604],[701,639],[669,633]],
  ],
  'eastern-kingdoms': [
    [[350,83],[402,81],[435,98],[471,88],[523,103],[560,78],[619,104],[668,125],[701,162],[683,199],[642,202],[663,233],[655,269],[621,292],[578,274],[553,253],[531,293],[547,334],[585,335],[605,378],[639,409],[652,450],[691,451],[716,488],[685,514],[656,524],[666,555],[651,585],[691,615],[690,672],[668,719],[643,751],[649,794],[615,823],[577,788],[575,746],[569,710],[549,708],[530,733],[510,763],[521,807],[493,839],[451,858],[406,830],[395,798],[361,771],[358,726],[328,696],[304,660],[312,627],[285,599],[304,568],[325,542],[352,531],[343,504],[374,471],[379,440],[412,413],[425,371],[382,355],[344,371],[323,333],[347,298],[323,266],[321,233],[301,210],[325,190],[304,167],[317,137],[301,107]],
  ],
  'zephras-isle': [
    [[159,423],[193,342],[229,335],[255,268],[315,274],[337,217],[425,182],[482,204],[512,145],[586,172],[605,233],[688,238],[732,282],[761,350],[817,376],[794,436],[830,500],[784,547],[708,552],[690,610],[623,635],[559,609],[512,680],[453,654],[411,594],[348,597],[314,559],[265,567],[249,508],[192,491]],
    [[798,244],[852,225],[880,255],[878,292],[828,309],[804,281]],
    [[163,545],[205,539],[222,566],[196,596],[160,584]],
  ],
};

export function randomFrom(seed) {
  let value = 2166136261;
  for (const char of seed) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function polygon(points) {
  if (!points.length) return '';
  let d = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    d += `L${points[i][0].toFixed(1)},${points[i][1].toFixed(1)}`;
  }
  return d + 'Z';
}

function weathered(points, seed, amplitude) {
  const random = randomFrom(seed);
  return points.flatMap(([x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    const dx = nextX - x;
    const dy = nextY - y;
    const length = Math.hypot(dx, dy);
    if (!length) return [[x, y]];
    const steps = Math.max(1, Math.ceil(length / 12));
    return Array.from({ length: steps }, (_, step) => {
      const offset = step === 0 ? 0 : (random() - .5) * Math.min(amplitude, length);
      const part = step / steps;
      return [x + dx * part - dy / length * offset, y + dy * part + dx / length * offset];
    });
  });
}

export const regionPaths = Object.fromEntries(Object.entries(coastlines).map(([id, islands]) => [
  id, islands.map((points, index) => polygon(weathered(points, `${id}-${index}`, 12))).join(''),
]));

function clipCell(points, site, neighbor) {
  const dx = neighbor.x - site.x;
  const dy = neighbor.y - site.y;
  const middleX = (site.x + neighbor.x) / 2;
  const middleY = (site.y + neighbor.y) / 2;
  const distance = ([x, y]) => (x - middleX) * dx + (y - middleY) * dy;
  return points.flatMap((point, index) => {
    const next = points[(index + 1) % points.length];
    const a = distance(point);
    const b = distance(next);
    if ((a <= 0) === (b <= 0)) return a <= 0 ? [point] : [];
    const fraction = a / (a - b);
    const crossing = [point[0] + (next[0] - point[0]) * fraction, point[1] + (next[1] - point[1]) * fraction];
    return a <= 0 ? [point, crossing] : [crossing];
  });
}

export function zoneCells(zones) {
  const full = [[0, 0], [1000, 0], [1000, 900], [0, 900]];
  return new Map(zones.map(zone => {
    const others = zones.filter(other => other.id !== zone.id);
    const points = others.reduce((cell, neighbor) => clipCell(cell, zone, neighbor), full);
    return [zone.id, polygon(points)];
  }));
}

export function projectWorld(region, x, y) {
  const [left, top, scale] = region.world;
  return [left + x * scale, top + y * scale];
}

export function routeCurve(from, to, id) {
  const [x, y] = from;
  const [tx, ty] = to;
  const bend = (randomFrom(id)() > .5 ? 1 : -1) * Math.min(62, Math.hypot(tx - x, ty - y) * .15);
  const length = Math.max(1, Math.hypot(tx - x, ty - y));
  return `M${x},${y} Q${(x + tx) / 2 + (ty - y) / length * bend},${(y + ty) / 2 - (tx - x) / length * bend} ${tx},${ty}`;
}

export function localPoint(point, index = 0) {
  if (Number.isFinite(point.x) && Number.isFinite(point.y)) return [point.x * 1000, point.y * 760];
  const angle = index * 2.39996323;
  const radius = 75 + index * 31;
  return [500 + Math.cos(angle) * radius, 375 + Math.sin(angle) * radius * .72];
}
