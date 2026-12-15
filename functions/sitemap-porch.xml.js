/* THE PORCH'S PUBLIC SIDE, FOR SEARCH ENGINES (v3.35, 14 Dec 2026). Live from porch_public_index()
 * (supabase/porch_104_public_seo.sql), which only ever hands back house accounts: their profile pages,
 * their posts (/p/<id>), their own Spins (/s/<id>, never a shared Facebook reel) and the open groups a
 * house account keeps. A new house account shows up here the moment it is made.
 * v3.39: every open group. v3.41: the Tape Traders speaker pages (/tapes and /tapes/<speaker>).
 */
const DB = 'https://rlytvfehbglsjfvprtbp.supabase.co';
const KEY = 'sb_publishable_5r-l8Bj8PjXhq5qpp1b26g_QQ7xPQ7P';   // the public key the app already ships

export async function onRequestGet({ request }) {
  const o = new URL(request.url).origin;
  let d = null;
  try {
    const r = await fetch(DB + '/rest/v1/rpc/porch_public_index', {
      method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: '{}',
    });
    if (r.ok) d = await r.json();
  } catch (_) {}
  if (!d) return new Response('Not available right now', { status: 503, headers: { 'Retry-After': '600' } });
  const day = (at) => (at ? String(at).slice(0, 10) : '');
  const url = (loc, at) => `  <url><loc>${o}${loc}</loc>${day(at) ? `<lastmod>${day(at)}</lastmod>` : ''}</url>`;
  const rows = []
    .concat((d.people || []).map((p) => url('/' + encodeURIComponent(p.handle), p.at)))
    .concat((d.groups || []).filter((g) => g.slug !== 'skivvies').map((g) => url('/groups/' + encodeURIComponent(g.slug), g.at)))
    /* v3.41: the Tape Traders speaker pages, and the list of them */
    .concat((d.tapes || []).length ? [url('/tapes', (d.tapes || []).map((t) => t.at).sort().pop())] : [])
    .concat((d.tapes || []).map((t) => url('/tapes/' + encodeURIComponent(t.slug), t.at)))
    .concat((d.posts || []).map((p) => url('/p/' + p.id, p.at)))
    .concat((d.spins || []).map((s) => url('/s/' + s.id, s.at)));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows.join('\n')}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
