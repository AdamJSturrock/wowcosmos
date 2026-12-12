const keyFor = series => 'wowcosmos-archive-last-opened:' + series;
const validChapter = /^[A-Za-z0-9_-]{11}$/;

export function readArchiveSeriesChapter(series) {
  try {
    const chapter = localStorage.getItem(keyFor(series));
    return chapter && validChapter.test(chapter) ? chapter : undefined;
  } catch {
    return undefined;
  }
}

export function saveArchiveSeriesChapter(series, chapter) {
  if (typeof chapter !== 'string' || !validChapter.test(chapter)) return;
  try {
    localStorage.setItem(keyFor(series), chapter);
  } catch {
    // The series remains usable when browser storage is disabled.
  }
}
