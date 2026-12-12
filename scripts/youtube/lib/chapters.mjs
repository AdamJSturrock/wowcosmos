export function buildRoundChapters(rounds, durationSec, { includeReveals = false } = {}) {
  const chapters = rounds.flatMap(({ startSec, revealSec }, index) => {
    const title = `Round ${index + 1}`;
    const chapter = { start: Math.ceil(startSec), title };
    return includeReveals ? [chapter, { start: Math.ceil(revealSec), title: `${title} Reveal` }] : [chapter];
  });
  return formatVideoChapters(chapters, durationSec);
}

export function formatVideoChapters(chapters, durationSec) {
  if (
    chapters.length < 3 ||
    chapters[0].start !== 0 ||
    chapters.some(({ start }, index) =>
      !Number.isFinite(start) || (chapters[index + 1]?.start ?? durationSec) - start < 10
    )
  ) {
    return [];
  }

  return chapters.map(({ start, title }) => {
    const minutes = Math.floor(start / 60);
    const seconds = start % 60;
    const timestamp = [minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
    return `${timestamp} ${title}`;
  });
}

const CHAPTER_HEADING = '\n\nChapters\n';

export function withRoundChapters(description, chapters) {
  const base = description.split(CHAPTER_HEADING)[0];
  return chapters?.length ? base + CHAPTER_HEADING + chapters.join('\n') : base;
}
