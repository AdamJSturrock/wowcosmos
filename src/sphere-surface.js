import { composeChart } from './map-projection.js';
import { whirlpoolTexture } from './game-maps.js';
import { paintedOcean } from './ocean-texture.js';
import { textureBounds, unprojectSphere } from './sphere.js';
import { paintSwordPixels, projectSilithusSword, SWORD_PLACEMENT, SWORD_SHOWCASE_ID } from './silithus-sword.js';
import { createMonumentPass, monumentFrameOnFlight, monumentFrameOnPose, monumentFrameOnSphere } from './world-landmark-gl.js';
import { computeElevationScale, createTerrain3DRenderer } from './terrain-3d.js';

const vertexSource = `
  attribute vec2 position;
  void main() {
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const layerRange = (detail, index) => detail.reveal || (index === 0 ? [1.04, 1.30] : [1.72, 3.15]);
const detailFade = (scale, [start, end]) => Math.max(0, Math.min(1, (scale - start) / (end - start)));
const nativeOpacity = (scale, reveal, sharp) => sharp ? Number(scale >= reveal[1]) : detailFade(scale, reveal);
const layerFade = (scale, detail, index) => detailFade(scale, layerRange(detail, index)) *
  (detail.fadeOut ? 1 - detailFade(scale, detail.fadeOut) : 1);
const detailSlots = ['regional', 'local', 'upper'];
const nativeSlot = detailSlots.length + 1;
const citySlot = nativeSlot + 1;
// Blend before the Mercator chart reaches its edge at sin(latitude) ≈ .917.
const polarBlend = [.887, .911];
const defaultSun = [-.48, .62, .76];
const chartEdgeLatitude = .5 - Math.atan(Math.sinh(Math.PI / 2)) / Math.PI;
const polarPigment = () => paintedOcean({ width: 1024, height: 512, spherical: true });
const tau = Math.PI * 2;
// Texture-longitude center and half-width, in turns. The default reproduces
// the original Retail cloud field for callers without registered coastlines.
export const defaultRetailFogBand = [.5 - (1.89 + 4.05) / (2 * tau), (4.05 - 1.89) / (2 * tau)];

export function retailFogBand(easternShoreX, westernShoreX, signedGapWidth) {
  const [left, , span] = textureBounds;
  if (!Number.isFinite(easternShoreX) || !Number.isFinite(westernShoreX)) return defaultRetailFogBand;
  const delta = westernShoreX - easternShoreX;
  // Coastlines may straddle the longitude seam. An explicit signed width
  // preserves the intended winding even when the open sea spans a hemisphere.
  const gap = signedGapWidth ?? (delta < 0 ? delta + span : delta);
  const width = Math.min(span, Math.max(0, gap));
  const center = (easternShoreX + width / 2 - left) / span;
  return [center - Math.floor(center), width / (2 * span)];
}

export function retailFogVisible(yaw, [center, radius] = defaultRetailFogBand) {
  if (radius <= 0) return false;
  const separation = yaw - (center - .5) * tau;
  return radius >= .25 || Math.cos(separation) > Math.cos(radius * tau + Math.PI / 2);
}

// Fade Azeroth's orbital planetary clouds cleanly out as the user zooms from
// world overview into continent/zone cartography so detailed maps stay crisp.
export const orbitalCloudFadeRange = [1.06, 1.44];

export function azerothOrbitalCloudMix(scale = 1) {
  return 1 - smoothStep(orbitalCloudFadeRange[0], orbitalCloudFadeRange[1], scale);
}

function smoothStep(start, end, value) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

const fragmentSource = `
  precision highp float;
  uniform sampler2D atlas;
  uniform sampler2D regionalMap;
  uniform sampler2D localMap;
  uniform sampler2D upperMap;
  uniform sampler2D nativeMap;
  uniform sampler2D cityMap;
  uniform sampler2D polarMap;
  uniform vec4 regionalRect;
  uniform vec4 localRect;
  uniform vec4 upperRect;
  uniform vec4 nativeRect;
  uniform float nativeMix;
  uniform vec4 cityRect;
  uniform float cityMix;
  uniform vec3 layers;
  uniform vec3 trimmed;
  uniform float cloudMode;
  uniform float cloudTime;
  uniform vec2 fogBand;
  uniform vec2 orbitalClouds;
  uniform vec3 sunDirection;
  uniform vec2 center;
  uniform float radius;
  uniform float yaw;
  uniform vec2 pitch;
  uniform vec4 whirlpool;
  uniform float phase;
  uniform vec4 teldrassilFire;
  uniform vec2 teldrassilGlow;
  uniform vec4 launchVfxPos[8];
  uniform vec4 launchVfxMeta[8];
  uniform vec2 launchVfxWind[8];
  uniform vec3 launchVfxGlobal;
  uniform vec3 launchVfxWash;

  vec3 inlay(vec3 base, sampler2D map, vec4 rect, vec2 uv, float blend, float mask) {
    if (blend <= 0.0) return base;
    vec2 point = (uv - rect.xy) / max(rect.zw, vec2(0.0001));
    vec2 border = min(point, 1.0 - point);
    if (min(border.x, border.y) < 0.0) return base;
    vec4 artwork = texture2D(map, point);
    float edge = mix(smoothstep(0.01, 0.15, min(border.x, border.y)), 1.0, mask);
    return mix(base, artwork.rgb, blend * edge * artwork.a);
  }

  float hashCell(vec3 cell) {
    return fract(sin(dot(cell, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }

  float grain(vec3 p) {
    vec3 cell = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hashCell(cell), hashCell(cell + vec3(1,0,0)), f.x),
          mix(hashCell(cell + vec3(0,1,0)), hashCell(cell + vec3(1,1,0)), f.x), f.y),
      mix(mix(hashCell(cell + vec3(0,0,1)), hashCell(cell + vec3(1,0,1)), f.x),
          mix(hashCell(cell + vec3(0,1,1)), hashCell(cell + vec3(1,1,1)), f.x), f.y), f.z);
  }

  void main() {
    vec2 xy = (gl_FragCoord.xy - center) / radius;
    float d = length(xy);
    bool dream = cloudMode > 3.5;
    if (d > 1.0) {
      float haze = exp(-40.0 * (d - 1.0)) * 0.44;
      gl_FragColor = vec4(dream ? vec3(0.23, 0.85, 0.49) : vec3(0.30, 0.61, 0.66), haze);
      return;
    }

    float z = sqrt(max(0.0, 1.0 - dot(xy, xy)));
    vec3 normal = vec3(xy, z);
    float sourceY = xy.y * pitch.x + z * pitch.y;
    float sourceZ = z * pitch.x - xy.y * pitch.y;
    float north = clamp(sourceY, -0.9999999, 0.9999999);
    float chartY = 0.5 - 0.5 * log((1.0 + north) / (1.0 - north)) / 3.14159265;
    vec2 uv = vec2(fract(atan(xy.x, sourceZ) / 6.2831853 + yaw / 6.2831853 + 0.5),
                   chartY);
    float foam = 0.0;
    if (phase >= 0.0) {
      vec2 offset = (uv - whirlpool.xy) / whirlpool.zw;
      float vortexDist = length(offset);
      if (vortexDist < 1.0) {
        float angle = atan(offset.y, offset.x);
        float falloff = (1.0 - smoothstep(0.68, 1.0, vortexDist)) * smoothstep(0.0, 0.18, vortexDist);
        float turn = angle * 3.0 + vortexDist * 15.0 - phase;
        uv += vec2(-offset.y, offset.x) * whirlpool.zw * (sin(turn) * 0.07 * falloff);
        foam = (pow(0.5 + 0.5 * sin(turn), 3.0) - 0.24) * 0.13 * falloff;
      }
    }
    vec3 art = texture2D(atlas, uv).rgb + vec3(0.8, 0.92, 0.96) * foam;
    art = inlay(art, regionalMap, regionalRect, uv, layers.x, trimmed.x);
    art = inlay(art, localMap, localRect, uv, layers.y, trimmed.y);
    art = inlay(art, upperMap, upperRect, uv, layers.z, trimmed.z);
    if (nativeMix > 0.0) {
      float localX = uv.x + floor(nativeRect.x + nativeRect.z * 0.5 - uv.x + 0.5);
      vec2 nativePoint = (vec2(localX, uv.y) - nativeRect.xy) / nativeRect.zw;
      vec2 nativeBorder = min(nativePoint, 1.0 - nativePoint);
      if (min(nativeBorder.x, nativeBorder.y) >= 0.0) {
        vec4 detail = texture2D(nativeMap, nativePoint);
        art = art * (1.0 - detail.a * nativeMix) + detail.rgb * nativeMix;
      }
    }
    if (cityMix > 0.0) {
      float localX = uv.x + floor(cityRect.x + cityRect.z * 0.5 - uv.x + 0.5);
      vec2 cityPoint = (vec2(localX, uv.y) - cityRect.xy) / cityRect.zw;
      vec2 cityBorder = min(cityPoint, 1.0 - cityPoint);
      if (min(cityBorder.x, cityBorder.y) >= 0.0) {
        vec4 city = texture2D(cityMap, cityPoint);
        art = art * (1.0 - city.a * cityMix) + city.rgb * cityMix;
      }
    }
    if (abs(north) > ${polarBlend[0]}) {
      // Sample ocean directly on the sphere outside the painted chart.
      vec2 pole = vec2(0.5, step(north, 0.0));
      vec2 oceanUV = vec2(uv.x, 0.5 - asin(north) / 3.14159265);
      vec2 oceanEdge = vec2(pole.x, mix(${chartEdgeLatitude}, ${1 - chartEdgeLatitude}, pole.y));
      vec3 pigment = texture2D(polarMap, oceanUV).rgb - texture2D(polarMap, oceanEdge).rgb;
      vec3 cap = texture2D(atlas, pole).rgb + pigment;
      art = mix(art, cap, smoothstep(${polarBlend[0]}, ${polarBlend[1]}, abs(north)));
    }
    vec3 point = vec3(xy.x * cos(yaw) + sourceZ * sin(yaw), sourceY,
                      sourceZ * cos(yaw) - xy.x * sin(yaw));
    if (radius > 420.0) {
      art += (grain(point * 480.0) - 0.5) * 0.037 * smoothstep(420.0, 780.0, radius);
    }
    float unexploredMask = 0.0;
    if (dream) {
      float turn = cloudTime * 6.2831853;
      vec3 drift = vec3(cos(turn), sin(turn), cos(turn + 1.5));
      vec3 wind = point * 6.0 + sin(point.yzx * 6.0 + drift) * 0.92;
      float mist = grain(wind + drift * 0.74) * 0.60
                 + grain(wind * 2.1 + drift * 1.2) * 0.27
                 + grain(wind * 4.1) * 0.13;
      art = mix(art, vec3(0.53, 0.96, 0.71), smoothstep(0.38, 0.76, mist) * 0.48);
    } else if (cloudMode > 0.0) {
      float unexplored = 0.0;
      if (cloudMode > 2.5) {
        float bandDist = abs(fract(uv.x - fogBand.x + 0.5) - 0.5);
        unexplored = (1.0 - smoothstep(fogBand.y * 0.58, max(fogBand.y, 0.000001), bandDist)) *
          step(0.000001, fogBand.y) * (1.0 - smoothstep(0.83, 0.98, abs(point.y)));
      } else if (cloudMode > 1.5) {
        unexplored = max(smoothstep(0.78, 0.99, abs(point.y)), smoothstep(-0.18, 0.64, -point.z));
      } else {
        unexplored = smoothstep(0.67, 1.06,
          length((uv - vec2(0.516, 0.485)) / vec2(0.232, 0.255)));
      }
      unexploredMask = unexplored;
      if (unexplored > 0.001) {
        float angle = cloudTime * 6.2831853;
        vec3 drift = vec3(cos(angle), sin(angle), cos(angle + 1.1)) * 0.46;
        vec3 warp = vec3(
          grain(point * 4.5 + drift * 0.7) - 0.5,
          grain(point * 4.5 + drift * 0.7 + vec3(3.7, 1.9, 5.1)) - 0.5,
          grain(point * 4.5 + drift * 0.7 + vec3(1.3, 6.2, 2.8)) - 0.5
        ) * 0.55;
        vec3 fogPos = point * 8.5 + warp + drift;
        float f1 = grain(fogPos);
        float f2 = grain(fogPos * 2.25 + drift * 1.4);
        float f3 = grain(fogPos * 4.8 + drift * 2.4);
        float folds = f1 * 0.52 + f2 * 0.30 + f3 * 0.18;
        float fLit = grain(fogPos + vec3(-0.18, 0.20, 0.12)) * 0.62
                   + grain(fogPos * 2.25 + drift * 1.4 + vec3(-0.12, 0.14, 0.08)) * 0.38;
        float relief = clamp((folds - fLit) * 2.4 + 0.55, 0.0, 1.0);
        float shroud = (0.34 + 0.66 * smoothstep(0.24, 0.74, folds)) * unexplored;
        vec3 fogColor = mix(vec3(0.69, 0.74, 0.76), vec3(0.91, 0.91, 0.87), relief);
        art = mix(art, fogColor, shroud * 0.78);
      }
    }
    if (orbitalClouds.x > 0.001 && !dream && cloudMode > 1.5) {
      float wind = -orbitalClouds.y * 0.022;
      float cw = cos(wind);
      float sw = sin(wind);
      vec3 cp = vec3(point.x * cw - point.z * sw, point.y, point.x * sw + point.z * cw);
      float latTwist = sin(cp.y * 5.2) * 0.32;
      float ct = cos(latTwist);
      float st = sin(latTwist);
      vec3 bandPt = vec3(cp.x * ct - cp.z * st, cp.y * 1.38, cp.x * st + cp.z * ct);
      vec3 cWarp = vec3(
        grain(bandPt * 2.6 + vec3(1.7, 0.4, 2.9)) - 0.5,
        grain(bandPt * 2.6 + vec3(4.3, 2.1, 0.8)) - 0.5,
        grain(bandPt * 2.6 + vec3(0.9, 5.4, 3.6)) - 0.5
      ) * 0.72;
      vec3 cPos = bandPt * 4.4 + cWarp;
      float c1 = grain(cPos);
      float c2 = grain(cPos * 2.18 + vec3(2.4, -1.7, 1.3) + cWarp * 0.55);
      float c3 = grain(cPos * 4.65 - vec3(1.5, 2.8, -0.9));
      float cField = c1 * 0.53 + c2 * 0.31 + c3 * 0.16;
      if (cField > 0.38) {
        float fogDamp = 1.0 - unexploredMask * 0.42;
        float mask = fogDamp * orbitalClouds.x;
        vec3 shPos = cPos + vec3(0.14, -0.15, -0.06);
        float shField = grain(shPos) * 0.62
                      + grain(shPos * 2.18 + vec3(2.4, -1.7, 1.3) + cWarp * 0.55) * 0.38;
        float shWisp = smoothstep(0.51, 0.77, shField) * mask;
        art *= (1.0 - shWisp * 0.15);
        float wisp = smoothstep(0.50, 0.76, cField) * mask;
        if (wisp > 0.002) {
          float cLit = grain(cPos + vec3(-0.16, 0.18, 0.09)) * 0.62
                     + grain(cPos * 2.18 + vec3(2.4, -1.7, 1.3) + cWarp * 0.55 + vec3(-0.11, 0.12, 0.06)) * 0.38;
          float cRelief = clamp((cField - cLit) * 2.6 + 0.56, 0.0, 1.0);
          vec3 cloudCol = mix(vec3(0.73, 0.80, 0.85), vec3(0.96, 0.97, 0.95), cRelief);
          art = mix(art, cloudCol, wisp * 0.58);
        }
      }
    }

    float light = max(0.0, dot(normal, normalize(sunDirection)));
    vec3 fireEmit = vec3(0.0);
    if (teldrassilFire.z > 0.0 && teldrassilGlow.x > 0.0) {
      float dx = fract(uv.x - teldrassilFire.x + 0.5) - 0.5;
      float dy = uv.y - teldrassilFire.y;
      vec2 lp = vec2(dx / teldrassilFire.z, dy / teldrassilFire.w);
      if (lp.x > -9.6 && lp.x < 1.9 && lp.y > -4.2 && lp.y < 2.8) {
        float inten = teldrassilGlow.x;
        float ft = teldrassilGlow.y;
        float rCrown = length(lp);

        // 1. Charred obsidian-ash crown darkening on overview/continent zoom
        float barkNoise = grain(vec3(lp * 3.1, 1.3)) * 0.56 + grain(vec3(lp * 7.2, 4.1)) * 0.44;
        float crownMask = 1.0 - smoothstep(0.64, 1.15, rCrown + (barkNoise - 0.5) * 0.42);
        float overviewChar = crownMask * (1.0 - nativeMix * 0.88) * inten;
        if (overviewChar > 0.001) {
          float luma = dot(art, vec3(0.299, 0.587, 0.114));
          vec3 charred = vec3(0.072, 0.062, 0.058) * (0.42 + 0.90 * luma);
          art = mix(art, charred, overviewChar * 0.92);
        }

        // 2. Live flickering conflagration fronts & molten ember veins (no blown-out disc)
        if (rCrown < 1.38) {
          vec3 fPos = vec3(lp * 4.2 + vec2(ft * 0.34, ft * 0.08), ft * 0.54);
          float f1 = grain(fPos);
          float f2 = grain(fPos * 2.18 + vec3(3.1, -1.7, 0.9));
          float f3 = grain(fPos * 4.65 - vec3(1.4, 2.8, 1.6));
          float ridge1 = 1.0 - abs(f1 * 2.0 - 1.0);
          float ridge2 = 1.0 - abs(f2 * 2.0 - 1.0);
          float flameField = f1 * 0.34 + ridge1 * 0.30 + ridge2 * 0.22 + f3 * 0.14;

          // Distinct burning fronts: Darnassus western boughs, inner canopy fissures, Shadowglen rim, southern roots
          float hDarn = smoothstep(0.64, 0.04, length(lp - vec2(-0.46, 0.06)));
          float hCore = smoothstep(0.72, 0.05, length(lp - vec2(0.05, -0.05)));
          float hGlen = smoothstep(0.54, 0.04, length(lp - vec2(0.26, -0.34)));
          float hSouth = smoothstep(0.50, 0.04, length(lp - vec2(-0.08, 0.36)));
          float spots = clamp(max(max(hDarn * 0.96, hCore * 0.84), max(hGlen * 0.72, hSouth * 0.66)), 0.0, 1.0);
          float fireMask = crownMask * (0.18 + 0.88 * spots);

          float emberBed = smoothstep(0.28, 0.72, flameField + fireMask * 0.34 - 0.18) * fireMask * inten;
          float activeFlame = smoothstep(0.48, 0.82, flameField + spots * 0.28 - 0.08) * fireMask * inten;
          float hotPeak = smoothstep(0.68, 0.92, flameField + spots * 0.24) * fireMask * inten;
          // Rich glowing fronts from space; subtle flickering embers at close-up so landmark text stays crisp
          float zoomFire = mix(0.84, 0.25, nativeMix);
          vec3 flameColor = vec3(0.68, 0.08, 0.01) * emberBed * 0.78
                          + vec3(0.98, 0.36, 0.03) * activeFlame * 0.86
                          + vec3(1.00, 0.80, 0.30) * hotPeak * 0.58;
          fireEmit += flameColor * zoomFire;
        }

        // 3. Volumetric westward-sweeping billowing smoke plume into The Veiled Sea
        //    Rises WNW clearing Bloodmyst/Azuremyst Isles, then rides westward trade winds away from Icecrown.
        float along = -lp.x;
        float tPlume = clamp((along + 0.55) / 8.8, 0.0, 1.0);
        float windDrift = -0.25 * min(along, 2.3) - 0.05 * max(0.0, along - 2.3)
                          + 0.16 * smoothstep(3.4, 8.6, along);
        float meander = sin(along * 0.66 - ft * 0.20) * 0.19 * smoothstep(0.15, 2.6, along)
                      + cos(along * 1.32 - ft * 0.32) * 0.08 * smoothstep(0.45, 3.2, along);
        float spineY = windDrift + meander;
        float plumeCross = lp.y - spineY;
        float halfW = 0.58 + 2.05 * pow(tPlume, 0.80);

        // Soft cast shadow on ocean/surface shifted slightly down-right away from upper-left sun
        float shAlong = -(lp.x - 0.22);
        float shT = clamp((shAlong + 0.55) / 8.8, 0.0, 1.0);
        float shDrift = -0.25 * min(shAlong, 2.3) - 0.05 * max(0.0, shAlong - 2.3)
                        + 0.16 * smoothstep(3.4, 8.6, shAlong);
        float shMeander = sin(shAlong * 0.66 - ft * 0.20) * 0.19 * smoothstep(0.15, 2.6, shAlong);
        float shHalfW = 0.58 + 2.05 * pow(shT, 0.80);
        float shCross = (lp.y - 0.24) - (shDrift + shMeander);
        float shEnv = smoothstep(-0.65, 0.45, shAlong) * (1.0 - smoothstep(0.32, 0.96, shT))
                    * (1.0 - smoothstep(0.18, 1.05, abs(shCross) / shHalfW));
        if (shEnv > 0.002) {
          float shNoise = grain(vec3((shAlong - ft * 0.34) * 0.95, shCross * 1.15, ft * 0.08));
          float shAlpha = smoothstep(0.24, 0.72, shNoise * 0.7 + shEnv * 0.48) * shEnv * mix(0.34, 0.10, nativeMix) * inten;
          art *= (1.0 - shAlpha);
        }

        // Double domain-warped 4-octave atmospheric smoke advected smoothly westward
        if (along > -0.80 && along < 8.4 && abs(plumeCross) < halfW * 1.65) {
          float tailStretch = mix(1.18, 0.64, smoothstep(0.25, 0.92, tPlume));
          vec2 advect = vec2(along - ft * 0.34, plumeCross * 1.04);
          vec3 warpA = vec3(advect * vec2(0.78, 0.92), ft * 0.065);
          vec2 eddyA = vec2(grain(warpA) - 0.5, grain(warpA + vec3(5.2, 1.3, 2.7)) - 0.5) * (0.52 + 0.68 * tPlume);
          vec3 warpB = vec3((advect + eddyA * 0.65) * 1.85, ft * 0.11 + 3.4);
          vec2 eddyB = vec2(grain(warpB) - 0.5, grain(warpB + vec3(2.9, -4.1, 1.8)) - 0.5) * (0.24 + 0.28 * tPlume);
          vec3 sPos = vec3((advect + eddyA + eddyB) * vec2(tailStretch, 1.42), ft * 0.095 + tPlume * 0.36);
          float s1 = grain(sPos);
          float s2 = grain(sPos * 2.14 + vec3(4.3, -2.1, 1.4));
          float s3 = grain(sPos * 4.38 - vec3(1.9, 3.7, 2.2));
          float s4 = grain(sPos * 8.75 + vec3(2.5, 1.1, -3.3));
          float billow = s1 * 0.45 + s2 * 0.29 + s3 * 0.17 + s4 * 0.09;

          // Directional sunlit cumulus relief (light from upper-left -> sample slightly WNW)
          float sLit = grain(sPos + vec3(0.20, -0.22, 0.05)) * 0.60
                     + grain((sPos + vec3(0.13, -0.15, 0.0)) * 2.14 + vec3(4.3, -2.1, 1.4)) * 0.40;
          float relief = clamp((billow - sLit) * 2.85 + 0.50, 0.0, 1.0);

          float edgeWarp = (s1 - 0.5) * 0.62 * halfW + (s2 - 0.5) * 0.24 * halfW;
          float crossDist = abs(plumeCross + edgeWarp * 0.48) / halfW;
          float crossEnv = 1.0 - smoothstep(0.20, 1.12, crossDist);
          float upwindEnv = smoothstep(-0.74, 0.28, along);
          float downwindEnv = 1.0 - smoothstep(0.30, 1.0, tPlume);
          float env = upwindEnv * downwindEnv * crossEnv;
          float smokeAlpha = smoothstep(0.24, 0.72, billow * 0.94 + env * 0.44 - 0.10) * env;
          // Dramatic volumetric plume from space/continent view; lighter wisps up close so map stays readable
          float zoomSmoke = mix(0.92, 0.38, nativeMix) * inten;
          smokeAlpha = clamp(smokeAlpha * zoomSmoke, 0.0, 0.90);

          if (smokeAlpha > 0.002) {
            // Dense pyrocumulus soot -> sunlit warm ash-gray -> wispy blue-silver marine haze
            vec3 sootColor = mix(vec3(0.085, 0.075, 0.072), vec3(0.32, 0.28, 0.25), relief);
            vec3 midSmoke = mix(vec3(0.24, 0.24, 0.25), vec3(0.68, 0.64, 0.59), relief);
            vec3 farHaze = mix(vec3(0.36, 0.41, 0.46), vec3(0.63, 0.66, 0.68), relief);
            vec3 smokeCol = mix(sootColor, midSmoke, smoothstep(0.03, 0.34, tPlume));
            smokeCol = mix(smokeCol, farHaze, smoothstep(0.42, 0.92, tPlume));

            // Dense rising smoke naturally veils underlying fire slightly for real 3D depth
            fireEmit *= (1.0 - smokeAlpha * 0.42 * smoothstep(-0.2, 0.65, along));
            art = mix(art, smokeCol, smokeAlpha);

            // Flickering fiery-orange subsurface scattering illuminating the belly of the rising smoke column
            float underGlow = (1.0 - smoothstep(0.0, 0.24, tPlume)) * (1.0 - smoothstep(0.0, 1.05, abs(plumeCross) / max(halfW, 0.1)));
            float glowPulse = 0.76 + 0.24 * grain(vec3(lp * 2.8 + vec2(ft * 0.45, 0.0), ft * 0.65));
            float belly = 1.0 - relief * 0.55;
            fireEmit += vec3(0.96, 0.30, 0.04) * smokeAlpha * underGlow * glowPulse * belly * 0.72 * mix(1.0, 0.38, nativeMix);
          }
        }

        // 4. Razor-sharp wind-borne pinpoint ember sparks drifting westward out of the blaze
        if (along > -0.45 && along < 2.6 && abs(plumeCross) < halfW * 0.78) {
          vec2 eUv = vec2(along - ft * 0.68, plumeCross + sin(along * 2.4 - ft * 0.9) * 0.10) * 16.0;
          vec2 eCell = floor(eUv);
          vec2 eLocal = fract(eUv);
          float hA = hashCell(vec3(eCell, 1.7));
          float hB = hashCell(vec3(eCell, 7.3));
          float hLife = hashCell(vec3(eCell, 13.1));
          vec2 dotCenter = vec2(0.18 + 0.64 * hA, 0.18 + 0.64 * hB);
          float sparkDot = smoothstep(0.11, 0.015, length(eLocal - dotCenter));
          float twinkle = 0.5 + 0.5 * sin(ft * (3.2 + 4.5 * hLife) + hA * 6.2831);
          float sparkActive = step(0.76, hLife) * sparkDot * twinkle;
          float sparkEnv = smoothstep(-0.45, 0.18, along) * (1.0 - smoothstep(0.0, 2.6, max(0.0, along)))
                         * (1.0 - smoothstep(0.18, 0.78, abs(plumeCross) / halfW));
          fireEmit += vec3(1.0, 0.64, 0.16) * sparkActive * sparkEnv * inten * mix(0.95, 0.75, nativeMix);
        }
      }
    }

    // ── AAA Teldrassil-Grade Procedural Expansion Launch Event Invasion & Smoke VFX ──
    if (launchVfxGlobal.y > 0.5) {
      float lvTime = launchVfxGlobal.x;
      float lvCount = launchVfxGlobal.y;
      vec3 lvFireAcc = vec3(0.0);
      for (int i = 0; i < 8; i++) {
        if (float(i) >= lvCount) break;
        vec4 p = launchVfxPos[i];
        vec4 m = launchVfxMeta[i];
        if (p.z <= 0.0 || m.y <= 0.005) continue;

        float dx = fract(uv.x - p.x + 0.5) - 0.5;
        float dy = uv.y - p.y;
        vec2 lp = vec2(dx / p.z, dy / p.w);
        // Smoke drifts downwind. Moving sites (e.g. Deathwing) supply the direction opposite to their
        // travel; stationary sites keep the prevailing westward wind.
        vec2 wd = launchVfxWind[i];
        wd = dot(wd, wd) < 0.01 ? vec2(-1.0, 0.0) : normalize(wd);
        vec2 lpw = vec2(dot(lp, wd), dot(lp, vec2(wd.y, -wd.x)));
        // Fast reject covering ground scorch + long downwind volumetric smoke plume
        if (lpw.x < -1.75 || lpw.x > 6.2 || abs(lpw.y) > 2.8) continue;

        float spread = m.x;
        float inten = m.y;
        float style = m.z;
        float seed = m.w * 23.7 + float(i) * 4.13;
        float r = length(lp);

        // Bespoke AAA palette per invasion style (matching Teldrassil's grounded atmospheric realism)
        vec3 charCol   = vec3(0.048, 0.088, 0.052);  // 0: FEL (charred fel-ash)
        vec3 deepCol   = vec3(0.05, 0.42, 0.11);
        vec3 midCol    = vec3(0.24, 0.92, 0.30);
        vec3 hotCol    = vec3(0.84, 1.00, 0.62);
        vec3 sootCol   = vec3(0.065, 0.092, 0.070);
        vec3 midSmoke  = vec3(0.20, 0.27, 0.21);
        vec3 farHaze   = vec3(0.32, 0.41, 0.36);
        float smokeWeight = 0.86;

        if (style > 0.5 && style < 1.5) {
          // 1: PLAGUE / SCOURGE / BLIGHT
          charCol   = vec3(0.082, 0.115, 0.092);
          deepCol   = vec3(0.06, 0.34, 0.24);
          midCol    = vec3(0.28, 0.82, 0.52);
          hotCol    = vec3(0.74, 0.98, 0.82);
          sootCol   = vec3(0.09, 0.14, 0.115);
          midSmoke  = vec3(0.25, 0.40, 0.33);
          farHaze   = vec3(0.36, 0.49, 0.45);
          smokeWeight = 0.90;
        } else if (style > 1.5 && style < 2.5) {
          // 2: MAGMA / CATACLYSM / SHATTERING / TELDRASSIL (exact Teldrassil pyrocumulus palette)
          charCol   = vec3(0.072, 0.060, 0.055);
          deepCol   = vec3(0.68, 0.08, 0.01);
          midCol    = vec3(0.98, 0.36, 0.03);
          hotCol    = vec3(1.00, 0.80, 0.30);
          sootCol   = vec3(0.085, 0.075, 0.072);
          midSmoke  = vec3(0.26, 0.25, 0.25);
          farHaze   = vec3(0.42, 0.46, 0.50);
          smokeWeight = 0.94;
        } else if (style > 2.5 && style < 3.5) {
          // 3: ARCANE MANA BOMB (Theramore detonation)
          charCol   = vec3(0.10, 0.065, 0.17);
          deepCol   = vec3(0.34, 0.10, 0.72);
          midCol    = vec3(0.74, 0.38, 1.00);
          hotCol    = vec3(0.98, 0.90, 1.00);
          sootCol   = vec3(0.14, 0.09, 0.24);
          midSmoke  = vec3(0.38, 0.28, 0.56);
          farHaze   = vec3(0.52, 0.46, 0.68);
          smokeWeight = 0.68;
        } else if (style > 3.5 && style < 4.5) {
          // 4: VOIDSTORM / TWILIGHT CORRUPTION
          charCol   = vec3(0.044, 0.024, 0.084);
          deepCol   = vec3(0.22, 0.05, 0.52);
          midCol    = vec3(0.58, 0.22, 0.98);
          hotCol    = vec3(0.90, 0.72, 1.00);
          sootCol   = vec3(0.055, 0.028, 0.11);
          midSmoke  = vec3(0.19, 0.11, 0.34);
          farHaze   = vec3(0.32, 0.24, 0.48);
          smokeWeight = 0.88;
        } else if (style > 4.5 && style < 5.5) {
          // 5: PRIMAL ELEMENTAL STORMS
          charCol   = vec3(0.09, 0.115, 0.145);
          deepCol   = vec3(0.10, 0.38, 0.62);
          midCol    = vec3(0.42, 0.82, 1.00);
          hotCol    = vec3(1.00, 0.90, 0.58);
          sootCol   = vec3(0.12, 0.15, 0.20);
          midSmoke  = vec3(0.38, 0.44, 0.50);
          farHaze   = vec3(0.54, 0.60, 0.66);
          smokeWeight = 0.84;
        } else if (style > 5.5 && style < 6.5) {
          // 6: RADIANT ECHOES / AZERITE / SCARAB SANDS
          charCol   = vec3(0.14, 0.11, 0.06);
          deepCol   = vec3(0.58, 0.32, 0.05);
          midCol    = vec3(0.96, 0.70, 0.20);
          hotCol    = vec3(1.00, 0.96, 0.74);
          sootCol   = vec3(0.20, 0.16, 0.10);
          midSmoke  = vec3(0.54, 0.46, 0.32);
          farHaze   = vec3(0.68, 0.62, 0.48);
          smokeWeight = 0.46;
        } else if (style > 6.5) {
          // 7: FROST / SHATTERED VEIL (Shadowlands Icecrown)
          charCol   = vec3(0.065, 0.108, 0.162);
          deepCol   = vec3(0.09, 0.34, 0.68);
          midCol    = vec3(0.38, 0.82, 1.00);
          hotCol    = vec3(0.88, 0.98, 1.00);
          sootCol   = vec3(0.10, 0.15, 0.22);
          midSmoke  = vec3(0.32, 0.46, 0.58);
          farHaze   = vec3(0.50, 0.62, 0.72);
          smokeWeight = 0.72;
        }

        // 1. Organic scorched / corrupted ground crust + razor-sharp ember/fel/magma cracks (NO neon blobs!)
        float frontR = 0.28 + 0.82 * spread;
        if (r < frontR * 1.42) {
          vec2 sampleLp = lp;
          if ((style > 4.5 && style < 5.5) || (style > 3.5 && style < 4.5)) {
            float spinAng = lvTime * (style > 4.5 ? 0.52 : -0.32) + (1.2 - min(r, 1.2)) * 1.15;
            float cs = cos(spinAng);
            float sn = sin(spinAng);
            sampleLp = vec2(lp.x * cs - lp.y * sn, lp.x * sn + lp.y * cs);
          }

          float barkN = grain(vec3(sampleLp * 3.4, 1.7 + seed)) * 0.56 + grain(vec3(sampleLp * 7.8, 4.3 + seed)) * 0.44;
          float warpedR = r + (barkN - 0.5) * 0.48;
          float zoneMask = 1.0 - smoothstep(frontR * 0.58, frontR * 1.12, warpedR);

          // Rich dark volcanic/fel/necrotic scorch preserving underlying terrain luminance
          float charStrength = zoneMask * mix(0.76, 0.32, nativeMix) * inten;
          if (charStrength > 0.002) {
            float luma = dot(art, vec3(0.299, 0.587, 0.114));
            vec3 scorched = charCol * (0.44 + 0.88 * luma);
            art = mix(art, scorched, charStrength);
          }

          // High-frequency ridged flame fissures & localized fire pockets (like satellite wildfire / Teldrassil)
          vec3 fPos = vec3(sampleLp * 5.2 + vec2(lvTime * 0.32, lvTime * 0.09), lvTime * 0.50 + seed);
          float f1 = grain(fPos);
          float f2 = grain(fPos * 2.18 + vec3(3.1, -1.7, 0.9));
          float f3 = grain(fPos * 4.65 - vec3(1.4, 2.8, 1.6));
          float ridge1 = 1.0 - abs(f1 * 2.0 - 1.0);
          float ridge2 = 1.0 - abs(f2 * 2.0 - 1.0);
          // Sharp glowing veins & flickering tongues instead of solid broad glow
          float sharpVeins = pow(ridge1, 3.0) * 0.56 + pow(ridge2, 3.4) * 0.44;
          float flameField = f1 * 0.28 + ridge1 * 0.30 + ridge2 * 0.24 + f3 * 0.18;

          // Distinct irregular burning pockets inside the scorched footprint (3 offset hotspots like Teldrassil)
          float sA = smoothstep(0.60, 0.04, length(lp - vec2(-0.24, 0.12) * frontR));
          float sB = smoothstep(0.56, 0.04, length(lp - vec2(0.18, -0.16) * frontR));
          float sC = smoothstep(0.46, 0.04, length(lp - vec2(-0.04, 0.26) * frontR));
          // Thin jagged creeping firefront right along the outer scorched edge
          float creepEdge = smoothstep(0.18, 0.0, abs(warpedR - frontR * 0.84)) * smoothstep(0.42, 0.82, ridge1) * smoothstep(0.08, 0.32, spread);
          float spots = clamp(max(max(sA * 0.86, sB * 0.76), max(sC * 0.64, creepEdge * 0.74)), 0.0, 1.0);

          float pulseRing = 0.0;
          if ((style > 2.5 && style < 3.5) || (style > 5.5 && style < 6.5)) {
            float waveR = fract(lvTime * 0.38 + seed * 0.13) * frontR * 1.10;
            pulseRing = smoothstep(0.09, 0.0, abs(r - waveR)) * (1.0 - waveR / (frontR * 1.20));
          }

          float fireMask = zoneMask * (0.14 + 0.82 * spots);
          float emberBed = smoothstep(0.36, 0.76, flameField + sharpVeins * 0.38 + fireMask * 0.24 - 0.24) * fireMask * inten;
          float activeFlame = smoothstep(0.56, 0.88, flameField + sharpVeins * 0.30 + spots * 0.22 - 0.12) * fireMask * inten;
          float hotPeak = (smoothstep(0.74, 0.95, flameField + spots * 0.20) * fireMask + pulseRing * 0.72) * inten;

          float zoomFire = mix(0.72, 0.22, nativeMix);
          vec3 siteEmit = deepCol * emberBed * 0.64
                        + midCol  * activeFlame * 0.72
                        + hotCol  * hotPeak * 0.48;
          lvFireAcc += siteEmit * zoomFire;
        }

        // 2. Teldrassil-Grade Volumetric Sunlit Downwind Smoke / Miasma Plume + Cast Shadow
        float along = lpw.x;
        float plumeLen = 2.8 + 2.8 * spread;
        float tPlume = clamp((along + 0.45) / plumeLen, 0.0, 1.0);
        float windDrift = -0.22 * min(along, 1.8) - 0.04 * max(0.0, along - 1.8) + 0.12 * smoothstep(2.4, 5.4, along);
        float meander = sin(along * 0.78 - lvTime * 0.22 + seed) * 0.16 * smoothstep(0.12, 2.0, along)
                      + cos(along * 1.45 - lvTime * 0.34 + seed) * 0.06 * smoothstep(0.4, 2.6, along);
        float spineY = windDrift + meander;
        float pCross = lpw.y - spineY;
        float halfW = (0.42 + 1.32 * pow(tPlume, 0.82)) * (0.58 + 0.42 * spread);

        // Soft cast shadow on map surface shifted down-right away from upper-left sun
        float shAlong = lpw.x + 0.18;
        float shT = clamp((shAlong + 0.45) / plumeLen, 0.0, 1.0);
        float shDrift = -0.22 * min(shAlong, 1.8) - 0.04 * max(0.0, shAlong - 1.8);
        float shHalfW = (0.42 + 1.32 * pow(shT, 0.82)) * (0.58 + 0.42 * spread);
        float shCross = (lpw.y - 0.20) - shDrift;
        float shEnv = smoothstep(-0.55, 0.35, shAlong) * (1.0 - smoothstep(0.30, 0.96, shT))
                    * (1.0 - smoothstep(0.18, 1.05, abs(shCross) / max(shHalfW, 0.08)));
        if (shEnv > 0.002 && smokeWeight > 0.2) {
          float shN = grain(vec3((shAlong - lvTime * 0.32) * 0.95, shCross * 1.15, lvTime * 0.08 + seed));
          float shAlpha = smoothstep(0.24, 0.72, shN * 0.70 + shEnv * 0.46) * shEnv * mix(0.28, 0.08, nativeMix) * inten * smokeWeight;
          art *= (1.0 - shAlpha);
        }

        // Double domain-warped 4-octave atmospheric smoke advected smoothly downwind
        if (along > -0.68 && along < plumeLen && abs(pCross) < halfW * 1.55 && smokeWeight > 0.15) {
          float tailStretch = mix(1.15, 0.66, smoothstep(0.22, 0.92, tPlume));
          vec2 adv = vec2(along - lvTime * 0.32, pCross * 1.04);
          vec3 wA = vec3(adv * vec2(0.80, 0.94), lvTime * 0.065 + seed);
          vec2 eddyA = vec2(grain(wA) - 0.5, grain(wA + vec3(5.2, 1.3, 2.7)) - 0.5) * (0.46 + 0.62 * tPlume);
          vec3 wB = vec3((adv + eddyA * 0.62) * 1.82, lvTime * 0.11 + 3.4 + seed);
          vec2 eddyB = vec2(grain(wB) - 0.5, grain(wB + vec3(2.9, -4.1, 1.8)) - 0.5) * (0.22 + 0.26 * tPlume);
          vec3 sPos = vec3((adv + eddyA + eddyB) * vec2(tailStretch, 1.40), lvTime * 0.095 + tPlume * 0.34 + seed);
          float s1 = grain(sPos);
          float s2 = grain(sPos * 2.14 + vec3(4.3, -2.1, 1.4));
          float s3 = grain(sPos * 4.38 - vec3(1.9, 3.7, 2.2));
          float s4 = grain(sPos * 8.75 + vec3(2.5, 1.1, -3.3));
          float billow = s1 * 0.45 + s2 * 0.29 + s3 * 0.17 + s4 * 0.09;

          // Sunlit cumulus relief from upper-left light
          float sLit = grain(sPos + vec3(0.20, -0.22, 0.05)) * 0.60
                     + grain((sPos + vec3(0.13, -0.15, 0.0)) * 2.14 + vec3(4.3, -2.1, 1.4)) * 0.40;
          float relief = clamp((billow - sLit) * 2.85 + 0.50, 0.0, 1.0);

          float edgeWarp = (s1 - 0.5) * 0.58 * halfW + (s2 - 0.5) * 0.24 * halfW;
          float cEnv = 1.0 - smoothstep(0.18, 1.10, abs(pCross + edgeWarp * 0.46) / max(halfW, 0.08));
          float uEnv = smoothstep(-0.62, 0.24, along);
          float dEnv = 1.0 - smoothstep(0.28, 1.0, tPlume);
          float env = uEnv * dEnv * cEnv;
          float smokeAlpha = smoothstep(0.24, 0.72, billow * 0.94 + env * 0.44 - 0.10) * env;
          smokeAlpha = clamp(smokeAlpha * smokeWeight * mix(0.84, 0.34, nativeMix) * inten, 0.0, 0.84);

          if (smokeAlpha > 0.003) {
            vec3 cDark = mix(sootCol, sootCol * 2.6 + vec3(0.08), relief);
            vec3 cMid  = mix(midSmoke * 0.55, midSmoke * 1.45, relief);
            vec3 cFar  = mix(farHaze * 0.65, farHaze * 1.25, relief);
            vec3 sCol = mix(cDark, cMid, smoothstep(0.04, 0.36, tPlume));
            sCol = mix(sCol, cFar, smoothstep(0.44, 0.92, tPlume));

            // Dense rising smoke naturally veils underlying fire for true 3D depth
            lvFireAcc *= (1.0 - smokeAlpha * 0.44 * smoothstep(-0.18, 0.58, along));
            art = mix(art, sCol, smokeAlpha);

            // Subtle flickering subsurface scattering lighting ONLY the belly of the base smoke column
            float under = (1.0 - smoothstep(0.0, 0.24, tPlume)) * (1.0 - smoothstep(0.0, 1.0, abs(pCross) / max(halfW, 0.1)));
            float flicker = 0.76 + 0.24 * grain(vec3(lp * 2.8 + vec2(lvTime * 0.45, 0.0), lvTime * 0.62 + seed));
            lvFireAcc += midCol * smokeAlpha * under * flicker * (1.0 - relief * 0.55) * 0.58 * mix(1.0, 0.32, nativeMix);
          }
        }

        // 3. Razor-sharp wind-borne pinpoint ember / fel sparks drifting out of the blaze
        if (along > -0.40 && along < plumeLen * 0.68 && abs(pCross) < halfW * 0.76) {
          vec2 eUv = vec2(along - lvTime * 0.66, pCross + sin(along * 2.4 - lvTime * 0.88 + seed) * 0.09) * 16.0;
          vec2 eCell = floor(eUv);
          vec2 eLoc = fract(eUv);
          float hA = hashCell(vec3(eCell, 1.7 + float(i)));
          float hB = hashCell(vec3(eCell, 7.3 + float(i)));
          float hL = hashCell(vec3(eCell, 13.1 + float(i)));
          float sparkDot = smoothstep(0.11, 0.015, length(eLoc - vec2(0.18 + 0.64 * hA, 0.18 + 0.64 * hB)));
          float twinkle = 0.5 + 0.5 * sin(lvTime * (3.2 + 4.4 * hL) + hA * 6.2831);
          float sparkActive = step(0.78, hL) * sparkDot * twinkle;
          float sparkEnv = smoothstep(-0.40, 0.16, along) * (1.0 - smoothstep(0.0, plumeLen * 0.68, max(0.0, along)))
                         * (1.0 - smoothstep(0.18, 0.76, abs(pCross) / max(halfW, 0.1)));
          lvFireAcc += mix(midCol, hotCol, 0.55) * sparkActive * sparkEnv * inten * mix(0.88, 0.65, nativeMix);
        }
      }
      // Soft filmic rolloff prevents overlapping nearby zones from blowing out into clipped neon soup
      fireEmit += lvFireAcc / (vec3(1.0) + lvFireAcc * 0.68);
    }

    vec3 lit = art * (0.49 + 0.62 * light) + fireEmit;
    float edge = pow(1.0 - z, 3.0);
    vec3 rim = dream ? mix(vec3(0.08, 0.28, 0.17), vec3(0.30, 0.76, 0.49), light)
                     : mix(vec3(0.10, 0.23, 0.28), vec3(0.39, 0.66, 0.65), light);
    if (launchVfxGlobal.z > 0.5) {
      rim = mix(rim, launchVfxWash * (0.42 + 0.58 * light), 0.28);
    }
    gl_FragColor = vec4(mix(lit, rim, edge * 0.67), 1.0);
  }
`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) || 'Globe shader could not compile');
  }
  return shader;
}

function gpuSurface(canvas, options = {}) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false });
  if (!gl) return null;
  const [left, top, width, height] = textureBounds;
  const cap = polarPigment();
  const cacheTextures = Boolean(options.cacheTextures);
  const textureCache = cacheTextures ? new Map() : null;
  let program;
  let quad;
  let attribute;
  let locations;
  let whirlpoolLocation;
  let textures;
  let rects;
  let layerVisibility;
  let viewportWidth = 0;
  let viewportHeight = 0;
  let detailLayers = [];
  let nativeReveal;
  let hasCity = false;
  let lastImages = [];
  let monumentPass;
  let monumentPass3d;
  let savedTextureArgs = null;
  let savedBaseImage = null;
  let savedCityLayer = null;
  let nativeRectNorm = null;
  let cityRectNorm = null;
  let detailRectsNorm = [];
  let detailTrimmed = [0, 0, 0];
  let savedCloudMode = 0;
  let savedFogBand = defaultRetailFogBand;
  let savedWhirlpool = whirlpoolTexture;
  let terrain3d = null;
  let supportsTerrain = true;
  let contextLost = false;
  let lostAt = 0;
  let disposed = false;

  function makeTexture(index, name) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + index);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (name) gl.uniform1i(gl.getUniformLocation(program, name), index);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([41, 79, 88, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    return texture;
  }

  function initGl() {
    supportsTerrain = true;
    program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Globe shader could not link');
    gl.useProgram(program);
    quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    attribute = gl.getAttribLocation(program, 'position');
    gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(attribute);
    locations = Object.fromEntries(['center', 'radius', 'pitch', 'yaw', 'phase', 'cloudMode', 'cloudTime', 'fogBand', 'orbitalClouds', 'trimmed', 'sunDirection', 'nativeRect', 'nativeMix', 'cityRect', 'cityMix', 'teldrassilFire', 'teldrassilGlow', 'launchVfxPos', 'launchVfxMeta', 'launchVfxWind', 'launchVfxGlobal', 'launchVfxWash'].map(name => [name, gl.getUniformLocation(program, name)]));
    whirlpoolLocation = gl.getUniformLocation(program, 'whirlpool');
    gl.uniform4fv(whirlpoolLocation, whirlpoolTexture);
    textures = ['atlas', ...detailSlots.map(slot => slot + 'Map'), 'nativeMap', 'cityMap', 'polarMap'].map((name, index) => makeTexture(index, name));
    rects = detailSlots.map(slot => gl.getUniformLocation(program, slot + 'Rect'));
    layerVisibility = gl.getUniformLocation(program, 'layers');
    lastImages = [];
    textureCache?.clear();
    monumentPass = null;
    monumentPass3d = null;
    viewportWidth = 0;
    viewportHeight = 0;
  }

  function bindCachedImage(index, image, premultiply) {
    gl.activeTexture(gl.TEXTURE0 + index);
    if (!image) {
      gl.bindTexture(gl.TEXTURE_2D, textures[index]);
      return;
    }
    const cached = textureCache.get(image);
    if (cached && cached.premultiply === premultiply) {
      textureCache.delete(image);
      textureCache.set(image, cached);
      gl.bindTexture(gl.TEXTURE_2D, cached.tex);
      return;
    }
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    if (cached) gl.deleteTexture(cached.tex);
    textureCache.set(image, { tex, premultiply });
    if (textureCache.size > 16) {
      const oldestKey = textureCache.keys().next().value;
      const oldest = textureCache.get(oldestKey);
      textureCache.delete(oldestKey);
      if (oldest?.tex) gl.deleteTexture(oldest.tex);
    }
  }

  function applyTexture(base, details = [], world, vortex = whirlpoolTexture, band = defaultRetailFogBand, native) {
    savedBaseImage = base;
    savedFogBand = band;
    savedWhirlpool = vortex;
    gl.uniform2fv(locations.fogBand, band);
    gl.uniform4fv(whirlpoolLocation, vortex);
    const inputs = [base, ...detailSlots.map((_, index) => details[index]?.image), native?.image, undefined, cap];
    inputs.forEach((image, index) => {
      if (index === citySlot) return;
      const premultiply = index === nativeSlot;
      if (textureCache) {
        bindCachedImage(index, image, premultiply);
        return;
      }
      if (!image || image === lastImages[index]) return;
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, textures[index]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      lastImages[index] = image;
    });
    detailLayers = details;
    nativeReveal = native?.reveal;
    if (native) {
      const [x, y, w, h] = native.rect;
      gl.uniform4f(locations.nativeRect, (x - left) / width, (y - top) / height, w / width, h / height);
    }
    detailTrimmed = detailSlots.map((_, index) => Number(Boolean(details[index]?.masked)));
    nativeRectNorm = native ? [(native.rect[0] - left) / width, (native.rect[1] - top) / height, native.rect[2] / width, native.rect[3] / height] : null;
    detailRectsNorm = details.map(d => d?.rect ? [(d.rect[0] - left) / width, (d.rect[1] - top) / height, d.rect[2] / width, d.rect[3] / height] : [0, 0, 1, 1]);
    gl.uniform3f(locations.trimmed, ...detailTrimmed);
    savedCloudMode = world === 'emerald-dream' ? 4 : world === 'draenor' ? 1 :
      world === 'unexplored' ? 2 : world === 'retail-unexplored' ? 3 : 0;
    gl.uniform1f(locations.cloudMode, savedCloudMode);
    details.forEach(({ rect: [x, y, w, h] }, index) =>
      gl.uniform4f(rects[index], (x - left) / width, (y - top) / height, w / width, h / height));
  }

  function applyCity(layer) {
    if (!layer) {
      hasCity = false;
      return;
    }
    hasCity = true;
    const [x, y, w, h] = layer.rect;
    cityRectNorm = [(x - left) / width, (y - top) / height, w / width, h / height];
    gl.uniform4f(locations.cityRect, (x - left) / width, (y - top) / height, w / width, h / height);
    if (layer.image && layer.image !== lastImages[citySlot]) {
      gl.activeTexture(gl.TEXTURE0 + citySlot);
      gl.bindTexture(gl.TEXTURE_2D, textures[citySlot]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layer.image);
      lastImages[citySlot] = layer.image;
    }
  }

  initGl();

  const onLost = event => {
    if (disposed) return;
    event.preventDefault();
    contextLost = true;
    lostAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    monumentPass = null;
    monumentPass3d = null;
    terrain3d?.dispose?.();
    terrain3d = null;
    textureCache?.clear();
    lastImages = [];
    options.onContextLost?.();
  };

  const onRestored = () => {
    if (disposed) return;
    try {
      initGl();
      contextLost = false;
      lostAt = 0;
      if (savedTextureArgs) applyTexture(...savedTextureArgs);
      if (savedCityLayer) applyCity(savedCityLayer);
      options.onContextRestored?.();
    } catch {
      contextLost = true;
    }
  };

  canvas.addEventListener?.('webglcontextlost', onLost, false);
  canvas.addEventListener?.('webglcontextrestored', onRestored, false);

  return {
    canvas,
    get supportsTerrain() { return supportsTerrain; },
    texture(base, details = [], world, vortex = whirlpoolTexture, band = defaultRetailFogBand, native) {
      savedTextureArgs = [base, details, world, vortex, band, native];
      detailLayers = details;
      nativeReveal = native?.reveal;
      if (contextLost || gl.isContextLost()) return;
      applyTexture(base, details, world, vortex, band, native);
    },
    city(layer) {
      savedCityLayer = layer;
      hasCity = Boolean(layer);
      if (contextLost || gl.isContextLost()) return;
      applyCity(layer);
    },
    isLost: () => contextLost || gl.isContextLost(),
    lostSince: () => lostAt,
    dispose() {
      if (disposed) return;
      disposed = true;
      canvas.removeEventListener?.('webglcontextlost', onLost, false);
      canvas.removeEventListener?.('webglcontextrestored', onRestored, false);
      textureCache?.clear();
      monumentPass = null;
    monumentPass3d = null;
      terrain3d?.dispose?.();
      terrain3d = null;
      try {
        if (!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        /* ignore */
      }
    },
    sampleElevation(regionId, u, v) {
      return terrain3d?.sampleElevation?.(regionId, u, v) || 0;
    },
    draw(width, height, center, radius, view, phase, time, sun = defaultSun, sword, sharpDetail = false, cityMix = 0, fire, fireTime = 0, monuments = null, monumentOptions = null, orbitalClouds = null, earth3d = null, launchVfx = null) {
      if (contextLost || gl.isContextLost()) return null;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const pixelWidth = Math.max(1, Math.round(width * ratio));
      const pixelHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight || viewportWidth !== pixelWidth || viewportHeight !== pixelHeight) {
        if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
        if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
        gl.viewport(0, 0, pixelWidth, pixelHeight);
        viewportWidth = pixelWidth;
        viewportHeight = pixelHeight;
      }
      const use3DTerrain = Boolean(
        earth3d && (
          Math.abs(earth3d.tilt || 0) > 0.001
          || Math.abs(earth3d.bearing || 0) > 0.001
          || earth3d.basemap === 'minimap'
          || Boolean(earth3d.flightCamera)
        )
      );
      if (use3DTerrain && supportsTerrain && !terrain3d) {
        try {
          terrain3d = createTerrain3DRenderer(gl, { onDemReady: earth3d.onDemReady });
        } catch {
          // Some GPUs link the painted globe but reject the larger terrain shader.
          if (gl.isContextLost()) return null;
          supportsTerrain = false;
          options.onTerrainUnavailable?.();
        }
      }
      if (use3DTerrain && terrain3d) {
        const atlasTex = textureCache && savedBaseImage ? textureCache.get(savedBaseImage)?.tex : textures[0];
        const flightCam = earth3d.flightCamera || null;
        terrain3d.draw({
          width,
          height,
          center,
          radius,
          view,
          tilt: earth3d.tilt || 0,
          bearing: earth3d.bearing || 0,
          regionId: earth3d.regionId || null,
          regionRect: earth3d.regionRect || null,
          worldMinimapRegions: earth3d.worldMinimapRegions || null,
          basemap: earth3d.basemap || 'artwork',
          colorTexture: atlasTex || textures[0],
          colorImage: savedBaseImage || null,
          overlays: {
            layers: detailSlots.map((_, index) => detailLayers[index] ? layerFade(view.scale, detailLayers[index], index) : 0),
            rects: detailRectsNorm,
            trimmed: detailTrimmed,
            nativeRect: nativeRectNorm,
            nativeMix: nativeReveal ? nativeOpacity(view.scale, nativeReveal, sharpDetail) : 0,
            cityRect: cityRectNorm,
            cityMix: hasCity ? Math.max(0, Math.min(1, cityMix)) : 0,
          },
          sun,
          cloudMode: savedCloudMode,
          cloudTime: time,
          fogBand: savedFogBand,
          orbitalClouds,
          whirlpool: savedWhirlpool,
          whirlpoolPhase: phase,
          maelstrom: earth3d.maelstrom || null,
          fire,
          fireTime,
          flightCamera: flightCam,
          clearColor: true,
          pixelRatio: ratio,
        });
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(attribute);
        // Placed 3D models ride the same tilt/bearing/perspective/relief (or unified 3D flight) camera as the terrain.
        const poseMonuments = monuments && monuments.length
          ? monuments
          : sword
            ? [{ id: SWORD_SHOWCASE_ID, showcaseId: SWORD_SHOWCASE_ID, site: sword, placement: SWORD_PLACEMENT }]
            : null;
        if (poseMonuments?.length) {
          const animTime = monumentOptions?.animTimeMs ?? 0;
          const elevationScale = flightCam
            ? (Number.isFinite(flightCam.elevationScale) ? flightCam.elevationScale : 0.0045)
            : computeElevationScale(view.scale, earth3d.tilt || 0);
          const drawItems = [];
          for (const item of poseMonuments) {
            const u = (item.site[0] - textureBounds[0]) / textureBounds[2];
            const v = (item.site[1] - textureBounds[1]) / textureBounds[3];
            const elev = terrain3d?.sampleElevation?.(earth3d.regionId || null, u, v) || 0;
            if (flightCam) {
              const frame = monumentFrameOnFlight(item.site, view, {
                ...flightCam,
                elevation: elev,
                elevationScale,
              }, item.placement, animTime);
              if (!frame) continue;
              drawItems.push({ ...item, frame });
            } else {
              const frame = monumentFrameOnPose(item.site, view, {
                tilt: earth3d.tilt || 0,
                bearing: earth3d.bearing || 0,
                radius,
                height,
                elevation: elev,
                elevationScale,
              }, item.placement, animTime);
              if (!frame) continue;
              const sx = center[0] + frame.radial[0] * radius;
              const sy = center[1] - frame.radial[1] * radius;
              const pad = radius * Math.max(0.24, (frame.screenHeight ?? frame.height) * 1.8);
              if (sx + pad < 0 || sx - pad > width || sy + pad < 0 || sy - pad > height) continue;
              drawItems.push({ ...item, frame });
            }
          }
          if (drawItems.length) {
            monumentPass3d ??= createMonumentPass(gl, compile, { sphereClip: false, zScale: 0.45, premultiplied: false });
            let activeMonumentSun = sun;
            if (flightCam) {
              const baseSun = sun || defaultSun;
              const hdg = Number(flightCam.heading) || 0;
              const cb = Math.cos(hdg);
              const sb = Math.sin(hdg);
              const sbx = baseSun[0] * cb - baseSun[1] * sb;
              const sby = baseSun[0] * sb + baseSun[1] * cb;
              activeMonumentSun = [sbx, baseSun[2], -sby];
            }
            const res = monumentPass3d(
              drawItems,
              [center[0] * ratio, center[1] * ratio],
              radius * ratio,
              pixelWidth,
              pixelHeight,
              activeMonumentSun,
              monumentOptions?.nowMs ?? (typeof performance !== 'undefined' ? performance.now() : 0),
              monumentOptions?.hoveredId || null,
              monumentOptions?.onReady || null,
              flightCam,
            );
            gl.useProgram(program);
            gl.bindBuffer(gl.ARRAY_BUFFER, quad);
            gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(attribute);
            return res;
          }
        }
        return null;
      }
      gl.uniform2f(locations.center, center[0] * ratio, pixelHeight - center[1] * ratio);
      gl.uniform1f(locations.radius, radius * ratio);
      gl.uniform1f(locations.yaw, view.yaw);
      gl.uniform1f(locations.phase, phase);
      gl.uniform1f(locations.cloudTime, time);
      gl.uniform2f(locations.orbitalClouds, orbitalClouds ? orbitalClouds[0] : 0, orbitalClouds ? orbitalClouds[1] : 0);
      gl.uniform3fv(locations.sunDirection, sun);
      gl.uniform3f(layerVisibility, ...detailSlots.map((_, index) => detailLayers[index] ? layerFade(view.scale, detailLayers[index], index) : 0));
      gl.uniform1f(locations.nativeMix, nativeReveal ? nativeOpacity(view.scale, nativeReveal, sharpDetail) : 0);
      gl.uniform1f(locations.cityMix, hasCity ? Math.max(0, Math.min(1, cityMix)) : 0);
      gl.uniform4f(locations.teldrassilFire, fire ? fire.u : 0, fire ? fire.v : 0, fire ? fire.rx : 0, fire ? fire.ry : 0);
      gl.uniform2f(locations.teldrassilGlow, fire ? fire.intensity : 0, fireTime);
      if (locations.launchVfxGlobal) {
        if (launchVfx && launchVfx.count > 0) {
          gl.uniform4fv(locations.launchVfxPos, launchVfx.pos);
          gl.uniform4fv(locations.launchVfxMeta, launchVfx.meta);
          if (locations.launchVfxWind) gl.uniform2fv(locations.launchVfxWind, launchVfx.wind || new Float32Array(16));
          gl.uniform3fv(locations.launchVfxGlobal, launchVfx.global);
          gl.uniform3fv(locations.launchVfxWash, launchVfx.washColor);
        } else {
          gl.uniform3f(locations.launchVfxGlobal, 0, 0, 0);
        }
      }
      gl.uniform2f(locations.pitch, Math.cos(view.pitch), Math.sin(view.pitch));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      const monumentList = monuments && monuments.length
        ? monuments
        : sword
          ? [{ id: SWORD_SHOWCASE_ID, showcaseId: SWORD_SHOWCASE_ID, site: sword, placement: SWORD_PLACEMENT }]
          : null;
      if (monumentList && monumentList.length) {
        const nowMs = monumentOptions?.nowMs ?? (typeof performance !== 'undefined' ? performance.now() : 0);
        const animTime = monumentOptions?.animTimeMs ?? 0;
        const drawItems = [];
        for (let i = 0; i < monumentList.length; i++) {
          const item = monumentList[i];
          const frame = monumentFrameOnSphere(item.site, view, item.placement, animTime);
          if (!frame) continue;
          const sx = center[0] + frame.radial[0] * radius;
          const sy = center[1] - frame.radial[1] * radius;
          const pad = radius * Math.max(0.18, frame.height * 1.6);
          if (sx + pad < 0 || sx - pad > width || sy + pad < 0 || sy - pad > height) continue;
          drawItems.push({ ...item, frame });
        }
        if (drawItems.length) {
          monumentPass ??= createMonumentPass(gl, compile, { sphereClip: true, zScale: 0.55, premultiplied: false });
          const res = monumentPass(
            drawItems,
            [center[0] * ratio, center[1] * ratio],
            radius * ratio,
            pixelWidth,
            pixelHeight,
            sun,
            nowMs,
            monumentOptions?.hoveredId || null,
            monumentOptions?.onReady || null,
          );
          gl.useProgram(program);
          gl.bindBuffer(gl.ARRAY_BUFFER, quad);
          gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
          gl.enableVertexAttribArray(attribute);
          return res;
        }
      }
      return null;
    },
  };
}

// Software sphere rendering keeps the same camera and hit targets when WebGL
// is unavailable, for example in a browser with graphics acceleration disabled.
function softwareSurface(canvas, { cacheTextures = false } = {}) {
  const context = canvas.getContext('2d');
  const scratch = document.createElement('canvas');
  const source = scratch.getContext('2d', { willReadFrequently: true });
  const previewTextures = cacheTextures ? new WeakMap() : null;
  const cap = polarPigment();
  const capPixels = cap.getContext('2d').getImageData(0, 0, cap.width, cap.height).data;
  let texture;
  let frame;
  let vortex = whirlpoolTexture;
  let baseImage;
  let detailLayers = [];
  let blendKey;
  let cloudWorld;
  let nativeTexture;
  let nativePixels;
  let cityTexture;
  let cityPixels;
  let band = defaultRetailFogBand;
  return {
    canvas,
    supportsTerrain: false,
    texture(base, details = [], world, whirlpool = whirlpoolTexture, fogBand = defaultRetailFogBand, native) {
      band = fogBand;
      vortex = whirlpool;
      baseImage = base;
      detailLayers = details;
      blendKey = null;
      cloudWorld = world;
      if (nativeTexture !== native) {
        nativeTexture = native;
        const image = native?.image;
        nativePixels = image?.getContext('2d').getImageData(0, 0, image.width, image.height).data;
      }
    },
    city(layer) {
      if (cityTexture !== layer) {
        cityTexture = layer;
        const image = layer?.image;
        cityPixels = image?.getContext('2d').getImageData(0, 0, image.width, image.height).data;
      }
    },
    frameInterval: 80,
    draw(width, height, center, radius, view, phase, time = 0, sun = defaultSun, sword, sharpDetail = false, cityMix = 0, fire, fireTime = 0, monuments = null, monumentOptions = null, orbitalClouds = null) {
      const fades = detailLayers.map((detail, index) => Math.round(layerFade(view.scale, detail, index) * 8) / 8);
      if (baseImage && fades.join() !== blendKey) {
        blendKey = fades.join();
        const layers = detailLayers.map((layer, index) => ({ ...layer, opacity: fades[index] }))
          .filter(layer => layer.opacity > 0);
        // A single software renderer alternates between the Worlds cards.
        // Keep a small readback per preview instead of copying full maps per frame.
        const key = layers.length ? detailLayers : baseImage;
        texture = previewTextures?.get(key);
        if (!texture || texture.base !== baseImage || texture.blend !== blendKey) {
          const image = layers.length ? composeChart(baseImage, layers) : baseImage;
          const scale = cacheTextures ? Math.min(1, 1024 / image.width) : 1;
          scratch.width = Math.max(1, Math.round(image.width * scale));
          scratch.height = Math.max(1, Math.round(image.height * scale));
          source.drawImage(image, 0, 0, scratch.width, scratch.height);
          texture = {
            base: baseImage, blend: blendKey, width: scratch.width, height: scratch.height,
            pixels: source.getImageData(0, 0, scratch.width, scratch.height).data,
          };
          previewTextures?.set(key, texture);
        }
      }
      const pixels = texture?.pixels;
      const nativeFade = nativeTexture ? nativeOpacity(view.scale, nativeTexture.reveal, sharpDetail) : 0;
      const ratio = Math.min(1, (nativeFade ? 820 : 520) / Math.max(width, height));
      const w = Math.max(1, Math.round(width * ratio));
      const h = Math.max(1, Math.round(height * ratio));
      if (!frame || canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        frame = context.createImageData(w, h);
      }
      const [left, top, span, depth] = textureBounds;
      const data = frame.data;
      const [vortexX, vortexY, radiusX, radiusY] = vortex;
      const pitchCosine = Math.cos(view.pitch);
      const pitchSine = Math.sin(view.pitch);
      const dream = cloudWorld === 'emerald-dream';
      const retailFog = cloudWorld === 'retail-unexplored';
      const fog = cloudWorld === 'unexplored' || retailFog && retailFogVisible(view.yaw, band);
      const orbitalMix = !dream && (cloudWorld === 'unexplored' || retailFog) && orbitalClouds ? orbitalClouds[0] : 0;
      const orbitalWind = orbitalClouds ? -orbitalClouds[1] * 0.022 : 0;
      const [fogCenter, fogRadius] = band;
      const driftX = Math.cos(time * tau);
      const driftY = Math.sin(time * tau);
      data.fill(0);
      for (let row = 0; row < h; row++) {
        const y = (center[1] - row / ratio) / radius;
        if (Math.abs(y) > 1.11) continue;
        for (let column = 0; column < w; column++) {
          const x = (column / ratio - center[0]) / radius;
          const outside = x * x + y * y;
          if (outside > 1.24) continue;
          const i = (row * w + column) * 4;
          if (outside > 1) {
            data[i] = dream ? 59 : 77;
            data[i + 1] = dream ? 217 : 156;
            data[i + 2] = dream ? 125 : 168;
            data[i + 3] = 110 * Math.exp(-40 * (Math.sqrt(outside) - 1));
            continue;
          }
          const z = Math.sqrt(1 - outside);
          const light = Math.max(0, -.43 * x + .55 * y + .7 * z);
          let red = 41;
          let green = 79;
          let blue = 88;
          let emitR = 0, emitG = 0, emitB = 0;
          if (pixels) {
            const north = y * pitchCosine + z * pitchSine;
            const point = unprojectSphere(x, y, view, pitchCosine, pitchSine);
            let u = (point[0] - left) / span;
            let v = (point[1] - top) / depth;
            let foam = 0;
            if (phase >= 0 && Math.abs(u - vortexX) < radiusX && Math.abs(v - vortexY) < radiusY) {
              const dx = (u - vortexX) / radiusX;
              const dy = (v - vortexY) / radiusY;
              const distance = Math.hypot(dx, dy);
              if (distance < 1) {
                const falloff = Math.min(1, (1 - distance) / .32, distance / .18);
                const turn = Math.atan2(dy, dx) * 3 + distance * 15 - phase;
                const current = Math.sin(turn);
                u -= dy * radiusX * current * .07 * falloff;
                v += dx * radiusY * current * .07 * falloff;
                foam = ((.5 + .5 * current) ** 3 - .24) * 33 * falloff;
              }
            }
            const tx = Math.max(0, Math.min(texture.width - 1, Math.floor(u * texture.width)));
            const ty = Math.max(0, Math.min(texture.height - 1, Math.floor(v * texture.height)));
            const pixel = (ty * texture.width + tx) * 4;
            red = pixels[pixel] + foam * .8;
            green = pixels[pixel + 1] + foam * .92;
            blue = pixels[pixel + 2] + foam * .96;
            if (nativeFade) {
              const [nx, ny, nw, nh] = nativeTexture.rect;
              const localX = point[0] + span * Math.round((nx + nw / 2 - point[0]) / span);
              const px = (localX - nx) / nw;
              const py = (point[1] - ny) / nh;
              if (px >= 0 && px < 1 && py >= 0 && py < 1) {
                const { width: sourceWidth, height: sourceHeight } = nativeTexture.image;
                const localPixel = (Math.floor(py * sourceHeight) * sourceWidth + Math.floor(px * sourceWidth)) * 4;
                const weight = nativeFade * nativePixels[localPixel + 3] / 255;
                red += (nativePixels[localPixel] - red) * weight;
                green += (nativePixels[localPixel + 1] - green) * weight;
                blue += (nativePixels[localPixel + 2] - blue) * weight;
              }
            }
            if (cityMix > 0 && cityTexture && cityPixels) {
              const [cx, cy, cw, ch] = cityTexture.rect;
              const localX = point[0] + span * Math.round((cx + cw / 2 - point[0]) / span);
              const px = (localX - cx) / cw;
              const py = (point[1] - cy) / ch;
              if (px >= 0 && px < 1 && py >= 0 && py < 1) {
                const { width: sourceWidth, height: sourceHeight } = cityTexture.image;
                const localPixel = (Math.floor(py * sourceHeight) * sourceWidth + Math.floor(px * sourceWidth)) * 4;
                const weight = Math.min(1, cityMix) * cityPixels[localPixel + 3] / 255;
                red += (cityPixels[localPixel] - red) * weight;
                green += (cityPixels[localPixel + 1] - green) * weight;
                blue += (cityPixels[localPixel + 2] - blue) * weight;
              }
            }
            const polar = Math.abs(north);
            const capMix = polar > polarBlend[0] ? smoothStep(polarBlend[0], polarBlend[1], polar) : 0;
            if (capMix > 0) {
              const latitude = Math.asin(Math.max(-1, Math.min(1, north)));
              const capX = Math.min(cap.width - 1, Math.max(0, Math.floor(u * cap.width)));
              const capY = Math.round((.5 - latitude / Math.PI) * (cap.height - 1));
              const pigment = (capY * cap.width + capX) * 4;
              const pole = north > 0 ? 0 : 1;
              const edgeY = Math.round((pole ? 1 - chartEdgeLatitude : chartEdgeLatitude) * (cap.height - 1));
              const capEdge = (edgeY * cap.width + Math.floor(cap.width / 2)) * 4;
              const atlasEdge = (pole * (texture.height - 1) * texture.width + Math.floor(texture.width / 2)) * 4;
              red += (pixels[atlasEdge] + capPixels[pigment] - capPixels[capEdge] - red) * capMix;
              green += (pixels[atlasEdge + 1] + capPixels[pigment + 1] - capPixels[capEdge + 1] - green) * capMix;
              blue += (pixels[atlasEdge + 2] + capPixels[pigment + 2] - capPixels[capEdge + 2] - blue) * capMix;
            }
            let fogCoverage = 0;
            if (dream) {
              const longitude = u * tau;
              const latitude = Math.asin(Math.max(-1, Math.min(1, north)));
              const curve = Math.sin(latitude * 9 + longitude * 2 + driftX) * 1.8;
              const folds = .5 + .26 * Math.sin(longitude * 6 - latitude * 8 + curve + driftY)
                + .14 * Math.sin(longitude * 13 + latitude * 22 + curve)
                + .08 * Math.cos(longitude * 24 - latitude * 41 + driftX);
              const mist = .39 * smoothStep(.43, .82, .5 + (folds - .5) * (1 - capMix));
              red += (135 - red) * mist;
              green += (245 - green) * mist;
              blue += (181 - blue) * mist;
            } else if (fog) {
              const longitude = Math.PI - u * tau;
              const offset = Math.abs(u - fogCenter);
              const latitude = Math.asin(Math.max(-1, Math.min(1, north)));
              const coverage = retailFog
                ? (1 - smoothStep(fogRadius * .58, fogRadius, Math.min(offset, 1 - offset))) *
                  (1 - smoothStep(.83, .98, polar))
                : Math.max(smoothStep(.78, .99, polar), smoothStep(-.18, .64, -Math.cos(latitude) * Math.cos(longitude)));
              fogCoverage = coverage;
              if (coverage > 0) {
                const folds = .54 + .23 * Math.sin(longitude * 13 + latitude * 8 + driftX)
                  + .14 * Math.sin(longitude * 27 - latitude * 15 + driftY * 1.5)
                  + .09 * Math.sin(longitude * 44 + latitude * 19 + driftX + driftY);
                const shroud = (.34 + .66 * smoothStep(.24, .76, .54 + (folds - .54) * (1 - capMix))) * coverage;
                const opacity = .78 * shroud;
                red += (220 - red) * opacity;
                green += (223 - green) * opacity;
                blue += (216 - blue) * opacity;
              }
            }
            if (orbitalMix > .001) {
              const lon = u * tau + orbitalWind;
              const lat = Math.asin(Math.max(-1, Math.min(1, north)));
              const twist = lon + Math.sin(north * 5.2) * .32;
              const cField = .5 + .26 * Math.sin(twist * 4 + lat * 6 + Math.sin(twist * 2 - lat * 4) * 1.1)
                + .15 * Math.cos(twist * 9 - lat * 12)
                + .09 * Math.sin(twist * 17 + lat * 21);
              const wisp = smoothStep(.52, .78, cField) * (1 - fogCoverage * .42) * orbitalMix;
              if (wisp > .002) {
                const opacity = wisp * .54;
                red += (238 - red) * opacity;
                green += (242 - green) * opacity;
                blue += (239 - blue) * opacity;
              }
            }
            if (fire) {
              let fdx = u - fire.u;
              fdx -= Math.floor(fdx + .5);
              const fdy = v - fire.v;
              const lpx = fdx / fire.rx;
              const lpy = fdy / fire.ry;
              if (lpx > -9.6 && lpx < 1.9 && lpy > -4.2 && lpy < 2.8) {
                const rCrown = Math.hypot(lpx, lpy);
                const crown = 1 - smoothStep(.64, 1.15, rCrown);
                if (crown > 0) {
                  const charAmt = crown * (1 - nativeFade * .88) * fire.intensity * .92;
                  const luma = .299 * red + .587 * green + .114 * blue;
                  red += (20 * (.42 + luma / 255) - red) * charAmt;
                  green += (16 * (.42 + luma / 255) - green) * charAmt;
                  blue += (15 * (.42 + luma / 255) - blue) * charAmt;
                  const flick = .5 + .3 * Math.sin(lpx * 8 + fireTime * 2.4) * Math.cos(lpy * 7 - fireTime * 1.9);
                  const live = crown * flick * fire.intensity * (.82 - nativeFade * .58);
                  emitR += 235 * live;
                  emitG += 92 * live * live;
                  emitB += 14 * live * live;
                }
                const along = -lpx;
                const tPlume = Math.max(0, Math.min(1, (along + .55) / 8.8));
                const windDrift = -.25 * Math.min(along, 2.3) - .05 * Math.max(0, along - 2.3)
                  + .16 * smoothStep(3.4, 8.6, along);
                const spineY = windDrift + Math.sin(along * .66 - fireTime * .20) * .18 * smoothStep(.15, 2.6, along);
                const cross = lpy - spineY;
                const halfW = .58 + 2.05 * Math.pow(tPlume, .80);
                const env = smoothStep(-.74, .28, along) * (1 - smoothStep(.30, 1, tPlume)) * (1 - smoothStep(.20, 1.12, Math.abs(cross) / halfW));
                if (env > .01) {
                  const puff = .55 + .25 * Math.sin((along - fireTime * .34) * 3.1 + cross * 2.4) + .2 * Math.cos((along - fireTime * .34) * 5.7 - cross * 4.2);
                  const sa = Math.min(.88, env * puff * fire.intensity * (.90 - nativeFade * .52));
                  const sg = 52 + 95 * tPlume;
                  red += (sg + 8 - red) * sa;
                  green += (sg + 4 - green) * sa;
                  blue += (sg + 7 * tPlume - blue) * sa;
                  const ug = (1 - smoothStep(0, .24, tPlume)) * sa;
                  emitR += 205 * ug;
                  emitG += 64 * ug;
                  emitB += 10 * ug;
                }
              }
            }
          }
          const shade = .49 + .62 * light;
          const rim = (1 - z) ** 3 * .67;
          data[i] = Math.min(255, red * shade * (1 - rim) + emitR * (1 - rim) + (dream ? 20 + 56 * light : 26 + 75 * light) * rim);
          data[i + 1] = Math.min(255, green * shade * (1 - rim) + emitG * (1 - rim) + (dream ? 71 + 123 * light : 59 + 111 * light) * rim);
          data[i + 2] = Math.min(255, blue * shade * (1 - rim) + emitB * (1 - rim) + (dream ? 43 + 82 * light : 71 + 96 * light) * rim);
          data[i + 3] = 255;
        }
      }
      paintSwordPixels(frame, projectSilithusSword(sword, view, sun), center.map(value => value * ratio), radius * ratio);
      context.putImageData(frame, 0, 0);
    },
  };
}

export function createSurface(canvas, options) {
  try {
    const surface = gpuSurface(canvas, options);
    if (surface) return surface;
  } catch {
    const replacement = canvas.cloneNode();
    canvas.replaceWith(replacement);
    return softwareSurface(replacement, options);
  }
  return softwareSurface(canvas, options);
}

// Single shared offscreen WebGL context for all 248px Worlds Scene globe previews
// (Azeroth, Azmerloth, Draenor, Emerald Dream) so opening Worlds never consumes
// multiple browser WebGL contexts.
export function createSpherePreviewRenderer() {
  let offscreen;
  let surface;

  function ensureSurface() {
    if (surface && !surface.isLost?.()) return surface;
    if (surface) {
      surface.dispose?.();
      surface = undefined;
      offscreen = undefined;
    }
    offscreen = document.createElement('canvas');
    surface = createSurface(offscreen, { cacheTextures: true });
    // A failed WebGL shader requires a fresh canvas for the 2D renderer.
    offscreen = surface.canvas;
    return surface;
  }

  return {
    drawTo(targetCanvas, textureArgs, drawArgs) {
      const renderer = ensureSurface();
      if (!renderer) return;
      renderer.texture(...textureArgs);
      renderer.draw(...drawArgs);
      if (renderer.isLost?.() || !offscreen || !offscreen.width || !offscreen.height) return;
      if (targetCanvas.width !== offscreen.width || targetCanvas.height !== offscreen.height) {
        targetCanvas.width = offscreen.width;
        targetCanvas.height = offscreen.height;
      }
      const ctx = targetCanvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      ctx.drawImage(offscreen, 0, 0);
    },
    dispose() {
      surface?.dispose?.();
      surface = undefined;
      offscreen = undefined;
    },
  };
}
