/*
 * Download every "World of Warcraft" patch/expansion logo from Logopedia.
 *
 * Run this in YOUR browser (Cloudflare blocks scripts, but not a real session):
 *   1. Open https://logos.fandom.com/wiki/World_of_Warcraft/Patches and pass the
 *      "verify you are human" check if shown.
 *   2. Open DevTools -> Console, paste this whole file and press Enter.
 *      (Allow "download multiple files" if Chrome asks.)
 *   3. Files land in ~/Downloads. Then run:
 *        node scripts/import-patch-logos.mjs ~/Downloads
 */
(async () => {
  const api = '/api.php?action=query&generator=allimages&gaiprefix=World_of_Warcraft&gailimit=500'
    + '&prop=imageinfo&iiprop=url&format=json';
  const data = await (await fetch(api)).json();
  const pages = Object.values(data.query?.pages || {})
    .filter(p => /\.(png|jpg|jpeg|webp)$/i.test(p.title))
    .filter(p => !/cinematic|animated|Winter_Veil|2001|2002|2003|2004/i.test(p.title));
  console.log(`Downloading ${pages.length} logos…`);
  let ok = 0;
  for (const page of pages) {
    const url = page.imageinfo?.[0]?.url;
    if (!url) continue;
    try {
      const blob = await (await fetch(url)).blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = page.title.replace(/^File:/, '').replace(/ /g, '_');
      document.body.append(a);
      a.click();
      a.remove();
      ok++;
      await new Promise(r => setTimeout(r, 350));
    } catch (error) {
      console.warn('Failed', page.title, error);
    }
  }
  console.log(`Done: ${ok}/${pages.length} downloaded.`);
})();
