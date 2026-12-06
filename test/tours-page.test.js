import assert from 'node:assert/strict';
import test from 'node:test';
import sharp from 'sharp';
import { audioTours } from '../src/audio-tours-data.js';
import { renderTourCard, SOCIAL_CARD_HEIGHT, SOCIAL_CARD_WIDTH } from '../scripts/render-social-card.js';
import {
  relatedToursFor,
  renderToursPage,
  tourAtlasLaunchHref,
  tourCardForPath,
  tourForPath,
  tourSocialImagePath,
} from '../scripts/tours-page.js';
import { loadAllLocales } from '../src/i18n.js';
import { productionOrigin } from '../scripts/social-pages.js';

const projectRoot = new URL('../', import.meta.url);

test('tours index page renders all audio tours with Open Graph metadata and deep links', () => {
  const html = renderToursPage(productionOrigin);
  assert.match(html, /<link rel="canonical" href="https:\/\/wowcosmos\.com\/tours\/">/);
  assert.match(html, /property="og:image" content="https:\/\/wowcosmos\.com\/social\/tours\/index\.png"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  assert.match(html, /"@type":"CollectionPage"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /<meta name="keywords" content="/);
  assert.match(html, /autoplay=1" rel="nofollow"/);
  assert.match(html, /data-tour-filter="expansion-story"/);
  assert.match(html, /data-tour-filter="character-saga"/);
  assert.match(html, /data-tour-filter="world-chronicle"/);
  assert.match(html, /data-tour-filter="raid-chronicle"/);
  for (const tour of audioTours) {
    assert.ok(html.includes(`href="/tours/${tour.id}/"`), `index should link to ${tour.id}`);
    assert.ok(html.includes(`tour=${tour.id}&amp;autoplay=1`), `index should include atlas launch link for ${tour.id}`);
  }
  assert.doesNotMatch(html, /—/);
});

test('every audio tour has a dedicated landing page with OG card, audio preview, and chapter deep links', () => {
  for (const tour of audioTours) {
    assert.equal(tourForPath(`/tours/${tour.id}/`), tour);
    assert.deepEqual(tourCardForPath(tourSocialImagePath(tour)), { found: true, tour });
    const html = renderToursPage(productionOrigin, tour);
    assert.ok(html.includes(`rel="canonical" href="https://wowcosmos.com/tours/${tour.id}/"`));
    assert.ok(html.includes(`property="og:image" content="https://wowcosmos.com/social/tours/${tour.id}.png"`));
    assert.ok(html.includes(`name="twitter:card" content="summary_large_image"`));
    assert.ok(html.includes(`"@type":"AudioObject"`));
    assert.ok(html.includes(`"@type":"BreadcrumbList"`));
    assert.match(html, /"duration":"PT\d+M(?:\d+S)?"/);
    assert.ok(html.includes(`"thumbnailUrl":"https://wowcosmos.com/social/tours/${tour.id}.png"`));
    assert.ok(html.includes(`rel="nofollow"`));
    assert.ok(html.includes(`data-tour-preview="${tour.stops[0].audio}"`));
    assert.ok(html.includes('class="tours-hero-backdrop"'), `${tour.id} hero uses full-bleed background art`);
    const heroMatch = html.match(/<header class="tours-hero[\s\S]*?<\/header>/);
    assert.ok(heroMatch, `${tour.id} renders hero header`);
    assert.ok(!heroMatch[0].includes(`/social/tours/${tour.id}.png`), `${tour.id} hero should not embed duplicate OG card`);
    if (tour.category === 'character-saga') {
      assert.ok(heroMatch[0].includes('class="tours-hero-character '), `${tour.id} character saga renders hero cutout`);
    } else {
      assert.ok(!heroMatch[0].includes('class="tours-hero-character '), `${tour.id} non-character tour omits hero cutout`);
    }
    assert.doesNotMatch(html, /—/);
    const launch = tourAtlasLaunchHref(tour);
    assert.match(launch, new RegExp(`tour=${tour.id}&autoplay=1`));
    for (const stop of tour.stops) {
      const chapterLaunch = tourAtlasLaunchHref(tour, stop);
      assert.ok(chapterLaunch.includes(`tour=${tour.id}`), `chapter launch includes tour id`);
      assert.ok(chapterLaunch.includes(`stop=${stop.id}`), `chapter launch includes stop id`);
      assert.ok(chapterLaunch.includes(`autoplay=1`), `chapter launch includes autoplay`);
    }
  }
});

test('localized tours pages translate UI chrome and display the English audio flag badge', async () => {
  await loadAllLocales(['core', 'catalogue', 'audio']);
  const indexHtml = renderToursPage(productionOrigin, undefined, 'fr');
  assert.match(indexHtml, /<html lang="fr">/);
  assert.match(indexHtml, /Visites audio narrées d&#39;Azeroth|Visites audio narrées d'Azeroth/);
  assert.match(indexHtml, /class="tour-lang-badge"[^>]*>.*class="lang-flag".*Audio en anglais/);
  assert.match(indexHtml, /Lancer dans l&#39;atlas|Lancer dans l'atlas/);
  assert.doesNotMatch(indexHtml, /—/);

  const arthas = audioTours.find(t => t.id === 'arthas-menethil');
  const detailHtml = renderToursPage(productionOrigin, arthas, 'fr');
  assert.match(detailHtml, /class="tours-meta-pill tours-lang-pill">.*class="lang-flag".*Audio en anglais/);
  assert.match(detailHtml, /Conteur britannique/);
  assert.match(detailHtml, /Itinéraire des chapitres/);
  assert.doesNotMatch(detailHtml, /—/);
});

test('audio tour Open Graph cards render valid 1200x630 PNGs for index, hero tour, and zone-art tour', async () => {
  const arthas = audioTours.find(t => t.id === 'arthas-menethil');
  const northrend = audioTours.find(t => t.id === 'northrend-frozen-roof');
  const firelands = audioTours.find(t => t.id === 'raid-firelands');
  for (const target of [null, arthas, northrend, firelands]) {
    const buffer = await renderTourCard(target, projectRoot);
    const meta = await sharp(buffer).metadata();
    assert.equal(meta.format, 'png');
    assert.equal(meta.width, SOCIAL_CARD_WIDTH);
    assert.equal(meta.height, SOCIAL_CARD_HEIGHT);
  }
});

test('tour detail More Audio Tours shelf rotates forward across all tours with no small loops', () => {
  const inboundCounts = new Map(audioTours.map(tour => [tour.id, 0]));

  for (const tour of audioTours) {
    const picks = relatedToursFor(tour, 3);
    assert.equal(picks.length, 3, `${tour.id} has 3 related tours`);
    assert.equal(new Set(picks.map(p => p.id)).size, 3, `${tour.id} related tours are distinct`);
    assert.ok(picks.every(p => p.id !== tour.id), `${tour.id} never recommends itself`);
    for (const pick of picks) {
      inboundCounts.set(pick.id, (inboundCounts.get(pick.id) || 0) + 1);
    }
  }

  for (const [id, count] of inboundCounts) {
    assert.equal(count, 3, `${id} receives 3 inbound More Audio Tours links`);
  }

  // Following the first recommendation from any starting tour visits all 106 unique tours before wrapping
  for (const startId of ['expansion-classic', 'arthas-menethil', 'titan-pantheon-facilities', 'raid-molten-core']) {
    const visited = [startId];
    let current = audioTours.find(t => t.id === startId);
    for (let step = 0; step < audioTours.length - 1; step++) {
      current = relatedToursFor(current, 3)[0];
      visited.push(current.id);
    }
    assert.equal(visited.length, audioTours.length, `${startId} chain visits every tour`);
    assert.equal(new Set(visited).size, audioTours.length, `${startId} chain has no repeats or small loops`);
    assert.equal(relatedToursFor(current, 3)[0].id, startId, `${startId} chain wraps cleanly back to start`);
  }

  // Rendered detail page HTML embeds the rotated recommendations (not stuck on the first 3 of the category)
  const sampleTour = audioTours.find(t => t.id === 'raid-molten-core');
  const laterRaid = audioTours.find(t => t.id === 'raid-ulduar');
  const laterHtml = renderToursPage(productionOrigin, laterRaid);
  const moreSection = laterHtml.match(/More Audio Tours[\s\S]*?<ul class="tours-grid">([\s\S]*?)<\/ul>/)?.[1] || '';
  assert.ok(moreSection.length > 0, 'renders More Audio Tours grid');
  assert.ok(!moreSection.includes(`data-tour-id="${sampleTour.id}"`), 'later raid page rotates forward instead of looping back to the first raid');
  for (const expected of relatedToursFor(laterRaid, 3)) {
    assert.ok(moreSection.includes(`data-tour-id="${expected.id}"`), `includes forward recommendation ${expected.id}`);
  }
});
