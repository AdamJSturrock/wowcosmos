import { wowAchievementsPath } from '../src/library-paths.js';
import { renderCataloguePage } from './catalogue-page.js';
import { renderEditorialHead } from './editorial-seo.js';
import { pageSocialCard } from './page-social-cards.js';
import { achievementCategories, achievementRecords } from './wow-achievements-data.js';
import {
  achievementAssets, achievementHero, achievementInteractiveAssets, renderAchievementDetail, renderAchievementIndex,
} from './wow-achievements-view.js';

const indexName = 'WoW Achievements';
const indexDescription = 'Browse World of Warcraft Retail achievement guides. Find objectives, points, rewards and where to go in Azeroth.';

const categories = achievementCategories.map(category => ({
  ...category,
  url: `${wowAchievementsPath}category/${category.id}/`,
}));
function sectionSlug(text) {
  return text.toLowerCase().normalize('NFD').replace(/[\p{M}’']/gu, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const records = achievementRecords.map(record => ({
  ...record,
  url: `${wowAchievementsPath}${record.slug}/`,
  walkthrough: record.walkthrough?.map(section => ({
    ...section,
    id: `guide-${sectionSlug(section.title)}`,
  })),
  route: record.route && {
    ...record.route,
    rows: record.route.rows.map(row => ({ ...row, id: `route-${sectionSlug(row.name)}` })),
  },
}));
const categoriesById = new Map(categories.map(category => [category.id, category]));
const categoriesByPath = new Map(categories.map(category => [category.url, category]));
const recordsById = new Map(records.map(record => [record.id, record]));
const recordsByPath = new Map(records.map(record => [record.url, record]));
const featured = records.filter(record => record.featured);

export const wowAchievementPaths = [wowAchievementsPath, ...categoriesByPath.keys(), ...recordsByPath.keys()];

function renderRecord(record, category) {
  const parents = records.filter(other => other.objectives.some(objective => objective.achievementId === record.id));
  const related = (record.relatedIds ?? []).map(id => recordsById.get(id)).filter(Boolean);
  const localAnchors = new Map();
  for (const row of record.route?.rows ?? []) localAnchors.set(sectionSlug(row.name), row.id);
  for (const section of record.walkthrough ?? []) {
    localAnchors.set(sectionSlug(section.objective || section.title), section.id);
  }
  const objectives = record.objectives.map(raw => {
    const objective = typeof raw === 'string' ? { text: raw } : raw;
    const label = objective.text.split(/ [—–] /, 1)[0];
    const sectionId = localAnchors.get(sectionSlug(label)) || localAnchors.get(sectionSlug(label.replace(/^Explore /i, '')));
    return {
      ...objective,
      url: recordsById.get(objective.achievementId)?.url ?? (sectionId && `#${sectionId}`),
    };
  });
  return renderAchievementDetail({ record: { ...record, objectives }, category, related, parents });
}

function structuredData({ url, origin, image, name, description, category, record, entries }) {
  const absolute = path => new URL(path, origin).href;
  const crumbs = [['Home', '/'], [indexName, wowAchievementsPath]];
  if (category) crumbs.push([category.name, category.url]);
  if (record) crumbs.push([record.name, record.url]);
  const primary = { '@id': `${url}#${record ? 'guide' : 'list'}` };

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': record ? 'WebPage' : 'CollectionPage',
        '@id': url,
        url,
        name,
        description,
        inLanguage: 'en',
        image,
        breadcrumb: { '@id': `${url}#breadcrumbs` },
        mainEntity: primary,
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumbs`,
        itemListElement: crumbs.map(([label, path], index) => ({
          '@type': 'ListItem', position: index + 1, name: label, item: absolute(path),
        })),
      },
      record ? {
        '@type': 'Article',
        ...primary,
        headline: record.name,
        description,
        image,
        inLanguage: 'en',
        mainEntityOfPage: { '@id': url },
        hasPart: (record.walkthrough ?? []).map(({ id, title }) => ({
          '@type': 'WebPageElement', name: title, url: `${url}#${id}`,
        })),
        author: { '@type': 'Organization', name: 'WoWCosmos', url: absolute('/') },
        about: {
          '@type': 'Thing',
          name: record.name,
          identifier: String(record.id),
          description: record.description,
        },
      } : {
        '@type': 'ItemList',
        ...primary,
        numberOfItems: entries.length,
        itemListElement: entries.map((entry, index) => ({
          '@type': 'ListItem', position: index + 1, url: absolute(entry.url), name: entry.name,
        })),
      },
    ],
  };
}

export function renderWowAchievementsPage(path, origin) {
  const record = recordsByPath.get(path);
  const category = record ? categoriesById.get(record.categoryId) : categoriesByPath.get(path);
  if (!record && !category && path !== wowAchievementsPath) return null;
  const entries = (category && !record ? records.filter(entry => entry.categoryId === category.id) : records)
    .toSorted((a, b) => a.name.localeCompare(b.name, 'en'));
  const name = record ? `${record.name} Achievement Guide` : (category ? `${category.name} Achievements` : indexName);
  const title = `${name} · WoWCosmos`;
  const description = record?.description || category?.description || indexDescription;
  const url = new URL(path, origin).href;
  const image = new URL(achievementHero, origin).href;
  const keywords = record
    ? [String(record.id), record.reward].filter(Boolean)
    : [name, 'World of Warcraft achievements'];
  const schema = structuredData({ url, origin, image, name, description, category, record, entries });

  return renderCataloguePage({
    page: indexName,
    basePath: path,
    localized: false,
    head: renderEditorialHead({
      origin, path, title, schemaName: name, description, keywords, schema,
      ogType: record ? 'article' : 'website',
      image: { ...pageSocialCard(path), schemaPath: achievementHero },
    }),
    assets: record && !record.objectives?.length && !record.walkthrough?.some(section => section.waypoints?.length)
      ? achievementAssets
      : achievementInteractiveAssets,
    body: record
      ? renderRecord(record, category)
      : renderAchievementIndex({ records: entries, categories, featured, category, path }),
  });
}
