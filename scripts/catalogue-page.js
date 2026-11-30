import { libraryPath, merchandisePath, videosPath } from '../src/library-paths.js';

export function renderCataloguePage({ page, head, assets = '', body }) {
  const navigation = [['Atlas', '/'], ['Library', libraryPath], ['Videos', videosPath], ['Merchandise', merchandisePath]];
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#14101c">
  ${head.trimStart()}
  <link rel="icon" href="/brand/icon.svg" type="image/svg+xml" sizes="any">
  <link rel="stylesheet" href="/src/library.css">
  ${assets}
</head>
<body>
  <header class="library-masthead">
    <nav aria-label="WoWCosmos">
      <a class="library-brand" href="/" aria-label="WoWCosmos atlas"><img src="/src/brand-masthead.webp" width="128" height="43" alt=""></a>
      <div class="library-nav">${navigation.map(([label, href]) => `<a href="${href}"${page === label ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</div>
    </nav>
  </header>
  <main>${body}</main>
  <footer class="library-footer">
    <nav aria-label="Site information"><a href="/">WoWCosmos atlas</a> · <a href="/terms/">Terms</a> · <a href="/privacy/">Privacy</a></nav>
    <p>Warcraft and its artwork belong to Blizzard Entertainment and their respective rights holders.</p>
    <p>WoWCosmos currently earns no commission from Amazon links.</p>
  </footer>
</body>
</html>\n`;
}
