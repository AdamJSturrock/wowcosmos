import { archiveCollectionPath, archiveDestinationPath, archivesPath } from '../src/archives-catalog.js';
import { archiveText } from '../src/archives-copy.js';
import { DEFAULT_LOCALE, localizePath } from '../src/i18n.js';
import { youtubePlayerUrl, youtubeThumbUrl } from '../src/lore-videos.js';

const schemaContext = 'https://schema.org';
const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;
const uploadDatePattern = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/;

const workTypes = {
  'adjacent-series': 'WebSeries',
  'adjacent-webcomic': 'ComicSeries',
  'community-film': 'Movie',
  'fan-comic': 'ComicSeries',
  'motion-comic': 'ComicStory',
  'audio-drama': 'AudioObject',
  'audio-tour': 'AudioObject',
  book: 'Book',
  film: 'Movie',
  manga: 'Book',
  podcast: 'PodcastSeries',
  soundtrack: 'MusicAlbum',
};

const actionTypes = { watch: 'WatchAction', read: 'ReadAction', listen: 'ListenAction' };

function localPath(value) {
  return typeof value === 'string' && /^\/(?![/\\])[^\s\\]*$/.test(value);
}

function absoluteUrl(value, origin, locale) {
  if (localPath(value)) return new URL(locale ? localizePath(value, locale) : value, origin).href;
  if (typeof value !== 'string' || !value.startsWith('https://')) return '';
  try {
    const url = new URL(value);
    return !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

function pageData({ origin, locale, path, title, description, image }, type) {
  const url = new URL(localizePath(path, locale), origin).href;
  const pageImage = localPath(image) && absoluteUrl(image, origin);
  return {
    '@type': type,
    '@id': url,
    url,
    name: title,
    description,
    inLanguage: locale,
    ...(pageImage ? { primaryImageOfPage: { '@type': 'ImageObject', url: pageImage } } : {}),
  };
}

function breadcrumbs(page, origin, locale, collection) {
  const archive = { path: archivesPath, title: archiveText('Azeroth Archives', locale) };
  const trail = [archive];
  if (collection?.id) trail.push({ path: archiveCollectionPath(collection.id), title: archiveText(collection.title, locale) });
  return {
    '@type': 'BreadcrumbList',
    '@id': `${page.url}#breadcrumbs`,
    itemListElement: [
      ...trail.map(({ path, title }, index) => ({
        '@type': 'ListItem', position: index + 1, name: title, item: absoluteUrl(path, origin, locale),
      })),
      { '@type': 'ListItem', position: trail.length + 1, name: page.name, item: page.url },
    ],
  };
}

function itemList(page, entries, origin, locale, name) {
  const items = entries
    .map(({ path, title }) => ({ url: localPath(path) ? absoluteUrl(path, origin, locale) : '', title }))
    .filter(({ url, title }) => url && title);
  if (!items.length) return undefined;
  return {
    '@type': 'ItemList',
    '@id': `${page.url}#${name}`,
    itemListElement: items.map(({ url, title }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: { '@type': 'WebPage', '@id': url, url, name: title },
    })),
  };
}

function finishGraph(page, mainEntities, trail) {
  if (mainEntities.length === 1) page.mainEntity = { '@id': mainEntities[0]['@id'] };
  if (mainEntities.length > 1) page.mainEntity = mainEntities.map(node => ({ '@id': node['@id'] }));
  if (trail) page.breadcrumb = { '@id': trail['@id'] };
  return { '@context': schemaContext, '@graph': [page, ...(trail ? [trail] : []), ...mainEntities] };
}

export function archiveBrowseData({ origin, locale = DEFAULT_LOCALE, path, title, description, works = [], links = [], image }) {
  const page = pageData({ origin, locale, path, title, description, image }, 'CollectionPage');
  const workEntries = works.map(work => ({ path: archiveDestinationPath(work, locale), title: archiveText(work.title, locale) }));
  const lists = [
    itemList(page, workEntries, origin, locale, 'works'),
    itemList(page, links, origin, locale, 'browse-links'),
  ].filter(Boolean);
  const isHub = page.url === absoluteUrl(archivesPath, origin, locale);
  return finishGraph(page, lists, isHub ? undefined : breadcrumbs(page, origin, locale));
}

function videoFields(work) {
  const published = work.published;
  if (!uploadDatePattern.test(published ?? '') || Number.isNaN(Date.parse(published))) return undefined;
  const watch = (work.destinations ?? []).find(item => item.type === 'watch' && videoIdPattern.test(item.videoId ?? ''));
  if (!watch?.url?.startsWith('https://')) return undefined;
  const source = absoluteUrl(watch.url);
  if (!source) return undefined;
  const original = new URL(source);
  const canonicalId = original.hostname === 'www.youtube.com' && original.pathname === '/watch'
    ? original.searchParams.get('v')
    : original.hostname === 'youtu.be' ? original.pathname.slice(1) : '';
  if (watch.videoId !== canonicalId) return undefined;
  const duration = work.durationSeconds;
  return {
    uploadDate: published,
    thumbnailUrl: youtubeThumbUrl(watch.videoId),
    embedUrl: youtubePlayerUrl(watch.videoId),
    ...(Number.isInteger(duration) && duration > 0 ? { duration: `PT${duration}S` } : {}),
    ...(Number.isSafeInteger(work.viewCount) && work.viewCount > 0 ? {
      interactionStatistic: {
        '@type': 'InteractionCounter',
        interactionType: { '@type': 'WatchAction' },
        userInteractionCount: work.viewCount,
      },
    } : {}),
  };
}

function workType(work) {
  if (work.kind === 'comic') return work.issue && work.series ? 'ComicIssue' : 'ComicStory';
  return workTypes[work.kind] || 'CreativeWork';
}

function workActions(work, origin, locale) {
  return (work.destinations ?? []).flatMap(destination => {
    const type = actionTypes[destination.type];
    const target = type && absoluteUrl(destination.locales?.[locale] ?? destination.url, origin, locale);
    return target ? [{ '@type': type, target }] : [];
  });
}

export function archiveWorkData({ origin, locale = DEFAULT_LOCALE, path, title, description, work, collection, image, links = [] }) {
  const page = pageData({ origin, locale, path, title, description, image }, 'WebPage');
  const video = videoFields(work);
  const episodes = itemList(page, links, origin, locale, 'episodes');
  const type = video ? 'VideoObject' : episodes ? 'CreativeWorkSeries' : workType(work);
  const series = work.feature && episodes;
  if (series) {
    episodes.name = archiveText('Watch the series', locale);
    episodes.itemListOrder = schemaContext + '/ItemListOrderAscending';
  }
  const actions = workActions(work, origin, locale);
  const entity = {
    '@type': type,
    '@id': `${page.url}#work`,
    url: page.url,
    name: title,
    description,
    mainEntityOfPage: { '@id': page['@id'] },
    ...(series && {
      image: page.primaryImageOfPage?.url,
      hasPart: episodes.itemListElement.map(({ item }) => ({ '@id': item.url + '#video' })),
    }),
    ...(work.credit ? { creditText: work.credit } : {}),
    ...(work.language ? { inLanguage: work.language } : {}),
    ...(work.series && !episodes ? {
      isPartOf: { '@type': type === 'ComicIssue' ? 'ComicSeries' : 'CreativeWorkSeries', name: work.series },
    } : {}),
    ...(type === 'ComicIssue' ? { issueNumber: work.issue } : {}),
    ...(actions.length ? { potentialAction: actions } : {}),
    ...video,
  };
  return finishGraph(page, episodes ? [entity, episodes] : [entity], breadcrumbs(page, origin, locale, collection));
}

export function archiveExhibitData({ origin, locale = DEFAULT_LOCALE, path, title, description, steps, image }) {
  const page = pageData({ origin, locale, path, title, description, image }, 'CollectionPage');
  const list = itemList(page, steps, origin, locale, 'exhibit-stops');
  return finishGraph(page, list ? [list] : [], breadcrumbs(page, origin, locale));
}
