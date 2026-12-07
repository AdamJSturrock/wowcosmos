// Great Dark Beyond — DOM Bootstrap, Hangar UI, HUD Renderer, Input Controller & Star Map Wiring

import { PLAYABLE_SHIPS, STAR_SYSTEMS } from './cosmos-data.js';
import { createSpaceSimEngine } from './engine.js';
import { createHoloStarMap } from './starmap.js';

const ULTIMATE_DESCRIPTIONS = {
  'lights-judgment': 'Fires a blinding golden Lightforged orbital beam from the prow, vaporizing hostile formations along its path.',
  'fel-nova': 'Detonates an expanding emerald-gold chaos shockwave around your hull, incinerating nearby fighters and shredding shields.',
  'arcane-singularity': 'Launches a gravity-warping violet vortex that pulls enemy craft inward before imploding in an arcane blast.',
  'phase-barrage': 'Unleashes an 8-missile lock-on swarm fanning across multiple hostile vessels simultaneously.',
};

const ULTIMATE_SHORT_LABELS = {
  'lights-judgment': 'JUDGMENT',
  'fel-nova': 'NOVA',
  'arcane-singularity': 'VORTEX',
  'phase-barrage': 'BARRAGE',
};

const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function formatCompass(deg, compact = false) {
  const idx = Math.round(((deg % 360) / 45)) % 8;
  const cur = COMPASS_POINTS[idx];
  const padded = String(Math.round(deg)).padStart(3, '0');
  if (compact) return `${cur} · ${padded}°`;
  const prev = COMPASS_POINTS[(idx + 7) % 8];
  const next = COMPASS_POINTS[(idx + 1) % 8];
  return `${prev}  ·  ${cur} (${padded}°)  ·  ${next}`;
}

function formatDistance(meters) {
  if (!Number.isFinite(meters)) return '0m';
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
  return `${Math.round(meters)}m`;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function initSpaceSim() {
  const root = document.querySelector('[data-space-root]');
  const viewport = document.querySelector('[data-space-viewport]');
  if (!root || !viewport) return;

  const fxLayer = root.querySelector('[data-space-fx]');
  const loaderEl = root.querySelector('[data-space-loader]');
  const loaderBar = root.querySelector('[data-loader-bar]');
  const loaderFill = root.querySelector('[data-loader-fill]');
  const loaderStatus = root.querySelector('[data-loader-status]');

  const menuEl = root.querySelector('[data-space-menu]');
  const shipListEl = root.querySelector('[data-ship-list]');
  const atlasCountEl = root.querySelector('[data-atlas-count]');
  const elShipFaction = root.querySelector('[data-ship-faction]');
  const elShipName = root.querySelector('[data-ship-name]');
  const elShipClass = root.querySelector('[data-ship-class]');
  const elShipBadge = root.querySelector('[data-ship-atlas-badge]');
  const elShipLore = root.querySelector('[data-ship-lore]');
  const elStatSpeed = root.querySelector('[data-stat-speed]');
  const elStatAgility = root.querySelector('[data-stat-agility]');
  const elStatFirepower = root.querySelector('[data-stat-firepower]');
  const elStatShields = root.querySelector('[data-stat-shields]');
  const elUltName = root.querySelector('[data-ship-ultimate-name]');
  const elUltDesc = root.querySelector('[data-ship-ultimate-desc]');

  const cinematicEl = root.querySelector('[data-space-cinematic]');
  const cinematicKicker = root.querySelector('[data-cinematic-kicker]');
  const cinematicLine = root.querySelector('[data-cinematic-line]');

  const hudEl = root.querySelector('[data-space-hud]');
  const markersLayer = root.querySelector('[data-markers-layer]');
  const fpsPill = root.querySelector('[data-fps-pill]');
  const hudSector = root.querySelector('[data-hud-sector]');
  const hudNearest = root.querySelector('[data-hud-nearest]');
  const hudCompass = root.querySelector('[data-hud-compass]');
  const cameraLabel = root.querySelector('[data-camera-label]');

  const missionTag = root.querySelector('[data-mission-tag]');
  const hudScore = root.querySelector('[data-hud-score]');
  const missionTitle = root.querySelector('[data-mission-title]');
  const missionObj = root.querySelector('[data-mission-obj]');
  const missionFill = root.querySelector('[data-mission-fill]');
  const missionStep = root.querySelector('[data-mission-step]');
  const hudExploration = root.querySelector('[data-hud-exploration]');

  const aimTetherLine = root.querySelector('[data-aim-tether-line]');
  const aimCursorEl = root.querySelector('[data-aim-cursor]');
  const steerToggleBtn = root.querySelector('[data-toggle-steer]');
  const steerLabelEl = root.querySelector('[data-steer-label]');

  const dossierVoiceBar = root.querySelector('[data-dossier-voice-bar]');
  const dossierVoiceBtn = root.querySelector('[data-dossier-voice-btn]');
  const dossierVoiceLabel = root.querySelector('[data-dossier-voice-label]');
  let activeDossierVoiceBodyId = null;

  const bannerEl = root.querySelector('[data-hud-banner]');
  const bannerKicker = root.querySelector('[data-banner-kicker]');
  const bannerTitle = root.querySelector('[data-banner-title]');
  let bannerTimeout = 0;

  const scanPromptBtn = root.querySelector('[data-scan-prompt]');
  const scanLabel = root.querySelector('[data-scan-label]');

  const hudShieldVal = root.querySelector('[data-hud-shield-val]');
  const hudShieldBar = root.querySelector('[data-hud-shield-bar]');
  const hudHullVal = root.querySelector('[data-hud-hull-val]');
  const hudHullBar = root.querySelector('[data-hud-hull-bar]');
  const hudSpeed = root.querySelector('[data-hud-speed]');
  const hudSpeedUnit = root.querySelector('[data-hud-speed-unit]');
  const hudThrottleBar = root.querySelector('[data-hud-throttle-bar]');
  const hudBoostBar = root.querySelector('[data-hud-boost-bar]');
  const hudHeatBar = root.querySelector('[data-hud-heat-bar]');
  const hudMissileCd = root.querySelector('[data-hud-missile-cd]');
  const hudUltName = root.querySelector('[data-hud-ult-name]');
  const hudUltCd = root.querySelector('[data-hud-ult-cd]');
  const mobShield = root.querySelector('[data-mob-shield]');
  const mobShieldBar = root.querySelector('[data-mob-shield-bar]');
  const mobHull = root.querySelector('[data-mob-hull]');
  const mobHullBar = root.querySelector('[data-mob-hull-bar]');
  const mobSpeed = root.querySelector('[data-mob-speed]');
  const mobSpeedUnit = root.querySelector('[data-mob-speed-unit]');
  const touchMslCd = root.querySelector('[data-touch-msl-cd]');
  const touchUltCd = root.querySelector('[data-touch-ult-cd]');
  const throttleRail = root.querySelector('[data-touch-throttle]');
  const throttleFill = root.querySelector('[data-throttle-fill]');
  const throttleThumb = root.querySelector('[data-throttle-thumb]');

  const dossierEl = root.querySelector('[data-space-dossier]');
  const dossierType = root.querySelector('[data-dossier-type]');
  const dossierTitle = root.querySelector('[data-dossier-title]');
  const dossierSub = root.querySelector('[data-dossier-sub]');
  const dossierBody = root.querySelector('[data-dossier-body]');
  const dossierFacts = root.querySelector('[data-dossier-facts]');
  const dossierAtlasLink = root.querySelector('[data-dossier-atlas-link]');

  const starMapHost = root.querySelector('[data-space-starmap]');
  const settingsEl = root.querySelector('[data-space-settings]');
  const gameoverEl = root.querySelector('[data-space-gameover]');
  const touchHud = root.querySelector('[data-space-touch]');
  const audioBtn = root.querySelector('[data-toggle-audio]');

  const settingMouseSteer = root.querySelector('[data-setting-mouse-steer]');
  const settingBloom = root.querySelector('[data-setting-bloom]');
  const settingInvert = root.querySelector('[data-setting-invert]');
  const settingFps = root.querySelector('[data-setting-fps]');
  const settingQuality = root.querySelector('[data-setting-quality]');

  const isTouchDevice = window.matchMedia?.('(pointer: coarse)').matches;
  const isCompactMobile = () => isTouchDevice || window.innerWidth <= 768;

  function showBanner(kicker, title, duration = 3200) {
    if (!bannerEl) return;
    bannerKicker.textContent = kicker;
    bannerTitle.textContent = title;
    bannerEl.hidden = false;
    clearTimeout(bannerTimeout);
    bannerTimeout = setTimeout(() => {
      bannerEl.hidden = true;
    }, duration);
  }

  function renderDossier(body, meta = {}) {
    if (!dossierEl || !body) return;
    dossierType.textContent = body.type === 'station' ? 'ORBITAL STATION SCAN' : body.type === 'moon' ? 'LUNAR TELEMETRY' : 'PLANETARY LORE SCAN';
    dossierTitle.textContent = body.loreTitle || body.name;
    dossierSub.textContent = body.subtitle || '';
    dossierBody.textContent = body.loreSummary || '';
    dossierFacts.innerHTML = '';
    const ul = document.createElement('ul');
    ul.style.margin = '0';
    ul.style.padding = '0';
    for (const fact of body.loreFacts || []) {
      const li = document.createElement('li');
      li.textContent = fact;
      ul.appendChild(li);
    }
    dossierFacts.appendChild(ul);
    const atlasBase = root.dataset.atlasHref || '/atlas/';
    dossierAtlasLink.href = `${atlasBase}#retail/${encodeURIComponent(body.id)}`;

    // Wire real Astral Chronicle Voice Narration bar when verified audio-tour clip exists!
    const voiceUrl = meta?.voiceUrl || engine.audio.getVoiceoverUrl?.(body.id) || null;
    activeDossierVoiceBodyId = voiceUrl ? body.id : null;
    if (dossierVoiceBar) {
      dossierVoiceBar.hidden = !voiceUrl;
      if (voiceUrl && dossierVoiceBtn && dossierVoiceLabel) {
        dossierVoiceBtn.setAttribute('aria-pressed', 'true');
        dossierVoiceLabel.textContent = 'Playing Astral Chronicle Narration';
      }
    }

    dossierEl.hidden = false;
  }

  function syncPhaseUi(phase) {
    root.dataset.phase = phase;
    loaderEl.hidden = phase !== 'loading';
    menuEl.hidden = phase !== 'menu';
    cinematicEl.hidden = phase !== 'cinematic';
    hudEl.hidden = phase !== 'playing' && phase !== 'warping';
    gameoverEl.hidden = phase !== 'gameover';
    if (touchHud) {
      touchHud.hidden = !isCompactMobile() || phase !== 'playing';
    }
    fxLayer?.classList.toggle('is-warping', phase === 'warping');
    if (phase === 'warping') {
      if (hudSpeed) hudSpeed.textContent = 'WARP ×8.4';
      if (hudSpeedUnit) hudSpeedUnit.textContent = 'SLIPSTREAM';
      if (mobSpeed) mobSpeed.textContent = 'WARP ×8.4';
      if (mobSpeedUnit) mobSpeedUnit.textContent = '';
    } else {
      if (hudSpeedUnit) hudSpeedUnit.textContent = 'M/S';
      if (mobSpeedUnit) mobSpeedUnit.textContent = 'M/S';
    }
  }

  // Boot Core 3D Engine
  const engine = createSpaceSimEngine({
    viewport,
    callbacks: {
      onLoadProgress(pct, label) {
        if (loaderFill) loaderFill.style.width = `${pct}%`;
        if (loaderBar) loaderBar.setAttribute('aria-valuenow', String(pct));
        if (loaderStatus) loaderStatus.textContent = label;
      },
      onPhaseChange: syncPhaseUi,
      onBeforeWarp() {
        closeStarMap();
        settingsEl.hidden = true;
        dossierEl.hidden = true;
      },
      onCameraChange(mode) {
        root.dataset.camera = mode;
        if (cameraLabel) {
          cameraLabel.textContent = mode === 'first' ? '3rd Person' : 'Cockpit';
        }
      },
      onShipChanged(ship, discovered) {
        updateShipDossier(ship, discovered);
        syncRosterSelection(ship.id);
      },
      onSystemChanged(sys) {
        if (hudSector) hudSector.textContent = sys.name.toUpperCase();
        starMap?.updateState({
          currentSystemId: sys.id,
          chartedSystems: engine.chartedSystems,
          discoveredBodies: engine.scannedBodies,
        });
      },
      onCinematicCaption(kicker, line) {
        if (cinematicKicker) cinematicKicker.textContent = kicker;
        if (cinematicLine) cinematicLine.textContent = line;
      },
      onBanner: showBanner,
      onLoreDossier: renderDossier,
      onDamageFeedback() {
        fxLayer?.classList.add('is-damaged');
        setTimeout(() => fxLayer?.classList.remove('is-damaged'), 220);
      },
      onFps(fps) {
        if (fpsPill) fpsPill.textContent = `${fps} FPS`;
      },
      onHudUpdate(data) {
        renderHudFrame(data);
      },
    },
  });

  // ── 3D HOLOGRAPHIC STAR MAP (EVE ONLINE x FEL HAMMER) ─────────────────
  let starMap = null;
  if (starMapHost) {
    starMap = createHoloStarMap({
      THREE: engine.THREE,
      container: starMapHost,
      systems: STAR_SYSTEMS,
      currentSystemId: engine.currentSystem.id,
      chartedSystems: engine.chartedSystems,
      discoveredBodies: engine.scannedBodies,
      audio: engine.audio,
      onSelectWarp(systemId) {
        closeStarMap();
        engine.triggerWarp(systemId);
      },
      onSelectBodyWarp(systemId, bodyId) {
        closeStarMap();
        engine.warpToBody(systemId, bodyId);
      },
      onClose() {
        closeStarMap();
      },
    });
  }

  function openStarMap() {
    if (!starMap) return;
    if (engine.phase === 'menu' || engine.phase === 'cinematic') {
      engine.startImmediate();
    }
    starMapHost.hidden = false;
    engine.setPaused(true);
    starMap.open({
      currentSystemId: engine.currentSystem.id,
      chartedSystems: engine.chartedSystems,
      discoveredBodies: engine.scannedBodies,
    });
  }

  function closeStarMap() {
    if (!starMap) return;
    starMap.close();
    starMapHost.hidden = true;
    engine.setPaused(false);
  }

  // ── HANGAR ROSTER & SHIP DOSSIER ──────────────────────────────────────
  function updateShipDossier(ship, discoveredFlag) {
    const discovered = typeof discoveredFlag === 'boolean'
      ? discoveredFlag
      : engine.atlasDiscoveries.has(ship.sightingId);
    elShipFaction.textContent = String(ship.faction || 'Lightforged').toUpperCase();
    elShipName.textContent = ship.name;
    elShipClass.textContent = `${ship.class || ship.title}`;
    elShipBadge.hidden = !discovered;
    elShipBadge.style.display = discovered ? '' : 'none';
    elShipLore.textContent = ship.lore || '';

    const speedPct = clamp((ship.boostSpeed / 750) * 100, 22, 100);
    const agilityPct = clamp((ship.turnRate / 2.9) * 100, 22, 100);
    const dps = (ship.primaryWeapon?.damage || 40) * (ship.primaryWeapon?.fireRate || 6);
    const firePct = clamp((dps / 320) * 100, 25, 100);
    const shieldPct = clamp(((ship.maxShield + ship.maxHull) / 3350) * 100, 25, 100);

    elStatSpeed.style.width = `${Math.round(speedPct)}%`;
    elStatAgility.style.width = `${Math.round(agilityPct)}%`;
    elStatFirepower.style.width = `${Math.round(firePct)}%`;
    elStatShields.style.width = `${Math.round(shieldPct)}%`;

    elUltName.textContent = ship.ultimateName || 'Signature Ultimate';
    elUltDesc.textContent = ULTIMATE_DESCRIPTIONS[ship.ultimate] || '';
  }

  function syncRosterSelection(activeId) {
    if (!shipListEl) return;
    for (const btn of shipListEl.querySelectorAll('[data-ship-id]')) {
      btn.setAttribute('aria-selected', btn.dataset.shipId === activeId ? 'true' : 'false');
    }
  }

  function buildHangarRoster() {
    if (!shipListEl) return;
    shipListEl.innerHTML = '';
    let discoveredCount = 0;

    for (const ship of PLAYABLE_SHIPS) {
      const discovered = engine.atlasDiscoveries.has(ship.sightingId);
      if (discovered) discoveredCount += 1;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'space-ship-card';
      btn.dataset.shipId = ship.id;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', ship.id === engine.selectedShip.id ? 'true' : 'false');
      btn.innerHTML = `
        <div class="space-ship-card-top">
          <strong>${ship.name}</strong>
          ${discovered ? '<span class="space-atlas-badge">Atlas</span>' : ''}
        </div>
        <small>${ship.class || ship.title}</small>
      `;
      btn.addEventListener('click', () => {
        engine.audio.unlock();
        engine.audio.playUiClick();
        engine.selectShip(ship.id);
      });
      shipListEl.appendChild(btn);
    }

    if (atlasCountEl) {
      atlasCountEl.textContent = `${discoveredCount} / ${PLAYABLE_SHIPS.length} Atlas Ships`;
    }
    updateShipDossier(engine.selectedShip, engine.atlasDiscoveries.has(engine.selectedShip.sightingId));
  }

  buildHangarRoster();

  // ── HUD RENDERING (PROJECTED TARGET BOXES, LEAD PIP, ARROWS, BARS) ────
  function renderHudFrame(d) {
    const compact = isCompactMobile();
    if (hudCompass) hudCompass.textContent = formatCompass(d.headingDeg, compact);
    if (hudNearest && d.nearestBody) {
      hudNearest.textContent = `Near ${d.nearestBody.name}`;
    }
    if (hudScore) hudScore.textContent = `${d.score.toLocaleString()} PTS`;

    if (d.mission) {
      missionTag.textContent = `DIRECTIVE ${d.mission.index} · ${d.mission.commander.toUpperCase()}`;
      missionTitle.textContent = d.mission.title;
      missionObj.textContent = d.mission.briefing;
      const pct = Math.min(100, Math.round((d.missionProgress / Math.max(1, d.mission.targetCount)) * 100));
      missionFill.style.width = `${pct}%`;
      if (missionStep) missionStep.textContent = `${d.missionProgress} / ${d.mission.targetCount}`;
    } else {
      missionTag.textContent = 'FREE EXPLORATION';
      missionTitle.textContent = 'Grand Admiral of the Cosmos';
      missionObj.textContent = 'All directives complete! Roam all 12 star sectors or engage Legion fleets at will.';
      missionFill.style.width = '100%';
      if (missionStep) missionStep.textContent = 'COMPLETE';
    }
    if (hudExploration) {
      hudExploration.textContent = `${d.scannedCount || 0} Scanned · ${d.relicCount || 0} Relics`;
    }

    const loreOpen = Boolean(dossierEl && !dossierEl.hidden);
    if (d.scannableBody && !loreOpen) {
      scanPromptBtn.hidden = false;
      scanLabel.textContent = compact
        ? `SCAN ${d.scannableBody.name.toUpperCase()}`
        : `Press [F] to Scan ${d.scannableBody.name}`;
    } else {
      scanPromptBtn.hidden = true;
    }

    const sPct = Math.round(clamp(d.shieldPct, 0, 1) * 100);
    const hPct = Math.round(clamp(d.hullPct, 0, 1) * 100);
    hudShieldVal.textContent = `${sPct}%`;
    hudShieldBar.style.width = `${sPct}%`;
    hudHullVal.textContent = `${hPct}%`;
    hudHullBar.style.width = `${hPct}%`;
    hudSpeed.textContent = String(d.speed);
    if (mobShield) mobShield.textContent = `${sPct}%`;
    if (mobShieldBar) mobShieldBar.style.width = `${sPct}%`;
    if (mobHull) mobHull.textContent = `${hPct}%`;
    if (mobHullBar) mobHullBar.style.width = `${hPct}%`;
    if (mobSpeed) mobSpeed.textContent = String(d.speed);

    const thrPct = Math.round(clamp(d.throttle, 0, 1) * 100);
    hudThrottleBar.style.width = `${thrPct}%`;
    if (throttleFill) throttleFill.style.height = `${thrPct}%`;
    if (throttleThumb) throttleThumb.style.bottom = `calc(${thrPct}% - 10px)`;

    hudBoostBar.style.width = `${Math.round(clamp(d.boostPct, 0, 1) * 100)}%`;
    hudHeatBar.style.width = `${Math.round(clamp(d.weaponHeat, 0, 1) * 100)}%`;

    const mslReady = d.missileCooldown <= 0.05;
    const ultReady = d.ultCooldown <= 0.05;
    hudMissileCd.textContent = mslReady ? 'READY' : `${d.missileCooldown.toFixed(1)}S`;
    hudUltName.textContent = ULTIMATE_SHORT_LABELS[engine.selectedShip?.ultimate] || 'ULTIMATE';
    hudUltCd.textContent = ultReady ? 'READY' : `${Math.ceil(d.ultCooldown)}S`;
    if (touchMslCd) touchMslCd.textContent = mslReady ? 'RDY' : `${d.missileCooldown.toFixed(0)}s`;
    if (touchUltCd) touchUltCd.textContent = ultReady ? 'RDY' : `${Math.ceil(d.ultCooldown)}s`;

    // Projected 3D-to-2D Combat Markers & Planet Beacons with 2D collision separation
    if (markersLayer) {
      const frag = document.createDocumentFragment();
      const pad = 28;
      const cx = d.width * 0.5;
      const cy = d.height * 0.5;

      // Collect separable screen-space text tags & reserve fixed HUD panels so no label collides or peeks behind UI!
      const placedTags = [];
      // Reserve top-center compass bar
      placedTags.push({ x: cx, y: 46, w: compact ? 300 : 410, h: 86 });
      // Reserve top-right Mission Directive Card on desktop 3rd-person view
      const missionRect = (!compact && d.cameraMode !== 'first')
        ? { left: d.width - 344, right: d.width, top: 56, bottom: 268 }
        : null;
      if (missionRect) {
        placedTags.push({
          x: (missionRect.left + missionRect.right) * 0.5,
          y: (missionRect.top + missionRect.bottom) * 0.5,
          w: missionRect.right - missionRect.left + 12,
          h: missionRect.bottom - missionRect.top + 12,
        });
      }
      // Reserve left Lore Drawer when open
      const loreRect = loreOpen ? { left: 0, right: Math.min(416, d.width * 0.92), top: 64, bottom: d.height - 110 } : null;
      if (loreRect) {
        placedTags.push({
          x: (loreRect.left + loreRect.right) * 0.5,
          y: (loreRect.top + loreRect.bottom) * 0.5,
          w: loreRect.right - loreRect.left + 14,
          h: loreRect.bottom - loreRect.top + 14,
        });
      }
      // Reserve center player starship silhouette in 3rd-person view so floating tags never cover the ship!
      if (d.cameraMode !== 'first') {
        placedTags.push({ x: cx, y: cy + 20, w: 208, h: 158 });
      }

      const insideReservedPanel = (x, y, tagW, tagH) => {
        if (missionRect && x + tagW * 0.45 > missionRect.left && x - tagW * 0.45 < missionRect.right
          && y + tagH * 0.5 > missionRect.top && y - tagH * 0.5 < missionRect.bottom) {
          return true;
        }
        if (loreRect && x - tagW * 0.45 < loreRect.right && y + tagH * 0.5 > loreRect.top && y - tagH * 0.5 < loreRect.bottom) {
          return true;
        }
        return false;
      };

      const separateTag = (x, y, tagW, tagH) => {
        const minX = tagW * 0.5 + 14;
        const maxX = Math.max(minX, d.width - tagW * 0.5 - 14);
        const minY = 86;
        const maxY = Math.max(minY, d.height - (compact ? 170 : 138));
        let px = clamp(x, minX, maxX);
        let py = clamp(y, minY, maxY);
        for (let pass = 0; pass < 6; pass++) {
          for (const other of placedTags) {
            const dx = Math.abs(px - other.x);
            const dy = py - other.y;
            const needX = (tagW + other.w) * 0.52;
            const needY = (tagH + other.h) * 0.62;
            if (dx < needX && Math.abs(dy) < needY) {
              // If blocked by a tall side panel (Mission Card / Lore Drawer), push horizontally clear first
              if (other.h > 160 && other.w > 240) {
                if (other.x > cx) {
                  px = Math.min(px, other.x - other.w * 0.5 - tagW * 0.5 - 10);
                } else {
                  px = Math.max(px, other.x + other.w * 0.5 + tagW * 0.5 + 10);
                }
              } else {
                py += (dy >= 0 ? 1 : -1) * (needY - Math.abs(dy) + 5);
              }
            }
          }
          px = clamp(px, minX, maxX);
          py = clamp(py, minY, maxY);
        }
        placedTags.push({ x: px, y: py, w: tagW, h: tagH });
        return { x: px, y: py };
      };

      // Reserve locked target box position first so nothing overlaps the primary locked target!
      const lockedMarker = d.combatHud.markers.find(m => m.isLocked && m.screen.onScreen);
      if (lockedMarker) {
        placedTags.push({ x: lockedMarker.screen.x, y: lockedMarker.screen.y, w: 230, h: 120 });
      }

      // Primary Planet Beacons (up to 3 closest cleanly inside viewport)
      for (const b of d.projectedBodies.slice(0, 3)) {
        if (b.onScreen && b.x > 64 && b.x < d.width - 64 && b.y > 72 && b.y < d.height - 110) {
          const text = `${b.name} · ${formatDistance(b.dist)}`;
          const estW = clamp(text.length * 7.8 + 26, 128, 236);
          if (insideReservedPanel(b.x, b.y, estW * 0.5, 24)) continue;
          const pos = separateTag(b.x, b.y, estW, 28);
          const tag = document.createElement('div');
          tag.className = 'space-planet-tag';
          tag.style.left = `${pos.x.toFixed(1)}px`;
          tag.style.top = `${pos.y.toFixed(1)}px`;
          tag.textContent = text;
          frag.appendChild(tag);
        }
      }

      // Collectible Cosmic Anomalies / Exploration Relics (✦ beacons!)
      for (const an of (d.projectedAnomalies || []).slice(0, 3)) {
        if (an.onScreen && an.x > 74 && an.x < d.width - 74 && an.y > 76 && an.y < d.height - 116) {
          const text = `${an.name} · ${formatDistance(an.dist)}`;
          const estW = clamp(text.length * 7.8 + 38, 152, 256);
          if (insideReservedPanel(an.x, an.y, estW * 0.5, 24)) continue;
          const pos = separateTag(an.x, an.y, estW, 28);
          const tag = document.createElement('div');
          tag.className = 'space-anomaly-tag';
          tag.style.left = `${pos.x.toFixed(1)}px`;
          tag.style.top = `${pos.y.toFixed(1)}px`;
          tag.textContent = text;
          frag.appendChild(tag);
        }
      }

      // Enemy Target Boxes (full nameplate ONLY on locked target; clean minimal red diamond + separated distance on others!)
      const offscreenAngles = [];
      for (const m of d.combatHud.markers) {
        if (m.screen.onScreen) {
          if (m.isLocked) {
            if (insideReservedPanel(m.screen.x, m.screen.y, 80, 60)) continue;
            const box = document.createElement('div');
            box.className = 'space-target-box space-target-box--locked';
            box.style.left = `${m.screen.x.toFixed(1)}px`;
            box.style.top = `${m.screen.y.toFixed(1)}px`;
            const labelText = `${m.name} · ${formatDistance(m.dist)}`;
            const estLabelHalfW = Math.max(82, labelText.length * 4.0 + 18);
            let labelShiftPx = 0;
            if (missionRect && m.screen.y < missionRect.bottom + 14 && m.screen.x + estLabelHalfW > missionRect.left - 8) {
              labelShiftPx = Math.min(0, (missionRect.left - 8) - (m.screen.x + estLabelHalfW));
            } else if (loreRect && m.screen.y > loreRect.top - 14 && m.screen.y < loreRect.bottom + 14 && m.screen.x - estLabelHalfW < loreRect.right + 8) {
              labelShiftPx = Math.max(0, (loreRect.right + 8) - (m.screen.x - estLabelHalfW));
            }
            const labelStyle = labelShiftPx !== 0
              ? ` style="transform:translateX(calc(-50% + ${labelShiftPx.toFixed(0)}px))"`
              : '';
            box.innerHTML = `
              <span class="space-target-label"${labelStyle}>${labelText}</span>
              <span class="space-target-hp"><span style="width:${Math.round(m.hpPct * 100)}%"></span></span>
            `;
            frag.appendChild(box);

            if (m.lead && m.lead.onScreen) {
              const pip = document.createElement('div');
              pip.className = 'space-lead-pip';
              pip.style.left = `${m.lead.x.toFixed(1)}px`;
              pip.style.top = `${m.lead.y.toFixed(1)}px`;
              frag.appendChild(pip);
            }
          } else {
            if (insideReservedPanel(m.screen.x, m.screen.y, 44, 24)) continue;
            // Suppress redundant distance text if an unlocked fighter overlaps the locked target box!
            const nearLocked = lockedMarker
              && Math.abs(m.screen.x - lockedMarker.screen.x) < 102
              && Math.abs(m.screen.y - lockedMarker.screen.y) < 72;
            const pos = nearLocked ? { x: m.screen.x, y: m.screen.y } : separateTag(m.screen.x, m.screen.y, 64, 30);
            const diamond = document.createElement('div');
            diamond.className = 'space-target-diamond';
            diamond.style.left = `${pos.x.toFixed(1)}px`;
            diamond.style.top = `${pos.y.toFixed(1)}px`;
            if (!nearLocked) {
              diamond.innerHTML = `<span class="space-target-dist">${formatDistance(m.dist)}</span>`;
            }
            frag.appendChild(diamond);
          }
        } else {
          // Collect off-screen directions so nearby contacts cluster cleanly instead of stacking jagged triangles!
          let dx = m.screen.x - cx;
          let dy = m.screen.y - cy;
          if (!m.screen.inFront) {
            dx = -dx;
            dy = -dy;
          }
          offscreenAngles.push(Math.atan2(dy, dx));
        }
      }

      // Cluster off-screen arrows within 22° (~0.38 rad)
      const arrowClusters = [];
      for (const a of offscreenAngles) {
        const existing = arrowClusters.find((c) => {
          const diff = Math.abs(Math.atan2(Math.sin(a - c.angle), Math.cos(a - c.angle)));
          return diff < 0.38;
        });
        if (existing) {
          existing.count += 1;
        } else {
          arrowClusters.push({ angle: a, count: 1 });
        }
      }
      for (const c of arrowClusters) {
        const ex = clamp(cx + Math.cos(c.angle) * (cx - pad), pad, d.width - pad);
        const ey = clamp(cy + Math.sin(c.angle) * (cy - pad), pad + 42, d.height - pad - 42);
        const arrow = document.createElement('div');
        arrow.className = 'space-offscreen-arrow';
        arrow.style.left = `${ex.toFixed(1)}px`;
        arrow.style.top = `${ey.toFixed(1)}px`;
        arrow.innerHTML = `<span class="space-offscreen-tri" style="transform:rotate(${(c.angle + Math.PI / 2).toFixed(3)}rad)">▲</span>${c.count > 1 ? `<span class="space-offscreen-count">${c.count}</span>` : ''}`;
        frag.appendChild(arrow);
      }

      markersLayer.replaceChildren(frag);
    }
  }

  // ── UI BUTTON WIRING ──────────────────────────────────────────────────
  for (const btn of root.querySelectorAll('[data-quality]')) {
    btn.addEventListener('click', () => {
      const q = btn.dataset.quality;
      engine.setQuality(q);
      for (const b of root.querySelectorAll('[data-quality]')) {
        b.setAttribute('aria-pressed', b.dataset.quality === q ? 'true' : 'false');
      }
      if (settingQuality) settingQuality.value = q;
      if (settingBloom) settingBloom.checked = q !== 'mobile';
    });
  }

  root.querySelector('[data-launch-cosmos]')?.addEventListener('click', () => {
    engine.audio.playUiClick();
    engine.startCinematic();
  });

  root.querySelector('[data-cinematic-skip]')?.addEventListener('click', () => {
    engine.finishCinematic();
  });
  cinematicEl?.addEventListener('click', (e) => {
    if (e.target === cinematicEl) engine.finishCinematic();
  });

  root.querySelector('[data-open-hangar]')?.addEventListener('click', () => {
    engine.audio.playUiClick();
    closeStarMap();
    settingsEl.hidden = true;
    dossierEl.hidden = true;
    engine.setPhase('menu');
  });

  root.querySelector('[data-toggle-camera]')?.addEventListener('click', () => {
    engine.audio.playUiClick();
    engine.toggleCameraMode();
  });

  root.querySelector('[data-open-starmap]')?.addEventListener('click', () => {
    engine.audio.playUiClick();
    if (starMap?.isOpen()) closeStarMap();
    else openStarMap();
  });

  audioBtn?.addEventListener('click', () => {
    engine.audio.unlock();
    const muted = engine.audio.toggleMute();
    audioBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');
    audioBtn.textContent = muted ? '🔇' : '🔊';
  });

  scanPromptBtn?.addEventListener('click', () => {
    engine.triggerOrbitalScan();
  });

  for (const btn of root.querySelectorAll('[data-dossier-close]')) {
    btn.addEventListener('click', () => {
      dossierEl.hidden = true;
      engine.audio.stopVoiceover?.();
    });
  }

  dossierVoiceBtn?.addEventListener('click', () => {
    engine.audio.unlock();
    if (engine.audio.isVoiceoverPlaying?.()) {
      engine.audio.stopVoiceover?.();
      dossierVoiceBtn.setAttribute('aria-pressed', 'false');
      if (dossierVoiceLabel) dossierVoiceLabel.textContent = 'Replay Astral Chronicle Narration';
    } else if (activeDossierVoiceBodyId) {
      engine.audio.playVoiceover?.(activeDossierVoiceBodyId, {
        onEnd() {
          dossierVoiceBtn.setAttribute('aria-pressed', 'false');
          if (dossierVoiceLabel) dossierVoiceLabel.textContent = 'Replay Astral Chronicle Narration';
        },
      });
      dossierVoiceBtn.setAttribute('aria-pressed', 'true');
      if (dossierVoiceLabel) dossierVoiceLabel.textContent = 'Playing Astral Chronicle Narration';
    }
  });

  // Clickable Bottom Painted Weapon Slots
  root.querySelector('[data-weapon-primary]')?.addEventListener('click', () => {
    engine.audio.unlock();
    engine.input.firePrimary = true;
    setTimeout(() => {
      if (!keys.has('Space') && !mouseLeftDown) engine.input.firePrimary = false;
    }, 180);
  });
  root.querySelector('[data-weapon-missile]')?.addEventListener('click', () => {
    engine.audio.unlock();
    engine.fireSecondaryMissile();
  });
  root.querySelector('[data-weapon-ult]')?.addEventListener('click', () => {
    engine.audio.unlock();
    engine.fireSignatureUltimate();
  });

  // Sync Mouse-Aim Steering Mode across HUD Pill, Settings & Aim Cursor Visual
  function updateAimCursorVisual(nx = 0, ny = 0) {
    if (!aimCursorEl || !aimTetherLine) return;
    const active = engine.input.mouseSteerEnabled && !isTouchDevice && engine.phase === 'playing' && !cameraDragActive;
    const dist = Math.hypot(nx, ny);
    if (!active || dist < 0.04) {
      aimCursorEl.hidden = true;
      aimTetherLine.setAttribute('x2', '50%');
      aimTetherLine.setAttribute('y2', '50%');
      return;
    }
    const px = 50 + nx * 50;
    const py = 50 + ny * 50;
    aimCursorEl.hidden = false;
    aimCursorEl.style.left = `${px.toFixed(2)}%`;
    aimCursorEl.style.top = `${py.toFixed(2)}%`;
    aimTetherLine.setAttribute('x2', `${px.toFixed(2)}%`);
    aimTetherLine.setAttribute('y2', `${py.toFixed(2)}%`);
  }

  function setMouseSteerMode(enabled) {
    engine.input.mouseSteerEnabled = Boolean(enabled);
    if (!engine.input.mouseSteerEnabled) {
      engine.input.mouseX = 0;
      engine.input.mouseY = 0;
    }
    if (settingMouseSteer) settingMouseSteer.checked = engine.input.mouseSteerEnabled;
    if (steerToggleBtn) steerToggleBtn.setAttribute('aria-pressed', engine.input.mouseSteerEnabled ? 'true' : 'false');
    if (steerLabelEl) steerLabelEl.textContent = engine.input.mouseSteerEnabled ? 'Mouse Aim' : 'Free Cam';
    updateAimCursorVisual(engine.input.mouseX, engine.input.mouseY);
  }

  setMouseSteerMode(engine.input.mouseSteerEnabled);

  steerToggleBtn?.addEventListener('click', () => {
    engine.audio.unlock();
    engine.audio.playUiClick();
    setMouseSteerMode(!engine.input.mouseSteerEnabled);
    showBanner(
      engine.input.mouseSteerEnabled ? 'MOUSE AIM-FOLLOW ENGAGED' : 'FREE-CAM FLIGHT MODE',
      engine.input.mouseSteerEnabled ? 'Move cursor to steer · Right-drag to orbit camera' : 'Drag anywhere to orbit · Use WASD / Arrows to fly',
      2200,
    );
  });

  // Settings Modal
  function toggleSettings(open) {
    const show = typeof open === 'boolean' ? open : settingsEl.hidden;
    settingsEl.hidden = !show;
    engine.setPaused(show);
  }

  root.querySelector('[data-open-settings]')?.addEventListener('click', () => toggleSettings(true));
  for (const btn of root.querySelectorAll('[data-close-settings]')) {
    btn.addEventListener('click', () => toggleSettings(false));
  }
  root.querySelector('[data-settings-hangar]')?.addEventListener('click', () => {
    toggleSettings(false);
    engine.setPhase('menu');
  });

  settingMouseSteer?.addEventListener('change', () => {
    setMouseSteerMode(settingMouseSteer.checked);
  });
  settingBloom?.addEventListener('change', () => engine.setBloom(settingBloom.checked));
  settingInvert?.addEventListener('change', () => engine.setInvertPitch(settingInvert.checked));
  settingFps?.addEventListener('change', () => {
    engine.setShowFps(settingFps.checked);
    if (fpsPill) fpsPill.hidden = !settingFps.checked;
  });
  settingQuality?.addEventListener('change', () => {
    engine.setQuality(settingQuality.value);
    if (settingBloom) settingBloom.checked = settingQuality.value !== 'mobile';
  });

  root.querySelector('[data-gameover-respawn]')?.addEventListener('click', () => engine.respawnPlayer());
  root.querySelector('[data-gameover-hangar]')?.addEventListener('click', () => engine.setPhase('menu'));

  // ── KEYBOARD & MOUSE CONTROLS (EVERSPACE 2 / FREELANCER FEEL!) ────────
  const keys = new Set();

  function syncKeyboardAxes() {
    engine.input.throttleDelta = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
    engine.input.yaw = (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
    engine.input.pitch = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0);
    engine.input.roll = (keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyE') ? 1 : 0);
    engine.input.boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
    engine.input.brake = keys.has('KeyZ');
    engine.input.firePrimary = keys.has('Space') || (engine.input.mouseSteerEnabled && mouseLeftDown);
  }

  let mouseLeftDown = false;
  let cameraDragActive = false;
  let cameraDragButton = 0;
  let cameraDragDist = 0;
  let hangarDragActive = false;
  let lastPtrX = 0;
  let lastPtrY = 0;

  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (engine.phase === 'cinematic' && (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter')) {
      e.preventDefault();
      engine.finishCinematic();
      return;
    }

    if (e.code === 'Tab' && engine.phase === 'playing' && !starMap?.isOpen()) {
      e.preventDefault();
      engine.audio.playUiClick();
      setMouseSteerMode(!engine.input.mouseSteerEnabled);
      return;
    }

    if (e.code === 'KeyM') {
      if (starMap?.isOpen()) closeStarMap();
      else if (engine.phase === 'playing') openStarMap();
      return;
    }
    if (e.code === 'Escape') {
      if (starMap?.isOpen()) {
        closeStarMap();
      } else if (!dossierEl.hidden) {
        dossierEl.hidden = true;
        engine.audio.stopVoiceover?.();
      } else if (engine.phase === 'playing') {
        toggleSettings();
      }
      return;
    }

    if (engine.phase === 'playing' && !starMap?.isOpen()) {
      if (e.code === 'KeyV') {
        engine.toggleCameraMode();
        return;
      }
      if (e.code === 'KeyR') {
        engine.fireSecondaryMissile();
        return;
      }
      if (e.code === 'KeyX' || e.code === 'Digit1') {
        engine.fireSignatureUltimate();
        return;
      }
      if (e.code === 'KeyT') {
        engine.cycleTarget();
        return;
      }
      if (e.code === 'KeyF') {
        engine.triggerOrbitalScan();
        return;
      }
    }

    keys.add(e.code);
    syncKeyboardAxes();
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    syncKeyboardAxes();
  });

  viewport.addEventListener('contextmenu', (e) => e.preventDefault());

  viewport.addEventListener('pointerdown', (e) => {
    engine.audio.unlock();
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    if (engine.phase === 'menu') {
      hangarDragActive = true;
      return;
    }
    if (engine.phase === 'playing') {
      if (engine.input.mouseSteerEnabled) {
        if (e.button === 0) {
          mouseLeftDown = true;
          syncKeyboardAxes();
        } else if (e.button === 2) {
          cameraDragActive = true;
          cameraDragButton = 2;
          cameraDragDist = 0;
          updateAimCursorVisual(0, 0);
        }
      } else {
        cameraDragActive = true;
        cameraDragButton = e.button;
        cameraDragDist = 0;
      }
    }
  });

  window.addEventListener('pointermove', (e) => {
    const dx = e.clientX - lastPtrX;
    const dy = e.clientY - lastPtrY;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;

    if (engine.phase === 'menu' && hangarDragActive) {
      engine.handleHangarDrag(dx, dy, true);
      return;
    }

    if (engine.phase === 'playing') {
      if (cameraDragActive) {
        cameraDragDist += Math.abs(dx) + Math.abs(dy);
        engine.cockpit.handleOrbitPointer(dx, dy, true);
      } else if (engine.input.mouseSteerEnabled && !isTouchDevice) {
        const rect = viewport.getBoundingClientRect();
        engine.input.mouseX = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
        engine.input.mouseY = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
        updateAimCursorVisual(engine.input.mouseX, engine.input.mouseY);
      }
    }
  });

  viewport.addEventListener('pointerleave', () => {
    if (engine.input.mouseSteerEnabled && !isTouchDevice) {
      engine.input.mouseX = 0;
      engine.input.mouseY = 0;
      updateAimCursorVisual(0, 0);
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (hangarDragActive) {
      hangarDragActive = false;
      engine.handleHangarDrag(0, 0, false);
    }
    if (e.button === 0 && mouseLeftDown) {
      mouseLeftDown = false;
      syncKeyboardAxes();
    }
    if (cameraDragActive) {
      const wasClick = cameraDragDist <= 5;
      const btn = cameraDragButton;
      cameraDragActive = false;
      engine.cockpit.handleOrbitPointer(0, 0, false);
      if (wasClick && engine.phase === 'playing') {
        if (btn === 2) {
          engine.fireSecondaryMissile();
        } else if (btn === 0 && !engine.input.mouseSteerEnabled) {
          engine.input.firePrimary = true;
          setTimeout(() => {
            if (!keys.has('Space')) engine.input.firePrimary = false;
          }, 120);
        }
      }
    }
  });

  viewport.addEventListener('wheel', (e) => {
    if (engine.phase === 'menu') {
      engine.handleHangarZoom(e.deltaY);
    } else if (engine.phase === 'playing') {
      if (engine.input.mouseSteerEnabled && !cameraDragActive) {
        // Mouse wheel adjusts smooth cruise throttle when flying!
        engine.flight.state.throttle = clamp(engine.flight.state.throttle - Math.sign(e.deltaY) * 0.08, -0.25, 1.0);
      } else {
        engine.cockpit.handleOrbitZoom(e.deltaY);
      }
    }
  }, { passive: true });

  // ── MOBILE TOUCH VIRTUAL JOYSTICK & ACTION BUTTONS ────────────────────
  const stickZone = root.querySelector('[data-touch-stick="left"]');
  const stickKnob = root.querySelector('[data-stick-knob="left"]');
  let stickPtrId = null;

  if (stickZone && stickKnob) {
    stickZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      engine.audio.unlock();
      stickPtrId = e.pointerId;
      stickZone.setPointerCapture(e.pointerId);
      engine.input.throttleDelta = 0.65;
    });
    stickZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stickPtrId) return;
      const rect = stickZone.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = 40;
      const dx = clamp(e.clientX - cx, -maxR, maxR);
      const dy = clamp(e.clientY - cy, -maxR, maxR);
      stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      engine.input.mouseX = dx / maxR;
      engine.input.mouseY = dy / maxR;
    });
    const releaseStick = (e) => {
      if (e.pointerId !== stickPtrId) return;
      stickPtrId = null;
      stickKnob.style.transform = 'translate(0, 0)';
      engine.input.mouseX = 0;
      engine.input.mouseY = 0;
      engine.input.throttleDelta = 0;
    };
    stickZone.addEventListener('pointerup', releaseStick);
    stickZone.addEventListener('pointercancel', releaseStick);
  }

  // Vertical Touch Throttle Slider beside left STEER joystick
  if (throttleRail) {
    let thrPtrId = null;
    const applyThrottleTouch = (clientY) => {
      const track = throttleRail.querySelector('.space-throttle-track');
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const ratio = clamp(1 - (clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      engine.flight.state.throttle = ratio;
      if (throttleFill) throttleFill.style.height = `${Math.round(ratio * 100)}%`;
      if (throttleThumb) throttleThumb.style.bottom = `calc(${Math.round(ratio * 100)}% - 10px)`;
    };
    throttleRail.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      engine.audio.unlock();
      thrPtrId = e.pointerId;
      throttleRail.setPointerCapture(e.pointerId);
      applyThrottleTouch(e.clientY);
    });
    throttleRail.addEventListener('pointermove', (e) => {
      if (e.pointerId !== thrPtrId) return;
      applyThrottleTouch(e.clientY);
    });
    const endThr = (e) => {
      if (e.pointerId !== thrPtrId) return;
      thrPtrId = null;
    };
    throttleRail.addEventListener('pointerup', endThr);
    throttleRail.addEventListener('pointercancel', endThr);
  }

  for (const btn of root.querySelectorAll('[data-touch-action]')) {
    const action = btn.dataset.touchAction;
    if (action === 'fire' || action === 'boost') {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        engine.audio.unlock();
        if (action === 'fire') engine.input.firePrimary = true;
        if (action === 'boost') engine.input.boost = true;
      });
      const release = () => {
        if (action === 'fire') engine.input.firePrimary = false;
        if (action === 'boost') engine.input.boost = false;
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
    } else {
      btn.addEventListener('click', () => {
        engine.audio.unlock();
        if (action === 'missile') engine.fireSecondaryMissile();
        if (action === 'ult') engine.fireSignatureUltimate();
        if (action === 'camera') engine.toggleCameraMode();
      });
    }
  }

  window.addEventListener('resize', () => {
    if (touchHud) {
      touchHud.hidden = !isCompactMobile() || engine.phase !== 'playing';
    }
  });

  // ── DEBUG / REAL-GPU QA HOOK (`window.__SPACE_SIM__`) ─────────────────
  window.__SPACE_SIM__ = {
    getState: () => engine.getState(),
    setCameraMode: (mode) => engine.setCameraMode(mode),
    openStarMap: () => openStarMap(),
    closeStarMap: () => closeStarMap(),
    triggerWarp: (systemId, bodyId) => engine.triggerWarp(systemId, bodyId),
    warpToBody: (systemId, bodyId) => engine.warpToBody(systemId, bodyId),
    loadSystem: (systemId, opts) => engine.loadSystem(systemId, opts),
    spawnWave: (opts) => engine.spawnWave(opts),
    startImmediate: () => engine.startImmediate(),
    startCinematic: () => engine.startCinematic(),
    finishCinematic: () => engine.finishCinematic(),
    selectShip: (id) => engine.selectShip(id),
    demoExplosion: (opts) => engine.demoExplosion(opts),
    triggerUltimate: () => engine.fireSignatureUltimate({ force: true }),
    triggerOrbitalScan: () => engine.triggerOrbitalScan(),
    engine,
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSpaceSim, { once: true });
} else {
  initSpaceSim();
}
