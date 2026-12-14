/* THE SITEMAP (v3.35, 14 Dec 2026, Mike: "make sure the pages are all seod to make google see everything
 * it possibly can on the site"). Two lists:
 *   /sitemap-pages.xml  written by scripts/build_pages.py every morning: the front page, the 365 readings,
 *                       the archive, and the open tool pages
 *   /sitemap-porch.xml  made live by functions/sitemap-porch.xml.js: the house accounts, their posts and
 *                       Spins, and the groups they keep. Never a real member.
 */
export function onRequestGet({ request }) {
  const o = new URL(request.url).origin;
  const day = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${o}/sitemap-pages.xml</loc><lastmod>${day}</lastmod></sitemap>
  <sitemap><loc>${o}/sitemap-porch.xml</loc><lastmod>${day}</lastmod></sitemap>
</sitemapindex>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
