/**
 * Great Dark Beyond — Custom GLSL Shader & VFX Factory Library
 * Every factory receives `THREE` as its first parameter (100% self-hosted ESM).
 */

const GLSL_NOISE_3D = /* glsl */ `
float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3D(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);

  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

  float nx00 = mix(n000, n100, f.x);
  float nx10 = mix(n010, n110, f.x);
  float nx01 = mix(n001, n101, f.x);
  float nx11 = mix(n011, n111, f.x);

  float nxy0 = mix(nx00, nx10, f.y);
  float nxy1 = mix(nx01, nx11, f.y);
  return mix(nxy0, nxy1, f.z);
}

float fbm3D(vec3 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amp * noise3D(p);
    p = p * 2.04 + vec3(13.7, -7.3, 5.1);
    amp *= 0.5;
  }
  return value;
}

float ridgedFbm3D(vec3 p) {
  float value = 0.0;
  float amp = 0.55;
  for (int i = 0; i < 4; i++) {
    float n = 1.0 - abs(noise3D(p) * 2.0 - 1.0);
    value += amp * n * n;
    p = p * 2.15 + vec3(-9.1, 4.7, 11.3);
    amp *= 0.48;
  }
  return value;
}
`;

export const SKYBOX_THEMES = {
  azeroth: {
    deep: '#030612',
    nebulaA: '#13316b',
    nebulaB: '#4a2575',
    accent: '#42b8ff',
    dust: '#8ec8ff',
    turbulence: 0.9,
  },
  argus: {
    deep: '#020806',
    nebulaA: '#072a1c',
    nebulaB: '#163d18',
    accent: '#35d872',
    dust: '#88e868',
    turbulence: 1.35,
  },
  nether: {
    deep: '#0a0417',
    nebulaA: '#541878',
    nebulaB: '#125c54',
    accent: '#e26eff',
    dust: '#5effc8',
    turbulence: 1.55,
  },
  draenor: {
    deep: '#120706',
    nebulaA: '#692218',
    nebulaB: '#7a4419',
    accent: '#ff9c4a',
    dust: '#ffd185',
    turbulence: 1.15,
  },
  legion: {
    deep: '#040d04',
    nebulaA: '#134717',
    nebulaB: '#4d2b0d',
    accent: '#63ff52',
    dust: '#d4ff47',
    turbulence: 1.7,
  },
  void: {
    deep: '#04010d',
    nebulaA: '#260d59',
    nebulaB: '#4d1466',
    accent: '#9c5cff',
    dust: '#d98cff',
    turbulence: 1.6,
  },
  frontier: {
    deep: '#030d12',
    nebulaA: '#0d4e5e',
    nebulaB: '#594218',
    accent: '#5cebd8',
    dust: '#ffe296',
    turbulence: 1.1,
  },
  pantheon: {
    deep: '#050610',
    nebulaA: '#1d2b58',
    nebulaB: '#5c4116',
    accent: '#ffd978',
    dust: '#fff0c2',
    turbulence: 1.05,
  },
  cleaved: {
    deep: '#07020c',
    nebulaA: '#42124d',
    nebulaB: '#5e1a1e',
    accent: '#c06eff',
    dust: '#ff9068',
    turbulence: 1.65,
  },
  graveyard: {
    deep: '#08050a',
    nebulaA: '#3d1d24',
    nebulaB: '#2d243b',
    accent: '#e07a60',
    dust: '#d4b8a8',
    turbulence: 1.25,
  },
};

function resolveTheme(theme) {
  return SKYBOX_THEMES[theme] || SKYBOX_THEMES.azeroth;
}

/**
 * 360-degree procedural cosmic sky dome with multi-octave FBM nebulae,
 * Milky Way dust band, star clusters, and seamless crossfade between star systems.
 */
export function createSpaceSkybox(THREE, theme = 'azeroth') {
  const initial = resolveTheme(theme);

  const uniforms = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color(initial.deep) },
    uNebulaA: { value: new THREE.Color(initial.nebulaA) },
    uNebulaB: { value: new THREE.Color(initial.nebulaB) },
    uAccent: { value: new THREE.Color(initial.accent) },
    uDust: { value: new THREE.Color(initial.dust) },
    uTurbulence: { value: initial.turbulence },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uNebulaA;
      uniform vec3 uNebulaB;
      uniform vec3 uAccent;
      uniform vec3 uDust;
      uniform float uTurbulence;
      varying vec3 vDir;

      ${GLSL_NOISE_3D}

      void main() {
        vec3 dir = normalize(vDir);
        float t = uTime * 0.015;

        // Inclined galactic plane (Milky Way / Great Dark dust band)
        vec3 planeNormal = normalize(vec3(0.28, 0.88, 0.38));
        float planeDist = abs(dot(dir, planeNormal));
        float band = exp(-planeDist * 4.2);

        // Domain-warped FBM nebula clouds
        vec3 warp = vec3(
          fbm3D(dir * 2.2 + vec3(t, -t * 0.6, 0.0)),
          fbm3D(dir * 2.2 + vec3(4.2, t * 0.7, -3.1)),
          fbm3D(dir * 2.2 + vec3(-2.7, 1.9, t * 0.5))
        );
        vec3 q = dir * (2.6 * uTurbulence) + (warp - 0.5) * 1.6;
        float neb1 = fbm3D(q);
        float neb2 = ridgedFbm3D(dir * 3.8 + warp * 1.15 - vec3(0.0, t, 0.0));
        float filaments = pow(clamp(neb2, 0.0, 1.0), 2.6);

        vec3 col = uDeep;
        col += uNebulaA * smoothstep(0.32, 0.88, neb1) * (0.34 + band * 0.50);
        col += uNebulaB * smoothstep(0.40, 0.92, fbm3D(q * 1.35 + vec3(7.1))) * (0.28 + band * 0.38);
        col += uAccent * filaments * (0.18 + band * 0.42);

        // Dark cosmic dust lanes cutting across the galactic band
        float dustLane = smoothstep(0.42, 0.78, fbm3D(dir * 6.5 + warp * 0.8));
        col *= 1.0 - band * dustLane * 0.48;

        // Subtle luminous dust glow along galactic core
        float coreGlow = exp(-length(dir - normalize(vec3(-0.65, 0.18, -0.74))) * 2.6);
        col += uDust * coreGlow * 0.20;

        // Crisp procedural background star layers (2 scales)
        vec3 starCell1 = floor(dir * 210.0);
        float starSeed1 = hash31(starCell1);
        if (starSeed1 > 0.992) {
          vec3 cellCenter = normalize(starCell1 + 0.5);
          float d = length(dir - cellCenter) * 210.0;
          float twinkle = 0.75 + 0.25 * sin(uTime * 2.4 + starSeed1 * 628.0);
          float starBright = smoothstep(0.36, 0.0, d) * twinkle;
          vec3 starTint = mix(vec3(0.82, 0.9, 1.0), uDust, fract(starSeed1 * 97.3));
          col += starTint * starBright * 1.45;
        }

        vec3 starCell2 = floor(dir * 420.0);
        float starSeed2 = hash31(starCell2);
        if (starSeed2 > 0.9945) {
          vec3 cellCenter2 = normalize(starCell2 + 0.5);
          float d2 = length(dir - cellCenter2) * 420.0;
          float starBright2 = smoothstep(0.32, 0.0, d2);
          col += vec3(0.95, 0.97, 1.0) * starBright2 * 0.75;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const geometry = new THREE.SphereGeometry(28000, 48, 32);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;

  let currentTheme = theme;
  const target = {
    deep: new THREE.Color(initial.deep),
    nebulaA: new THREE.Color(initial.nebulaA),
    nebulaB: new THREE.Color(initial.nebulaB),
    accent: new THREE.Color(initial.accent),
    dust: new THREE.Color(initial.dust),
    turbulence: initial.turbulence,
  };
  let transitionSpeed = 1.6;

  function setTheme(nextTheme, instant = false) {
    const cfg = resolveTheme(nextTheme);
    currentTheme = nextTheme;
    target.deep.set(cfg.deep);
    target.nebulaA.set(cfg.nebulaA);
    target.nebulaB.set(cfg.nebulaB);
    target.accent.set(cfg.accent);
    target.dust.set(cfg.dust);
    target.turbulence = cfg.turbulence;

    if (instant) {
      uniforms.uDeep.value.copy(target.deep);
      uniforms.uNebulaA.value.copy(target.nebulaA);
      uniforms.uNebulaB.value.copy(target.nebulaB);
      uniforms.uAccent.value.copy(target.accent);
      uniforms.uDust.value.copy(target.dust);
      uniforms.uTurbulence.value = target.turbulence;
    }
  }

  function update(dt, elapsed = null) {
    if (typeof elapsed === 'number') {
      uniforms.uTime.value = elapsed;
    } else {
      uniforms.uTime.value += dt || 0.016;
    }
    const alpha = Math.min(1, (dt || 0.016) * transitionSpeed);
    uniforms.uDeep.value.lerp(target.deep, alpha);
    uniforms.uNebulaA.value.lerp(target.nebulaA, alpha);
    uniforms.uNebulaB.value.lerp(target.nebulaB, alpha);
    uniforms.uAccent.value.lerp(target.accent, alpha);
    uniforms.uDust.value.lerp(target.dust, alpha);
    uniforms.uTurbulence.value += (target.turbulence - uniforms.uTurbulence.value) * alpha;
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
  }

  return {
    mesh,
    material,
    getTheme: () => currentTheme,
    setTheme,
    update,
    dispose,
  };
}

/**
 * Custom planetary surface shader:
 * - Realistic day/night terminator + warm/cool atmospheric twilight scatter
 * - Specular ocean reflections for pristine water worlds
 * - Rotating procedural cloud layer & soft cloud shadows
 * - Emissive glowing fel-magma cracks (Argus & Legion worlds)
 * - Pulsing electric void-fissure veins (K'aresh & Void worlds)
 */
export function createPlanetMaterial(THREE, bodyConfig = {}, texture = null) {
  const isFel = Boolean(bodyConfig.crackedFel) || bodyConfig.type === 'legion-corrupted';
  const isVoid = Boolean(bodyConfig.voidTorn) || bodyConfig.type === 'void-shattered';
  const hasOceans = Boolean(bodyConfig.hasOceans);
  const hasClouds = Boolean(bodyConfig.hasClouds);

  // Night-side city/capital lights: enabled for Azeroth & pristine inhabited worlds (or via explicit cityLights)
  let cityLightsStrength = 0.0;
  if (bodyConfig.cityLights !== undefined) {
    cityLightsStrength = typeof bodyConfig.cityLights === 'number'
      ? Math.max(0, Math.min(1.5, bodyConfig.cityLights))
      : (bodyConfig.cityLights ? 1.0 : 0.0);
  } else if (bodyConfig.id === 'azeroth') {
    cityLightsStrength = 1.0;
  } else if (bodyConfig.type === 'pristine' && !isFel && !isVoid) {
    cityLightsStrength = hasOceans ? 0.85 : 0.62;
  }

  const atmoColor = new THREE.Color(bodyConfig.atmosphereColor || '#5cb8ff');
  const felColor = new THREE.Color(bodyConfig.id === 'sargeras-titan-echo' ? '#ff6424' : '#3dff78');
  const voidColor = new THREE.Color('#9c54ff');
  const cityColor = new THREE.Color(bodyConfig.cityColor || '#ffbc58');
  const cityAccent = new THREE.Color(
    bodyConfig.cityAccent || (bodyConfig.id === 'azeroth' ? '#8ce0ff' : '#ffe39a'),
  );

  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture || null },
      uHasMap: { value: texture ? 1.0 : 0.0 },
      uSunDir: { value: new THREE.Vector3(0.65, 0.25, 0.72).normalize() },
      uTime: { value: 0 },
      uAtmosphereColor: { value: atmoColor },
      uFelColor: { value: felColor },
      uVoidColor: { value: voidColor },
      uFelIntensity: { value: isFel ? 1.0 : 0.0 },
      uVoidIntensity: { value: isVoid ? 1.0 : 0.0 },
      uOceanSpec: { value: hasOceans ? 1.0 : 0.0 },
      uCloudStrength: { value: hasClouds ? 1.0 : 0.0 },
      uCityLights: { value: cityLightsStrength },
      uCityColor: { value: cityColor },
      uCityAccent: { value: cityAccent },
      uScanPulse: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      void main() {
        vUv = uv;
        vLocalPos = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform vec3 uAtmosphereColor;
      uniform vec3 uFelColor;
      uniform vec3 uVoidColor;
      uniform float uFelIntensity;
      uniform float uVoidIntensity;
      uniform float uOceanSpec;
      uniform float uCloudStrength;
      uniform float uCityLights;
      uniform vec3 uCityColor;
      uniform vec3 uCityAccent;
      uniform float uScanPulse;

      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      ${GLSL_NOISE_3D}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 H = normalize(L + V);

        // Sample texture or synthesize fallback planetary terrain
        vec3 albedo;
        if (uHasMap > 0.5) {
          albedo = texture2D(uMap, vUv).rgb;
        } else {
          float h = fbm3D(vLocalPos * 4.5);
          albedo = mix(vec3(0.08, 0.16, 0.28), vec3(0.32, 0.48, 0.34), smoothstep(0.42, 0.58, h));
        }

        // Subtle high-frequency surface micro-relief variation
        float micro = fbm3D(vLocalPos * 14.0) * 0.14 - 0.07;
        albedo = clamp(albedo + micro * 0.5, 0.0, 1.0);

        // Day / night terminator lighting (rich NASA-cinema contrast)
        float NdotL = dot(N, L);
        float diffuse = smoothstep(-0.12, 0.68, NdotL);
        float twilight = exp(-pow((NdotL + 0.02) * 5.6, 2.0));

        // Subtle ambient night-side bounce so silhouettes stay readable in deep space
        vec3 nightLight = uAtmosphereColor * 0.05 + vec3(0.022, 0.028, 0.048);
        vec3 litColor = albedo * (nightLight + vec3(1.18, 1.14, 1.06) * diffuse);

        // Twilight sunset rim scattering along the terminator
        vec3 sunsetHue = mix(vec3(1.0, 0.46, 0.22), uAtmosphereColor, 0.42);
        litColor += sunsetHue * twilight * 0.18 * (0.4 + 0.6 * length(albedo));

        // Ocean water mask shared by specular reflections and land-only night city lights
        float waterMask = smoothstep(0.02, 0.16, albedo.b - max(albedo.r, albedo.g) * 0.82);

        // Specular ocean glint on pristine water worlds
        if (uOceanSpec > 0.5) {
          float spec = pow(max(dot(N, H), 0.0), 56.0) * smoothstep(-0.04, 0.25, NdotL);
          litColor += vec3(0.92, 0.97, 1.0) * spec * waterMask * 0.85;
        }

        // Procedural night-side capital-city clusters & arcane hubs (strictly dark terminator night-side, zero day washout!)
        if (uCityLights > 0.01) {
          float darkSide = smoothstep(-0.02, -0.32, NdotL);
          if (darkSide > 0.001) {
            // Keep cities strictly on temperate dry continents (no oceans, no polar ice sheets)
            float iceMask = smoothstep(0.74, 0.88, min(albedo.r, min(albedo.g, albedo.b)));
            float latMask = smoothstep(0.84, 0.56, abs(vLocalPos.y));
            float landMask = (1.0 - waterMask) * (1.0 - iceMask) * latMask;

            // Multi-scale metropolitan sprawl + bright capital hubs + delicate arcane spires
            float regionCluster = fbm3D(vLocalPos * 14.5 + vec3(3.1, -1.4, 2.7));
            float urbanSpread = smoothstep(0.56, 0.80, regionCluster);
            float districtNodes = smoothstep(0.54, 0.84, noise3D(vLocalPos * 46.0));
            float fineSparks = smoothstep(0.62, 0.90, noise3D(vLocalPos * 104.0));
            float capitalHub = smoothstep(0.72, 0.88, regionCluster) * smoothstep(0.60, 0.88, noise3D(vLocalPos * 68.0));

            float twinkle = 0.88 + 0.12 * sin(uTime * 1.9 + regionCluster * 34.0 + vLocalPos.x * 48.0);
            float cityGlow = (urbanSpread * districtNodes * 0.62 + urbanSpread * fineSparks * 0.88 + capitalHub * 1.15) * landMask * darkSide * twinkle;

            // Warm golden lantern/hearth clusters with subtle arcane sapphire-gold capital cores
            float arcaneMix = smoothstep(0.70, 0.92, noise3D(vLocalPos * 38.0 + vec3(9.4))) * capitalHub;
            vec3 cityCol = mix(uCityColor, uCityAccent, clamp(arcaneMix * 0.72, 0.0, 0.72));
            litColor += cityCol * cityGlow * 0.82 * uCityLights;
          }
        }

        // Animated rotating clouds + subtle cloud shadows
        if (uCloudStrength > 0.5) {
          float cAngle = uTime * 0.012;
          mat2 rot = mat2(cos(cAngle), -sin(cAngle), sin(cAngle), cos(cAngle));
          vec3 cloudCoord = vLocalPos;
          cloudCoord.xz = rot * cloudCoord.xz;
          float c1 = fbm3D(cloudCoord * 5.2 + vec3(0.0, 1.4, 0.0));
          float c2 = fbm3D(cloudCoord * 10.5 - vec3(2.1, 0.0, 1.3));
          float clouds = smoothstep(0.52, 0.78, c1 * 0.72 + c2 * 0.28);

          // Cloud shadow slightly offset opposite sun
          float shadowSample = fbm3D((cloudCoord - L * 0.025) * 5.2 + vec3(0.0, 1.4, 0.0));
          float cloudShadow = smoothstep(0.54, 0.80, shadowSample) * 0.24 * diffuse;
          litColor *= (1.0 - cloudShadow);

          vec3 cloudCol = mix(uAtmosphereColor * 0.14, vec3(0.98, 0.99, 1.0), smoothstep(-0.10, 0.52, NdotL));
          litColor = mix(litColor, cloudCol, clouds * 0.48);
        }

        // Tectonic fractured crust + recessed canyon rims + dual Fel-Emerald & Molten Magma fissures (Argus & Legion worlds)
        if (uFelIntensity > 0.01) {
          float plateWarp = fbm3D(vLocalPos * 3.1 + vec3(0.6, -1.2, 0.9));
          vec3 pCrack = vLocalPos * 4.8 + vec3(plateWarp * 1.15);
          float primaryCrack = ridgedFbm3D(pCrack + vec3(1.7, -0.8, 2.3));
          float fineCrack = ridgedFbm3D(vLocalPos * 12.2 - vec3(0.4, 2.1, -1.5));

          // Vary fissure density across tectonic plates so crust slabs read clearly
          float regionMask = smoothstep(0.32, 0.76, fbm3D(vLocalPos * 2.4 - vec3(1.1)));
          float canyonRim = smoothstep(0.64, 0.82, primaryCrack);
          float felVein = smoothstep(0.80, 0.94, primaryCrack) * (0.45 + 0.55 * regionMask)
            + smoothstep(0.87, 0.97, fineCrack) * 0.45 * regionMask;
          float magmaCore = smoothstep(0.87, 0.97, primaryCrack) * (1.0 - regionMask * 0.45);
          float pulse = 0.82 + 0.22 * sin(uTime * 1.8 + primaryCrack * 9.0);

          // Char dark obsidian tectonic plates & deeply recessed fracture lips
          litColor *= 1.0 - canyonRim * 0.62 * uFelIntensity;
          vec3 felGlow = mix(uFelColor, vec3(0.82, 1.0, 0.56), smoothstep(0.88, 0.98, primaryCrack));
          vec3 magmaGlow = vec3(1.0, 0.42, 0.10);
          litColor += (felGlow * felVein * 1.25 + magmaGlow * magmaCore * 1.45) * pulse * uFelIntensity;
        }

        // Pulsing Void-Fissure Veins (K'aresh & Void-shattered worlds)
        if (uVoidIntensity > 0.01) {
          float vWarp = fbm3D(vLocalPos * 4.2 + vec3(0.0, uTime * 0.08, 0.0));
          float vCrack = ridgedFbm3D(vLocalPos * 7.4 + vec3(vWarp * 1.3));
          float vEdge = smoothstep(0.74, 0.91, vCrack);
          float vCore = smoothstep(0.89, 0.97, vCrack);
          float vPulse = 0.75 + 0.3 * sin(uTime * 2.4 - vWarp * 9.0);
          vec3 fissureGlow = mix(uVoidColor, vec3(0.95, 0.68, 1.0), vEdge) * vEdge * 1.25 * vPulse;
          // Deep abyssal black core inside the widest rifts
          litColor = mix(litColor, vec3(0.02, 0.0, 0.05), vCore * 0.85 * uVoidIntensity);
          litColor += fissureGlow * uVoidIntensity;
        }

        // Subtle sunlit atmospheric limb scatter on planet surface itself
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.2);
        float sunSide = smoothstep(-0.28, 0.52, NdotL);
        litColor += uAtmosphereColor * fresnel * (0.10 + 0.52 * sunSide);

        // Optional holographic scan highlight when scanned by player
        if (uScanPulse > 0.001) {
          float scanBand = sin(vLocalPos.y * 42.0 - uTime * 8.0) * 0.5 + 0.5;
          litColor += vec3(0.32, 0.96, 1.0) * (0.25 + 0.45 * scanBand) * uScanPulse;
        }

        gl_FragColor = vec4(litColor, 1.0);
      }
    `,
  });
}

/**
 * BackSide Fresnel atmospheric limb-glow shader for breathtaking orbital horizons.
 */
export function createAtmosphereHalo(THREE, color = '#48b8ff', intensity = 1.0) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uSunDir: { value: new THREE.Vector3(0.65, 0.25, 0.72).normalize() },
      uIntensity: { value: intensity },
    },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uSunDir;
      uniform float uIntensity;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        // BackSide normals point outward from sphere; dot(-N, V) is 0 at outer edge and rises toward limb
        float ndv = clamp(dot(-N, V), 0.0, 1.0);
        // Smooth thin atmospheric limb glow that fades cleanly to 0 at the outer edge (no hard shell ring!)
        float outerFade = smoothstep(0.0, 0.38, ndv);
        float innerPeak = pow(clamp(1.0 - ndv, 0.0, 1.0), 4.2);
        float glow = innerPeak * outerFade * 2.2;
        float sunFactor = smoothstep(-0.32, 0.58, dot(N, normalize(uSunDir)));
        float alpha = clamp(glow * (0.14 + 0.86 * sunFactor) * uIntensity * 0.85, 0.0, 0.92);
        vec3 col = mix(uColor, vec3(0.96, 0.99, 1.0), glow * 0.32 * sunFactor);
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
  });
}

/**
 * Animated turbulent solar plasma surface material for system suns.
 */
export function createSunCoronaMaterial(THREE, color = '#fff0c2') {
  const base = new THREE.Color(color);
  const rim = base.clone().multiplyScalar(0.65);

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorCore: { value: base },
      uColorRim: { value: rim },
    },
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;
      void main() {
        vLocalPos = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorCore;
      uniform vec3 uColorRim;
      varying vec3 vNormal;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;

      ${GLSL_NOISE_3D}

      void main() {
        float t = uTime * 0.22;
        float n1 = fbm3D(vLocalPos * 5.2 + vec3(t, -t * 0.6, t * 0.4));
        float n2 = ridgedFbm3D(vLocalPos * 9.8 - vec3(t * 0.7, t * 0.5, 0.0));
        float plasma = clamp(n1 * 0.58 + n2 * 0.55, 0.0, 1.0);

        float fresnel = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewDir)), 0.0), 2.2);
        vec3 hot = mix(uColorRim, uColorCore, smoothstep(0.18, 0.85, plasma));
        hot = mix(hot, vec3(1.0, 0.99, 0.96), smoothstep(0.68, 0.96, plasma) * 0.75);
        hot += uColorCore * fresnel * 0.9;

        gl_FragColor = vec4(hot * 1.45, 1.0);
      }
    `,
  });
}

/**
 * Additive volumetric solar flare billboard shader to pair with system suns.
 */
export function createSunFlareMaterial(THREE, color = '#fff0c2') {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float angle = atan(p.y, p.x);

        float core = exp(-r * 4.4);
        float halo = exp(-r * 2.1) * 0.65;
        float rays = 0.5 + 0.5 * sin(angle * 10.0 + uTime * 0.7) * cos(angle * 6.0 - uTime * 0.45);
        float corona = exp(-r * 2.9) * (0.28 + 0.32 * rays);
        float mask = smoothstep(1.0, 0.15, r);

        float intensity = (core * 1.35 + halo + corona) * mask;
        vec3 col = mix(uColor, vec3(1.0), core * 0.8);
        gl_FragColor = vec4(col * intensity, clamp(intensity, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Authentic Burning Legion / Arcane / Lightforged Warp Portal Rings:
 * 5 concentric counter-rotating glowing runic energy rings with procedural glyph
 * bands, radial shimmer, and staggered forward expansion on warp charge.
 */
export function createWarpRingsSystem(THREE) {
  const group = new THREE.Group();
  group.visible = false;

  const ringCount = 8;
  const rings = [];
  const baseColor = new THREE.Color('#42ff74');

  for (let i = 0; i < ringCount; i++) {
    const innerR = 9.0 + i * 2.4;
    const outerR = innerR + 2.5 + (i % 2) * 0.55;
    const geo = new THREE.RingGeometry(innerR, outerR, 84, 2);

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uColor: { value: baseColor.clone() },
        uRingIndex: { value: i },
        uInnerR: { value: innerR },
        uOuterR: { value: outerR },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying vec2 vLocal;
        void main() {
          vLocal = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uProgress;
        uniform vec3 uColor;
        uniform float uRingIndex;
        uniform float uInnerR;
        uniform float uOuterR;
        varying vec2 vLocal;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        void main() {
          float r = length(vLocal);
          float radNorm = clamp((r - uInnerR) / max(0.001, uOuterR - uInnerR), 0.0, 1.0);
          float angle = atan(vLocal.y, vLocal.x);
          float normAngle = (angle + 3.14159265) / 6.2831853;

          // Razor-sharp concentric inner & outer runic ring rims
          float innerEdge = exp(-pow((radNorm - 0.12) * 16.0, 2.0));
          float outerEdge = exp(-pow((radNorm - 0.88) * 16.0, 2.0));
          float rim = innerEdge + outerEdge * 0.92;

          // Procedural Burning Legion / Arcane segmented runes between rims
          float segments = 20.0 + uRingIndex * 5.0;
          float segId = floor(normAngle * segments);
          float segU = fract(normAngle * segments);
          float segV = clamp((radNorm - 0.20) / 0.60, 0.0, 1.0);
          float seed = hash21(vec2(segId, uRingIndex * 11.7));

          float glyph = 0.0;
          if (radNorm > 0.20 && radNorm < 0.80) {
            float barH = smoothstep(0.15, 0.03, abs(segV - (0.28 + 0.44 * fract(seed * 7.3))));
            float barV = smoothstep(0.16, 0.03, abs(segU - (0.30 + 0.40 * fract(seed * 3.9))));
            float diag = smoothstep(0.13, 0.025, abs((segU - 0.5) * 1.15 - (segV - 0.5) * (seed > 0.5 ? 1.0 : -1.0)));
            float cellMask = smoothstep(0.06, 0.16, segU) * smoothstep(0.94, 0.84, segU);
            glyph = clamp((barH * 0.78 + barV * 0.85 + diag * 0.8) * cellMask, 0.0, 1.0);
          }

          float shimmer = 0.78 + 0.22 * sin(angle * 8.0 - uTime * (4.0 + uRingIndex) + uRingIndex * 1.7);
          float radialArc = smoothstep(0.0, 0.20, radNorm) * smoothstep(1.0, 0.80, radNorm);

          float depthAtten = 1.0 - uRingIndex * 0.06;
          float intensity = (rim * 1.15 + glyph * 1.25 + radialArc * 0.16) * shimmer * depthAtten;
          float fade = smoothstep(0.0, 0.16, uProgress);
          vec3 col = mix(uColor, vec3(0.88, 1.0, 0.82), clamp(rim * 0.4 + glyph * 0.35, 0.0, 1.0));

          gl_FragColor = vec4(col * intensity * fade, clamp(intensity * fade * 0.92, 0.0, 0.92));
        }
      `,
    });

    const mesh = new THREE.Mesh(geo, mat);
    // Logarithmic recession down the warp corridor so all 8 concentric runic rings read in deep perspective!
    const baseZ = -22 - Math.pow(i, 1.38) * 18;
    mesh.position.z = baseZ;
    group.add(mesh);

    rings.push({
      mesh,
      material: mat,
      geometry: geo,
      baseZ,
      spinDir: i % 2 === 0 ? 1 : -1,
      spinSpeed: 0.75 + i * 0.24,
    });
  }

  function setFactionColor(color) {
    baseColor.set(color);
    for (const r of rings) {
      r.material.uniforms.uColor.value.copy(baseColor);
    }
  }

  function setVisible(visible) {
    group.visible = Boolean(visible);
  }

  function update(dt, progress = 0, factionColor = null) {
    if (factionColor) setFactionColor(factionColor);

    const active = progress > 0.005;
    group.visible = active;
    if (!active) return;

    const delta = dt || 0.016;
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      r.material.uniforms.uTime.value += delta;

      // Stagger each ring activation slightly for dramatic cascading portal unfurl
      const ringProg = Math.max(0, Math.min(1, (progress - i * 0.08) / (1 - i * 0.08)));
      r.material.uniforms.uProgress.value = ringProg;

      const scale = 0.25 + Math.pow(ringProg, 0.65) * (1.25 + i * 0.22);
      r.mesh.scale.setScalar(scale);

      // Pull rings forward toward the ship as jump approaches apex
      const rushOffset = progress > 0.65 ? ((progress - 0.65) / 0.35) * 85 : 0;
      r.mesh.position.z = r.baseZ * (1.15 - progress * 0.25) + rushOffset;

      r.mesh.rotation.z += r.spinDir * r.spinSpeed * (1.0 + progress * 3.2) * delta;
    }
  }

  function dispose() {
    for (const r of rings) {
      r.geometry.dispose();
      r.material.dispose();
    }
  }

  return {
    group,
    rings,
    update,
    setFactionColor,
    setVisible,
    dispose,
  };
}

/**
 * Full-wrap volumetric hyperspace slipstream cylinder + stretched star-streak particles
 * driven by `uWarpProgress` (0..1) with chromatic energy bands.
 */
export function createHyperspaceTunnel(THREE) {
  const group = new THREE.Group();
  group.visible = false;

  // Open-ended cylinder oriented along Z axis wrapping around camera/ship
  const tunnelGeo = new THREE.CylinderGeometry(42, 42, 420, 48, 24, true);
  tunnelGeo.rotateX(Math.PI / 2);

  const primaryColor = new THREE.Color('#5ce6ff');
  const secondaryColor = new THREE.Color('#a866ff');

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uWarpProgress: { value: 0 },
      uColorA: { value: primaryColor.clone() },
      uColorB: { value: secondaryColor.clone() },
    },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vPos;
      void main() {
        vUv = uv;
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uWarpProgress;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      varying vec3 vPos;

      ${GLSL_NOISE_3D}

      void main() {
        float angle = vUv.x * 6.2831853;
        float zCoord = vUv.y;

        // End-cap fade so tunnel never shows harsh cylinder edges
        float endFade = smoothstep(0.0, 0.22, zCoord) * smoothstep(1.0, 0.78, zCoord);

        // Rapid slipstream streaks rushing past the cockpit
        float speed = uTime * (5.5 + uWarpProgress * 9.0);
        vec3 p = vec3(cos(angle) * 2.4, sin(angle) * 2.4, zCoord * 10.0 - speed);
        float flow1 = fbm3D(p);
        float flow2 = ridgedFbm3D(vec3(cos(angle) * 4.5, sin(angle) * 4.5, zCoord * 18.0 - speed * 1.45));

        float streaks = pow(clamp(flow2, 0.0, 1.0), 2.3);
        float ribbons = smoothstep(0.32, 0.85, flow1);

        // Chromatic dispersion shifts across radial energy bands — controlled exposure so runic rings stay crisp!
        vec3 chromaA = uColorA;
        vec3 chromaB = uColorB;
        vec3 col = mix(chromaA, chromaB, smoothstep(0.2, 0.8, flow1));
        col += mix(uColorA, vec3(0.85, 1.0, 0.92), 0.45) * streaks * 0.45;

        float intensity = (ribbons * 0.24 + streaks * 0.46) * endFade * smoothstep(0.0, 0.25, uWarpProgress);
        gl_FragColor = vec4(col * intensity, clamp(intensity, 0.0, 0.62));
      }
    `,
  });

  const tunnelMesh = new THREE.Mesh(tunnelGeo, material);
  tunnelMesh.frustumCulled = false;
  group.add(tunnelMesh);

  // Stretched star-streak lines rushing past ship
  const streakCount = 450;
  const positions = new Float32Array(streakCount * 6);
  const speeds = new Float32Array(streakCount);
  const radii = new Float32Array(streakCount);
  const angles = new Float32Array(streakCount);
  const zOffsets = new Float32Array(streakCount);

  for (let i = 0; i < streakCount; i++) {
    angles[i] = Math.random() * Math.PI * 2;
    radii[i] = 10 + Math.random() * 58;
    zOffsets[i] = (Math.random() - 0.5) * 420;
    speeds[i] = 280 + Math.random() * 440;
  }

  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const streakMaterial = new THREE.LineBasicMaterial({
    color: 0xd8f6ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const streakPoints = new THREE.LineSegments(streakGeo, streakMaterial);
  streakPoints.frustumCulled = false;
  group.add(streakPoints);

  function setColor(colorA, colorB = null) {
    primaryColor.set(colorA);
    material.uniforms.uColorA.value.copy(primaryColor);
    if (colorB) {
      secondaryColor.set(colorB);
    } else {
      secondaryColor.copy(primaryColor).offsetHSL(0.14, 0.1, -0.08);
    }
    material.uniforms.uColorB.value.copy(secondaryColor);
    streakMaterial.color.copy(primaryColor).lerp(new THREE.Color('#ffffff'), 0.55);
  }

  function update(dt, warpProgress = 0, color = null) {
    if (color) setColor(color);
    const active = warpProgress > 0.01;
    group.visible = active;
    if (!active) return;

    const delta = dt || 0.016;
    material.uniforms.uTime.value += delta;
    material.uniforms.uWarpProgress.value = warpProgress;

    const stretchLen = 12 + warpProgress * 62;
    const posAttr = streakGeo.attributes.position;
    const arr = posAttr.array;

    for (let i = 0; i < streakCount; i++) {
      zOffsets[i] += speeds[i] * (0.4 + warpProgress * 2.2) * delta;
      if (zOffsets[i] > 210) {
        zOffsets[i] -= 420;
      }
      const x = Math.cos(angles[i]) * radii[i];
      const y = Math.sin(angles[i]) * radii[i];
      const z = zOffsets[i];

      const idx = i * 6;
      arr[idx] = x;
      arr[idx + 1] = y;
      arr[idx + 2] = z;
      arr[idx + 3] = x;
      arr[idx + 4] = y;
      arr[idx + 5] = z - stretchLen;
    }
    posAttr.needsUpdate = true;
    streakMaterial.opacity = Math.min(0.95, warpProgress * 1.15);
  }

  function dispose() {
    tunnelGeo.dispose();
    material.dispose();
    streakGeo.dispose();
    streakMaterial.dispose();
  }

  return {
    group,
    tunnelMesh,
    streakPoints,
    material,
    streakMaterial,
    setColor,
    update,
    dispose,
  };
}

/**
 * Hexagonal + runic Fresnel energy shield dome with localized impact ripple.
 */
export function createShieldBubbleMaterial(THREE, color = '#6ee8ff') {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uHitPos: { value: new THREE.Vector3(0, 0, -1) },
      uHitTime: { value: 10.0 },
      uHitStrength: { value: 0.0 },
      uOpacity: { value: 0.16 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;
      void main() {
        vLocalPos = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uHitPos;
      uniform float uHitTime;
      uniform float uHitStrength;
      uniform float uOpacity;

      varying vec3 vNormal;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;

      // Fast 2D hexagonal grid edge distance
      float hexEdge(vec2 p) {
        p *= 10.0;
        vec2 r = vec2(1.0, 1.7320508);
        vec2 h = r * 0.5;
        vec2 a = mod(p, r) - h;
        vec2 b = mod(p - h, r) - h;
        vec2 gv = dot(a, a) < dot(b, b) ? a : b;
        float d = max(abs(gv.x), dot(abs(gv), normalize(r)));
        return smoothstep(0.43, 0.49, d);
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewDir);
        float fresnel = pow(1.0 - abs(dot(N, V)), 2.6);

        // Spherical UV for crisp hexagonal lattice
        vec2 sphUv = vec2(
          atan(vLocalPos.z, vLocalPos.x) / 3.14159265,
          asin(clamp(vLocalPos.y, -1.0, 1.0)) / 1.5707963
        );
        float hex = hexEdge(sphUv * vec2(2.2, 1.2));

        // Localized expanding impact shockwave ring
        float hitDist = distance(normalize(vLocalPos), normalize(uHitPos));
        float waveRadius = uHitTime * 2.4;
        float ripple = exp(-pow((hitDist - waveRadius) * 9.0, 2.0)) * exp(-uHitTime * 2.8) * uHitStrength;
        float impactCore = exp(-hitDist * 6.5) * exp(-uHitTime * 4.5) * uHitStrength;

        float shimmer = 0.85 + 0.15 * sin(uTime * 3.0 + vLocalPos.y * 12.0);
        float baseAlpha = (fresnel * (0.65 + hex * 0.55) + hex * 0.12) * uOpacity * shimmer;
        float hitAlpha = (ripple * (0.9 + hex * 0.85) + impactCore * 1.15);

        float alpha = clamp(baseAlpha + hitAlpha, 0.0, 1.0);
        vec3 col = mix(uColor, vec3(1.0), clamp(hitAlpha * 0.75 + fresnel * 0.25, 0.0, 1.0));
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
  });
}

/**
 * Expanding translucent holographic wireframe/pulse sphere that washes over a planet
 * during an Orbital Lore Scan [F].
 */
export function createOrbitalScanWave(THREE) {
  const geometry = new THREE.SphereGeometry(1, 48, 32);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uColor: { value: new THREE.Color('#52f2ff') },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vLocal;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vLocal = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      uniform vec3 uColor;
      varying vec3 vLocal;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float lat = abs(fract(vLocal.y * 10.0) - 0.5);
        float lon = abs(fract(atan(vLocal.z, vLocal.x) / 6.2831853 * 24.0) - 0.5);
        float grid = smoothstep(0.06, 0.01, lat) + smoothstep(0.06, 0.01, lon);

        // Sweeping holographic meridian scan wave
        float sweepPos = -1.0 + uProgress * 2.2;
        float sweep = exp(-pow((vLocal.y - sweepPos) * 7.5, 2.0));

        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
        float fade = smoothstep(0.0, 0.12, uProgress) * smoothstep(1.0, 0.72, uProgress);

        float alpha = (fresnel * 0.36 + grid * 0.26 + sweep * 0.62) * fade;
        vec3 col = mix(uColor, vec3(0.88, 0.96, 1.0), clamp(sweep * 0.45, 0.0, 1.0));
        gl_FragColor = vec4(col * alpha, clamp(alpha, 0.0, 0.62));
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.visible = false;

  let active = false;
  let elapsed = 0;
  let duration = 2.4;
  let baseRadius = 100;

  function trigger(targetPos, targetRadius = 100, color = '#52f2ff', scanDuration = 2.4) {
    if (Array.isArray(targetPos)) {
      mesh.position.set(targetPos[0], targetPos[1], targetPos[2]);
    } else if (targetPos) {
      mesh.position.copy(targetPos);
    }
    baseRadius = Math.max(10, targetRadius);
    duration = Math.max(0.5, scanDuration);
    elapsed = 0;
    active = true;
    material.uniforms.uColor.value.set(color);
    material.uniforms.uProgress.value = 0;
    mesh.scale.setScalar(baseRadius * 1.03);
    mesh.visible = true;
  }

  function update(dt) {
    if (!active) return false;
    const delta = dt || 0.016;
    elapsed += delta;
    const p = Math.min(1, elapsed / duration);
    material.uniforms.uTime.value += delta;
    material.uniforms.uProgress.value = p;
    mesh.scale.setScalar(baseRadius * (1.03 + p * 0.22));
    mesh.rotation.y += delta * 0.45;

    if (p >= 1) {
      active = false;
      mesh.visible = false;
    }
    return active;
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
  }

  return {
    mesh,
    material,
    trigger,
    update,
    isActive: () => active,
    dispose,
  };
}

/**
 * Flickering volumetric plasma thruster cone shader scaled by throttle & boost.
 */
export function createEnginePlumeMaterial(THREE, color = '#72ecff') {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uThrottle: { value: 0.4 },
      uBoost: { value: 0.0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uThrottle;
      uniform float uBoost;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        // vUv.y = 1 near nozzle, 0 at exhaust tip
        float along = vUv.y;
        float coreFade = pow(clamp(along, 0.0, 1.0), 1.45);

        // High-frequency plasma flicker & Mach shock diamonds
        float flicker = 0.84 + 0.16 * sin(uTime * 38.0 + along * 18.0) * cos(uTime * 23.0 - vUv.x * 12.56);
        float diamond = 0.65 + 0.35 * sin(along * 26.0 - uTime * 28.0);

        float edgeSoft = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.65);
        float power = clamp(0.2 + uThrottle * 0.85 + uBoost * 0.9, 0.0, 2.0);

        float alpha = coreFade * edgeSoft * flicker * diamond * power;
        vec3 col = mix(uColor, vec3(1.0, 0.99, 0.95), clamp(coreFade * 0.72 + uBoost * 0.25, 0.0, 1.0));

        gl_FragColor = vec4(col * alpha, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Dedicated floating 3D animated planetary cloud-deck shell (sits at radius * 1.016).
 * Features domain-warped swirling FBM weather fronts, wispy jet streams,
 * realistic day/night terminator lighting, and sunset twilight scattering.
 */
export function createCloudDeckMaterial(THREE, tintColor = '#ffffff') {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.65, 0.25, 0.72).normalize() },
      uTint: { value: new THREE.Color(tintColor) },
      uOpacity: { value: 0.72 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vLocalPos = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uTint;
      uniform float uOpacity;

      varying vec3 vLocalPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      ${GLSL_NOISE_3D}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Latitude-sheared trade winds + swirling cyclone warp
        float shear = sin(vLocalPos.y * 5.2) * 0.24 + uTime * 0.014;
        float cS = cos(shear);
        float sS = sin(shear);
        vec3 p = vLocalPos;
        p.xz = mat2(cS, -sS, sS, cS) * p.xz;

        float t = uTime * 0.022;
        vec3 warp = vec3(
          fbm3D(p * 3.1 + vec3(t, 0.0, -t * 0.5)),
          fbm3D(p * 3.1 + vec3(4.3, t * 0.6, 2.1)),
          fbm3D(p * 3.1 + vec3(-2.7, -1.9, t * 0.7))
        );
        vec3 q = p * 4.4 + (warp - 0.5) * 1.45;
        float macroFronts = fbm3D(q);
        float wisps = fbm3D(q * 2.15 - vec3(t * 0.9, 0.0, t * 0.6));
        float density = macroFronts * 0.68 + wisps * 0.32;

        // Soft sculpted cloud banks leaving clear windows to continents & oceans below
        float cloudMask = smoothstep(0.51, 0.80, density);
        float wispyEdge = smoothstep(0.42, 0.66, density) * 0.28;
        float coverage = clamp(cloudMask + wispyEdge * wisps, 0.0, 1.0);

        if (coverage < 0.015) discard;

        // Day/night terminator + warm golden twilight glow on cloud rims
        float NdotL = dot(N, L);
        float dayLit = smoothstep(-0.14, 0.55, NdotL);
        float twilight = exp(-pow((NdotL + 0.02) * 5.4, 2.0));
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

        vec3 nightCol = uTint * vec3(0.06, 0.09, 0.16);
        vec3 dayCol = mix(uTint * 0.92, vec3(1.0, 0.99, 0.97), 0.55);
        vec3 col = mix(nightCol, dayCol, dayLit);
        col += vec3(1.0, 0.54, 0.28) * twilight * 0.42;
        col += uTint * fresnel * (0.08 + 0.28 * dayLit);

        // Slightly thinner on deep night side so night city lights & silhouettes stay crisp
        float alpha = coverage * uOpacity * (0.28 + 0.72 * dayLit) * (1.0 + fresnel * 0.22);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
      }
    `,
  });
}

/**
 * 3D parallax star-dust mote & speed-streak volume centered seamlessly on the player ship
 * inside a wrapping 420-unit cube. Stretches subtly along velocity during flight and boost
 * so the pilot always feels tactile speed, drift, and momentum.
 */
export function createSpaceDustField(THREE, count = 720) {
  const SPAN = 420;
  const HALF = SPAN * 0.5;
  const group = new THREE.Group();
  group.name = 'SpaceDustField';

  const anchors = new Float32Array(count * 3);
  const drift = new Float32Array(count * 3);
  const sizeSeeds = new Float32Array(count);
  const tints = new Float32Array(count * 3);

  const palette = [
    [0.86, 0.94, 1.0],
    [0.72, 0.88, 1.0],
    [1.0, 0.95, 0.82],
    [0.78, 0.98, 0.94],
    [0.88, 0.80, 1.0],
  ];

  // Deterministic pseudo-random distribution for crisp uniform volume coverage
  let seed = 133742;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    anchors[i * 3] = rand() * SPAN;
    anchors[i * 3 + 1] = rand() * SPAN;
    anchors[i * 3 + 2] = rand() * SPAN;

    drift[i * 3] = (rand() - 0.5) * 1.4;
    drift[i * 3 + 1] = (rand() - 0.5) * 1.4;
    drift[i * 3 + 2] = (rand() - 0.5) * 1.4;

    sizeSeeds[i] = 0.55 + rand() * 1.15;

    const c = palette[Math.floor(rand() * palette.length)];
    const bright = 0.55 + rand() * 0.45;
    tints[i * 3] = c[0] * bright;
    tints[i * 3 + 1] = c[1] * bright;
    tints[i * 3 + 2] = c[2] * bright;
  }

  const positions = new Float32Array(count * 6);
  const colors = new Float32Array(count * 6);

  const geometry = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  const colAttr = new THREE.BufferAttribute(colors, 3);
  if (THREE.DynamicDrawUsage !== undefined) {
    posAttr.setUsage(THREE.DynamicDrawUsage);
    colAttr.setUsage(THREE.DynamicDrawUsage);
  }
  geometry.setAttribute('position', posAttr);
  geometry.setAttribute('color', colAttr);

  const material = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });

  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;
  group.add(lines);

  const wrapMod = (v) => {
    const r = ((v % SPAN) + SPAN) % SPAN;
    return r - HALF;
  };

  function update(dt = 0.016, shipPos = null, shipVel = null, boostIntensity = 0) {
    const delta = Math.min(0.1, dt || 0.016);
    const px = Array.isArray(shipPos) ? shipPos[0] : (shipPos?.x || 0);
    const py = Array.isArray(shipPos) ? shipPos[1] : (shipPos?.y || 0);
    const pz = Array.isArray(shipPos) ? shipPos[2] : (shipPos?.z || 0);

    const vx = Array.isArray(shipVel) ? shipVel[0] : (shipVel?.x || 0);
    const vy = Array.isArray(shipVel) ? shipVel[1] : (shipVel?.y || 0);
    const vz = Array.isArray(shipVel) ? shipVel[2] : (shipVel?.z || 0);

    const speed = Math.hypot(vx, vy, vz);
    const boost = Math.max(0, Math.min(1.5, boostIntensity || 0));

    let dirX = 0;
    let dirY = 0;
    let dirZ = -1;
    if (speed > 0.5) {
      const inv = 1 / speed;
      dirX = vx * inv;
      dirY = vy * inv;
      dirZ = vz * inv;
    }

    const baseStreak = Math.min(13, 0.35 + speed * (0.008 + boost * 0.014));
    const speedGlow = Math.min(0.84, 0.28 + speed * 0.0007 + boost * 0.28);
    const posArr = posAttr.array;
    const colArr = colAttr.array;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const i6 = i * 6;

      anchors[i3] += drift[i3] * delta;
      anchors[i3 + 1] += drift[i3 + 1] * delta;
      anchors[i3 + 2] += drift[i3 + 2] * delta;

      const dx = wrapMod(anchors[i3] - px);
      const dy = wrapMod(anchors[i3 + 1] - py);
      const dz = wrapMod(anchors[i3 + 2] - pz);

      const wx = px + dx;
      const wy = py + dy;
      const wz = pz + dz;

      // Seamless fade near the 420-unit cube edges + generous cutout around player ship center silhouette
      const edgeDist = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
      const edgeFade = Math.max(0, Math.min(1, (HALF - edgeDist) / 56));
      const nearDistSq = dx * dx + dy * dy + dz * dz;
      const nearFade = nearDistSq < 784 ? Math.max(0, (Math.sqrt(nearDistSq) - 12) / 16) : 1.0;
      const alpha = edgeFade * nearFade * speedGlow;

      const len = baseStreak * sizeSeeds[i];

      posArr[i6] = wx;
      posArr[i6 + 1] = wy;
      posArr[i6 + 2] = wz;
      posArr[i6 + 3] = wx - dirX * len;
      posArr[i6 + 4] = wy - dirY * len;
      posArr[i6 + 5] = wz - dirZ * len;

      const r = tints[i3];
      const g = tints[i3 + 1];
      const b = tints[i3 + 2];

      colArr[i6] = r * alpha;
      colArr[i6 + 1] = g * alpha;
      colArr[i6 + 2] = b * alpha;

      const tailA = alpha * (0.08 + boost * 0.14);
      colArr[i6 + 3] = r * tailA;
      colArr[i6 + 4] = g * tailA;
      colArr[i6 + 5] = b * tailA;
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
  }

  return {
    group,
    update,
    dispose,
  };
}

/**
 * Procedurally paints a crisp high-resolution 1D/radial banded planetary ring CanvasTexture
 * with Cassini-style translucent gaps, fine ice/dust ringlets, and smooth inner/outer falloff.
 */
export function createPlanetaryRingTexture(THREE, colorHex = '#e8d79b') {
  const width = 1024;
  const height = 16;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const base = new THREE.Color(colorHex);
  const warm = base.clone().offsetHSL(0.03, 0.08, 0.10);
  const cool = base.clone().offsetHSL(-0.04, -0.06, -0.14);

  // Seeded hash derived from colorHex for distinct concentric ringlet signatures
  let hash = 2166136261;
  const str = String(colorHex || '#e8d79b');
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const phaseA = ((hash >>> 0) % 1000) * 0.00628;
  const phaseB = (((hash >>> 10) & 1023) % 1000) * 0.00628;

  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  for (let x = 0; x < width; x++) {
    const u = x / (width - 1);

    // Smooth inner & outer radial envelope
    const innerFade = smoothstep(0.0, 0.09, u);
    const outerFade = 1.0 - smoothstep(0.88, 1.0, u);

    // Macro radial structure: faint inner C-ring, dense bright B-ring, outer A-ring
    const cRing = smoothstep(0.03, 0.14, u) * (1.0 - smoothstep(0.18, 0.24, u)) * 0.32;
    const bRing = smoothstep(0.16, 0.25, u) * (1.0 - smoothstep(0.53, 0.565, u)) * 0.92;
    const aRing = smoothstep(0.615, 0.65, u) * (1.0 - smoothstep(0.86, 0.93, u)) * 0.68;
    const fRing = Math.exp(-Math.pow((u - 0.948) * 95.0, 2.0)) * 0.46;

    // Cassini Division (0.55..0.625) + Encke-style narrow gap (0.805..0.822)
    const cassiniGap = 1.0 - 0.93 * smoothstep(0.545, 0.562, u) * (1.0 - smoothstep(0.612, 0.628, u));
    const cassiniHairline = Math.exp(-Math.pow((u - 0.588) * 140.0, 2.0)) * 0.18;
    const enckeGap = 1.0 - 0.85 * smoothstep(0.802, 0.809, u) * (1.0 - smoothstep(0.818, 0.825, u));

    // Multi-frequency fine concentric ice & silicate ringlets
    const r1 = 0.5 + 0.5 * Math.sin(u * 135.0 + phaseA);
    const r2 = 0.5 + 0.5 * Math.sin(u * 340.0 - phaseB + Math.sin(u * 32.0) * 1.4);
    const r3 = 0.5 + 0.5 * Math.cos(u * 780.0 + phaseA * 2.1);
    const ringletMod = 0.52 + r1 * 0.24 + r2 * 0.18 + r3 * 0.12;

    const rawAlpha = ((cRing + bRing + aRing) * cassiniGap * enckeGap + cassiniHairline + fRing) * ringletMod;
    const alpha = Math.max(0, Math.min(1, rawAlpha * innerFade * outerFade));

    // Subtle icy/warm mineral banding across ringlets
    const bandMix = 0.5 + 0.5 * Math.sin(u * 62.0 + phaseB) * 0.6 + (r2 - 0.5) * 0.4;
    const brightBoost = 0.78 + r1 * 0.24 + (bRing > 0.4 ? 0.14 : 0.0);
    const cr = Math.min(1, (cool.r + (warm.r - cool.r) * bandMix) * brightBoost);
    const cg = Math.min(1, (cool.g + (warm.g - cool.g) * bandMix) * brightBoost);
    const cb = Math.min(1, (cool.b + (warm.b - cool.b) * bandMix) * brightBoost);

    const R = Math.round(cr * 255);
    const G = Math.round(cg * 255);
    const B = Math.round(cb * 255);

    for (let y = 0; y < height; y++) {
      // Tiny azimuthal dust grain shimmer
      const shimmer = 0.94 + 0.06 * Math.sin((y / height) * Math.PI * 2 + u * 90.0);
      const idx = (y * width + x) * 4;
      data[idx] = Math.min(255, Math.round(R * shimmer));
      data[idx + 1] = Math.min(255, Math.round(G * shimmer));
      data[idx + 2] = Math.min(255, Math.round(B * shimmer));
      data[idx + 3] = Math.round(alpha * shimmer * 255);
    }
  }

  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Volumetric 3D Dimensional Warp Vortex Tunnel + Exit Shockwave Flash Ring.
 * Features swirling multi-octave plasma ribbons, GPU hyperspace star-streaks,
 * chromatic color-shifting uniforms, soft entrance/exit fades, and zero-allocation
 * camera forward-vector alignment.
 */
export function createWarpTunnelVFX(THREE) {
  const group = new THREE.Group();
  group.name = 'WarpTunnelVFX';
  group.visible = false;

  const colorA = new THREE.Color('#48d8ff');
  const colorB = new THREE.Color('#a65cff');

  // Open-ended converging funnel aligned along -Z ahead of camera (radius 18 far -> 52 near)
  const tunnelGeo = new THREE.CylinderGeometry(18, 52, 220, 32, 16, true);
  tunnelGeo.rotateX(-Math.PI / 2);

  const tunnelMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uColorA: { value: colorA.clone() },
      uColorB: { value: colorB.clone() },
    },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vLocalPos;
      void main() {
        vUv = uv;
        vLocalPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      varying vec3 vLocalPos;

      ${GLSL_NOISE_3D}

      float hash21w(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.53);
        return fract(p.x * p.y);
      }

      void main() {
        float angle = vUv.x * 6.2831853;
        float zCoord = vUv.y; // 0 near camera (+Z), 1 far ahead (-Z)

        // Soft entrance & exit axial fade so geometry rims never hard-clip
        float entranceFade = smoothstep(0.0, 0.18, zCoord);
        float exitFade = smoothstep(1.0, 0.78, zCoord);
        float radialFade = entranceFade * exitFade;

        // Multi-octave swirling plasma vortex ribbons rushing toward the camera
        float rushSpeed = uTime * (4.8 + uIntensity * 8.5);
        float twist = angle + zCoord * 5.6 - uTime * (2.2 + uIntensity * 2.8);
        vec3 flowCoordA = vec3(cos(twist) * 2.15, sin(twist) * 2.15, zCoord * 8.5 + rushSpeed * 0.72);
        vec3 flowCoordB = vec3(cos(twist * 1.5 - 0.8) * 3.6, sin(twist * 1.5 - 0.8) * 3.6, zCoord * 14.0 + rushSpeed * 1.18);

        float oct1 = fbm3D(flowCoordA);
        float oct2 = ridgedFbm3D(flowCoordB);
        float trigRibbon = 0.5 + 0.5 * sin(twist * 5.0 + oct1 * 4.2 + zCoord * 10.0 + uTime * 4.5);
        float plasma = smoothstep(0.26, 0.86, oct1 * 0.62 + trigRibbon * 0.38);
        float filaments = pow(clamp(oct2, 0.0, 1.0), 2.25);

        // Procedural GPU hyperspace star-streaks rushing straight toward the camera
        float laneCount = 72.0;
        float laneId = floor(vUv.x * laneCount);
        float laneU = fract(vUv.x * laneCount) - 0.5;
        float seed = hash21w(vec2(laneId, 19.37));
        float streakSpeed = 1.6 + seed * 2.8;
        float streakPhase = fract(zCoord * 2.2 + uTime * streakSpeed * (0.7 + uIntensity * 1.1) + seed * 11.7);
        float streakHead = smoothstep(0.0, 0.14, streakPhase) * smoothstep(0.55, 0.06, streakPhase);
        float streakWidth = exp(-pow(laneU * (11.0 + seed * 9.0), 2.0));
        float starStreaks = streakHead * streakWidth * step(0.32, seed);

        // Chromatic gold/cyan/fel/violet spectral prism shift across plasma channels
        float chromaShift = smoothstep(0.18, 0.85, oct1 * 0.7 + sin(angle * 3.0 - uTime * 2.4) * 0.18 + 0.15);
        vec3 prismCol = mix(uColorA, uColorB, chromaShift);
        vec3 spectralRim = mix(uColorB, vec3(1.0, 0.92, 0.72), 0.35);
        vec3 col = prismCol * (0.48 + plasma * 0.85)
          + spectralRim * filaments * 0.92
          + mix(uColorA, vec3(0.95, 0.99, 1.0), 0.68) * starStreaks * 1.65;

        // Luminous vanishing-point core hint deep ahead
        float farGlow = smoothstep(0.55, 0.94, zCoord) * exitFade * 0.28;
        col += mix(uColorA, vec3(1.0), 0.5) * farGlow;

        float power = smoothstep(0.0, 0.22, uIntensity);
        float alpha = clamp((plasma * 0.38 + filaments * 0.52 + starStreaks * 0.88 + farGlow) * radialFade * power, 0.0, 0.86);
        gl_FragColor = vec4(col * alpha, alpha);
      }
    `,
  });

  const tunnelMesh = new THREE.Mesh(tunnelGeo, tunnelMat);
  tunnelMesh.position.z = -90;
  tunnelMesh.frustumCulled = false;
  tunnelMesh.renderOrder = 20;
  group.add(tunnelMesh);

  // Outer radial shockwave flash ring expanding cleanly on warp exit
  const ringGeo = new THREE.RingGeometry(8, 28, 64, 2);
  const ringMat = new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 1.0 },
      uTime: { value: 0 },
      uColorA: { value: colorA.clone() },
      uColorB: { value: colorB.clone() },
    },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec2 vLocal;
      void main() {
        vLocal = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vLocal;

      void main() {
        float r = length(vLocal);
        float rad = clamp((r - 8.0) / 20.0, 0.0, 1.0);
        float angle = atan(vLocal.y, vLocal.x);

        float leadingEdge = exp(-pow((rad - 0.72) * 8.5, 2.0));
        float innerWake = smoothstep(0.0, 0.42, rad) * smoothstep(1.0, 0.78, rad) * 0.45;
        float rays = 0.78 + 0.22 * sin(angle * 16.0 - uTime * 9.0) * cos(angle * 9.0 + uTime * 5.0);

        float env = smoothstep(0.0, 0.08, uProgress) * pow(1.0 - clamp(uProgress, 0.0, 1.0), 1.65);
        vec3 col = mix(uColorB, uColorA, rad);
        col = mix(col, vec3(1.0, 0.98, 0.92), leadingEdge * 0.72);

        float alpha = clamp((leadingEdge * 1.15 + innerWake) * rays * env, 0.0, 0.94);
        gl_FragColor = vec4(col * alpha * 1.35, alpha);
      }
    `,
  });

  const shockwaveRing = new THREE.Mesh(ringGeo, ringMat);
  shockwaveRing.position.z = -46;
  shockwaveRing.visible = false;
  shockwaveRing.frustumCulled = false;
  shockwaveRing.renderOrder = 22;
  group.add(shockwaveRing);

  // Zero-allocation scratch objects
  const _camPos = new THREE.Vector3();
  const _camQuat = new THREE.Quaternion();

  let intensity = 0;
  let exitFlashActive = false;
  let exitFlashTime = 0;
  const EXIT_FLASH_DURATION = 0.85;

  function syncVisibility() {
    const showTunnel = intensity >= 0.01;
    tunnelMesh.visible = showTunnel;
    shockwaveRing.visible = exitFlashActive;
    group.visible = showTunnel || exitFlashActive;
  }

  function setIntensity(v) {
    intensity = Math.max(0, Math.min(1, Number(v) || 0));
    tunnelMat.uniforms.uIntensity.value = intensity;
    syncVisibility();
  }

  function setThemeColors(hexA, hexB = null) {
    if (hexA) {
      colorA.set(hexA);
      tunnelMat.uniforms.uColorA.value.copy(colorA);
      ringMat.uniforms.uColorA.value.copy(colorA);
    }
    if (hexB) {
      colorB.set(hexB);
    } else if (hexA) {
      colorB.copy(colorA).offsetHSL(0.14, 0.08, -0.06);
    }
    tunnelMat.uniforms.uColorB.value.copy(colorB);
    ringMat.uniforms.uColorB.value.copy(colorB);
  }

  function triggerExitFlash() {
    exitFlashActive = true;
    exitFlashTime = 0;
    ringMat.uniforms.uProgress.value = 0;
    shockwaveRing.scale.setScalar(0.35);
    syncVisibility();
  }

  function update(dt = 0.016, elapsed = null, camera = null) {
    const delta = Math.min(0.1, dt || 0.016);
    const t = typeof elapsed === 'number' ? elapsed : tunnelMat.uniforms.uTime.value + delta;

    if (exitFlashActive) {
      exitFlashTime += delta;
      const p = Math.min(1, exitFlashTime / EXIT_FLASH_DURATION);
      ringMat.uniforms.uProgress.value = p;
      ringMat.uniforms.uTime.value = t;
      const expandScale = 0.35 + (1 - Math.pow(1 - p, 2.4)) * 7.8;
      shockwaveRing.scale.setScalar(expandScale);
      shockwaveRing.rotation.z += delta * 1.4;
      if (p >= 1) {
        exitFlashActive = false;
      }
    }

    syncVisibility();
    if (!group.visible) return;

    tunnelMat.uniforms.uTime.value = t;
    if (camera) {
      if (typeof camera.getWorldPosition === 'function') {
        camera.getWorldPosition(_camPos);
        camera.getWorldQuaternion(_camQuat);
        group.position.copy(_camPos);
        group.quaternion.copy(_camQuat);
      } else if (camera.position && camera.quaternion) {
        group.position.copy(camera.position);
        group.quaternion.copy(camera.quaternion);
      }
    }
  }

  function dispose() {
    tunnelGeo.dispose();
    tunnelMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
  }

  return {
    group,
    tunnelMesh,
    shockwaveRing,
    setIntensity,
    setThemeColors,
    triggerExitFlash,
    update,
    dispose,
  };
}

/**
 * Generates a crisp horizontal cinema anamorphic optical flare CanvasTexture.
 */
function createAnamorphicStreakTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const cx = w * 0.5;
  const cy = h * 0.5;

  // Soft outer radial solar bloom
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, h * 0.48);
  halo.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
  halo.addColorStop(0.22, 'rgba(255, 245, 224, 0.52)');
  halo.addColorStop(0.55, 'rgba(180, 222, 255, 0.16)');
  halo.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  // Wide primary horizontal anamorphic optical streak (exponential edge fade to zero)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.0, 0.085);
  const wideStreak = ctx.createRadialGradient(0, 0, 0, 0, 0, cx);
  wideStreak.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  wideStreak.addColorStop(0.14, 'rgba(245, 250, 255, 0.82)');
  wideStreak.addColorStop(0.42, 'rgba(165, 218, 255, 0.34)');
  wideStreak.addColorStop(0.74, 'rgba(110, 175, 255, 0.09)');
  wideStreak.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = wideStreak;
  ctx.beginPath();
  ctx.arc(0, 0, cx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Razor-thin incandescent inner core needle
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.0, 0.026);
  const razor = ctx.createRadialGradient(0, 0, 0, 0, 0, cx * 0.82);
  razor.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  razor.addColorStop(0.28, 'rgba(255, 252, 240, 0.72)');
  razor.addColorStop(0.68, 'rgba(210, 238, 255, 0.18)');
  razor.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = razor;
  ctx.beginPath();
  ctx.arc(0, 0, cx * 0.82, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a delicate hexagonal aperture bokeh ghost CanvasTexture for secondary lens flares.
 */
function createHexLensGhostTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;
  const r = size * 0.39;

  ctx.save();
  ctx.translate(cx, cx);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();

  const fillGrad = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r * 1.05);
  fillGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.08)');
  fillGrad.addColorStop(0.66, 'rgba(235, 246, 255, 0.24)');
  fillGrad.addColorStop(0.88, 'rgba(255, 255, 255, 0.56)');
  fillGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = fillGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Anamorphic Star Lens Flare System:
 * Additive optical horizontal streak + 2 screen-axis hexagonal aperture lens ghosts
 * that dynamically position in world space and smoothly fade by view alignment & occlusion.
 */
export function createStarLensFlare(THREE, colorHex = '#fff0c2', scale = 1.0) {
  const group = new THREE.Group();
  group.name = 'StarLensFlare';
  group.visible = false;

  const baseColor = new THREE.Color(colorHex);
  const ghostColorA = baseColor.clone().offsetHSL(0.06, 0.14, 0.04);
  const ghostColorB = baseColor.clone().offsetHSL(-0.12, 0.18, 0.02);

  const streakTex = createAnamorphicStreakTexture(THREE);
  const hexTex = createHexLensGhostTexture(THREE);

  const streakMat = new THREE.SpriteMaterial({
    map: streakTex,
    color: baseColor.clone(),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });
  const streakSprite = new THREE.Sprite(streakMat);
  streakSprite.frustumCulled = false;
  streakSprite.renderOrder = 950;
  group.add(streakSprite);

  const ghostMatA = new THREE.SpriteMaterial({
    map: hexTex,
    color: ghostColorA,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });
  const ghostSpriteA = new THREE.Sprite(ghostMatA);
  ghostSpriteA.frustumCulled = false;
  ghostSpriteA.renderOrder = 949;
  group.add(ghostSpriteA);

  const ghostMatB = new THREE.SpriteMaterial({
    map: hexTex,
    color: ghostColorB,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });
  const ghostSpriteB = new THREE.Sprite(ghostMatB);
  ghostSpriteB.frustumCulled = false;
  ghostSpriteB.renderOrder = 948;
  group.add(ghostSpriteB);

  // Zero-allocation scratch vectors
  const _starPos = new THREE.Vector3();
  const _camPos = new THREE.Vector3();
  const _camFwd = new THREE.Vector3();
  const _toStar = new THREE.Vector3();
  const _ndc = new THREE.Vector3();
  const _ghostNdc = new THREE.Vector3();
  const _ghostRay = new THREE.Vector3();

  let currentOpacity = 0;

  function setColor(hex) {
    baseColor.set(hex);
    streakMat.color.copy(baseColor);
    ghostMatA.color.copy(baseColor).offsetHSL(0.06, 0.14, 0.04);
    ghostMatB.color.copy(baseColor).offsetHSL(-0.12, 0.18, 0.02);
  }

  function update(camera, starWorldPos, occlusionFactor = 1.0) {
    if (!camera || !starWorldPos) {
      group.visible = false;
      return;
    }

    if (Array.isArray(starWorldPos)) {
      _starPos.set(starWorldPos[0], starWorldPos[1], starWorldPos[2]);
    } else {
      _starPos.copy(starWorldPos);
    }

    if (typeof camera.getWorldPosition === 'function') {
      camera.getWorldPosition(_camPos);
      camera.getWorldDirection(_camFwd);
    } else {
      _camPos.copy(camera.position);
      _camFwd.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    }

    _toStar.subVectors(_starPos, _camPos);
    const dist = _toStar.length();
    if (dist < 1e-3) {
      group.visible = false;
      return;
    }
    _toStar.multiplyScalar(1 / dist);

    const alignDot = _camFwd.dot(_toStar);
    const occ = Math.max(0, Math.min(1, Number.isFinite(occlusionFactor) ? occlusionFactor : 1.0));

    let targetOpacity = 0;
    if (alignDot > 0.08 && occ > 0.005) {
      _ndc.copy(_starPos).project(camera);
      const ndcRadius = Math.hypot(_ndc.x, _ndc.y);
      const alignFade = Math.max(0, Math.min(1, (alignDot - 0.12) / 0.72));
      const screenFade = Math.max(0, Math.min(1, 1.28 - ndcRadius * 0.76));
      targetOpacity = alignFade * alignFade * screenFade * occ;
    }

    // Smooth cinema exposure damping when entering/exiting planetary occlusion
    currentOpacity += (targetOpacity - currentOpacity) * 0.22;
    if (currentOpacity < 0.004 && targetOpacity < 0.004) {
      currentOpacity = 0;
      group.visible = false;
      return;
    }

    group.visible = true;

    // Place optical flare at a frustum-safe depth along the star view ray
    const flareDepth = Math.min(dist * 0.85, 420);
    streakSprite.position.copy(_camPos).addScaledVector(_toStar, flareDepth);

    const baseWidth = flareDepth * 0.74 * scale;
    const baseHeight = baseWidth * 0.24;
    const pulseScale = 0.92 + currentOpacity * 0.18;
    streakSprite.scale.set(baseWidth * pulseScale, baseHeight * pulseScale, 1);
    streakMat.opacity = Math.min(0.92, currentOpacity * 0.86);

    // Position the 2 subtle hexagonal lens ghosts mirrored through optical screen center
    const placeGhost = (sprite, mat, mirrorScale, sizeFactor, opacityFactor) => {
      _ghostNdc.set(-_ndc.x * mirrorScale, -_ndc.y * mirrorScale, 0.5).unproject(camera);
      _ghostRay.subVectors(_ghostNdc, _camPos).normalize();
      sprite.position.copy(_camPos).addScaledVector(_ghostRay, flareDepth);
      const sz = flareDepth * sizeFactor * scale;
      sprite.scale.set(sz, sz, 1);
      mat.opacity = Math.min(0.45, currentOpacity * opacityFactor);
    };

    placeGhost(ghostSpriteA, ghostMatA, 0.42, 0.078, 0.28);
    placeGhost(ghostSpriteB, ghostMatB, 0.86, 0.125, 0.20);
  }

  function dispose() {
    streakTex?.dispose();
    hexTex?.dispose();
    streakMat.dispose();
    ghostMatA.dispose();
    ghostMatB.dispose();
  }

  return {
    group,
    streakSprite,
    ghostSpriteA,
    ghostSpriteB,
    setColor,
    update,
    dispose,
  };
}

/**
 * Ship Flight VFX Rig:
 * 1. Dual zero-allocation ring-buffered 32-segment wingtip engine contrail ribbons
 *    updated in world space so trails curve gracefully during banks, climbs, and barrel rolls.
 * 2. Translucent Fresnel Mach boost shock-cone mounted around the ship's prow with animated
 *    plasma ripples when boosting or super-boosting.
 */
export function createShipFlightVFX(THREE, accentHex = '#ffdc7a', secondaryHex = '#6be5ff') {
  const SEGMENTS = 32;
  const POINTS = SEGMENTS + 1;
  const VERTEX_COUNT = POINTS * 2;
  const INDEX_COUNT = SEGMENTS * 6;

  const accentColor = new THREE.Color(accentHex);
  const secondaryColor = new THREE.Color(secondaryHex);

  const trailGroup = new THREE.Group();
  trailGroup.name = 'ShipWingtipTrails';

  // Shared static index & UV buffers for both wingtip ribbons
  const sharedIndices = new Uint16Array(INDEX_COUNT);
  for (let i = 0; i < SEGMENTS; i++) {
    const v0 = i * 2;
    const idx = i * 6;
    sharedIndices[idx] = v0;
    sharedIndices[idx + 1] = v0 + 1;
    sharedIndices[idx + 2] = v0 + 2;
    sharedIndices[idx + 3] = v0 + 2;
    sharedIndices[idx + 4] = v0 + 1;
    sharedIndices[idx + 5] = v0 + 3;
  }

  const sharedUvs = new Float32Array(VERTEX_COUNT * 2);
  for (let i = 0; i < POINTS; i++) {
    const u = i / SEGMENTS;
    sharedUvs[i * 4] = u;
    sharedUvs[i * 4 + 1] = 0;
    sharedUvs[i * 4 + 2] = u;
    sharedUvs[i * 4 + 3] = 1;
  }

  const trailMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAccentColor: { value: accentColor.clone() },
      uSecondaryColor: { value: secondaryColor.clone() },
      uBoostGlow: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    vertexShader: /* glsl */ `
      attribute float aAlpha;
      varying vec2 vUv;
      varying float vAlpha;
      void main() {
        vUv = uv;
        vAlpha = aAlpha;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uAccentColor;
      uniform vec3 uSecondaryColor;
      uniform float uBoostGlow;
      varying vec2 vUv;
      varying float vAlpha;

      void main() {
        float across = abs(vUv.y * 2.0 - 1.0);
        float core = exp(-across * across * 6.5);
        float edgeFade = smoothstep(1.0, 0.15, across);
        float lengthFade = pow(1.0 - vUv.x, 1.45) * smoothstep(0.0, 0.04, vUv.x);

        float ripple = 0.84 + 0.16 * sin(vUv.x * 26.0 - uTime * 22.0);
        vec3 baseCol = mix(uAccentColor, uSecondaryColor, smoothstep(0.05, 0.72, vUv.x));
        vec3 col = mix(baseCol, vec3(1.0, 0.99, 0.95), core * (0.48 + uBoostGlow * 0.34));

        float alpha = clamp((edgeFade * 0.58 + core * 0.62) * lengthFade * vAlpha * ripple, 0.0, 0.95);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * alpha * (1.1 + uBoostGlow * 0.55), alpha);
      }
    `,
  });

  function createRibbonSlot() {
    const positions = new Float32Array(VERTEX_COUNT * 3);
    const alphas = new Float32Array(VERTEX_COUNT);
    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    const alphaAttr = new THREE.BufferAttribute(alphas, 1);
    if (THREE.DynamicDrawUsage !== undefined) {
      posAttr.setUsage(THREE.DynamicDrawUsage);
      alphaAttr.setUsage(THREE.DynamicDrawUsage);
    }
    geo.setAttribute('position', posAttr);
    geo.setAttribute('aAlpha', alphaAttr);
    geo.setAttribute('uv', new THREE.BufferAttribute(sharedUvs, 2));
    geo.setIndex(new THREE.BufferAttribute(sharedIndices, 1));

    const mesh = new THREE.Mesh(geo, trailMat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 14;
    trailGroup.add(mesh);

    return {
      geo,
      mesh,
      posAttr,
      alphaAttr,
      positions,
      alphas,
      ringPos: new Float32Array(POINTS * 3),
      ringAxis: new Float32Array(POINTS * 3),
      ringIntensity: new Float32Array(POINTS),
      head: 0,
      initialized: false,
    };
  }

  const ribbons = [createRibbonSlot(), createRibbonSlot()];

  // Boost Mach Shock-Cone mounted around the ship's prow (apex along -Z forward)
  const coneGeo = new THREE.ConeGeometry(3.8, 9.5, 24, 1, true);
  coneGeo.rotateX(-Math.PI / 2);

  const coneMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uAccentColor: { value: accentColor.clone() },
      uSecondaryColor: { value: secondaryColor.clone() },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uAccentColor;
      uniform vec3 uSecondaryColor;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        // vUv.y = 1 at prow apex, 0 at open trailing skirt
        float along = vUv.y;
        float tipFade = smoothstep(1.0, 0.84, along);
        float skirtFade = smoothstep(0.0, 0.34, along);
        float axialMask = tipFade * skirtFade;

        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(vViewDir);
        float fresnel = pow(1.0 - abs(dot(N, V)), 1.9);

        // Animated Mach plasma shock ripples sweeping aft across the cone
        float angle = vUv.x * 6.2831853;
        float wave1 = 0.5 + 0.5 * sin(along * 28.0 + uTime * 28.0);
        float wave2 = 0.5 + 0.5 * sin(along * 15.0 + uTime * 19.0 + sin(angle * 4.0) * 1.4);
        float shockRing = exp(-pow((along - 0.58) * 6.5, 2.0)) * 0.72;
        float ripples = 0.42 + wave1 * 0.34 + wave2 * 0.24 + shockRing;

        vec3 col = mix(uSecondaryColor, uAccentColor, smoothstep(0.25, 0.88, along));
        col = mix(col, vec3(1.0, 0.99, 0.95), clamp(shockRing * 0.55 + fresnel * 0.35, 0.0, 1.0));

        float alpha = clamp((fresnel * 0.85 + shockRing * 0.42) * ripples * axialMask * uIntensity, 0.0, 0.82);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * alpha * 1.35, alpha);
      }
    `,
  });

  const coneMesh = new THREE.Mesh(coneGeo, coneMat);
  coneMesh.name = 'ShipBoostShockCone';
  coneMesh.position.set(0, 0, -2.2);
  coneMesh.visible = false;
  coneMesh.frustumCulled = false;
  coneMesh.renderOrder = 15;

  // Pre-allocated scratch math objects (ZERO per-frame heap allocation)
  const _wingLocal = new THREE.Vector3();
  const _wingWorld = new THREE.Vector3();
  const _shipRight = new THREE.Vector3();
  const _shipUp = new THREE.Vector3();
  const _ribbonAxis = new THREE.Vector3();
  const _shipQuat = new THREE.Quaternion();
  const _defaultOffsets = [
    [-3.6, -0.2, 2.8],
    [3.6, -0.2, 2.8],
  ];

  let sampleAccum = 0;
  let coneIntensity = 0;
  let boostGlowSmooth = 0;

  function setColors(newAccentHex, newSecondaryHex = null) {
    if (newAccentHex) {
      accentColor.set(newAccentHex);
      trailMat.uniforms.uAccentColor.value.copy(accentColor);
      coneMat.uniforms.uAccentColor.value.copy(accentColor);
    }
    if (newSecondaryHex) {
      secondaryColor.set(newSecondaryHex);
      trailMat.uniforms.uSecondaryColor.value.copy(secondaryColor);
      coneMat.uniforms.uSecondaryColor.value.copy(secondaryColor);
    }
  }

  function resetRibbon(slot, wx = 0, wy = 0, wz = 0, initialized = false) {
    slot.head = 0;
    slot.initialized = initialized;
    for (let i = 0; i < POINTS; i++) {
      const i3 = i * 3;
      slot.ringPos[i3] = wx;
      slot.ringPos[i3 + 1] = wy;
      slot.ringPos[i3 + 2] = wz;
      slot.ringAxis[i3] = 1;
      slot.ringAxis[i3 + 1] = 0;
      slot.ringAxis[i3 + 2] = 0;
      slot.ringIntensity[i] = 0;
    }
    slot.positions.fill(0);
    slot.alphas.fill(0);
    slot.posAttr.needsUpdate = true;
    slot.alphaAttr.needsUpdate = true;
  }

  function reset() {
    sampleAccum = 0;
    coneIntensity = 0;
    boostGlowSmooth = 0;
    coneMat.uniforms.uIntensity.value = 0;
    coneMesh.visible = false;
    resetRibbon(ribbons[0]);
    resetRibbon(ribbons[1]);
  }

  function update(
    dt = 0.016,
    elapsed = null,
    shipGroup = null,
    wingOffsets = null,
    speedRatio = 0,
    boostFactor = 0,
    evading = false,
    superBoost = 0,
  ) {
    const delta = Math.min(0.1, dt || 0.016);
    const t = typeof elapsed === 'number' ? elapsed : trailMat.uniforms.uTime.value + delta;

    const spd = Math.max(0, Math.min(2, Number(speedRatio) || 0));
    const bst = Math.max(0, Math.min(2, Number(boostFactor) || 0));
    const sup = Math.max(0, Math.min(2, Number(superBoost) || 0));
    const evadeMul = evading ? 1.0 : 0.0;

    // 1. Update Mach Boost Shock-Cone
    const rawConeTarget = bst > 0.2 || sup > 0
      ? Math.min(1.0, Math.max((bst - 0.2) / 0.8, sup) * 0.95 + evadeMul * 0.25)
      : 0.0;
    const coneRate = rawConeTarget > coneIntensity ? 7.5 : 5.0;
    coneIntensity += (rawConeTarget - coneIntensity) * Math.min(1, delta * coneRate);

    if (coneIntensity > 0.005) {
      coneMesh.visible = true;
      coneMat.uniforms.uTime.value = t;
      coneMat.uniforms.uIntensity.value = coneIntensity;
      const pulse = 1.0 + Math.sin(t * 24.0) * 0.025 + sup * 0.08;
      coneMesh.scale.set(pulse, pulse, 0.92 + coneIntensity * 0.22);
    } else {
      coneIntensity = 0;
      coneMat.uniforms.uIntensity.value = 0;
      coneMesh.visible = false;
    }

    // 2. Update World-Space Ring-Buffered Wingtip Contrail Ribbons
    if (!shipGroup) return;

    shipGroup.updateMatrixWorld?.();
    if (typeof shipGroup.getWorldQuaternion === 'function') {
      shipGroup.getWorldQuaternion(_shipQuat);
    } else {
      _shipQuat.copy(shipGroup.quaternion);
    }
    _shipRight.set(1, 0, 0).applyQuaternion(_shipQuat).normalize();
    _shipUp.set(0, 1, 0).applyQuaternion(_shipQuat).normalize();
    // Tilt ribbon cross-axis slightly so trails read vividly from both chase-cam & side angles
    _ribbonAxis.copy(_shipRight).multiplyScalar(0.82).addScaledVector(_shipUp, 0.57).normalize();

    const targetBoostGlow = Math.min(1.2, bst * 0.85 + sup * 0.9 + evadeMul * 0.75);
    boostGlowSmooth += (targetBoostGlow - boostGlowSmooth) * Math.min(1, delta * 8.0);
    trailMat.uniforms.uTime.value = t;
    trailMat.uniforms.uBoostGlow.value = boostGlowSmooth;

    sampleAccum += delta;
    const shouldAdvance = sampleAccum >= 0.016;
    if (shouldAdvance) {
      sampleAccum = Math.min(sampleAccum - 0.016, 0.016);
    }

    const activeIntensity = Math.min(
      1.0,
      Math.max(0, (spd - 0.08) * 0.65) + bst * 0.55 + sup * 0.65 + evadeMul * 0.62,
    );
    const halfWidthBase = 0.22 + bst * 0.16 + sup * 0.14 + evadeMul * 0.14;
    const offsets = Array.isArray(wingOffsets) && wingOffsets.length >= 2 ? wingOffsets : _defaultOffsets;

    let anyVisible = false;

    for (let r = 0; r < 2; r++) {
      const slot = ribbons[r];
      const off = offsets[r];
      if (Array.isArray(off)) {
        _wingLocal.set(off[0], off[1], off[2]);
      } else if (off) {
        _wingLocal.copy(off);
      } else {
        _wingLocal.set(r === 0 ? -3.6 : 3.6, -0.2, 2.8);
      }

      _wingWorld.copy(_wingLocal).applyMatrix4(shipGroup.matrixWorld);

      if (!slot.initialized) {
        resetRibbon(slot, _wingWorld.x, _wingWorld.y, _wingWorld.z, true);
      } else {
        const prevIdx3 = slot.head * 3;
        const dx = _wingWorld.x - slot.ringPos[prevIdx3];
        const dy = _wingWorld.y - slot.ringPos[prevIdx3 + 1];
        const dz = _wingWorld.z - slot.ringPos[prevIdx3 + 2];
        const distSq = dx * dx + dy * dy + dz * dz;

        // Guard against warp-jump / respawn teleports stretching ribbons across space
        if (distSq > 14400) {
          resetRibbon(slot, _wingWorld.x, _wingWorld.y, _wingWorld.z, true);
        } else if (shouldAdvance) {
          slot.head = (slot.head - 1 + POINTS) % POINTS;
        }
      }

      // Lock head sample directly onto current wingtip world coordinate (zero gap!)
      const h3 = slot.head * 3;
      slot.ringPos[h3] = _wingWorld.x;
      slot.ringPos[h3 + 1] = _wingWorld.y;
      slot.ringPos[h3 + 2] = _wingWorld.z;
      slot.ringAxis[h3] = _ribbonAxis.x;
      slot.ringAxis[h3 + 1] = _ribbonAxis.y;
      slot.ringAxis[h3 + 2] = _ribbonAxis.z;
      slot.ringIntensity[slot.head] = activeIntensity;

      const posArr = slot.positions;
      const alphaArr = slot.alphas;

      for (let i = 0; i < POINTS; i++) {
        const ringIdx = (slot.head + i) % POINTS;
        const r3 = ringIdx * 3;
        const px = slot.ringPos[r3];
        const py = slot.ringPos[r3 + 1];
        const pz = slot.ringPos[r3 + 2];
        const ax = slot.ringAxis[r3];
        const ay = slot.ringAxis[r3 + 1];
        const az = slot.ringAxis[r3 + 2];
        const segInt = slot.ringIntensity[ringIdx];
        if (segInt > 0.01) anyVisible = true;

        const frac = i / SEGMENTS;
        // Graceful aerodynamic taper: sleek at wingtip, fuller mid-wake, needle tip at tail
        const widthProfile = (0.55 + Math.sin(frac * Math.PI) * 0.65) * (1.0 - frac * 0.85);
        const hw = halfWidthBase * widthProfile;

        const vBase = i * 6;
        posArr[vBase] = px - ax * hw;
        posArr[vBase + 1] = py - ay * hw;
        posArr[vBase + 2] = pz - az * hw;
        posArr[vBase + 3] = px + ax * hw;
        posArr[vBase + 4] = py + ay * hw;
        posArr[vBase + 5] = pz + az * hw;

        const aBase = i * 2;
        alphaArr[aBase] = segInt;
        alphaArr[aBase + 1] = segInt;
      }

      slot.posAttr.needsUpdate = true;
      slot.alphaAttr.needsUpdate = true;
    }

    trailGroup.visible = anyVisible;
  }

  function dispose() {
    for (const slot of ribbons) {
      slot.geo.dispose();
    }
    trailMat.dispose();
    coneGeo.dispose();
    coneMat.dispose();
  }

  return {
    trailGroup,
    coneMesh,
    setColors,
    reset,
    update,
    dispose,
  };
}
