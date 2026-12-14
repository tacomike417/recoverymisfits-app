/* A SHARE'S OWN PAGE: /p/<post id>  (13 Dec 2026, Mike: sharing a post to Facebook "just shares the Recovery
 * Misfits page... it doesn't share the specific content of the post").
 *
 * This is the page the Facebook pill under a share points at. Facebook (and anybody else) reads the preview from
 * here: the writer's name, their words, their first picture.
 *
 * WHAT IT CAN SHOW comes only from porch_post_card() (supabase/porch_97_post_card.sql). Mike's rules live there:
 *   - a Members-only writer: nothing. This page says "For members".
 *   - comments: never, from anybody
 *   - a reshare: only the resharer's own words
 *   - group shares, hidden shares, shares on a Members-only page: never
 *   - an @name of a Members-only member becomes "a friend"
 * Checked fresh on every visit (60 seconds of cache), so switching to Members only turns this page dark.
 * Spins have their own page: /s/<id>.
 *
 * WAYS OUT: the big button (into the Porch, or Join free), "What is Recovery Misfits?" under it, the phone's back button.
 * Phone first.
 */
const DB = 'https://rlytvfehbglsjfvprtbp.supabase.co';
const KEY = 'sb_publishable_5r-l8Bj8PjXhq5qpp1b26g_QQ7xPQ7P';   // the public key the app already ships

/* HOUSE POSTS ARE FOR GOOGLE (v3.35, 14 Dec 2026, Mike: "make all house accounts public and crawlable").
   A share or Spin by one of the Porch's own (house) accounts can be read by search engines. Anybody
   else's stays out of them, Public or not, exactly as before. The list comes from
   porch_house_handles() (supabase/porch_104_public_seo.sql) and is kept for 10 minutes. */
let houseList = null, houseAt = 0;
async function isHouse(handle) {
  if (!houseList || Date.now() - houseAt > 600000) {
    try {
      const r = await fetch(DB + '/rest/v1/rpc/porch_house_handles', {
        method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: '{}',
      });
      if (r.ok) { houseList = new Set((await r.json()) || []); houseAt = Date.now(); }
    } catch (_) {}
  }
  return !!(houseList && houseList.has(String(handle || '').toLowerCase()));
}

const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

async function card(id) {
  try {
    const r = await fetch(DB + '/rest/v1/rpc/porch_post_card', {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_id: id }),
    });
    if (!r.ok) return null;
    const j = await r.json();
    return j && (j.handle || j.locked) ? j : null;
  } catch (_) { return null; }
}

/* HOW BIG IS THE PICTURE? (13 Dec 2026: the first share to Facebook showed the name but no picture.) Facebook
   often leaves the picture off the first time a link is shared unless the page says the picture's size up front
   (og:image:width / og:image:height). So read the first part of the file and pull the size out of it.
   JPEG, PNG and WebP. Can't tell = null, and the page just goes without the two size lines. */
async function picSize(url) {
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 2500);
    const r = await fetch(url, { headers: { Range: 'bytes=0-131071' }, signal: ctl.signal });
    const b = new Uint8Array(await r.arrayBuffer()); clearTimeout(t);
    if (!r.ok || b.length < 30) return null;
    const be16 = (i) => (b[i] << 8) | b[i + 1], le16 = (i) => b[i] | (b[i + 1] << 8), le24 = (i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
    if (b[0] === 0x89 && b[1] === 0x50) return { w: (be16(16) << 16) | be16(18), h: (be16(20) << 16) | be16(22) };                    /* PNG */
    if (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45) {                                                           /* WebP */
      const k = String.fromCharCode(b[12], b[13], b[14], b[15]);
      if (k === 'VP8X') return { w: le24(24) + 1, h: le24(27) + 1 };
      if (k === 'VP8 ') return { w: le16(26) & 0x3fff, h: le16(28) & 0x3fff };
      if (k === 'VP8L') { const n = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
      return null;
    }
    if (b[0] === 0xff && b[1] === 0xd8) {                                                                                             /* JPEG */
      let i = 2;
      while (i + 9 < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: be16(i + 7), h: be16(i + 5) };
        if (m === 0xff || m === 0x01 || (m >= 0xd0 && m <= 0xd9)) { i += 2; continue; }
        i += 2 + be16(i + 2);
      }
    }
    return null;
  } catch (_) { return null; }
}

export async function onRequestGet({ params, request }) {
  const id = String(params.id || '').toLowerCase();
  const url = new URL(request.url);
  const c = /^[0-9a-f-]{36}$/.test(id) ? await card(id) : null;
  const dim = c && !c.locked && /^https:\/\//.test(String(c.image || '')) ? await picSize(String(c.image)) : null;
  const open = c && !c.locked && (await isHouse(c.handle));
  const html = c && !c.locked ? page(c, id, url.origin, dim, open) : closed(id, url.origin, !!c);
  return new Response(html, {
    status: c ? 200 : 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': c ? 'public, max-age=60' : 'no-store' },
  });
}

const CSS = `<style>
@font-face{font-family:"RM Head";src:url("/assets/fonts/anton-400.woff2") format("woff2");font-display:swap}
*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#11110f;color:#f1e7cf;font-family:Arial,sans-serif}
main{max-width:480px;margin:0 auto;padding:calc(18px + env(safe-area-inset-top)) 14px calc(32px + env(safe-area-inset-bottom))}
.top{display:flex;align-items:center;gap:10px;margin:0 0 16px;color:#e0bd6a;font:400 22px/1 "RM Head",Impact,sans-serif;letter-spacing:.03em;text-transform:uppercase;text-decoration:none}
.top img{width:36px;height:36px;border-radius:9px}
.post{background:#191814;border:1px solid rgba(224,189,106,.28);border-radius:16px;padding:14px}
.who{display:flex;align-items:center;gap:10px;margin:0 0 10px;font:800 17px Arial,sans-serif}
.who img,.who i{flex:none;width:44px;height:44px;border-radius:50%;object-fit:cover;background:#e0bd6a;color:#11110f;display:grid;place-items:center;font:800 18px Arial,sans-serif;font-style:normal}
.words{margin:0 0 12px;font:17px/1.45 Arial,sans-serif;white-space:pre-wrap;overflow-wrap:anywhere}
.pic{display:block;width:100%;border-radius:12px;background:#000}
.lk{margin:10px 0 0;color:#a99d82;font-size:14px}
.gone{min-height:70vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.gone h1{margin:0 0 10px;font:400 34px/1.05 "RM Head",Impact,sans-serif;text-transform:uppercase}
.gone p{margin:0 0 4px;font:600 16px/1.4 Arial,sans-serif;color:#ddd2b8;max-width:320px}
.go{display:block;width:100%;margin:18px 0 0;padding:16px;border-radius:16px;background:linear-gradient(135deg,#f6e3a8,#e0bd6a 55%,#c9922b);color:#11110f;text-align:center;text-decoration:none;font:400 21px/1 "RM Head",Impact,sans-serif;letter-spacing:.03em;text-transform:uppercase}
.gone .go{max-width:340px}
.alt{display:block;margin:14px 0 0;padding:10px;color:#ddd2b8;text-align:center;font:700 14px Arial,sans-serif}
.say{margin:14px 2px 0;color:#a99d82;font-size:14px;line-height:1.5;text-align:center}
[hidden]{display:none!important}
</style>`;

/* signed in on this phone already: the button goes straight to the share on the Porch */
const swap = (porch, label) => `<script>
try { var a = JSON.parse(localStorage.getItem('rm_account_v1') || 'null');
  if (a && a.name) { var g = document.getElementById('go'); g.href = ${JSON.stringify(porch)}; g.textContent = ${JSON.stringify(label)}; var x = document.getElementById('alt'); if (x) x.hidden = true; } } catch (e) {}
</script>`;

function page(s, id, origin, dim, open) {
  const handle = String(s.handle || 'misfit');
  const words = String(s.body || '').trim();
  const flat = words.replace(/\s+/g, ' ');
  /* a house post's title is its own first words, so each one is its own search result */
  const lead = open && flat ? (flat.length > 60 ? flat.slice(0, 57).replace(/\s+\S*$/, '') + '…' : flat) : '';
  const title = lead ? `${lead} — @${handle} on Recovery Misfits` : `@${handle} on Recovery Misfits`;
  const desc = flat ? (flat.length > 180 ? flat.slice(0, 177) + '…' : flat) : (s.link_title ? String(s.link_title) : 'Shared on the Porch at Recovery Misfits. Good people between meetings.');
  const image = /^https:\/\//.test(String(s.image || '')) ? String(s.image) : '';
  const thumb = image || origin + '/icon-512.png';
  const link = origin + '/p/' + id;
  const porch = '/feed/porch.html?s=' + encodeURIComponent(id);
  const av = s.avatar_path ? (String(s.avatar_path).charAt(0) === '/' ? String(s.avatar_path) : DB + '/storage/v1/object/public/porch/' + s.avatar_path) : '';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${open ? 'index, follow, max-image-preview:large' : 'noindex, follow'}">${open ? `\n<link rel="canonical" href="${esc(link)}">` : ''}
<meta name="theme-color" content="#11110f">
<link rel="icon" href="/icon-192.png"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="manifest" href="/manifest.json">
<meta property="og:site_name" content="Recovery Misfits">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(link)}">
<meta property="og:image" content="${esc(thumb)}">
<meta property="og:image:secure_url" content="${esc(thumb)}">
${image && dim && dim.w > 0 && dim.h > 0 ? `<meta property="og:image:width" content="${dim.w}"><meta property="og:image:height" content="${dim.h}">` : !image ? '<meta property="og:image:width" content="512"><meta property="og:image:height" content="512">' : ''}
<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(thumb)}">
${CSS}
</head><body><main>
  <a class="top" href="/"><img src="/icon-192.png" alt="">Recovery Misfits</a>
  <article class="post">
    <div class="who">${av ? `<img src="${esc(av)}" alt="">` : `<i aria-hidden="true">${esc(handle.charAt(0).toUpperCase())}</i>`}<span>${esc(handle)}</span></div>
    ${words ? `<p class="words">${esc(words)}</p>` : ''}
    ${image ? `<img class="pic" src="${esc(image)}" alt="" referrerpolicy="no-referrer">` : ''}
    ${!image && s.link_title ? `<p class="lk">${esc(s.link_site || 'Link')} · ${esc(s.link_title)}</p>` : ''}
  </article>
  <a class="go" id="go" href="/account.html?next=feed">Join free</a>
  <a class="alt" id="alt" href="/account.html?signin=1">I have an account</a>
  <p class="say">Recovery Misfits is good people between meetings. The Porch is for members.</p>
  <a class="alt" href="/">What is Recovery Misfits?</a>
  ${open ? `<a class="alt" href="/${esc(handle)}">More from @${esc(handle)}</a>` : ''}
</main>
${swap(porch, 'See it on the Porch')}
</body></html>`;
}

/* a Members-only share (or one that is gone): nothing about it is shown */
function closed(id, origin, isLocked) {
  const porch = '/feed/porch.html?s=' + encodeURIComponent(id);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Recovery Misfits</title>
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#11110f">
<link rel="icon" href="/icon-192.png"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="manifest" href="/manifest.json">
<meta property="og:site_name" content="Recovery Misfits">
<meta property="og:title" content="Shared on Recovery Misfits">
<meta property="og:description" content="Good people between meetings. The Porch is for members.">
<meta property="og:image" content="${origin}/icon-512.png">
<meta name="twitter:card" content="summary">
${CSS}
</head><body><main><div class="gone">
  <img src="/icon-192.png" alt="" style="width:76px;height:76px;border-radius:18px;margin-bottom:18px">
  <h1>${isLocked ? 'For members' : 'That share is gone'}</h1>
  <p>${isLocked ? 'This share is only for people signed in to Recovery Misfits.' : 'It may have been taken down.'}</p>
  <a class="go" id="go" href="/account.html?next=feed">Join free</a>
  <a class="alt" id="alt" href="/account.html?signin=1">I have an account</a>
  <a class="alt" href="/">What is Recovery Misfits?</a>
</div></main>
${swap(isLocked ? porch : '/feed/porch.html', isLocked ? 'See it on the Porch' : 'Go to the Porch')}
</body></html>`;
}
