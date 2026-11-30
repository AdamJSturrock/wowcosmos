const contact = '<a href="https://www.linkedin.com/in/adamsturrock/">message Adam Sturrock on LinkedIn</a>';

const terms = {
  title: 'Terms and Conditions',
  description: 'Terms for using the WoWCosmos fan atlas and Warcraft Lore Library.',
  content: `
    <h2>Using WoWCosmos</h2>
    <p>WoWCosmos is an independent fan project maintained by Adam Sturrock. You can browse the atlas and Lore Library for reference and share links to them. Please use the site lawfully and avoid interfering with its operation or other visitors’ access.</p>
    <h2>Maps and references</h2>
    <p>Maps, placements, dates and lore summaries may be incomplete, approximate or out of date. The site and its features may change or become unavailable. You keep your rights under applicable law.</p>
    <h2>Artwork and source code</h2>
    <p>World of Warcraft, Hearthstone, their marks and Blizzard’s game artwork belong to Blizzard Entertainment. Book covers, third-party artwork and other marks belong to their respective rights holders. The <a href="https://github.com/AdamJSturrock/wowcosmos/blob/main/LICENSE">repository licence</a> applies to the atlas source code. For other material, follow the rights holder’s terms.</p>
    <h2>External websites</h2>
    <p>WoWCosmos links to publishers, community references and other websites. Those services have their own terms and privacy policies.</p>
    <h2>Contact</h2>
    <p>For questions about these terms or to flag a rights issue, ${contact}.</p>`,
};

const privacy = {
  title: 'Privacy Policy',
  description: 'How WoWCosmos uses browser storage, hosting and cookieless analytics.',
  content: `
    <p>Adam Sturrock operates WoWCosmos. For privacy questions or requests about your data, ${contact}.</p>
    <h2 id="analytics">Analytics</h2>
    <p>The interactive atlas loads Google Analytics 4 to measure which atlas pages people use and improve the site. It runs by default in cookieless mode. Analytics storage, advertising storage, Google signals and ad personalisation are off.</p>
    <p>Google receives page-view information such as the atlas page, title and referring site, along with browser and network information such as your IP address and browser type. WoWCosmos omits query strings from the page views it sends. Google Analytics applies the property’s data retention settings to stored event data. See <a href="https://policies.google.com/technologies/partner-sites">how Google uses data from sites that use its services</a>.</p>
    <div class="policy-preference">
      <label><input type="checkbox" id="analytics-opt-out" aria-describedby="analytics-status" disabled> Turn off analytics in this browser</label>
      <p id="analytics-status" role="status">Your choice is stored in this browser and can be changed here at any time.</p>
    </div>
    <h2>What your browser saves</h2>
    <p>Your browser saves atlas preferences, collection progress and your analytics choice on this device. Custom map images stay in your browser. You can clear this data in your browser’s site settings, which also resets saved progress and preferences.</p>
    <h2>Hosting and external resources</h2>
    <p>Cloudflare processes request information such as IP addresses and requested URLs to deliver and protect the site. Some pages load fonts, maps or covers from external providers, which receive the requests needed to deliver those files. When you follow an external link, the destination’s privacy policy applies. Providers may process requests outside your country. See <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare’s privacy policy</a> and <a href="https://policies.google.com/privacy">Google’s privacy policy</a> for details.</p>
    <h2>Your information and choices</h2>
    <p>WoWCosmos uses site data for its legitimate interests in operating, securing and improving the atlas. If you contact Adam, the information you share is used to respond and kept as long as needed to resolve the request. Depending on where you live, you can ask to access, correct, erase or restrict use of your personal data, or object to its use. In the UK, you can also <a href="https://ico.org.uk/make-a-complaint/">complain to the Information Commissioner’s Office</a>.</p>`,
};

export const policyPages = new Map([['/terms/', terms], ['/privacy/', privacy]]);

export function renderPolicyPage(path, origin) {
  const { title, description, content } = policyPages.get(path);
  const privacyPage = path === '/privacy/';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#10101a">
  <meta name="description" content="${description}">
  <title>${title} · WoWCosmos</title>
  <link rel="canonical" href="${new URL(path, origin).href}">
  <link rel="icon" href="/brand/icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/src/policy.css">
  ${privacyPage ? '<script type="module" src="/src/analytics.js"></script>' : ''}
</head>
<body>
  <header class="policy-header">
    <nav aria-label="WoWCosmos">
      <a href="/" aria-label="WoWCosmos atlas"><img src="/src/brand-masthead.webp" alt="" width="128" height="43"></a>
      <a href="/">Back to the atlas</a>
    </nav>
  </header>
  <main>
    <h1>${title}</h1>
    <p class="policy-date">Updated <time datetime="2026-11-30">30 November 2026</time></p>
    ${content}
  </main>
  <footer class="policy-footer">
    <nav aria-label="Site policies">
      <a href="/terms/"${privacyPage ? '' : ' aria-current="page"'}>T&amp;Cs</a>
      <a href="/privacy/"${privacyPage ? ' aria-current="page"' : ''}>Privacy</a>
    </nav>
  </footer>
</body>
</html>\n`;
}
