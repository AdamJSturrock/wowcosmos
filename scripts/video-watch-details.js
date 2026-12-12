import { DEFAULT_LOCALE, tr } from '../src/i18n.js';
import { publisherVideoMetadata } from './video-watch-metadata.js';
import { watchLoreNotes } from './video-watch-notes.js';

const labels = {
  onThisPage: 'On this page',
  chapters: 'Chapters',
  loreNotes: 'Why watch?',
  audioTours: 'Related audio tours',
  characters: 'Characters',
  transcript: 'Transcript',
  automaticTranscript: 'Automatic transcription',
  openYouTubeTranscript: 'Find the transcript on YouTube',
  transcriptHelp: 'In the YouTube video description, select Show transcript.',
  durationLabel: 'Duration',
  readNext: 'Read next',
  atlasPlaces: 'Explore on the Atlas',
  watchNext: 'Watch next',
  viewBook: 'View book',
  bookRecap: 'Book recap',
  relatedVideos: 'Related videos',
  previewAvailable: 'Preview available',
  sameSeries: 'Same series',
};

export function watchText(key, locale = DEFAULT_LOCALE) {
  return tr(labels[key], locale);
}

export function watchDetails(video, locale = DEFAULT_LOCALE) {
  const metadata = publisherVideoMetadata[video.id];
  return {
    durationSeconds: metadata?.durationSeconds,
    transcriptAvailable: metadata?.transcriptAvailable === true,
    chapters: metadata?.chapters || [],
    loreNotes: watchLoreNotes[video.id]?.[locale] || [],
  };
}
