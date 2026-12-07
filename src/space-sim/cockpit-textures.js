// Procedural High-DPI (512x512) Multi-Channel PBR Texture Generator for Warcraft Starship Cockpits.
// Generates cached { map, normalMap, roughnessMap, emissiveMap } from a unified heightfield per archetype:
// - 'draenei' : The Vindicaar / Xenedar / Micronax Oculus Bridge (brushed silver-white, champagne-gold moldings, cyan-gold Light conduits)
// - 'naaru'   : The Exodar / Tempest Keep / Genedar Vault of Lights (violet-amethyst Voronoi marble, pearlescent silver filigree, harmonic glyphs)
// - 'legion'  : The Fel Hammer / Immortal Squadron (demonic brutalist charred iron & obsidian, studs, scratches, glowing emerald fel conduits & Eredun runes)
// - 'gunship' : The Skybreaker / Orgrim's Hammer (riveted gunmetal steel, bolted lap joints, antique brass trim, dark naval deck timber inlays)

const TEX_SIZE = 512;
const pbrCache = new Map();
const gaugeCache = new Map();

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size = TEX_SIZE) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function createHeadlessFallback(THREE) {
  const mk = (r, g, b, isSrgb = false) => {
    const data = new Uint8Array([r, g, b, 255]);
    const tex = new THREE.DataTexture(data, 1, 1);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (isSrgb && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  return {
    map: mk(60, 68, 86, true),
    normalMap: mk(128, 128, 255, false),
    roughnessMap: mk(168, 168, 168, false),
    emissiveMap: mk(0, 0, 0, true),
    dispose() {
      this.map.dispose();
      this.normalMap.dispose();
      this.roughnessMap.dispose();
      this.emissiveMap.dispose();
    },
  };
}

function wrapTex(THREE, canvas, { srgb = false, repeat = 1 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 4;
  if (srgb && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Derive a true tangent-space Sobel normal map from a grayscale heightfield canvas.
 */
function buildNormalMapFromHeight(heightCanvas, strength = 2.6) {
  const size = heightCanvas.width;
  const hCtx = heightCanvas.getContext('2d');
  const hData = hCtx.getImageData(0, 0, size, size).data;

  const nCanvas = makeCanvas(size);
  const nCtx = nCanvas.getContext('2d');
  const out = nCtx.createImageData(size, size);
  const dst = out.data;

  const sample = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return hData[(wy * size + wx) * 4] / 255;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const gx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const gy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -gx * strength;
      let ny = -gy * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * size + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  nCtx.putImageData(out, 0, 0);
  return nCanvas;
}

function addBrushedGrain(ctx, size, rand, { alpha = 0.05, vertical = false, count = 700, light = '#ffffff', dark = '#000000' } = {}) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 28 + rand() * 110;
    ctx.strokeStyle = rand() > 0.48 ? light : dark;
    ctx.globalAlpha = alpha * (0.4 + rand() * 0.8);
    ctx.lineWidth = 0.8 + rand() * 1.1;
    ctx.beginPath();
    if (vertical) {
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + len);
    } else {
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawDraeneiArchetype(aCtx, hCtx, rCtx, eCtx, size) {
  const rand = mulberry32(0x7a19c3);

  // 1. Base brushed silvery-indigo cathedral bulkhead (controlled luminance so sun never blows out bloom!)
  const baseGrad = aCtx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, '#465066');
  baseGrad.addColorStop(0.5, '#59647c');
  baseGrad.addColorStop(1, '#3e475c');
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, 0, size, size);

  hCtx.fillStyle = '#848484';
  hCtx.fillRect(0, 0, size, size);

  // Satin brushed armor roughness ~0.60 (153)
  rCtx.fillStyle = '#999999';
  rCtx.fillRect(0, 0, size, size);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  // Subtle architectural panel grid (2x2 cathedral plates)
  const panels = [
    [12, 12, 232, 232],
    [268, 12, 232, 232],
    [12, 268, 232, 232],
    [268, 268, 232, 232],
  ];

  for (const [px, py, pw, ph] of panels) {
    // Deep recessed indigo-silver inner bay
    aCtx.fillStyle = '#262f46';
    aCtx.fillRect(px, py, pw, ph);
    hCtx.fillStyle = '#626262';
    hCtx.fillRect(px, py, pw, ph);
    rCtx.fillStyle = '#ababab'; // 0.67
    rCtx.fillRect(px, py, pw, ph);

    // Raised brushed silvery-white inner cathedral plate
    const inset = 18;
    const pGrad = aCtx.createLinearGradient(px, py, px + pw, py + ph);
    pGrad.addColorStop(0, '#626c82');
    pGrad.addColorStop(0.5, '#737d94');
    pGrad.addColorStop(1, '#545e74');
    aCtx.fillStyle = pGrad;
    aCtx.fillRect(px + inset, py + inset, pw - inset * 2, ph - inset * 2);

    hCtx.fillStyle = '#a4a4a4';
    hCtx.fillRect(px + inset, py + inset, pw - inset * 2, ph - inset * 2);
    rCtx.fillStyle = '#8e8e8e'; // 0.56
    rCtx.fillRect(px + inset, py + inset, pw - inset * 2, ph - inset * 2);

    // Hammered antique champagne-gold bevel molding framing every panel
    aCtx.strokeStyle = '#a98948';
    aCtx.lineWidth = 7;
    aCtx.strokeRect(px + inset, py + inset, pw - inset * 2, ph - inset * 2);

    aCtx.strokeStyle = '#c8aa66';
    aCtx.lineWidth = 2.4;
    aCtx.strokeRect(px + inset + 5, py + inset + 5, pw - (inset + 5) * 2, ph - (inset + 5) * 2);

    hCtx.strokeStyle = '#dcdcdc';
    hCtx.lineWidth = 7;
    hCtx.strokeRect(px + inset, py + inset, pw - inset * 2, ph - inset * 2);

    // Gold moldings satin-polished ~0.46 (118)
    rCtx.strokeStyle = '#767676';
    rCtx.lineWidth = 8;
    rCtx.strokeRect(px + inset, py + inset, pw - inset * 2, ph - inset * 2);

    // Recessed geometric Draenei diamond & chevron filigree in center of each plate
    const cx = px + pw * 0.5;
    const cy = py + ph * 0.5;
    const drawDiamond = (ctx, rad, stroke, lw) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - rad);
      ctx.lineTo(cx + rad * 0.78, cy);
      ctx.lineTo(cx, cy + rad);
      ctx.lineTo(cx - rad * 0.78, cy);
      ctx.closePath();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    };

    drawDiamond(aCtx, 58, '#2d3752', 7);
    drawDiamond(aCtx, 58, '#b5934c', 3);
    drawDiamond(hCtx, 58, '#404040', 6);
    drawDiamond(hCtx, 52, '#d2d2d2', 2.5);
    drawDiamond(rCtx, 58, '#c2c2c2', 6);

    // Corner golden chevron filigree ticks
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const kx = cx + sx * 68;
        const ky = cy + sy * 68;
        aCtx.strokeStyle = '#b9964e';
        aCtx.lineWidth = 3;
        aCtx.beginPath();
        aCtx.moveTo(kx - sx * 16, ky);
        aCtx.lineTo(kx, ky);
        aCtx.lineTo(kx, ky - sy * 16);
        aCtx.stroke();

        hCtx.strokeStyle = '#d6d6d6';
        hCtx.lineWidth = 3;
        hCtx.beginPath();
        hCtx.moveTo(kx - sx * 16, ky);
        hCtx.lineTo(kx, ky);
        hCtx.lineTo(kx, ky - sy * 16);
        hCtx.stroke();
      }
    }

    // Subtle luminous cyan-gold Light conduit node at center of diamond
    drawDiamond(aCtx, 22, '#4cc9f0', 2.4);
    drawDiamond(hCtx, 22, '#343434', 4);
    drawDiamond(eCtx, 22, '#4ad4ff', 2.4);

    // Tiny golden center star inside diamond
    eCtx.fillStyle = '#ffd56e';
    eCtx.beginPath();
    eCtx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    eCtx.fill();
  }

  // Main cross Light conduit channels between panels (cyan-gold Vindicaar seams)
  for (const pos of [256]) {
    // Deep channel groove
    aCtx.fillStyle = '#1b2336';
    aCtx.fillRect(0, pos - 8, size, 16);
    aCtx.fillRect(pos - 8, 0, 16, size);
    hCtx.fillStyle = '#262626';
    hCtx.fillRect(0, pos - 8, size, 16);
    hCtx.fillRect(pos - 8, 0, 16, size);
    rCtx.fillStyle = '#c8c8c8'; // 0.78 matte seam
    rCtx.fillRect(0, pos - 8, size, 16);
    rCtx.fillRect(pos - 8, 0, 16, size);

    // Thin luminous sapphire-cyan crystal filament
    aCtx.fillStyle = '#5bd2f4';
    aCtx.fillRect(0, pos - 1.5, size, 3);
    aCtx.fillRect(pos - 1.5, 0, 3, size);
    eCtx.fillStyle = '#55d8ff';
    eCtx.fillRect(0, pos - 1.5, size, 3);
    eCtx.fillRect(pos - 1.5, 0, 3, size);
  }

  // Fine brushed metallic grain across albedo & height
  addBrushedGrain(aCtx, size, rand, { alpha: 0.055, count: 800, light: '#d8e4ff', dark: '#101522' });
  addBrushedGrain(hCtx, size, rand, { alpha: 0.04, count: 650, light: '#ffffff', dark: '#000000' });
}

function drawNaaruArchetype(aCtx, hCtx, rCtx, eCtx, size) {
  const rand = mulberry32(0x4e88f1);

  // Generate tileable Voronoi crystal cells (3x3 wrapped sites for seamless tiling!)
  const siteCount = 26;
  const sites = [];
  for (let i = 0; i < siteCount; i++) {
    sites.push({
      x: rand() * size,
      y: rand() * size,
      tone: rand(),
      emissive: rand() > 0.72,
    });
  }

  const aImg = aCtx.createImageData(size, size);
  const hImg = hCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const eImg = eCtx.createImageData(size, size);

  // Sample on 2x2 grid for ultra-fast smooth crystalline marble (~8ms)
  const step = 2;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      let d1 = 1e9;
      let d2 = 1e9;
      let bestSite = sites[0];

      for (let i = 0; i < siteCount; i++) {
        const s = sites[i];
        let dx = Math.abs(x - s.x);
        let dy = Math.abs(y - s.y);
        if (dx > size * 0.5) dx = size - dx;
        if (dy > size * 0.5) dy = size - dy;
        const d = Math.hypot(dx, dy);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          bestSite = s;
        } else if (d < d2) {
          d2 = d;
        }
      }

      const edge = d2 - d1;
      const isVein = edge < 4.5;
      const isSoftBevel = edge < 11;
      const marbleWave = Math.sin((x * 0.032 + y * 0.022) + bestSite.tone * 6.28) * 0.5 + 0.5;

      // Twilight amethyst crystal marble base
      let r = 38 + bestSite.tone * 22 + marbleWave * 14;
      let g = 28 + bestSite.tone * 18 + marbleWave * 10;
      let b = 74 + bestSite.tone * 34 + marbleWave * 22;
      let h = 148 + (bestSite.tone - 0.5) * 28 + (marbleWave - 0.5) * 14;
      let rough = 128 + (1 - marbleWave) * 26; // 0.50..0.60
      let er = 0;
      let eg = 0;
      let eb = 0;

      if (isSoftBevel) {
        const t = 1 - edge / 11;
        h -= t * 44;
        // Iridescent pearlescent-silver bevel highlight
        r += t * 52;
        g += t * 48;
        b += t * 62;
        rough = 112 + t * 20;
      }
      if (isVein) {
        // Pearlescent silver-violet filigree seam
        const vt = 1 - edge / 4.5;
        r = 126 + vt * 44;
        g = 118 + vt * 46;
        b = 166 + vt * 52;
        h = 64;
        rough = 112; // satin pearl 0.44
        if (bestSite.emissive && edge < 2.2) {
          er = 85;
          eg = 212;
          eb = 255;
        }
      }

      for (let dy = 0; dy < step; dy++) {
        for (let dx = 0; dx < step; dx++) {
          const idx = ((y + dy) * size + (x + dx)) * 4;
          aImg.data[idx] = Math.min(255, r);
          aImg.data[idx + 1] = Math.min(255, g);
          aImg.data[idx + 2] = Math.min(255, b);
          aImg.data[idx + 3] = 255;

          const hv = Math.max(0, Math.min(255, h));
          hImg.data[idx] = hv;
          hImg.data[idx + 1] = hv;
          hImg.data[idx + 2] = hv;
          hImg.data[idx + 3] = 255;

          const rv = Math.max(105, Math.min(210, rough));
          rImg.data[idx] = rv;
          rImg.data[idx + 1] = rv;
          rImg.data[idx + 2] = rv;
          rImg.data[idx + 3] = 255;

          eImg.data[idx] = er;
          eImg.data[idx + 1] = eg;
          eImg.data[idx + 2] = eb;
          eImg.data[idx + 3] = 255;
        }
      }
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  hCtx.putImageData(hImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  eCtx.putImageData(eImg, 0, 0);

  // Overlay graceful pearlescent silver architectural bands & harmonic chime glyphs
  for (const bandY of [64, 256, 448]) {
    aCtx.strokeStyle = 'rgba(182, 174, 224, 0.72)';
    aCtx.lineWidth = 3.5;
    aCtx.beginPath();
    aCtx.moveTo(0, bandY);
    aCtx.lineTo(size, bandY);
    aCtx.stroke();

    hCtx.strokeStyle = '#dcdcdc';
    hCtx.lineWidth = 4;
    hCtx.beginPath();
    hCtx.moveTo(0, bandY);
    hCtx.lineTo(size, bandY);
    hCtx.stroke();

    // Harmonic chime diamond nodes along the filigree rib
    for (let gx = 64; gx < size; gx += 128) {
      const drawGlyph = (ctx, stroke, lw, r1) => {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(gx, bandY - r1);
        ctx.lineTo(gx + r1 * 0.65, bandY);
        ctx.lineTo(gx, bandY + r1);
        ctx.lineTo(gx - r1 * 0.65, bandY);
        ctx.closePath();
        ctx.stroke();
      };
      drawGlyph(aCtx, '#7ce6ff', 2.4, 18);
      drawGlyph(hCtx, '#353535', 3.5, 18);
      drawGlyph(eCtx, '#7ae6ff', 2.2, 18);

      eCtx.fillStyle = '#d496ff';
      eCtx.beginPath();
      eCtx.arc(gx, bandY, 3.2, 0, Math.PI * 2);
      eCtx.fill();
    }
  }
}

function drawLegionArchetype(aCtx, hCtx, rCtx, eCtx, size) {
  const rand = mulberry32(0x666fe1);

  // 1. Charred forged black-iron & volcanic obsidian base
  const baseGrad = aCtx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, '#12161c');
  baseGrad.addColorStop(0.5, '#1b2028');
  baseGrad.addColorStop(1, '#101419');
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, 0, size, size);

  hCtx.fillStyle = '#747474';
  hCtx.fillRect(0, 0, size, size);

  // Matte charred obsidian roughness ~0.70 (178)
  rCtx.fillStyle = '#b2b2b2';
  rCtx.fillRect(0, 0, size, size);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  // 2. Jagged overlapping brutalist obsidian armor plates
  const platePolys = [
    [[0, 0], [262, 0], [240, 248], [0, 266]],
    [[262, 0], [512, 0], [512, 244], [240, 248]],
    [[0, 266], [240, 248], [274, 512], [0, 512]],
    [[240, 248], [512, 244], [512, 512], [274, 512]],
  ];

  platePolys.forEach((poly, i) => {
    const drawPoly = (ctx) => {
      ctx.beginPath();
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k][0], poly[k][1]);
      ctx.closePath();
    };

    drawPoly(aCtx);
    aCtx.fillStyle = i % 2 === 0 ? '#181d24' : '#20262f';
    aCtx.fill();
    aCtx.strokeStyle = '#0b0e12';
    aCtx.lineWidth = 10;
    aCtx.stroke();
    aCtx.strokeStyle = '#363f4a';
    aCtx.lineWidth = 3;
    aCtx.stroke();

    drawPoly(hCtx);
    hCtx.fillStyle = i % 2 === 0 ? '#8c8c8c' : '#a0a0a0';
    hCtx.fill();
    hCtx.strokeStyle = '#202020';
    hCtx.lineWidth = 10;
    hCtx.stroke();

    drawPoly(rCtx);
    rCtx.fillStyle = i % 2 === 0 ? '#acacab' : '#9c9c9c';
    rCtx.fill();
    rCtx.strokeStyle = '#d4d4d4';
    rCtx.lineWidth = 10;
    rCtx.stroke();
  });

  // 3. Hammered forged-iron & dark bronze studs along plate seams
  const studs = [
    [34, 34], [214, 34], [296, 34], [478, 34],
    [34, 224], [206, 214], [286, 214], [478, 214],
    [34, 300], [216, 294], [302, 294], [478, 286],
    [34, 476], [238, 476], [312, 476], [478, 476],
  ];
  for (const [sx, sy] of studs) {
    aCtx.fillStyle = '#47433c';
    aCtx.beginPath();
    aCtx.arc(sx, sy, 8, 0, Math.PI * 2);
    aCtx.fill();
    aCtx.strokeStyle = '#101318';
    aCtx.lineWidth = 2;
    aCtx.stroke();

    const hg = hCtx.createRadialGradient(sx - 2, sy - 2, 1, sx, sy, 8.5);
    hg.addColorStop(0, '#f0f0f0');
    hg.addColorStop(0.7, '#a8a8a8');
    hg.addColorStop(1, '#303030');
    hCtx.fillStyle = hg;
    hCtx.beginPath();
    hCtx.arc(sx, sy, 8.5, 0, Math.PI * 2);
    hCtx.fill();

    rCtx.fillStyle = '#7e7e7e'; // hammered stud ~0.49
    rCtx.beginPath();
    rCtx.arc(sx, sy, 8, 0, Math.PI * 2);
    rCtx.fill();
  }

  // 4. Deep recessed bioluminescent emerald fel-fire fissures along main seams
  const fissures = [
    [[0, 266], [90, 258], [168, 254], [240, 248], [344, 246], [430, 245], [512, 244]],
    [[262, 0], [254, 88], [246, 170], [240, 248], [254, 336], [266, 424], [274, 512]],
  ];
  for (const path of fissures) {
    const trace = (ctx) => {
      ctx.beginPath();
      ctx.moveTo(path[0][0], path[0][1]);
      for (let i = 1; i < path.length; i++) ctx.lineTo(path[i][0], path[i][1]);
    };
    trace(hCtx);
    hCtx.strokeStyle = '#121212';
    hCtx.lineWidth = 9;
    hCtx.stroke();

    trace(aCtx);
    aCtx.strokeStyle = '#1f6a36';
    aCtx.lineWidth = 4.5;
    aCtx.stroke();

    trace(eCtx);
    eCtx.strokeStyle = '#2ee66b';
    eCtx.lineWidth = 4.5;
    eCtx.stroke();
    eCtx.strokeStyle = '#8affaa';
    eCtx.lineWidth = 1.6;
    eCtx.stroke();
  }

  // 5. Carved angular demonic Eredun runes inlaid in each obsidian plate
  const runeCenters = [[124, 132], [382, 126], [126, 386], [390, 382]];
  for (const [rx, ry] of runeCenters) {
    const drawRune = (ctx, stroke, lw) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.lineCap = 'square';
      ctx.beginPath();
      ctx.moveTo(rx, ry - 36);
      ctx.lineTo(rx + 22, ry - 12);
      ctx.lineTo(rx - 18, ry + 12);
      ctx.lineTo(rx, ry + 36);
      ctx.moveTo(rx - 22, ry - 18);
      ctx.lineTo(rx + 24, ry + 18);
      ctx.moveTo(rx, ry - 36);
      ctx.lineTo(rx, ry + 36);
      ctx.stroke();
    };
    drawRune(hCtx, '#181818', 6.5);
    drawRune(aCtx, '#246c3c', 3.4);
    drawRune(eCtx, '#35e870', 2.8);
  }

  // 6. Scorched battle-scratches & forged iron grain
  for (let i = 0; i < 60; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const ang = (rand() - 0.5) * 1.4;
    const len = 18 + rand() * 58;
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;
    aCtx.strokeStyle = rand() > 0.35 ? 'rgba(92, 102, 114, 0.22)' : 'rgba(6, 8, 10, 0.35)';
    aCtx.lineWidth = 1 + rand() * 1.4;
    aCtx.beginPath();
    aCtx.moveTo(x, y);
    aCtx.lineTo(x2, y2);
    aCtx.stroke();

    hCtx.strokeStyle = 'rgba(28, 28, 28, 0.48)';
    hCtx.lineWidth = 1.2;
    hCtx.beginPath();
    hCtx.moveTo(x, y);
    hCtx.lineTo(x2, y2);
    hCtx.stroke();
  }
  addBrushedGrain(aCtx, size, rand, { alpha: 0.045, count: 550, light: '#4e5864', dark: '#05070a' });
}

function drawGunshipArchetype(aCtx, hCtx, rCtx, eCtx, size) {
  const rand = mulberry32(0xa2e074);

  // 1. Heavy riveted gunmetal steel hull plates
  const baseGrad = aCtx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0, '#2a313b');
  baseGrad.addColorStop(0.5, '#343c48');
  baseGrad.addColorStop(1, '#262d36');
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, 0, size, size);

  hCtx.fillStyle = '#868686';
  hCtx.fillRect(0, 0, size, size);

  // Weathered steel roughness ~0.64 (163)
  rCtx.fillStyle = '#a3a3a3';
  rCtx.fillRect(0, 0, size, size);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  // 2. Overlapping bolted steel armor bands + weathered dark oak/leather naval trim strip
  const bands = [
    { y: 0, h: 176, color: '#2b323d', height: '#969696' },
    { y: 176, h: 80, color: '#39281d', height: '#787878', isTimber: true },
    { y: 256, h: 176, color: '#323a46', height: '#9e9e9e' },
    { y: 432, h: 80, color: '#252b34', height: '#868686' },
  ];

  for (const b of bands) {
    aCtx.fillStyle = b.color;
    aCtx.fillRect(0, b.y, size, b.h);
    hCtx.fillStyle = b.height;
    hCtx.fillRect(0, b.y, size, b.h);
    rCtx.fillStyle = b.isTimber ? '#b4b4b4' : '#9e9e9e';
    rCtx.fillRect(0, b.y, size, b.h);

    if (b.isTimber) {
      // Subtle dark naval deck oak woodgrain
      for (let g = 0; g < 90; g++) {
        const gy = b.y + rand() * b.h;
        aCtx.strokeStyle = rand() > 0.5 ? 'rgba(84, 56, 36, 0.35)' : 'rgba(22, 14, 9, 0.42)';
        aCtx.lineWidth = 1.4;
        aCtx.beginPath();
        aCtx.moveTo(0, gy);
        aCtx.bezierCurveTo(size * 0.33, gy + (rand() - 0.5) * 6, size * 0.66, gy + (rand() - 0.5) * 6, size, gy);
        aCtx.stroke();
      }
      // Brass lap-joint borders framing timber inlay
      for (const edgeY of [b.y, b.y + b.h - 14]) {
        aCtx.fillStyle = '#8f703d';
        aCtx.fillRect(0, edgeY, size, 14);
        aCtx.fillStyle = '#b18f52';
        aCtx.fillRect(0, edgeY + 2, size, 4);
        hCtx.fillStyle = '#cbcbcb';
        hCtx.fillRect(0, edgeY, size, 14);
        rCtx.fillStyle = '#787878'; // antique brass 0.47
        rCtx.fillRect(0, edgeY, size, 14);
      }
    }

    // Lap joint seam line
    aCtx.fillStyle = '#12151a';
    aCtx.fillRect(0, b.y, size, 5);
    hCtx.fillStyle = '#222222';
    hCtx.fillRect(0, b.y, size, 5);
    rCtx.fillStyle = '#cccccc';
    rCtx.fillRect(0, b.y, size, 5);
  }

  // Vertical steel hull seam at x = 256 with bolted iron strap
  aCtx.fillStyle = '#20262f';
  aCtx.fillRect(244, 0, 24, size);
  aCtx.fillStyle = '#12161c';
  aCtx.fillRect(254, 0, 4, size);
  hCtx.fillStyle = '#b4b4b4';
  hCtx.fillRect(244, 0, 24, size);
  hCtx.fillStyle = '#242424';
  hCtx.fillRect(254, 0, 4, size);

  // 3. Prominent raised iron & brass dome rivets along every lap joint
  const rivetRows = [18, 160, 183, 249, 274, 416, 448, 496];
  for (const ry of rivetRows) {
    const isBrass = ry === 183 || ry === 249;
    for (let rx = 24; rx < size; rx += 48) {
      // Subtle patina oil streak beneath rivet
      aCtx.fillStyle = 'rgba(10, 12, 16, 0.24)';
      aCtx.fillRect(rx - 3, ry + 5, 6, 12);

      // Dome rivet
      aCtx.fillStyle = isBrass ? '#b89452' : '#58616e';
      aCtx.beginPath();
      aCtx.arc(rx, ry, 6.2, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.strokeStyle = '#161a20';
      aCtx.lineWidth = 1.6;
      aCtx.stroke();

      const hg = hCtx.createRadialGradient(rx - 1.5, ry - 1.5, 0.8, rx, ry, 6.8);
      hg.addColorStop(0, '#f4f4f4');
      hg.addColorStop(0.65, '#b6b6b6');
      hg.addColorStop(1, '#2c2c2c');
      hCtx.fillStyle = hg;
      hCtx.beginPath();
      hCtx.arc(rx, ry, 6.8, 0, Math.PI * 2);
      hCtx.fill();

      rCtx.fillStyle = isBrass ? '#707070' : '#858585';
      rCtx.beginPath();
      rCtx.arc(rx, ry, 6.5, 0, Math.PI * 2);
      rCtx.fill();
    }
  }

  // Subtle weathered steel scratches & brushed grain
  addBrushedGrain(aCtx, size, rand, { alpha: 0.055, count: 680, light: '#9aa6b5', dark: '#0b0d11' });
  addBrushedGrain(hCtx, size, rand, { alpha: 0.035, count: 520, light: '#ffffff', dark: '#000000' });

  // Tiny recessed warm amber vacuum-tube slit ticks (very restrained)
  for (const gx of [128, 384]) {
    aCtx.fillStyle = '#b97434';
    aCtx.fillRect(gx - 18, 468, 36, 4);
    eCtx.fillStyle = '#cf7f36';
    eCtx.fillRect(gx - 16, 468, 32, 3);
  }
}

/**
 * Create (or fetch cached) 512x512 multi-channel PBR texture suite for a Warcraft cockpit archetype.
 * @param {object} THREE
 * @param {'draenei'|'naaru'|'legion'|'gunship'} archetype
 */
export function createFactionPBRMaps(THREE, archetype = 'draenei') {
  const key = ['draenei', 'naaru', 'legion', 'gunship'].includes(archetype) ? archetype : 'draenei';
  if (pbrCache.has(key)) {
    return pbrCache.get(key);
  }

  const aCanvas = makeCanvas(TEX_SIZE);
  if (!aCanvas) {
    const fallback = createHeadlessFallback(THREE);
    pbrCache.set(key, fallback);
    return fallback;
  }

  const hCanvas = makeCanvas(TEX_SIZE);
  const rCanvas = makeCanvas(TEX_SIZE);
  const eCanvas = makeCanvas(TEX_SIZE);

  const aCtx = aCanvas.getContext('2d');
  const hCtx = hCanvas.getContext('2d');
  const rCtx = rCanvas.getContext('2d');
  const eCtx = eCanvas.getContext('2d');

  let normalStrength = 2.6;
  if (key === 'draenei') {
    drawDraeneiArchetype(aCtx, hCtx, rCtx, eCtx, TEX_SIZE);
    normalStrength = 2.5;
  } else if (key === 'naaru') {
    drawNaaruArchetype(aCtx, hCtx, rCtx, eCtx, TEX_SIZE);
    normalStrength = 2.1;
  } else if (key === 'legion') {
    drawLegionArchetype(aCtx, hCtx, rCtx, eCtx, TEX_SIZE);
    normalStrength = 3.1;
  } else {
    drawGunshipArchetype(aCtx, hCtx, rCtx, eCtx, TEX_SIZE);
    normalStrength = 3.0;
  }

  const nCanvas = buildNormalMapFromHeight(hCanvas, normalStrength);

  const bundle = {
    map: wrapTex(THREE, aCanvas, { srgb: true, repeat: 1 }),
    normalMap: wrapTex(THREE, nCanvas, { srgb: false, repeat: 1 }),
    roughnessMap: wrapTex(THREE, rCanvas, { srgb: false, repeat: 1 }),
    emissiveMap: wrapTex(THREE, eCanvas, { srgb: true, repeat: 1 }),
    dispose() {
      this.map.dispose();
      this.normalMap.dispose();
      this.roughnessMap.dispose();
      this.emissiveMap.dispose();
    },
  };

  pbrCache.set(key, bundle);
  return bundle;
}

/**
 * Create a crisp high-DPI analog brass pressure/engine gauge face for Gunship side sills.
 * @param {object} THREE
 * @param {'alliance'|'horde'} variant
 */
export function createAnalogGaugeTexture(THREE, variant = 'horde') {
  const key = variant === 'alliance' ? 'alliance' : 'horde';
  if (gaugeCache.has(key)) {
    return gaugeCache.get(key);
  }
  const c = makeCanvas(256);
  if (!c) {
    const data = new Uint8Array([40, 32, 24, 255]);
    const tex = new THREE.DataTexture(data, 1, 1);
    tex.needsUpdate = true;
    gaugeCache.set(key, tex);
    return tex;
  }

  const ctx = c.getContext('2d');
  const cx = 128;
  const cy = 128;
  const isAlliance = key === 'alliance';
  const accent = isAlliance ? '#5bb2ff' : '#ff6f42';

  // Dark aged parchment-steel gauge dial
  const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 122);
  grad.addColorStop(0, isAlliance ? '#162236' : '#261812');
  grad.addColorStop(0.82, '#0f131a');
  grad.addColorStop(1, '#2e2214');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Outer brass calibration ring
  ctx.strokeStyle = '#c29b54';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.stroke();

  // Graduated tick marks from -135 deg to +135 deg
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const ang = Math.PI * 0.75 + t * Math.PI * 1.5;
    const major = i % 4 === 0;
    const rOuter = 102;
    const rInner = major ? 82 : 91;
    ctx.strokeStyle = t > 0.78 ? '#ff4a4a' : major ? accent : 'rgba(220, 210, 185, 0.65)';
    ctx.lineWidth = major ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
    ctx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
    ctx.stroke();
  }

  ctx.fillStyle = '#e5cf9c';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(isAlliance ? 'STEAM BAR' : 'BOILER PSI', cx, 186);
  ctx.fillStyle = accent;
  ctx.font = 'bold 16px monospace';
  ctx.fillText(isAlliance ? 'SKYBREAKER' : 'HORDE IRON', cx, 210);

  const tex = new THREE.CanvasTexture(c);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  gaugeCache.set(key, tex);
  return tex;
}
