export const EMBED_SIZE_PRESETS = {
  compact: { width: 560, height: 380, responsive: false },
  standard: { width: 720, height: 480, responsive: false },
  wide: { width: 960, height: 540, responsive: false },
  responsive: { width: null, height: null, responsive: true },
};

export function buildEmbedQueryParams(opts = {}) {
  const params = new URLSearchParams();
  const model = String(opts.model || 'arthas-menethil').trim() || 'arthas-menethil';
  params.set('model', model);

  const variant = Math.max(0, Number.parseInt(String(opts.variant || 0), 10) || 0);
  if (variant > 0) params.set('variant', String(variant));

  const bg = opts.bg || 'studio';
  if (bg === 'custom' && opts.bgHex) {
    const cleanHex = String(opts.bgHex).replace(/^#/, '').toLowerCase();
    if (/^[0-9a-f]{6}$/.test(cleanHex)) params.set('bg', cleanHex);
  } else if (bg && bg !== 'studio') {
    params.set('bg', bg);
  }

  if (opts.style && opts.style !== 'classic') params.set('style', opts.style);
  if (opts.lighting && opts.lighting !== 'gold') params.set('lighting', opts.lighting);
  if (opts.anim && opts.anim !== 'Stand') params.set('anim', opts.anim);
  if (opts.autoplay === false) params.set('autoplay', '0');
  if (opts.turntable === false) params.set('turntable', '0');

  const defaultPedestal = bg !== 'transparent';
  if (typeof opts.pedestal === 'boolean' && opts.pedestal !== defaultPedestal) {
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

function wireCopyButton(button, getText) {
  if (!button) return;
  const original = button.textContent;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(getText());
      button.textContent = 'Copied!';
      setTimeout(() => {
        button.textContent = original;
      }, 1700);
    } catch {}
  });
}

function initEmbedDocs(root) {
  const embedPath = root.dataset.embedPath || '/models/embed/';
  const prodOrigin = root.dataset.productionOrigin || 'https://wowcosmos.com';
  const prodEmbedBase = `${prodOrigin.replace(/\/$/, '')}/models/embed/`;

  // Static code snippet copy buttons
  for (const btn of root.querySelectorAll('[data-copy-snippet]')) {
    const id = btn.dataset.copySnippet;
    wireCopyButton(btn, () => document.getElementById(id)?.textContent || '');
  }

  const iframeEl = root.querySelector('[data-pg-iframe]');
  const shellEl = root.querySelector('[data-pg-shell]');
  const codeEl = root.querySelector('[data-pg-code]');
  const urlPreviewEl = root.querySelector('[data-pg-url-preview]');
  const statusEl = root.querySelector('[data-pg-status]');
  const copyCodeBtn = root.querySelector('[data-pg-copy-code]');
  const copyUrlBtn = root.querySelector('[data-pg-copy-url]');

  const modelInput = root.querySelector('[data-pg-model]');
  const variantInput = root.querySelector('[data-pg-variant]');
  const animSelect = root.querySelector('[data-pg-anim]');
  const speedSelect = root.querySelector('[data-pg-speed]');
  const hexInput = root.querySelector('[data-pg-hex]');
  const presetBtns = [...root.querySelectorAll('[data-pg-preset]')];
  const sizeBtns = [...root.querySelectorAll('[data-pg-size]')];
  const bgBtns = [...root.querySelectorAll('[data-pg-bg]')];
  const styleBtns = [...root.querySelectorAll('[data-pg-style]')];
  const lightBtns = [...root.querySelectorAll('[data-pg-light-opt]')];
  const controlBtns = [...root.querySelectorAll('[data-pg-controls]')];
  const checkInputs = [...root.querySelectorAll('[data-pg-opt]')];
  const pmBtns = [...root.querySelectorAll('[data-pg-cmd]')];

  const state = {
    model: 'arthas-menethil',
    label: 'Lich King',
    variant: 0,
    size: 'standard',
    bg: 'studio',
    bgHex: '#1a1628',
    style: 'classic',
    lighting: 'frost',
    anim: 'Stand',
    speed: 1,
    controls: '1',
    turntable: true,
    pedestal: true,
    particles: true,
    title: true,
    autoplay: true,
  };

  let debounceTimer = 0;

  function syncPressed(buttons, attr, activeVal) {
    for (const btn of buttons) {
      btn.setAttribute('aria-pressed', btn.dataset[attr] === activeVal ? 'true' : 'false');
    }
  }

  function updateOutputs({ immediateFrame = false } = {}) {
    const publicUrl = buildEmbedUrl(state, prodEmbedBase);
    const localUrl = buildEmbedUrl(state, embedPath);
    const snippet = buildIframeSnippet(state, {
      base: prodEmbedBase,
      title: `${state.label || state.model} 3D Model on WoWCosmos`,
    });

    if (codeEl) codeEl.textContent = snippet;
    if (urlPreviewEl) urlPreviewEl.textContent = publicUrl;
    if (shellEl) shellEl.dataset.transparentPreview = state.bg === 'transparent' ? 'true' : 'false';

    clearTimeout(debounceTimer);
    const applyFrame = () => {
      if (iframeEl && iframeEl.getAttribute('src') !== localUrl) {
        if (statusEl) statusEl.textContent = 'Reloading preview...';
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
      if (modelInput) modelInput.value = state.model;
      if (variantInput) variantInput.value = '0';
      if (btn.dataset.pgLighting) {
        state.lighting = btn.dataset.pgLighting;
        syncPressed(lightBtns, 'pgLightOpt', state.lighting);
      }
      syncPressed(presetBtns, 'pgPreset', state.model);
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
      updateOutputs();
    });
  }

  for (const btn of bgBtns) {
    btn.addEventListener('click', () => {
      state.bg = btn.dataset.pgBg || 'studio';
      syncPressed(bgBtns, 'pgBg', state.bg);
      if (state.bg === 'transparent') {
        state.pedestal = false;
        const pedCheck = root.querySelector('[data-pg-opt="pedestal"]');
        if (pedCheck) pedCheck.checked = false;
      }
      updateOutputs();
    });
  }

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

  animSelect?.addEventListener('change', () => {
    state.anim = animSelect.value || 'Stand';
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

  for (const input of checkInputs) {
    input.addEventListener('change', () => {
      const key = input.dataset.pgOpt;
      if (key) state[key] = input.checked;
      updateOutputs();
    });
  }

  // Wire live postMessage quick-test buttons
  for (const btn of pmBtns) {
    btn.addEventListener('click', () => {
      const action = btn.dataset.pgCmd;
      const value = btn.dataset.pgVal;
      if (!iframeEl?.contentWindow || !action) return;
      iframeEl.contentWindow.postMessage({ type: 'wowcosmos-3d', action, value }, '*');
      if (statusEl) statusEl.textContent = `Sent ${action}${value ? `("${value}")` : '()'}`;
    });
  }

  window.addEventListener('message', (event) => {
    if (event.data?.type !== 'wowcosmos-3d:ready') return;
    const clips = Array.isArray(event.data.animations) ? event.data.animations : [];
    if (statusEl) {
      statusEl.textContent = `ready · ${event.data.name || event.data.model} (${clips.length} clips)`;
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
      else animSelect.value = clips[0];
    }
  });

  wireCopyButton(copyCodeBtn, () => codeEl?.textContent || '');
  wireCopyButton(copyUrlBtn, () => buildEmbedUrl(state, prodEmbedBase));

  updateOutputs();
}

if (typeof document !== 'undefined') {
  const docsRoot = document.querySelector('[data-embed-docs]');
  if (docsRoot) {
    initEmbedDocs(docsRoot);
  }
}
