import { brandIcon } from './brand-icons.js';

export const EMBED_SIZE_PRESETS = {
  compact: { width: 560, height: 380, responsive: false, label: '560 × 380 px' },
  standard: { width: 800, height: 520, responsive: false, label: '800 × 520 px' },
  square: { width: 400, height: 400, responsive: false, label: '400 × 400 px' },
  card: { width: 320, height: 420, responsive: false, label: '320 × 420 px' },
  wide: { width: 960, height: 540, responsive: false, label: '960 × 540 px' },
  responsive: { width: null, height: null, responsive: true, label: '16:9 Responsive' },
};

export const EMBED_CAMERA_PRESETS = [
  'full',
  'hero',
  'portrait',
  'closeup',
  'distant',
  'low',
  'side',
  'back',
];

export function getPreviewFrameGeometry(sizeKey = 'standard') {
  const key = EMBED_SIZE_PRESETS[sizeKey] ? sizeKey : 'standard';
  const preset = EMBED_SIZE_PRESETS[key];
  if (preset.responsive) {
    return {
      key,
      responsive: true,
      width: '100%',
      height: '',
      aspectRatio: '16 / 9',
      label: preset.label,
    };
  }
  return {
    key,
    responsive: false,
    width: `${preset.width}px`,
    height: `${preset.height}px`,
    aspectRatio: `${preset.width} / ${preset.height}`,
    label: preset.label,
  };
}

export function applyPreviewFrameSize(shellEl, sizeKey = 'standard', dimBadgeEl = null) {
  const geom = getPreviewFrameGeometry(sizeKey);
  if (shellEl) {
    shellEl.dataset.sizePreset = geom.key;
    shellEl.style.width = geom.width;
    shellEl.style.maxWidth = '100%';
    shellEl.style.aspectRatio = geom.aspectRatio;
    shellEl.style.height = geom.responsive ? '' : geom.height;
  }
  if (dimBadgeEl) {
    dimBadgeEl.textContent = geom.label;
  }
  return geom;
}

function cleanNum(val, min, max, decimals = 2) {
  if (val == null || val === '') return null;
  const n = Number(val);
  if (!Number.isFinite(n)) return null;
  const clamped = Math.max(min, Math.min(max, n));
  const f = Math.pow(10, decimals);
  return Math.round(clamped * f) / f;
}

export function buildEmbedQueryParams(opts = {}) {
  const params = new URLSearchParams();
  const model = String(opts.model || 'arthas-menethil').trim() || 'arthas-menethil';
  params.set('model', model);

  const variant = Math.max(0, Number.parseInt(String(opts.variant || 0), 10) || 0);
  if (variant > 0) params.set('variant', String(variant));

  const tint = Math.max(0, Number.parseInt(String(opts.tint || 0), 10) || 0);
  if (tint > 0) params.set('tint', String(tint));

  const wield = typeof opts.wield === 'string' ? opts.wield.trim().toLowerCase() : '';
  if (wield && ['dual', 'single', 'main', 'offhand', 'form'].includes(wield)) {
    params.set('wield', wield);
  }

  const bg = String(opts.bg || 'obsidian').trim().toLowerCase();
  if (bg === 'custom' && opts.bgHex) {
    const cleanHex = String(opts.bgHex).replace(/^#/, '').toLowerCase();
    if (/^[0-9a-f]{6}$/.test(cleanHex)) params.set('bg', cleanHex);
  } else if (bg && bg !== 'obsidian') {
    params.set('bg', bg);
  } else if (opts.explicitObsidianBg) {
    params.set('bg', 'obsidian');
  }

  if (opts.style && opts.style !== 'classic') params.set('style', opts.style);
  if (opts.lighting) params.set('lighting', opts.lighting);

  const yaw = cleanNum(opts.yaw, -180, 180, 1);
  const pitch = cleanNum(opts.pitch, -75, 75, 1);
  const zoom = cleanNum(opts.zoom, 0.2, 3.0, 2);
  const panX = cleanNum(opts.panX, -1.5, 1.5, 2);
  const panY = cleanNum(opts.panY, -1.5, 1.5, 2);
  const hasCustomCam = opts.useCustomCamera !== false
    && (yaw != null || pitch != null || zoom != null || panX != null || panY != null);

  if (hasCustomCam) {
    if (yaw != null) params.set('yaw', String(yaw));
    if (pitch != null) params.set('pitch', String(pitch));
    if (zoom != null) params.set('zoom', String(zoom));
    if (panX != null && panX !== 0) params.set('panX', String(panX));
    if (panY != null && panY !== 0) params.set('panY', String(panY));
  } else if (opts.camera && opts.camera !== 'full' && EMBED_CAMERA_PRESETS.includes(opts.camera)) {
    params.set('camera', opts.camera);
  }

  if (opts.anim && opts.anim !== 'Ready') params.set('anim', opts.anim);
  if (opts.autoplay === false) params.set('autoplay', '0');
  if (opts.turntable === false) params.set('turntable', '0');

  const defaultPedestal = bg !== 'transparent';
  const rawPlinth = typeof opts.plinth === 'string' ? opts.plinth.trim().toLowerCase() : '';
  if (rawPlinth && rawPlinth !== 'auto') {
    if (!(rawPlinth === 'none' && !defaultPedestal)) {
      params.set('plinth', rawPlinth);
    }
  } else if (typeof opts.pedestal === 'boolean' && opts.pedestal !== defaultPedestal) {
    params.set('pedestal', opts.pedestal ? '1' : '0');
  }
  if (opts.particles === false) params.set('particles', '0');
  if (opts.controls && opts.controls !== '1') params.set('controls', opts.controls);
  if (opts.title === false) params.set('title', '0');
  if (opts.speed && Number(opts.speed) !== 1) params.set('speed', String(opts.speed));

  return params;
}

export function buildEmbedUrl(opts = {}, base = 'https://wowcosmos.com/models/embed/') {
  const params = buildEmbedQueryParams(opts);
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

export function buildIframeSnippet(opts = {}, {
  base = 'https://wowcosmos.com/models/embed/',
  title = 'WoWCosmos 3D Model Viewer',
} = {}) {
  const src = buildEmbedUrl(opts, base);
  const preset = EMBED_SIZE_PRESETS[opts.size] || EMBED_SIZE_PRESETS.standard;
  const safeTitle = String(title || 'WoWCosmos 3D Model Viewer').replace(/"/g, '&quot;');

  if (preset.responsive) {
    return `<div style="position:relative;width:100%;aspect-ratio:16/9;border-radius:12px;overflow:hidden;">\n  <iframe\n    src="${src}"\n    style="position:absolute;inset:0;width:100%;height:100%;border:0;"\n    title="${safeTitle}"\n    loading="lazy"\n    allow="fullscreen; accelerometer"\n    allowfullscreen\n  ></iframe>\n</div>`;
  }

  return `<iframe\n  src="${src}"\n  width="${preset.width}"\n  height="${preset.height}"\n  style="border:0;border-radius:12px;"\n  title="${safeTitle}"\n  loading="lazy"\n  allow="fullscreen; accelerometer"\n  allowfullscreen\n></iframe>`;
}

export async function copyModelText(text, button) {
  if (!text) return false;
  const doc = button.ownerDocument;
  try {
    const clipboard = doc.defaultView?.navigator?.clipboard;
    if (clipboard?.writeText) {
      await clipboard.writeText(text);
      return true;
    }
  } catch { /* A denied Clipboard API can still allow a user-initiated copy. */ }
  const field = doc.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;top:0;opacity:0;pointer-events:none';
  // A modal makes fields mounted outside it inert.
  (button.closest('dialog, [popover]') || doc.body).append(field);
  try {
    field.focus({ preventScroll: true });
    field.select();
    return Boolean(doc.execCommand?.('copy'));
  } catch {
    return false;
  } finally {
    field.remove();
    button.focus({ preventScroll: true });
  }
}

export function wireCopyButton(button, getText) {
  if (!button) return;
  const original = [...button.childNodes];
  let timer;
  button.addEventListener('click', async () => {
    const copied = await copyModelText(getText(), button);
    button.textContent = copied ? 'Copied!' : 'Copy failed';
    clearTimeout(timer);
    timer = setTimeout(() => button.replaceChildren(...original), 1700);
  });
}

export function createPreviewCameraCapture(frame, button, origin) {
  let sequence = 0;
  let pending = null;
  let replyTimer;
  let feedbackTimer;
  const original = button?.innerHTML || '';

  function cancel() {
    clearTimeout(replyTimer);
    pending = null;
    if (button) button.disabled = false;
  }

  function feedback(html) {
    if (!button) return;
    clearTimeout(feedbackTimer);
    button.innerHTML = html;
    feedbackTimer = setTimeout(() => { button.innerHTML = original; }, 1600);
  }

  return {
    request() {
      if (!frame?.contentWindow || !button || pending !== null) return;
      const requestId = ++sequence;
      pending = requestId;
      button.disabled = true;
      replyTimer = setTimeout(() => {
        cancel();
        feedback('Preview unavailable. Try again.');
      }, 900);
      frame.contentWindow.postMessage({ type: 'wowcosmos-3d', action: 'getCamera', requestId }, origin);
    },
    matches(event) {
      return Boolean(frame?.contentWindow && event.source === frame.contentWindow && event.origin === origin);
    },
    accept(data) {
      if (pending === null || data.type !== 'wowcosmos-3d:camera' || data.requestId !== pending) return false;
      cancel();
      feedback(`${brandIcon('check', { size: 14 })} View Captured!`);
      return true;
    },
    cancel,
  };
}

function initEmbedDocs(root) {
  const embedPath = root.dataset.embedPath || '/models/embed/';
  const prodOrigin = root.dataset.productionOrigin || 'https://wowcosmos.com';
  const prodEmbedBase = `${prodOrigin.replace(/\/$/, '')}/models/embed/`;

  // Static code snippet copy buttons (Quick Start, Examples Gallery, API)
  for (const btn of root.querySelectorAll('[data-copy-snippet]')) {
    const id = btn.dataset.copySnippet;
    wireCopyButton(btn, () => document.getElementById(id)?.textContent || '');
  }

  const iframeEl = root.querySelector('[data-pg-iframe]');
  const shellEl = root.querySelector('[data-pg-shell]');
  const sizeBadgeEl = root.querySelector('[data-pg-size-badge]');
  const codeEl = root.querySelector('[data-pg-code]');
  const urlPreviewEl = root.querySelector('[data-pg-url-preview]');
  const statusEl = root.querySelector('[data-pg-status]');
  const copyCodeBtn = root.querySelector('[data-pg-copy-code]');
  const copyUrlBtn = root.querySelector('[data-pg-copy-url]');

  const modelInput = root.querySelector('[data-pg-model]');
  const variantInput = root.querySelector('[data-pg-variant]');
  const bgSelect = root.querySelector('[data-pg-bg-select]');
  const animSelect = root.querySelector('[data-pg-anim]');
  const speedSelect = root.querySelector('[data-pg-speed]');
  const hexInput = root.querySelector('[data-pg-hex]');
  const presetBtns = [...root.querySelectorAll('[data-pg-preset]')];
  const sizeBtns = [...root.querySelectorAll('[data-pg-size]')];
  const bgBtns = [...root.querySelectorAll('[data-pg-bg]')];
  const styleBtns = [...root.querySelectorAll('[data-pg-style]')];
  const lightBtns = [...root.querySelectorAll('[data-pg-light-opt]')];
  const cameraBtns = [...root.querySelectorAll('[data-pg-camera]')];
  const captureCamBtn = root.querySelector('[data-pg-capture-camera]');
  const resetCamBtn = root.querySelector('[data-pg-reset-camera]');
  const camYawInput = root.querySelector('[data-pg-cam-yaw]');
  const camPitchInput = root.querySelector('[data-pg-cam-pitch]');
  const camZoomInput = root.querySelector('[data-pg-cam-zoom]');
  const camPanXInput = root.querySelector('[data-pg-cam-panx]');
  const camPanYInput = root.querySelector('[data-pg-cam-pany]');
  const camValEls = {
    yaw: root.querySelector('[data-pg-cam-val="yaw"]'),
    pitch: root.querySelector('[data-pg-cam-val="pitch"]'),
    zoom: root.querySelector('[data-pg-cam-val="zoom"]'),
    panX: root.querySelector('[data-pg-cam-val="panX"]'),
    panY: root.querySelector('[data-pg-cam-val="panY"]'),
  };
  const controlBtns = [...root.querySelectorAll('[data-pg-controls]')];
  const titleBtns = [...root.querySelectorAll('[data-pg-title]')];
  const pedestalBtns = [...root.querySelectorAll('[data-pg-pedestal]')];
  const checkInputs = [...root.querySelectorAll('[data-pg-opt]')];
  const pmBtns = [...root.querySelectorAll('[data-pg-cmd]')];

  const state = {
    model: 'arthas-menethil',
    label: 'Lich King',
    variant: 0,
    size: 'standard',
    bg: 'obsidian',
    bgHex: '#1a1628',
    style: 'classic',
    lighting: 'frost',
    camera: 'full',
    useCustomCamera: false,
    yaw: null,
    pitch: null,
    zoom: null,
    panX: null,
    panY: null,
    anim: 'Ready',
    speed: 1,
    controls: '1',
    turntable: true,
    pedestal: true,
    particles: true,
    title: true,
    autoplay: true,
  };

  let latestPreviewCamera = { yaw: 8, pitch: 5, zoom: 1, panX: 0, panY: 0 };
  const capture = createPreviewCameraCapture(iframeEl, captureCamBtn, new URL(embedPath, location.href).origin);
  let debounceTimer = 0;

  function syncPressed(buttons, attr, activeVal) {
    for (const btn of buttons) {
      btn.setAttribute('aria-pressed', btn.dataset[attr] === activeVal ? 'true' : 'false');
    }
  }

  function syncCameraSlidersFromValues(v) {
    const yaw = v?.yaw ?? 0;
    const pitch = v?.pitch ?? 5;
    const zoom = v?.zoom ?? 1;
    const panX = v?.panX ?? 0;
    const panY = v?.panY ?? 0;
    if (camYawInput) camYawInput.value = String(yaw);
    if (camPitchInput) camPitchInput.value = String(pitch);
    if (camZoomInput) camZoomInput.value = String(zoom);
    if (camPanXInput) camPanXInput.value = String(panX);
    if (camPanYInput) camPanYInput.value = String(panY);
    if (camValEls.yaw) camValEls.yaw.textContent = `${yaw}°`;
    if (camValEls.pitch) camValEls.pitch.textContent = `${pitch}°`;
    if (camValEls.zoom) camValEls.zoom.textContent = `${Number(zoom).toFixed(2)}×`;
    if (camValEls.panX) camValEls.panX.textContent = Number(panX).toFixed(2);
    if (camValEls.panY) camValEls.panY.textContent = Number(panY).toFixed(2);
  }

  function syncAllControlsFromState() {
    if (modelInput) modelInput.value = state.model;
    if (variantInput) variantInput.value = String(state.variant || 0);
    if (bgSelect) {
      const hasOption = [...bgSelect.options].some(o => o.value === state.bg);
      bgSelect.value = hasOption ? state.bg : 'obsidian';
    }
    if (animSelect) {
      const hasAnim = [...animSelect.options].some(o => o.value === state.anim);
      if (!hasAnim && state.anim) {
        const opt = document.createElement('option');
        opt.value = state.anim;
        opt.textContent = state.anim;
        animSelect.appendChild(opt);
      }
      animSelect.value = state.anim || 'Ready';
    }
    if (speedSelect) speedSelect.value = String(state.speed || 1);
    if (hexInput && state.bgHex) hexInput.value = state.bgHex;

    syncPressed(presetBtns, 'pgPreset', state.model);
    syncPressed(sizeBtns, 'pgSize', state.size);
    syncPressed(bgBtns, 'pgBg', state.bg);
    syncPressed(styleBtns, 'pgStyle', state.style);
    syncPressed(lightBtns, 'pgLightOpt', state.lighting);
    syncPressed(cameraBtns, 'pgCamera', state.useCustomCamera ? '' : state.camera);
    syncPressed(controlBtns, 'pgControls', state.controls);
    syncPressed(titleBtns, 'pgTitle', state.title ? '1' : '0');
    syncPressed(pedestalBtns, 'pgPedestal', state.pedestal ? '1' : '0');

    for (const input of checkInputs) {
      const key = input.dataset.pgOpt;
      if (key && typeof state[key] === 'boolean') {
        input.checked = state[key];
      }
    }

    if (state.useCustomCamera) {
      syncCameraSlidersFromValues(state);
    } else {
      syncCameraSlidersFromValues(latestPreviewCamera);
    }
    applyPreviewFrameSize(shellEl, state.size, sizeBadgeEl);
  }

  function updateCodeOnly() {
    const publicUrl = buildEmbedUrl(state, prodEmbedBase);
    const snippet = buildIframeSnippet(state, {
      base: prodEmbedBase,
      title: `${state.label || state.model} 3D Model on WoWCosmos`,
    });
    if (codeEl) codeEl.textContent = snippet;
    if (urlPreviewEl) urlPreviewEl.textContent = publicUrl;
    if (shellEl) shellEl.dataset.transparentPreview = state.bg === 'transparent' ? 'true' : 'false';
  }

  function updateOutputs({ immediateFrame = false, skipIframeReload = false } = {}) {
    updateCodeOnly();
    applyPreviewFrameSize(shellEl, state.size, sizeBadgeEl);

    if (skipIframeReload) return;
    const localUrl = buildEmbedUrl(state, embedPath);
    clearTimeout(debounceTimer);
    const applyFrame = () => {
      if (iframeEl && iframeEl.getAttribute('src') !== localUrl) {
        if (statusEl) statusEl.textContent = 'Reloading preview...';
        capture.cancel();
        iframeEl.setAttribute('src', localUrl);
      }
    };
    if (immediateFrame) applyFrame();
    else debounceTimer = setTimeout(applyFrame, 180);
  }

  // Preset model buttons
  for (const btn of presetBtns) {
    btn.addEventListener('click', () => {
      state.model = btn.dataset.pgPreset || 'arthas-menethil';
      state.label = btn.textContent.trim();
      state.variant = 0;
      if (btn.dataset.pgLighting) {
        state.lighting = btn.dataset.pgLighting;
      }
      if (btn.dataset.pgBgPreset) {
        state.bg = btn.dataset.pgBgPreset;
      }
      syncAllControlsFromState();
      updateOutputs({ immediateFrame: true });
    });
  }

  modelInput?.addEventListener('input', () => {
    state.model = modelInput.value.trim() || 'arthas-menethil';
    state.label = state.model;
    syncPressed(presetBtns, 'pgPreset', state.model);
    updateOutputs();
  });

  variantInput?.addEventListener('input', () => {
    state.variant = Math.max(0, Number.parseInt(variantInput.value || '0', 10) || 0);
    updateOutputs();
  });

  for (const btn of sizeBtns) {
    btn.addEventListener('click', () => {
      state.size = btn.dataset.pgSize || 'standard';
      syncPressed(sizeBtns, 'pgSize', state.size);
      updateOutputs({ skipIframeReload: true });
    });
  }

  function selectBg(nextBg) {
    state.bg = nextBg || 'obsidian';
    if (state.bg === 'transparent') {
      state.pedestal = false;
    }
    syncAllControlsFromState();
    updateOutputs();
  }

  for (const btn of bgBtns) {
    btn.addEventListener('click', () => selectBg(btn.dataset.pgBg || 'obsidian'));
  }

  bgSelect?.addEventListener('change', () => selectBg(bgSelect.value || 'obsidian'));

  hexInput?.addEventListener('input', () => {
    state.bgHex = hexInput.value || '#1a1628';
    state.bg = 'custom';
    syncPressed(bgBtns, 'pgBg', 'custom');
    updateOutputs();
  });

  for (const btn of styleBtns) {
    btn.addEventListener('click', () => {
      state.style = btn.dataset.pgStyle || 'classic';
      syncPressed(styleBtns, 'pgStyle', state.style);
      updateOutputs();
    });
  }

  for (const btn of lightBtns) {
    btn.addEventListener('click', () => {
      state.lighting = btn.dataset.pgLightOpt || 'gold';
      syncPressed(lightBtns, 'pgLightOpt', state.lighting);
      updateOutputs();
    });
  }

  // Shot preset pills: update live preview seamlessly via postMessage + update code
  for (const btn of cameraBtns) {
    btn.addEventListener('click', () => {
      state.camera = btn.dataset.pgCamera || 'full';
      state.useCustomCamera = false;
      state.yaw = null;
      state.pitch = null;
      state.zoom = null;
      state.panX = null;
      state.panY = null;
      syncPressed(cameraBtns, 'pgCamera', state.camera);
      if (iframeEl?.contentWindow) {
        iframeEl.contentWindow.postMessage({ type: 'wowcosmos-3d', action: 'setCamera', value: state.camera }, '*');
        updateOutputs({ skipIframeReload: true });
      } else {
        updateOutputs();
      }
    });
  }

  function applyCapturedCamera(view) {
    if (!view) return;
    state.useCustomCamera = true;
    state.camera = 'custom';
    state.yaw = view.yaw;
    state.pitch = view.pitch;
    state.zoom = view.zoom;
    state.panX = view.panX;
    state.panY = view.panY;
    syncPressed(cameraBtns, 'pgCamera', '');
    syncCameraSlidersFromValues(view);
    updateOutputs({ skipIframeReload: true });
  }

  captureCamBtn?.addEventListener('click', capture.request);

  resetCamBtn?.addEventListener('click', () => {
    state.camera = 'full';
    state.useCustomCamera = false;
    state.yaw = null;
    state.pitch = null;
    state.zoom = null;
    state.panX = null;
    state.panY = null;
    syncPressed(cameraBtns, 'pgCamera', 'full');
    syncCameraSlidersFromValues({ yaw: 8, pitch: 5, zoom: 1, panX: 0, panY: 0 });
    iframeEl?.contentWindow?.postMessage({ type: 'wowcosmos-3d', action: 'resetCamera' }, '*');
    updateOutputs({ skipIframeReload: true });
  });

  function handleCameraSliderChange() {
    state.useCustomCamera = true;
    state.camera = 'custom';
    state.yaw = Number(camYawInput?.value ?? 0);
    state.pitch = Number(camPitchInput?.value ?? 0);
    state.zoom = Number(camZoomInput?.value ?? 1);
    state.panX = Number(camPanXInput?.value ?? 0);
    state.panY = Number(camPanYInput?.value ?? 0);
    syncPressed(cameraBtns, 'pgCamera', '');
    syncCameraSlidersFromValues(state);
    iframeEl?.contentWindow?.postMessage({
      type: 'wowcosmos-3d',
      action: 'setCameraView',
      yaw: state.yaw,
      pitch: state.pitch,
      zoom: state.zoom,
      panX: state.panX,
      panY: state.panY,
    }, '*');
    updateOutputs({ skipIframeReload: true });
  }

  for (const inp of [camYawInput, camPitchInput, camZoomInput, camPanXInput, camPanYInput]) {
    inp?.addEventListener('input', handleCameraSliderChange);
  }

  animSelect?.addEventListener('change', () => {
    state.anim = animSelect.value || 'Ready';
    updateOutputs();
  });

  speedSelect?.addEventListener('change', () => {
    state.speed = Number(speedSelect.value) || 1;
    updateOutputs();
  });

  for (const btn of controlBtns) {
    btn.addEventListener('click', () => {
      state.controls = btn.dataset.pgControls || '1';
      syncPressed(controlBtns, 'pgControls', state.controls);
      updateOutputs();
    });
  }

  for (const btn of titleBtns) {
    btn.addEventListener('click', () => {
      state.title = btn.dataset.pgTitle !== '0';
      syncPressed(titleBtns, 'pgTitle', state.title ? '1' : '0');
      updateOutputs();
    });
  }

  for (const btn of pedestalBtns) {
    btn.addEventListener('click', () => {
      state.pedestal = btn.dataset.pgPedestal !== '0';
      syncPressed(pedestalBtns, 'pgPedestal', state.pedestal ? '1' : '0');
      updateOutputs();
    });
  }

  for (const input of checkInputs) {
    input.addEventListener('change', () => {
      const key = input.dataset.pgOpt;
      if (key) state[key] = input.checked;
      updateOutputs();
    });
  }

  // Wire live postMessage quick-test buttons under playground
  for (const btn of pmBtns) {
    btn.addEventListener('click', () => {
      const action = btn.dataset.pgCmd;
      const value = btn.dataset.pgVal;
      if (!iframeEl?.contentWindow || !action) return;
      iframeEl.contentWindow.postMessage({ type: 'wowcosmos-3d', action, value }, '*');
      if (statusEl) statusEl.textContent = `Sent ${action}${value ? `("${value}")` : '()'}`;
    });
  }

  // Wire "Load in Playground" buttons on the Live Embed Example cards
  for (const btn of root.querySelectorAll('[data-load-example]')) {
    btn.addEventListener('click', () => {
      try {
        const cfg = JSON.parse(btn.dataset.loadExample || '{}');
        state.model = cfg.model || 'arthas-menethil';
        state.label = cfg.label || state.model;
        state.variant = Number(cfg.variant) || 0;
        state.bg = cfg.bg || 'obsidian';
        state.style = cfg.style || 'classic';
        state.lighting = cfg.lighting || 'gold';
        state.camera = cfg.camera || 'full';
        state.useCustomCamera = Boolean(cfg.yaw != null || cfg.pitch != null || cfg.zoom != null || cfg.panX != null || cfg.panY != null);
        state.yaw = cfg.yaw ?? null;
        state.pitch = cfg.pitch ?? null;
        state.zoom = cfg.zoom ?? null;
        state.panX = cfg.panX ?? null;
        state.panY = cfg.panY ?? null;
        state.anim = cfg.anim || 'Ready';
        state.speed = Number(cfg.speed) || 1;
        state.controls = cfg.controls != null ? String(cfg.controls) : '1';
        state.title = cfg.title !== false;
        state.pedestal = cfg.pedestal !== false;
        state.turntable = cfg.turntable !== false;
        state.particles = cfg.particles !== false;
        state.autoplay = cfg.autoplay !== false;
        syncAllControlsFromState();
        updateOutputs({ immediateFrame: true });
        document.getElementById('playground')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch {}
    });
  }

  // Wire Interactive postMessage JavaScript API Demo (Example #7)
  const apiDemoFrame = root.querySelector('[data-api-demo-iframe]');
  const apiDemoLog = root.querySelector('[data-api-demo-log]');
  const apiDemoShell = root.querySelector('[data-api-demo-shell]');
  const apiDemoState = {
    paused: false,
    style: 'classic',
    pedestal: true,
    backdrop: 'icecrown',
  };

  function sendApiDemoMessage(payload) {
    if (apiDemoFrame?.contentWindow) {
      apiDemoFrame.contentWindow.postMessage(payload, '*');
    }
    if (apiDemoLog) {
      apiDemoLog.textContent = `iframe.contentWindow.postMessage(\n  ${JSON.stringify(payload, null, 2).replace(/\n/g, '\n  ')},\n  'https://wowcosmos.com'\n);`;
    }
  }

  for (const btn of root.querySelectorAll('[data-api-demo-action]')) {
    btn.addEventListener('click', () => {
      const action = btn.dataset.apiDemoAction;
      const rawVal = btn.dataset.apiDemoValue;
      if (action === 'togglePlay') {
        apiDemoState.paused = !apiDemoState.paused;
        btn.innerHTML = apiDemoState.paused
          ? `${brandIcon('play', { size: 14 })} Play`
          : `${brandIcon('pause', { size: 14 })} Pause`;
        sendApiDemoMessage({ type: 'wowcosmos-3d', action: apiDemoState.paused ? 'pause' : 'play' });
      } else if (action === 'toggleStyle') {
        apiDemoState.style = apiDemoState.style === 'classic' ? 'comic' : 'classic';
        btn.innerHTML = apiDemoState.style === 'comic'
          ? `${brandIcon('palette', { size: 14 })} Comic → Classic`
          : `${brandIcon('palette', { size: 14 })} Classic → Comic`;
        sendApiDemoMessage({ type: 'wowcosmos-3d', action: 'setStyle', value: apiDemoState.style });
      } else if (action === 'togglePedestal') {
        apiDemoState.pedestal = !apiDemoState.pedestal;
        btn.setAttribute('aria-pressed', apiDemoState.pedestal ? 'true' : 'false');
        sendApiDemoMessage({ type: 'wowcosmos-3d', action: 'setPedestal', value: apiDemoState.pedestal });
      } else if (action === 'setBackdrop') {
        apiDemoState.backdrop = rawVal || 'auto';
        if (apiDemoShell) apiDemoShell.dataset.transparentPreview = apiDemoState.backdrop === 'transparent' ? 'true' : 'false';
        sendApiDemoMessage({ type: 'wowcosmos-3d', action: 'setBackdrop', value: apiDemoState.backdrop });
      } else if (action === 'setCamera') {
        sendApiDemoMessage({ type: 'wowcosmos-3d', action: 'setCamera', value: rawVal || 'full' });
      } else if (action === 'setCameraView') {
        sendApiDemoMessage({
          type: 'wowcosmos-3d',
          action: 'setCameraView',
          yaw: 18,
          pitch: -4,
          zoom: 0.34,
          panX: 0,
          panY: 0.32,
        });
      } else if (action === 'setModel') {
        sendApiDemoMessage({ type: 'wowcosmos-3d', action: 'setModel', value: rawVal || 'boss-1636' });
      }
    });
  }

  window.addEventListener('message', event => {
    const data = event.data;
    if (!capture.matches(event) || !data || typeof data !== 'object') return;

    if (data.type === 'wowcosmos-3d:camera') {
      latestPreviewCamera = {
        yaw: Number(data.yaw) || 0,
        pitch: Number(data.pitch) || 0,
        zoom: Number(data.zoom) || 1,
        panX: Number(data.panX) || 0,
        panY: Number(data.panY) || 0,
      };
      if (capture.accept(data)) {
        applyCapturedCamera(latestPreviewCamera);
      } else if (!state.useCustomCamera) {
        syncCameraSlidersFromValues(latestPreviewCamera);
      }
      return;
    }

    if (data.type !== 'wowcosmos-3d:ready') return;
    const clips = Array.isArray(data.animations) ? data.animations : [];
    if (data.cameraView) {
      latestPreviewCamera = data.cameraView;
      if (!state.useCustomCamera) syncCameraSlidersFromValues(data.cameraView);
    }
    if (statusEl) {
      statusEl.textContent = `ready · ${data.name || data.model} (${clips.length} clips)`;
    }
    if (clips.length && animSelect) {
      const prev = animSelect.value;
      animSelect.replaceChildren(
        ...clips.map(name => {
          const opt = document.createElement('option');
          opt.value = name;
          opt.textContent = name;
          return opt;
        }),
      );
      if (clips.includes(prev)) animSelect.value = prev;
      else animSelect.value = clips.find(c => c.toLowerCase() === 'ready') || clips.find(c => c.toLowerCase() === 'stand') || clips[0];
    }
  });

  wireCopyButton(copyCodeBtn, () => codeEl?.textContent || '');
  wireCopyButton(copyUrlBtn, () => buildEmbedUrl(state, prodEmbedBase));

  syncAllControlsFromState();
  updateOutputs();
}

if (typeof document !== 'undefined') {
  const docsRoot = document.querySelector('[data-embed-docs]');
  if (docsRoot) {
    initEmbedDocs(docsRoot);
  }
}
