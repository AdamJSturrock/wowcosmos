import { readFileSync } from 'node:fs';
import { DEFAULT_LOCALE } from '../src/i18n.js';

const transcripts = new Map();

function tracksFor(locale) {
  if (!transcripts.has(locale)) {
    const file = new URL('../data/watch-transcripts/' + locale + '.json', import.meta.url);
    let data = {};
    try {
      data = JSON.parse(readFileSync(file, 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    transcripts.set(locale, data);
  }
  return transcripts.get(locale);
}

export function transcriptFor(videoId, locale) {
  const localized = tracksFor(locale)[videoId];
  if (localized?.lines?.length) return { ...localized, locale };
  const original = tracksFor(DEFAULT_LOCALE)[videoId];
  return original?.lines?.length ? { ...original, locale: DEFAULT_LOCALE } : undefined;
}
