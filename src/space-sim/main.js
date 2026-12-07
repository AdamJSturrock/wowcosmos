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

  function renderDossier(body) {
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
    } else {
      missionTag.textContent = 'FREE EXPLORATION';
      missionTitle.textContent = 'Grand Admiral of the Cosmos';
      missionObj.textContent = 'All directives complete! Roam all 7 star systems or engage Legion fleets at will.';
      missionFill.style.width = '100%';
    }

    if (d.scannableBody) {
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

      // Collect separable screen-space text tags so no two tags ever collide!
      const placedTags = [];
      const separateTag = (x, y, tagW, tagH) => {
        let px = x;
        let py = y;
        for (let pass = 0; pass < 4; pass++) {
          for (const other of placedTags) {
            const dx = Math.abs(px - other.x);
            const dy = py - other.y;
            if (dx < (tagW + other.w) * 0.52 && Math.abs(dy) < (tagH + other.h) * 0.65) {
              py += (dy >= 0 ? 1 : -1) * ((tagH + other.h) * 0.68 - Math.abs(dy) + 4);
            }
          }
        }
        py = clamp(py, 76, d.height - 92);
        px = clamp(px, 44, d.width - 44);
        placedTags.push({ x: px, y: py, w: tagW, h: tagH });
        return { x: px, y: py };
      };

      // Reserve locked target box position first so nothing overlaps the primary locked target!
      const lockedMarker = d.combatHud.markers.find(m => m.isLocked && m.screen.onScreen);
      if (lockedMarker) {
        placedTags.push({ x: lockedMarker.screen.x, y: lockedMarker.screen.y, w: 165, h: 96 });
      }

      // Primary Planet Beacons (up to 3 closest on screen, dimmed & smart km formatting)
      for (const b of d.projectedBodies.slice(0, 3)) {
        if (b.onScreen) {
          const pos = separateTag(b.x, b.y, 136, 26);
          const tag = document.createElement('div');
          tag.className = 'space-planet-tag';
          tag.style.left = `${pos.x.toFixed(1)}px`;
          tag.style.top = `${pos.y.toFixed(1)}px`;
          tag.textContent = `${b.name} · ${formatDistance(b.dist)}`;
          frag.appendChild(tag);
        }
      }

      // Enemy Target Boxes (full nameplate ONLY on locked target; clean minimal red diamond + separated distance on others!)
      for (const m of d.combatHud.markers) {
        if (m.screen.onScreen) {
          if (m.isLocked) {
            const box = document.createElement('div');
            box.className = 'space-target-box space-target-box--locked';
            box.style.left = `${m.screen.x.toFixed(1)}px`;
            box.style.top = `${m.screen.y.toFixed(1)}px`;
            box.innerHTML = `
              <span class="space-target-label">${m.name} · ${formatDistance(m.dist)}</span>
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
            const pos = separateTag(m.screen.x, m.screen.y, 58, 28);
            const diamond = document.createElement('div');
            diamond.className = 'space-target-diamond';
            diamond.style.left = `${pos.x.toFixed(1)}px`;
            diamond.style.top = `${pos.y.toFixed(1)}px`;
            diamond.innerHTML = `<span class="space-target-dist">${formatDistance(m.dist)}</span>`;
            frag.appendChild(diamond);
          }
        } else {
          // Off-screen edge directional arrow
          let dx = m.screen.x - cx;
          let dy = m.screen.y - cy;
          if (!m.screen.inFront) {
            dx = -dx;
            dy = -dy;
          }
          const angle = Math.atan2(dy, dx);
          const ex = clamp(cx + Math.cos(angle) * (cx - pad), pad, d.width - pad);
          const ey = clamp(cy + Math.sin(angle) * (cy - pad), pad, d.height - pad);
          const arrow = document.createElement('div');
          arrow.className = 'space-offscreen-arrow';
          arrow.style.left = `${ex.toFixed(1)}px`;
          arrow.style.top = `${ey.toFixed(1)}px`;
          arrow.style.transform = `translate(-50%, -50%) rotate(${angle + Math.PI / 2}rad)`;
          arrow.textContent = '▲';
          frag.appendChild(arrow);
        }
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
    });
  }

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
    engine.input.mouseSteerEnabled = Boolean(settingMouseSteer.checked);
    if (!engine.input.mouseSteerEnabled) {
      engine.input.mouseX = 0;
      engine.input.mouseY = 0;
    }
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

  // ── KEYBOARD & MOUSE CONTROLS (DRAG = CAMERA ORBIT ONLY BY DEFAULT) ───
  const keys = new Set();

  function syncKeyboardAxes() {
    engine.input.throttleDelta = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
    engine.input.yaw = (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
    engine.input.pitch = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0);
    engine.input.roll = (keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyC') ? 1 : 0);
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
      if (e.code === 'KeyE' || e.code === 'KeyX') {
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
        }
      } else {
        // DEFAULT: Dragging mouse (left OR right) orbits the camera ONLY — never steers the ship!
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
      }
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
          // Quick click fires a crisp primary cannon volley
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
      engine.cockpit.handleOrbitZoom(e.deltaY);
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
    triggerWarp: (systemId) => engine.triggerWarp(systemId),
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
