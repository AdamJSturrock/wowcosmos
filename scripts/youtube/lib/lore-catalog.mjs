import { audioTours } from '../../../src/audio-tours-data.js';
import { audioTourTimings } from '../../../src/audio-tours-timings.js';
import { atlasRootPath, tourPath } from '../../../src/library-paths.js';
import { LAUNCH_EVENTS, PATCH_EVENTS } from '../../../src/launch-events-data.js';
import { eventAtlasPath } from '../../../src/social-catalog.js';
import { PRODUCTION_ORIGIN } from './paths.mjs';

export const loreToursById = new Map(audioTours.map(tour => [tour.id, tour]));
export const loreEventsById = new Map([...LAUNCH_EVENTS, ...PATCH_EVENTS].map(event => [event.id, event]));

function loreVideo({ id, format, variant, source, title, description, playUrl, playlist, isShort = false }) {
  const hashtags = isShort ? ' #Shorts' : '';
  return {
    id, format, variant, source, status: 'pending', rounds: [],
    aspect: isShort ? '9:16' : '16:9',
    width: isShort ? 1080 : 1920,
    height: isShort ? 1920 : 1080,
    outputPath: `${isShort ? 'shorts' : 'videos'}/${id}.mp4`,
    thumbnailPath: isShort ? null : `thumbnails/${id}.png`,
    meta: {
      title: title.slice(0, 100 - hashtags.length).trimEnd() + hashtags,
      description: `${description}\n\nExplore the atlas: ${playUrl}\n\nFan-made World of Warcraft project.\n\n#Warcraft #WarcraftLore${hashtags}`,
      playUrl, challengeUrl: playUrl, playlist, isShort, categoryId: '20',
      tags: ['World of Warcraft', 'Warcraft lore', 'WoWCosmos'],
    },
  };
}

export function buildLoreVideos() {
  const videos = [];
  for (const tour of audioTours) {
    const playUrl = new URL(tourPath(tour.id), PRODUCTION_ORIGIN).href;
    videos.push(loreVideo({
      id: `lore-tour-${tour.id}`, format: 'lore-tour', variant: tour.category, source: { tourId: tour.id },
      title: tour.title, description: tour.summary, playUrl,
      playlist: tour.category === 'character-saga' ? 'WoWCosmos Character Sagas' : 'WoWCosmos Lore Tours',
    }));
    tour.stops.forEach((stop, index) => {
      const duration = audioTourTimings[`${tour.id}/${stop.id}`]?.duration;
      if (!stop.audio || !(duration > 0 && duration < 175)) return;
      videos.push(loreVideo({
        id: `lore-short-${tour.id}-${stop.id}`, format: 'lore-short', variant: tour.category,
        source: { tourId: tour.id, chapter: index }, title: stop.title,
        description: `From ${tour.title}. Follow this chapter through ${stop.placeName}.`, playUrl,
        playlist: 'WoWCosmos Lore Shorts', isShort: true,
      }));
    });
  }
  for (const event of loreEventsById.values()) {
    const route = eventAtlasPath(event);
    if (!route || event.phases.length === 0) continue;
    const playUrl = new URL(atlasRootPath + route, PRODUCTION_ORIGIN).href;
    videos.push(loreVideo({
      id: `lore-event-${event.id}`, format: 'lore-event', variant: 'expansion-event', source: { eventId: event.id },
      title: `${event.title} | WoW Patch ${event.patch}`,
      description: `Watch the WoWCosmos Atlas replay of ${event.title}, from World of Warcraft patch ${event.patch}.`,
      playUrl, playlist: 'WoWCosmos Expansion & Patch Events',
    }));
  }
  return videos;
}
