/* THE FRONT PAGE, WITH THE PORCH IN IT (v3.35, 14 Dec 2026, Mike: "SEO the whole thing ... make all
 * house accounts public and crawlable"). recoverymisfits.org/ is index.html (the front page for anybody
 * not signed in, and for Google). This puts a few real recent posts and the faces of the Porch's own
 * (house) accounts into it before it goes out, so a search engine reads them in the HTML itself.
 * Only house accounts ever come back from porch_front() (supabase/porch_104_public_seo.sql). Never a
 * real member. If the database is slow or down, the plain page goes out with those two parts hidden.
 * Members never see this page: the script at the top of index.html sends them to the Porch.
 */
const DB = 'https://rlytvfehbglsjfvprtbp.supabase.co';
const KEY = 'sb_publishable_5r-l8Bj8PjXhq5qpp1b26g_QQ7xPQ7P';   // the public key the app already ships
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const pic = (p) => (String(p).charAt(0) === '/' ? p : `${DB}/storage/v1/object/public/porch/${p}`);

async function front() {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 2500);
  try {
    const r = await fetch(DB + '/rest/v1/rpc/porch_front', {
      method: 'POST', signal: ctl.signal,
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: '{}',
    });
    return r.ok ? await r.json() : null;
  } catch (_) { return null; } finally { clearTimeout(t); }
}

function ago(iso) {
  const m = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (m < 60) return m + 'm ago';
  const h = Math.round(m / 60); if (h < 24) return h + 'h ago';
  const d = Math.round(h / 24); return d === 1 ? 'yesterday' : d + ' days ago';
}

export async function onRequestGet(ctx) {
  const page = await ctx.env.ASSETS.fetch(new URL('/', ctx.request.url));
  if (!page.ok) return page;
  let html = await page.text();
  const f = await front();
  if (f) {
    const people = new Map((f.people || []).map((p) => [p.handle, p]));
    const posts = (f.posts || []).filter((p) => p && p.id && (p.body || p.image));
    if (posts.length) {
      const out = posts.map((p) => {
        const who = people.get(p.handle);
        const av = p.avatar_path ? `<img src="${esc(pic(p.avatar_path))}" alt="" width="32" height="32" loading="lazy">` : '';
        return `<a class="post" href="/p/${esc(p.id)}"><span class="ph">${av}<span>${esc(who && who.name ? who.name : '@' + p.handle)}<small>@${esc(p.handle)} · ${esc(ago(p.created_at))}</small></span></span>` +
          (p.body ? `<p>${esc(p.body)}</p>` : '') +
          (p.image ? `<img class="pi" src="${esc(p.image)}" alt="" loading="lazy">` : '') + '</a>';
      }).join('');
      html = html.replace('<div class="shot" id="shot" hidden>', '<div class="shot" id="shot">').replace('<!--FRONT:POSTS-->', out);
    }
    if (people.size) {
      const out = [...people.values()].map((p) => `<a class="v" href="/${esc(p.handle)}"><img src="${esc(pic(p.avatar_path))}" alt="${esc(p.name || p.handle)}" width="72" height="72" loading="lazy"><span>${esc(p.name || p.handle)}</span></a>`).join('');
      html = html.replace('<section id="people" hidden>', '<section id="people">').replace('<!--FRONT:PEOPLE-->', out);
    }
  }
  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
  });
}
