import { escape } from '../src/cartography.js';
import {
  alternateLinksHtml,
  DEFAULT_LOCALE,
  getPolicyTranslation,
  localeMeta,
  localizePath,
  ogLocaleMetaHtml,
  renderLanguageSwitcher,
  tr,
} from '../src/i18n.js';
import { atlasRootPath } from '../src/library-paths.js';
import { formatTemplate } from './catalogue-page.js';

const contact = '<a href="https://www.linkedin.com/in/adamsturrock/" target="_blank" rel="noopener noreferrer">message Adam Sturrock on LinkedIn</a>';

const terms = {
  title: 'Terms and Conditions',
  description: 'Terms and conditions for using the WoWCosmos interactive World of Warcraft atlas, Warcraft Lore Library, audio tours, and affiliate links.',
  keywords: 'WoWCosmos terms, World of Warcraft atlas terms, Warcraft fan project legal, Blizzard artwork attribution, Amazon affiliate disclosure',
  content: `
    <h2>Using WoWCosmos</h2>
    <p>WoWCosmos is an independent fan project maintained by Adam Sturrock. You can browse the atlas and Lore Library for reference and share links to them. Please use the site lawfully and avoid interfering with its operation or other visitors’ access.</p>
    <h2>Maps and references</h2>
    <p>Maps, placements, dates and lore summaries may be incomplete, approximate or out of date. The site and its features may change or become unavailable. You keep your rights under applicable law.</p>
    <h2>Artwork and source code</h2>
    <p>World of Warcraft, Hearthstone, their marks and Blizzard’s game artwork belong to Blizzard Entertainment. Book covers, third-party artwork and other marks belong to their respective rights holders. The <a href="https://github.com/AdamJSturrock/wowcosmos/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">repository licence</a> applies to the atlas source code. For other material, follow the rights holder’s terms.</p>
    <h2>External websites and affiliate links</h2>
    <p>WoWCosmos links to publishers, community references, retailers and other websites. Those services have their own terms and privacy policies. WoWCosmos participates in the Amazon Services LLC Associates Program and the Awin affiliate network (including G2A), affiliate advertising programmes designed to provide a means for sites to earn advertising fees by linking to participating retailers. As an Amazon Associate and Awin publisher we earn from qualifying purchases.</p>
    <h2>Contact</h2>
    <p>For questions about these terms or to flag a rights issue, ${contact}.</p>`,
};

const privacy = {
  title: 'Privacy Policy',
  description: 'Privacy policy for WoWCosmos: how our World of Warcraft atlas handles local browser storage, Cloudflare hosting, cookieless analytics, and affiliate links.',
  keywords: 'WoWCosmos privacy policy, World of Warcraft atlas privacy, cookieless analytics, local browser storage, affiliate disclosure',
  content: `
    <p>Adam Sturrock operates WoWCosmos. For privacy questions or requests about your data, ${contact}.</p>
    <h2 id="analytics">Analytics</h2>
    <p>WoWCosmos loads Google Analytics 4 to measure which pages people use and improve the site. It runs by default in cookieless mode. Analytics storage, advertising storage, Google signals and ad personalisation are off.</p>
    <p>Google receives page-view information such as the page, title and referring site, along with browser and network information such as your IP address and browser type. WoWCosmos strips non-campaign query parameters from the page views it sends. Google Analytics applies the property’s data retention settings to stored event data. See <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">how Google uses data from sites that use its services</a>.</p>
    <div class="policy-preference">
      <label><input type="checkbox" id="analytics-opt-out" aria-describedby="analytics-status" disabled> Turn off analytics in this browser</label>
      <p id="analytics-status" role="status">Your choice is stored in this browser and can be changed here at any time.</p>
    </div>
    <h2>What your browser saves</h2>
    <p>Your browser saves atlas preferences, collection progress and your analytics choice on this device. You can clear this data in your browser’s site settings, which also resets saved progress and preferences.</p>
    <h2>Hosting and external resources</h2>
    <p>Cloudflare processes request information such as IP addresses and requested URLs to deliver and protect the site. Some pages load fonts, maps or covers from external providers, which receive the requests needed to deliver those files. When you follow an external link, the destination’s privacy policy applies. Providers may process requests outside your country. See <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">Cloudflare’s privacy policy</a> and <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google’s privacy policy</a> for details.</p>
    <h2>Affiliate links</h2>
    <p>As an Amazon Associate and Awin publisher we earn from qualifying purchases. Library, merchandise and digital store pages contain affiliate links to Amazon, Audible and Awin merchants such as G2A. When you click an affiliate link, the retailer or affiliate network (such as Amazon or Awin / G2A) may route you to your local storefront and set cookies on their domain to attribute qualifying purchases to WoWCosmos. WoWCosmos does not set affiliate cookies on its own domain and does not receive your personal details from Amazon, Awin or G2A. See <a href="https://www.amazon.com/gp/help/customer/display.html?nodeId=GX7NJQ4ZB8MHFRNJ" target="_blank" rel="noopener noreferrer">Amazon’s Privacy Notice</a> and <a href="https://www.awin.com/gb/privacy" target="_blank" rel="noopener noreferrer">Awin’s Privacy Policy</a> for details.</p>
    <h2>Your information and choices</h2>
    <p>WoWCosmos uses site data for its legitimate interests in operating, securing and improving the atlas. If you contact Adam, the information you share is used to respond and kept as long as needed to resolve the request. Depending on where you live, you can ask to access, correct, erase or restrict use of your personal data, or object to its use. In the UK, you can also <a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noopener noreferrer">complain to the Information Commissioner’s Office</a>.</p>`,
};

export const policyPages = new Map([['/terms/', terms], ['/privacy/', privacy]]);

export function renderPolicyPage(path, origin, locale = DEFAULT_LOCALE) {
  const privacyPage = path === '/privacy/';
  const pageKey = privacyPage ? 'privacy' : 'terms';
  const fallback = policyPages.get(path);
  const translated = getPolicyTranslation(locale, pageKey);
  const title = translated?.title || tr(fallback.title, locale);
  const description = translated?.description || tr(fallback.description, locale);
  const content = translated?.content || fallback.content;
  const fullTitle = formatTemplate('site.title.page', '{title} · WoWCosmos', { title }, locale);
  const canonical = new URL(localizePath(path, locale), origin).href;
  const image = new URL('/social/home.png', origin).href;
  const imageAlt = formatTemplate(
    'site.imageAlt.home',
    'The WoWCosmos crest above the full Retail Great Dark Beyond galaxy map',
    undefined,
    locale,
  );
  const updatedIso = '2026-12-01';
  const formattedDate = new Intl.DateTimeFormat(localeMeta(locale).bcp47, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${updatedIso}T00:00:00Z`));
  const updatedHtml = formatTemplate(
    'policy.updated',
    'Updated {date}',
    { date: `<time datetime="${updatedIso}">${escape(formattedDate)}</time>` },
    locale,
  );
  const keywords = formatTemplate(
    `policy.${pageKey}.keywords`,
    fallback.keywords,
    undefined,
    locale,
  );
  const homeUrl = new URL(localizePath('/', locale), origin).href;
  const breadcrumbId = `${canonical}#breadcrumbs`;
  const linkedData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${canonical}#webpage`,
        name: fullTitle,
        description,
        url: canonical,
        inLanguage: locale,
        breadcrumb: { '@id': breadcrumbId },
        isPartOf: { '@type': 'WebSite', name: 'WoWCosmos', url: homeUrl },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': breadcrumbId,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'WoWCosmos', item: homeUrl },
          { '@type': 'ListItem', position: 2, name: title, item: canonical },
        ],
      },
    ],
  };
  return `<!doctype html>
<html lang="${escape(locale)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#10101a">
  <title>${escape(fullTitle)}</title>
  <meta name="description" content="${escape(description)}">
  <meta name="keywords" content="${escape(keywords)}">
  <link rel="canonical" href="${escape(canonical)}">
${alternateLinksHtml(path, origin).join('\n')}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WoWCosmos">
${ogLocaleMetaHtml(locale).join('\n')}
  <meta property="og:title" content="${escape(fullTitle)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${escape(canonical)}">
  <meta property="og:image" content="${escape(image)}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escape(imageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escape(fullTitle)}">
  <meta name="twitter:description" content="${escape(description)}">
  <meta name="twitter:image" content="${escape(image)}">
  <meta name="twitter:image:alt" content="${escape(imageAlt)}">
  <script type="application/ld+json">${JSON.stringify(linkedData).replaceAll('<', '\\u003c')}</script>
  <link rel="icon" href="/brand/icon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=DM+Sans:wght@400;500;600;700&display=swap">
  <link rel="stylesheet" href="/src/policy.css">
  ${privacyPage ? '<script type="module" src="/src/analytics.js"></script>' : ''}
</head>
<body>
  <header class="policy-header">
    <nav aria-label="WoWCosmos">
      <a href="${escape(localizePath('/', locale))}" aria-label="${escape(tr('WoWCosmos atlas', locale))}"><img src="/src/brand-masthead.webp" alt="" width="128" height="43"></a>
      <div class="policy-nav-actions">
        <a href="${escape(localizePath(atlasRootPath, locale))}">${escape(tr('Back to the atlas', locale))}</a>
        ${renderLanguageSwitcher({ basePath: path, locale, variant: 'policy' })}
      </div>
    </nav>
  </header>
  <main>
    <h1>${escape(title)}</h1>
    <p class="policy-date">${updatedHtml}</p>
    ${content}
  </main>
  <footer class="policy-footer">
    <nav aria-label="${escape(tr('Site policies', locale))}">
      <a href="${escape(localizePath('/terms/', locale))}"${privacyPage ? '' : ' aria-current="page"'}>${escape(tr('T&Cs', locale))}</a>
      <a href="${escape(localizePath('/privacy/', locale))}"${privacyPage ? ' aria-current="page"' : ''}>${escape(tr('Privacy', locale))}</a>
    </nav>
  </footer>
</body>
</html>\n`;
}
