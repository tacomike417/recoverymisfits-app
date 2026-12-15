/* recoverymisfits.org/tapes (v3.41, 15 Dec 2026). Every speaker traded in Tape Traders, most traded first.
 * The look and the shared pieces are in ./_page.js. */
import { rpc, esc, chips, page, joinBox } from './_page.js';

export async function onRequestGet({ request }) {
  const origin = new URL(request.url).origin;
  const list = (await rpc('porch_tapes_list')) || [];
  const hero = `<header class="hero"><div class="tx"><p class="k"><a href="/groups/tape-traders">TAPE TRADERS</a></p>
    <h1>The speakers</h1><p class="blurb">AA speaker tapes, passed hand to hand like the old cassettes. Pick a speaker and hear the talks people in recovery keep coming back to.</p></div></header>`;
  const main = list.map((s) => `<a class="box spk" href="/tapes/${esc(s.slug)}"><p class="k">#${esc(s.tag)}${s.talks >= 2 ? ` · ${esc(s.talks)} TALKS` : ''}</p><h2>${esc(s.name)}</h2><p style="margin:8px 0 0">${esc(s.blurb)}</p></a>`).join('')
    || '<p class="foot">No tapes yet.</p>';
  const side = `<div class="box"><h3>JUMP TO</h3><div class="chips">${chips(list)}</div></div>${joinBox}`;
  return new Response(page({
    origin, path: '/tapes', title: 'AA speaker tapes by speaker — Tape Traders on Recovery Misfits',
    desc: 'AA speaker talks traded by people in recovery: Sandy B., Clancy I., Joe & Charlie, Chuck C., Father Martin, Mark H. and more.',
    hero, main, side,
    ld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Tape Traders speakers', url: origin + '/tapes' },
  }), { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600' } });
}
