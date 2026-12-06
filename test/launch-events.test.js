import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { editions } from '../src/editions.js';
import { hasShowcase3DModel } from '../src/showcase-3d-manifest.js';
import { centeredView, projectSphere } from '../src/sphere.js';
import {
  LAUNCH_EVENTS,
  LAUNCH_EVENT_BY_ID,
  launchEventForExpansion,
} from '../src/launch-events-data.js';
import {
  createLaunchEventController,
  evaluateLaunchEvent,
  launchEvent3DMonuments,
  launchEventOverlay,
  resolveEventLocation,
} from '../src/launch-events.js';

const EXPECTED_IDS = [
  ['launch-classic-aq', '1.9', 'classic', null, 2006],
  ['launch-burning-crusade', '2.0', 'burning-crusade', 'classic', 2007],
  ['launch-wrath', '3.0', 'wrath', 'burning-crusade', 2008],
  ['launch-cataclysm', '4.0', 'cataclysm', 'wrath', 2010],
  ['launch-mists', '5.0', 'mists', 'cataclysm', 2012],
  ['launch-warlords', '6.0', 'warlords', 'mists', 2014],
  ['launch-legion', '7.0', 'legion', 'warlords', 2016],
  ['launch-battle-for-azeroth', '8.0', 'battle-for-azeroth', 'legion', 2018],
  ['launch-shadowlands', '9.0', 'shadowlands', 'battle-for-azeroth', 2020],
  ['launch-dragonflight', '10.0', 'dragonflight', 'shadowlands', 2022],
  ['launch-the-war-within', '11.0', 'the-war-within', 'dragonflight', 2024],
  ['launch-midnight', '12.0', 'midnight', 'the-war-within', 2026],
];

test('LAUNCH_EVENTS defines all 12 canonical expansion launch events with exact metadata and lookups', () => {
  assert.equal(LAUNCH_EVENTS.length, 12);
  assert.equal(LAUNCH_EVENT_BY_ID.size, 12);

  for (let i = 0; i < EXPECTED_IDS.length; i++) {
    const [id, patch, expansionId, fromExpansionId, year] = EXPECTED_IDS[i];
    const ev = LAUNCH_EVENTS[i];
    assert.equal(ev.id, id);
    assert.equal(ev.patch, patch);
    assert.equal(ev.expansionId, expansionId);
    assert.equal(ev.fromExpansionId, fromExpansionId);
    assert.equal(ev.year, year);
    assert.ok(ev.title && ev.subtitle && ev.accent && ev.tier);
    assert.ok(Array.isArray(ev.phases) && ev.phases.length >= 2, `${id} should define >= 2 phases`);
    assert.equal(ev.phases[0].tStart, 0, `${id} first phase starts at 0`);
    assert.equal(ev.phases.at(-1).tEnd, 1, `${id} last phase ends at 1`);
    assert.equal(LAUNCH_EVENT_BY_ID.get(id), ev);
    assert.equal(launchEventForExpansion(expansionId), ev);
  }

  // Shorthand aliases resolve cleanly
  assert.equal(launchEventForExpansion('tbc')?.id, 'launch-burning-crusade');
  assert.equal(launchEventForExpansion('wotlk')?.id, 'launch-wrath');
  assert.equal(launchEventForExpansion('cata')?.id, 'launch-cataclysm');
  assert.equal(launchEventForExpansion('mop')?.id, 'launch-mists');
  assert.equal(launchEventForExpansion('wod')?.id, 'launch-warlords');
  assert.equal(launchEventForExpansion('bfa')?.id, 'launch-battle-for-azeroth');
  assert.equal(launchEventForExpansion('tww')?.id, 'launch-the-war-within');
  assert.equal(launchEventForExpansion('unknown'), null);
});

test('all showcaseIds across all 12 events exist in showcase-3d-manifest.js', () => {
  for (const ev of LAUNCH_EVENTS) {
    for (const ph of ev.phases) {
      if (ph.featuredShowcase?.id) {
        assert.ok(
          hasShowcase3DModel(ph.featuredShowcase.id),
          `${ev.id} phase ${ph.id} has invalid featuredShowcase "${ph.featuredShowcase.id}"`,
        );
      }
    }
    for (const z of ev.zones) {
      if (z.showcaseId) {
        assert.ok(
          hasShowcase3DModel(z.showcaseId),
          `${ev.id} zone ${z.id} has invalid showcaseId "${z.showcaseId}"`,
        );
      }
    }
    for (const m of ev.movingMonuments) {
      assert.ok(
        hasShowcase3DModel(m.showcaseId),
        `${ev.id} movingMonument ${m.id} has invalid showcaseId "${m.showcaseId}"`,
      );
    }
  }
});

test('every event zone, route endpoint, waypoint, and monument waypoint resolves to finite coordinates in both Retail and Classic', () => {
  for (const [editionName, catalog] of [['retail', editions.retail], ['classic', editions.classic]]) {
    for (const ev of LAUNCH_EVENTS) {
      for (const z of ev.zones) {
        const pt = resolveEventLocation(catalog, z);
        assert.ok(
          Array.isArray(pt) && pt.length === 2 && Number.isFinite(pt[0]) && Number.isFinite(pt[1]),
          `[${editionName}] ${ev.id} zone ${z.id} failed to resolve`,
        );
      }
      for (const r of ev.routes) {
        const fromPt = resolveEventLocation(catalog, r.from);
        const toPt = resolveEventLocation(catalog, r.to);
        assert.ok(fromPt && Number.isFinite(fromPt[0]) && Number.isFinite(fromPt[1]), `[${editionName}] ${ev.id} route ${r.id}.from failed`);
        assert.ok(toPt && Number.isFinite(toPt[0]) && Number.isFinite(toPt[1]), `[${editionName}] ${ev.id} route ${r.id}.to failed`);
        for (const wp of r.waypoints || []) {
          const wpPt = resolveEventLocation(catalog, wp);
          assert.ok(wpPt && Number.isFinite(wpPt[0]) && Number.isFinite(wpPt[1]), `[${editionName}] ${ev.id} route ${r.id} waypoint failed`);
        }
      }
      for (const m of ev.movingMonuments) {
        for (const wp of m.waypoints || []) {
          const wpPt = resolveEventLocation(catalog, wp);
          assert.ok(wpPt && Number.isFinite(wpPt[0]) && Number.isFinite(wpPt[1]), `[${editionName}] ${ev.id} monument ${m.id} waypoint failed`);
        }
      }
      for (const ph of ev.phases) {
        if (ph.cameraFocus) {
          const camPt = resolveEventLocation(catalog, ph.cameraFocus);
          assert.ok(camPt && Number.isFinite(camPt[0]) && Number.isFinite(camPt[1]), `[${editionName}] ${ev.id} phase ${ph.id} cameraFocus failed`);
        }
      }
    }
  }
});

test('Wrath Scourge Invasion covers all 6 canon zones and animates Naxxramas from Eastern Plaguelands to Dragonblight while Acherus rises', () => {
  const wrath = LAUNCH_EVENT_BY_ID.get('launch-wrath');
  const p2 = evaluateLaunchEvent(wrath, editions.retail, 0.50, 1200);
  assert.equal(p2.phaseIndex, 1);
  const p2ZoneIds = new Set(p2.zones.map(z => z.zone));
  for (const canonZone of ['eastern-plaguelands', 'blasted-lands', 'burning-steppes', 'winterspring', 'azshara', 'tanaris']) {
    assert.ok(p2ZoneIds.has(canonZone), `Wrath Phase 2 missing canon zone: ${canonZone}`);
  }

  // Naxxramas hovers in Eastern Plaguelands in Phase 2, glides north in Phase 3
  const naxxStart = p2.movingMonuments.find(m => m.showcaseId === 'naxxramas');
  assert.ok(naxxStart, 'Naxxramas should be present in Phase 2');
  const eplExpected = resolveEventLocation(editions.retail, {
    region: 'eastern-kingdoms',
    zone: 'eastern-plaguelands',
    zoneUv: [0.395, 0.258],
  });
  assert.ok(Math.hypot(naxxStart.site[0] - eplExpected[0], naxxStart.site[1] - eplExpected[1]) < 1.5);

  const p3Mid = evaluateLaunchEvent(wrath, editions.retail, 0.84, 2400);
  assert.equal(p3Mid.phaseIndex, 2);
  const naxxMid = p3Mid.movingMonuments.find(m => m.showcaseId === 'naxxramas');
  const acherus = p3Mid.movingMonuments.find(m => m.showcaseId === 'acherus');
  assert.ok(naxxMid, 'Naxxramas should be flying in Phase 3');
  assert.ok(naxxMid.trailPoints.length >= 2, 'Flying Naxxramas should emit a flight trail');
  assert.ok(naxxMid.site[1] < naxxStart.site[1], 'Naxxramas should travel northward toward Northrend');
  assert.ok(acherus, 'Acherus should rise in Phase 3');

  const p3End = evaluateLaunchEvent(wrath, editions.retail, 1.0, 3600);
  const naxxEnd = p3End.movingMonuments.find(m => m.showcaseId === 'naxxramas');
  const dbExpected = resolveEventLocation(editions.retail, {
    region: 'northrend',
    zone: 'dragonblight',
    zoneUv: [0.87, 0.51],
  });
  assert.ok(Math.hypot(naxxEnd.site[0] - dbExpected[0], naxxEnd.site[1] - dbExpected[1]) < 1.5);
});

test('Cataclysm animates Deathwing from Maelstrom across EK and Kalimdor; Warlords tints Dark Portal crimson; Legion moves Dalaran & Acherus', () => {
  // Cataclysm
  const cata = LAUNCH_EVENT_BY_ID.get('launch-cataclysm');
  const cataP1 = evaluateLaunchEvent(cata, editions.retail, 0.2);
  assert.equal(cataP1.phaseIndex, 0);
  assert.equal(cataP1.movingMonuments.length, 0);
  for (const capital of ['stormwind-city', 'ironforge', 'orgrimmar', 'thunder-bluff']) {
    assert.ok(cataP1.zones.some(z => z.zone === capital), `Cataclysm Phase 1 missing ${capital}`);
  }
  const cataP2a = evaluateLaunchEvent(cata, editions.retail, 0.55);
  const cataP2b = evaluateLaunchEvent(cata, editions.retail, 0.88);
  const dwA = cataP2a.movingMonuments.find(m => m.showcaseId === 'deathwing-cataclysm');
  const dwB = cataP2b.movingMonuments.find(m => m.showcaseId === 'deathwing-cataclysm');
  assert.ok(dwA && dwB);
  assert.ok(Math.hypot(dwA.site[0] - dwB.site[0], dwA.site[1] - dwB.site[1]) > 40, 'Deathwing should fly across continents');
  assert.ok(dwB.trailPoints.length > dwA.trailPoints.length, 'Deathwing magma trail grows along flight');

  // Warlords crimson Dark Portal
  const wod = LAUNCH_EVENT_BY_ID.get('launch-warlords');
  const wodEval = evaluateLaunchEvent(wod, editions.retail, 0.3);
  const portal = wodEval.movingMonuments.find(m => m.showcaseId === 'dark-portal');
  assert.ok(portal);
  assert.equal(portal.variant, 'iron-horde');
  assert.deepEqual(portal.emissiveTint, [1.0, 0.28, 0.08, 0.94]);

  // Legion 6 invasion zones + Dalaran teleport + Acherus flight
  const legion = LAUNCH_EVENT_BY_ID.get('launch-legion');
  const legP1 = evaluateLaunchEvent(legion, editions.retail, 0.25);
  const legP1Zones = new Set(legP1.zones.map(z => z.zone));
  for (const z of ['dun-morogh', 'hillsbrad-foothills', 'westfall', 'azshara', 'northern-barrens', 'tanaris']) {
    assert.ok(legP1Zones.has(z), `Legion Phase 1 missing canon zone ${z}`);
  }
  const legP2 = evaluateLaunchEvent(legion, editions.retail, 0.65);
  assert.ok(legP2.movingMonuments.some(m => m.showcaseId === 'dalaran'));
  const legP3 = evaluateLaunchEvent(legion, editions.retail, 0.90);
  assert.ok(legP3.movingMonuments.some(m => m.showcaseId === 'dalaran'));
  assert.ok(legP3.movingMonuments.some(m => m.showcaseId === 'acherus'));

  // Dragonflight 4 Primal Storm zones
  const df = LAUNCH_EVENT_BY_ID.get('launch-dragonflight');
  const dfP1 = evaluateLaunchEvent(df, editions.retail, 0.25);
  const dfZones = new Set(dfP1.zones.map(z => z.zone));
  for (const z of ['ungoro-crater', 'northern-barrens', 'badlands', 'tirisfal-glades']) {
    assert.ok(dfZones.has(z), `Dragonflight Phase 1 missing Primal Storm zone ${z}`);
  }

  // The War Within 3 Radiant Echoes zones + Dalaran final flight
  const tww = LAUNCH_EVENT_BY_ID.get('launch-the-war-within');
  const twwP1 = evaluateLaunchEvent(tww, editions.retail, 0.30);
  const twwZones = new Set(twwP1.zones.map(z => z.zone));
  for (const z of ['dragonblight', 'dustwallow-marsh', 'searing-gorge']) {
    assert.ok(twwZones.has(z), `TWW Phase 1 missing Radiant Echo zone ${z}`);
  }
  const twwP2 = evaluateLaunchEvent(tww, editions.retail, 0.78);
  assert.ok(twwP2.movingMonuments.some(m => m.showcaseId === 'dalaran'));
});

test('evaluateLaunchEvent clamps progress and launchEvent3DMonuments matches world-landmark-gl placement contract', () => {
  const wrath = LAUNCH_EVENT_BY_ID.get('launch-wrath');
  assert.equal(evaluateLaunchEvent(wrath, editions.retail, -5).progress, 0);
  assert.equal(evaluateLaunchEvent(wrath, editions.retail, 42).progress, 1);
  assert.equal(evaluateLaunchEvent(wrath, editions.retail, Number.NaN).progress, 0);
  assert.equal(evaluateLaunchEvent(null, editions.retail, 0.5).phase, null);

  assert.deepEqual(launchEvent3DMonuments({ catalog: editions.retail }, editions.retail), []);
  assert.deepEqual(
    launchEvent3DMonuments({
      catalog: editions.retail,
      layoutEditing: true,
      launchEvent: { event: wrath, progress: 0.85 },
    }, editions.retail),
    [],
  );
  assert.deepEqual(
    launchEvent3DMonuments({
      catalog: editions.retail,
      region: 'outland',
      launchEvent: { event: wrath, progress: 0.85 },
    }, editions.retail),
    [],
  );

  const mons = launchEvent3DMonuments({
    catalog: editions.retail,
    region: 'azeroth',
    launchEvent: { event: wrath, progress: 0.85 },
  }, editions.retail, 1.5, 1000);
  assert.equal(mons.length, 2);
  for (const m of mons) {
    assert.ok(m.id && m.showcaseId && m.name);
    assert.equal(typeof m.floating, 'boolean');
    assert.ok(Array.isArray(m.site) && m.site.length === 2);
    assert.ok(m.placement && Number.isFinite(m.placement.baseHeight));
  }
});

test('launchEventOverlay renders routes, monument trails, thematic hotspots, and culls far-side sphere points', () => {
  const wrath = LAUNCH_EVENT_BY_ID.get('launch-wrath');
  const state = {
    catalog: editions.retail,
    region: null,
    launchEvent: { event: wrath, progress: 0.84 },
  };
  const width = 1200;
  const height = 800;
  const radius = 340;

  // Front-facing globe centered on Azeroth
  const frontView = centeredView(600, 320, 1);
  const projectFront = (x, y) => {
    const [sx, sy, sz] = projectSphere(x, y, frontView);
    return [width / 2 + sx * radius, height / 2 - sy * radius, sz];
  };

  const svg = launchEventOverlay(state, projectFront, width, height, 1500);
  assert.match(svg, /class="launch-event-layer"/);
  assert.match(svg, /data-event="launch-wrath"/);
  assert.match(svg, /class="le-monument-trail"/);
  assert.match(svg, /class="le-route /);
  assert.match(svg, /data-action="launch-hotspot"/);
  assert.match(svg, /data-hotspot-idx="/);
  assert.match(svg, /data-region="/);
  assert.match(svg, /data-zone="/);
  assert.match(svg, /data-showcase="/);

  // Far-side projection (all points behind sphere depth <= 0.14) must cull all hotspots
  const projectFarSide = () => [600, 400, 0.05];
  const culledSvg = launchEventOverlay(state, projectFarSide, width, height, 1500);
  assert.doesNotMatch(culledSvg, /data-action="launch-hotspot"/);
  assert.doesNotMatch(culledSvg, /class="le-route-tip"/);

  // Inactive returns empty string
  assert.equal(launchEventOverlay({ catalog: editions.retail }, projectFront, width, height), '');
});

/**
 * Minimal mock DOM helper for testing createLaunchEventController in pure Node without external deps.
 */
function createMockContainer() {
  const listeners = new Map();
  function makeEl(tag, cls = '') {
    const attrs = new Map();
    const styles = new Map();
    const classes = new Set(cls ? cls.split(/\s+/).filter(Boolean) : []);
    const elListeners = new Map();
    const el = {
      tagName: tag.toUpperCase(),
      className: cls,
      hidden: false,
      value: '0',
      min: '0',
      max: '1000',
      textContent: '',
      children: [],
      _innerHTML: '',
      get innerHTML() { return this._innerHTML; },
      set innerHTML(val) {
        this._innerHTML = String(val);
        this.children = [];
        // Parse buttons with data-phase-idx or data-le-action for querySelectorAll/click simulation
        const phaseMatches = [...this._innerHTML.matchAll(/data-phase-idx="(\d+)"/g)];
        for (const m of phaseMatches) {
          const btn = makeEl('button', 'le-phase-btn');
          btn.setAttribute('data-phase-idx', m[1]);
          this.children.push(btn);
        }
        const actionMatches = [...this._innerHTML.matchAll(/data-le-action="([^"]+)"([^>]*)/g)];
        for (const m of actionMatches) {
          const btn = makeEl('button', 'le-action-pill');
          btn.setAttribute('data-le-action', m[1]);
          const sc = m[2].match(/data-showcase="([^"]*)"/);
          const rg = m[2].match(/data-region="([^"]*)"/);
          const zn = m[2].match(/data-zone="([^"]*)"/);
          if (sc) btn.setAttribute('data-showcase', sc[1]);
          if (rg) btn.setAttribute('data-region', rg[1]);
          if (zn) btn.setAttribute('data-zone', zn[1]);
          this.children.push(btn);
        }
      },
      style: {
        setProperty: (k, v) => styles.set(k, String(v)),
        getPropertyValue: k => styles.get(k) || '',
      },
      classList: {
        add: c => classes.add(c),
        remove: c => classes.delete(c),
        contains: c => classes.has(c),
      },
      setAttribute: (k, v) => attrs.set(k, String(v)),
      getAttribute: k => (attrs.has(k) ? attrs.get(k) : null),
      hasAttribute: k => attrs.has(k),
      removeAttribute: k => attrs.delete(k),
      addEventListener: (type, fn) => {
        if (!elListeners.has(type)) elListeners.set(type, []);
        elListeners.get(type).push(fn);
      },
      dispatch: (type, evt = {}) => {
        for (const fn of elListeners.get(type) || []) fn(evt);
      },
      closest: selector => {
        if (selector === '.le-phase-btn' && classes.has('le-phase-btn')) return el;
        if (selector === '[data-le-action]' && attrs.has('data-le-action')) return el;
        return null;
      },
      appendChild: child => {
        el.children.push(child);
        return child;
      },
      remove: () => {},
      querySelector: sel => el._refs?.[sel] || null,
      querySelectorAll: sel => (sel === '.le-phase-btn' ? el.children.filter(c => c.classList.contains('le-phase-btn')) : []),
    };
    return el;
  }

  const doc = {
    createElement: tag => {
      const root = makeEl(tag);
      const refs = {
        '.le-patch-badge': makeEl('span', 'le-patch-badge'),
        '.le-year-badge': makeEl('span', 'le-year-badge'),
        '.le-title': makeEl('h2', 'le-title'),
        '.le-subtitle': makeEl('p', 'le-subtitle'),
        '.le-phase-label': makeEl('strong', 'le-phase-label'),
        '.le-caption': makeEl('p', 'le-caption'),
        '.le-quick-actions': makeEl('div', 'le-quick-actions'),
        '.le-play-btn': makeEl('button', 'le-play-btn'),
        '.le-scrubber': makeEl('input', 'le-scrubber'),
        '.le-pct': makeEl('span', 'le-pct'),
        '.le-phases': makeEl('div', 'le-phases'),
        '.le-camera-btn': makeEl('button', 'le-camera-btn'),
        '.le-close-btn': makeEl('button', 'le-close-btn'),
      };
      refs['.le-scrubber'].min = '0';
      refs['.le-scrubber'].max = '1000';
      root._refs = refs;
      root.ownerDocument = doc;
      return root;
    },
    addEventListener: (type, fn) => {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener: (type, fn) => {
      const list = listeners.get(type) || [];
      listeners.set(type, list.filter(item => item !== fn));
    },
    dispatchKey: key => {
      for (const fn of listeners.get('keydown') || []) fn({ key });
    },
  };

  const container = makeEl('div', 'map-shell');
  container.ownerDocument = doc;
  return { container, doc };
}

test('createLaunchEventController enforces slider sync, WCAG play/pause without aria-pressed, phase seek, camera focus, and Escape close', () => {
  const { container, doc } = createMockContainer();
  const changes = [];
  const cameraCalls = [];
  const open3DCalls = [];
  const navCalls = [];
  const closeCalls = [];

  let fakeNow = 1000;
  let scheduled = new Map();
  let nextId = 1;

  const ctrl = createLaunchEventController({
    container,
    onChange: s => changes.push(s),
    onFocusCamera: c => cameraCalls.push(c),
    onOpen3D: (id, ev) => open3DCalls.push([id, ev.id]),
    onNavigate: dest => navCalls.push(dest),
    onClose: ev => closeCalls.push(ev.id),
    now: () => fakeNow,
    requestFrame: cb => {
      const id = nextId++;
      scheduled.set(id, cb);
      return id;
    },
    cancelFrame: id => scheduled.delete(id),
  });

  assert.equal(ctrl.isActive(), false);

  // Open Wrath event with autoplay
  const st = ctrl.open('launch-wrath', { autoplay: true });
  assert.equal(ctrl.isActive(), true);
  assert.equal(st.eventId, 'launch-wrath');
  assert.equal(st.playing, true);
  assert.equal(cameraCalls.length, 1);

  const bar = container.children[0];
  const scrubber = bar.querySelector('.le-scrubber');
  const playBtn = bar.querySelector('.le-play-btn');

  // Verify Play/Pause button has label "Pause" and strictly NO aria-pressed
  assert.equal(playBtn.getAttribute('aria-label'), 'Pause');
  assert.equal(playBtn.hasAttribute('aria-pressed'), false);

  // Verify slider CSS vars and aria-valuetext synced on open
  assert.equal(scrubber.style.getPropertyValue('--attr-min'), '0');
  assert.equal(scrubber.style.getPropertyValue('--attr-max'), '1000');
  assert.equal(scrubber.style.getPropertyValue('--control-value'), '0');
  assert.match(scrubber.getAttribute('aria-valuetext'), /Phase 1 of 3/);

  // Advance one rAF tick (~0.2s)
  fakeNow += 200;
  const firstCb = [...scheduled.values()][0];
  scheduled.clear();
  firstCb(fakeNow);
  assert.ok(ctrl.getState().progress > 0);
  assert.equal(scrubber.style.getPropertyValue('--control-value'), String(Math.round(ctrl.getState().progress * 1000)));

  // Pause via button click -> label becomes "Play" and still NO aria-pressed
  playBtn.dispatch('click');
  assert.equal(ctrl.getState().playing, false);
  assert.equal(playBtn.getAttribute('aria-label'), 'Play');
  assert.equal(playBtn.hasAttribute('aria-pressed'), false);

  // Seek directly to Phase 3 -> updates scrubber, aria-valuetext, quick actions, and focuses camera
  ctrl.seekPhase(2);
  assert.equal(ctrl.getState().phaseIndex, 2);
  assert.match(scrubber.getAttribute('aria-valuetext'), /Phase 3 of 3: Naxxramas Moves to Northrend/);
  assert.equal(cameraCalls.length, 2);

  // Quick action pills trigger onOpen3D & onNavigate
  const actionsEl = bar.querySelector('.le-quick-actions');
  const pill3D = actionsEl.children.find(c => c.getAttribute('data-le-action') === 'inspect-3d');
  const pillJump = actionsEl.children.find(c => c.getAttribute('data-le-action') === 'jump-zone');
  assert.ok(pill3D && pillJump);
  actionsEl.dispatch('click', { target: pill3D });
  actionsEl.dispatch('click', { target: pillJump });
  assert.deepEqual(open3DCalls, [['naxxramas', 'launch-wrath']]);
  assert.equal(navCalls[0].zone, 'dragonblight');

  // Native range input event scrubs smoothly
  scrubber.value = '520';
  scrubber.dispatch('input');
  assert.ok(Math.abs(ctrl.getState().progress - 0.52) < 1e-6);
  assert.equal(scrubber.style.getPropertyValue('--control-value'), '520');
  assert.match(scrubber.getAttribute('aria-valuetext'), /Phase 2 of 3: Necropolises Over Azeroth \(52%\)/);

  // Escape closes the bar
  doc.dispatchKey('Escape');
  assert.equal(ctrl.isActive(), false);
  assert.equal(bar.hidden, true);
  assert.deepEqual(closeCalls, ['launch-wrath']);

  ctrl.destroy();
});

test('createLaunchEventController respects prefers-reduced-motion: reduce by pausing initially while allowing manual play', () => {
  const prevWindow = globalThis.window;
  globalThis.window = {
    matchMedia: query => ({ matches: query.includes('prefers-reduced-motion: reduce') }),
  };
  try {
    const ctrl = createLaunchEventController({});
    const st = ctrl.open('launch-cataclysm');
    assert.equal(st.active, true);
    assert.equal(st.playing, false, 'Should start paused when prefers-reduced-motion: reduce is active');

    // User can still opt into manual play or scrub
    ctrl.play();
    assert.equal(ctrl.getState().playing, true);
    ctrl.pause();
    assert.equal(ctrl.getState().playing, false);
    ctrl.destroy();
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

test('src/launch-events.css follows modern-web-guidance slider and reduced-motion rules strictly', () => {
  const css = readFileSync(new URL('../src/launch-events.css', import.meta.url), 'utf8');

  // Separate WebKit and Firefox pseudo-elements (never comma-combined)
  assert.doesNotMatch(css, /::-webkit-slider-[a-z-]+\s*,\s*::-moz-range-/);
  assert.doesNotMatch(css, /::-moz-range-[a-z-]+\s*,\s*::-webkit-slider-/);
  assert.match(css, /\.le-scrubber::-webkit-slider-runnable-track/);
  assert.match(css, /\.le-scrubber::-webkit-slider-thumb/);
  assert.match(css, /\.le-scrubber::-moz-range-track/);
  assert.match(css, /\.le-scrubber::-moz-range-progress/);
  assert.match(css, /\.le-scrubber::-moz-range-thumb/);

  // Modern progress() + @supports fallback
  assert.match(css, /progress\(var\(--control-value\),\s*var\(--attr-min\),\s*var\(--attr-max\)\)/);
  assert.match(css, /@supports not \(opacity: progress\(1, 0, 100\)\)/);

  // Visible focus-visible indicator
  assert.match(css, /\.le-scrubber:focus-visible/);

  // Opt-in reduced-motion media query wrapping persistent SVG animations
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)/);
});
