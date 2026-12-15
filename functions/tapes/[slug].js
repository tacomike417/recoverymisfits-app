/* recoverymisfits.org/tapes/<speaker> (v3.41, 15 Dec 2026). One speaker's talks traded in Tape Traders.
 * The look and the shared pieces are in ./_page.js. An unknown speaker goes to /tapes. */
import { rpc, esc, chips, talkCard, page, joinBox } from './_page.js';

export async function onRequestGet({ params, request }) {
  const slug = String(params.slug || '').toLowerCase();
  const origin = new URL(request.url).origin;
  const s = /^[a-z0-9-]{2,40}$/.test(slug) ? await rpc('porch_tapes_speaker', { p_slug: slug }) : null;
  if (!s || !s.name || !(s.talks || []).length) return Response.redirect(origin + '/tapes', 302);
  const talks = s.talks || [];
  const shared = talks.reduce((n, t) => n + (t.shared || 0), 0);
  const title = `${s.name} AA speaker tapes — Tape Traders on Recovery Misfits`.replace(' AA speaker tapes', /Watts|Kornfield|Brach|Ram Dass/.test(s.name) ? ' talks' : ' AA speaker tapes');
  const desc = `${s.blurb} ${talks.length} ${talks.length === 1 ? 'talk' : 'talks'} traded by the Tape Traders on Recovery Misfits.`;
  const img = talks[0] ? `https://i.ytimg.com/vi/${talks[0].id}/hqdefault.jpg` : '';
  const hero = `<header class="hero"><div class="tx"><p class="k"><a href="/groups/tape-traders">TAPE TRADERS</a> · <a href="/tapes">SPEAKERS</a></p>
    <h1>${esc(s.name)}</h1><p class="blurb">${esc(s.blurb)}</p></div>
    <div class="stats"><div><b>${talks.length}</b><span>${talks.length === 1 ? 'talk' : 'talks'} traded</span></div>${shared >= 2 ? `<div><b>${shared}</b><span>times shared</span></div>` : ''}</div></header>`;
  const main = talks.map(talkCard).join('');
  const side = `<div class="box"><h3>MORE SPEAKERS</h3><div class="chips">${chips(s.others, s.slug)}</div></div>${joinBox}`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${s.name} talks`, description: s.blurb, url: origin + '/tapes/' + s.slug,
    isPartOf: { '@type': 'WebSite', name: 'Recovery Misfits', url: origin + '/' },
    hasPart: talks.slice(0, 30).map((t) => ({ '@type': 'VideoObject', name: t.title, url: 'https://www.youtube.com/watch?v=' + t.id,
      thumbnailUrl: 'https://i.ytimg.com/vi/' + t.id + '/hqdefault.jpg', uploadDate: t.last_at, embedUrl: 'https://www.youtube.com/embed/' + t.id })),
  };
  return new Response(page({ origin, path: '/tapes/' + s.slug, title, desc, img, hero, main, side, ld }), {
    status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' },
  });
}
