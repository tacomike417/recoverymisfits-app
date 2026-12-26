/* PROFILE LINKS: recoverymisfits.org/u/<name> (1 Oct 2026, Mike). The short link
 * recoverymisfits.org/<name> (functions/[handle].js) shows this same page.
 *
 * A Cloudflare Pages Function, like the Spin links in functions/s/.
 *   Public profile        -> THE BIG INVITE: cover, picture, name, bio, a gold "Pull up a
 *                            chair" box and a few Spins (members go straight to the app)
 *   Members only / no one -> the SAME "for members" page either way, so a link
 *                            never even confirms that somebody is on the Porch.
 *                            Members get a button that opens it in the app.
 * Mike: "protecting their level of anonymity is paramount." What it can read comes
 * from porch_profile_card() (SQL step 18), which hands over nothing for a
 * members-only profile. Phone first. No back button on screen.
 */
const DB = 'https://rlytvfehbglsjfvprtbp.supabase.co';
const KEY = 'sb_publishable_5r-l8Bj8PjXhq5qpp1b26g_QQ7xPQ7P';   // the public key the app already ships
const CDN = 'https://vz-e533a6c3-9fe.b-cdn.net';
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const pic = (p) => (String(p).charAt(0) === '/' ? p : `${DB}/storage/v1/object/public/porch/${p}`);

async function card(h) {
  try {
    const r = await fetch(DB + '/rest/v1/rpc/porch_profile_card', {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_handle: h }),
    });
    return r.ok ? await r.json() : null;
  } catch (_) { return null; }
}

/* HOUSE ACCOUNTS ARE FOR GOOGLE (v3.35, 14 Dec 2026, Mike: "make all house accounts public and crawlable").
   The Porch's own accounts (house_accounts plus the older branded ones) get a full page search engines
   can read: who they are, their recent posts in words, their Spins. Only house accounts ever come back
   from porch_house_page() (supabase/porch_104_public_seo.sql); a real member's profile is untouched
   below and stays out of search engines, Public or not. */
async function house(h) {
  try {
    const r = await fetch(DB + '/rest/v1/rpc/porch_house_page', {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_handle: h }),
    });
    return r.ok ? await r.json() : null;
  } catch (_) { return null; }
}

export async function onRequestGet({ params, request }) {
  const h = String(params.handle || '').toLowerCase();
  const origin = new URL(request.url).origin;
  const hc = /^[a-z0-9._-]{2,32}$/.test(h) ? await house(h) : null;
  if (hc && hc.handle) {
    return new Response(housePage(hc, origin), {
      status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
    });
  }
  const c = /^[a-z0-9._-]{2,32}$/.test(h) ? await card(h) : null;
  const pub = c && !c.locked && c.handle;
  return new Response(pub ? profile(c, origin) : members(h, origin), {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': pub ? 'public, max-age=60' : 'no-store' },
  });
}

const HEAD = (title, desc, img, origin, url, robots = 'noindex, nofollow') => `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<script>try{var a0=JSON.parse(localStorage.getItem('rm_account_v1')||'null');if(a0&&a0.name){document.documentElement.style.background='#0f0e0c';document.documentElement.style.visibility='hidden';location.replace('/feed/porch.html?u='+encodeURIComponent(location.pathname.replace(/^\/(u\/)?/,'').replace(/\/.*$/,'')));}}catch(e){}</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="robots" content="${robots}">${robots.indexOf('noindex') < 0 ? `\n<meta name="description" content="${esc(desc)}">\n<link rel="canonical" href="${esc(url)}">` : ''}
<meta name="theme-color" content="#11110f">
<link rel="icon" href="/icon-192.png"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="manifest" href="/manifest.json">
<meta property="og:site_name" content="Recovery Misfits">
<meta property="og:type" content="profile">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(img && img[0] === '/' ? origin + img : img)}">
<meta name="twitter:card" content="summary">
<style>
@font-face{font-family:"RM Head";src:url("/assets/fonts/anton-400.woff2") format("woff2");font-display:swap}
@font-face{font-family:"RM Rail";src:url("/assets/fonts/oswald-500.woff2") format("woff2");font-weight:500;font-display:swap}
*{box-sizing:border-box}
html,body{margin:0;background:#11110f;color:#f1e7cf;font-family:Arial,sans-serif}
main{max-width:480px;margin:0 auto;padding-bottom:calc(30px + env(safe-area-inset-bottom))}
.cover{height:170px;background:linear-gradient(160deg,#2c2416,#11110f) center/cover}
.av{position:relative;margin:-56px 0 0 16px;width:108px;height:108px;border-radius:50%;padding:4px;background:conic-gradient(from 200deg,#e0bd6a,#c4563c,#e0bd6a)}
.av img,.av span{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;border:3px solid #11110f;background:#2a261d}
.av span{display:grid;place-items:center;font:800 36px Arial,sans-serif;color:#e0bd6a}
h1{margin:10px 16px 0;font:400 32px/1.05 "RM Head",Impact,sans-serif;letter-spacing:.02em;word-break:break-all}
.bio{margin:6px 16px 0;color:#ddd2b8;font:600 15px/1.45 Arial,sans-serif;white-space:pre-wrap}
.lab{margin:22px 16px 8px;font:500 13px "RM Rail",Oswald,sans-serif;letter-spacing:.16em;color:#e0bd6a}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;margin:0 16px}
.grid a{display:block;aspect-ratio:9/16;background:#000 center/cover;border-radius:6px}
.go{display:block;margin:22px 16px 0;padding:16px;border-radius:16px;background:linear-gradient(135deg,#f6e3a8,#e0bd6a 55%,#c9922b);color:#11110f;text-align:center;text-decoration:none;font:400 21px/1 "RM Head",Impact,sans-serif;letter-spacing:.03em;text-transform:uppercase}
.sub{margin:9px 16px 0;text-align:center;font:600 13px Arial,sans-serif;color:#ddd2b8}
.alt{display:block;margin:12px 0 0;text-align:center;color:#ddd2b8;font:700 14px Arial,sans-serif}
.gone{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px 0;text-align:center}
.gone h1{margin:0 16px 10px;font-size:34px;text-transform:uppercase}
.gone p{margin:0 16px 4px;font:600 16px/1.4 Arial,sans-serif;color:#ddd2b8;max-width:320px}
.gone .go{width:calc(100% - 32px);max-width:340px}
.inv .cover.big{height:230px;position:relative}
.inv .cover.big:after{content:"";position:absolute;inset:0;background:linear-gradient(#11110fcc,#11110f00 38%)}
.wm{position:absolute;z-index:1;left:16px;top:16px;color:#e0bd6a;text-decoration:none;font:400 18px/1 "RM Head",Impact,sans-serif;letter-spacing:.04em}
.si{position:absolute;z-index:1;right:6px;top:2px;min-height:44px;padding:0 10px;display:flex;align-items:center;color:#f1e7cf;font:700 14px Arial,sans-serif}
.av.mid{margin:-56px auto 0}
.nm{margin:10px 16px 0;text-align:center;font-size:40px;word-break:break-word}
.at{margin:4px 16px 0;text-align:center;font:600 14px Arial,sans-serif;color:#b9ae96}
.tag{margin:8px 16px 0;text-align:center;font:500 12px "RM Rail",Oswald,sans-serif;letter-spacing:.14em;color:#e0bd6a}
.bio.mid{text-align:center;font-size:17px;color:#f1e7cf}
.songp{margin:12px 16px 0;text-align:center}
.song{display:inline-flex;align-items:center;gap:9px;max-width:100%;min-height:44px;padding:0 16px 0 8px;border-radius:22px;border:1px solid #3a352b;background:#1b1913;color:#f1e7cf;text-decoration:none;font:700 14px Arial,sans-serif}
.song span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.song small{color:#b9ae96;font:600 13px Arial,sans-serif}
.song .rec{flex:none;width:28px;height:28px;border-radius:50%;background:radial-gradient(circle,#11110f 0 2.5px,#d7b253 3px 7px,#11110f 7.5px 9px,#2a261d 9.5px 10.5px,#11110f 11px 12px,#2a261d 12.5px 13px,#11110f 13.5px)}
.chair{margin:18px 16px 0;padding:18px 18px 16px;border-radius:22px;background:#e0bd6a;color:#12100b}
.chair p{margin:0}
.chair .k{font:500 12px "RM Rail",Oswald,sans-serif;letter-spacing:.18em;word-break:break-word}
.chair .big{margin-top:6px;font:400 30px/1.05 "RM Head",Impact,sans-serif}
.chair .w{margin-top:6px;font:600 15px/1.35 Arial,sans-serif}
.chair .in{margin-top:14px;display:flex;align-items:center;justify-content:center;height:54px;border-radius:27px;background:#12100b;color:#f1e7cf;text-decoration:none;font:500 18px "RM Rail",Oswald,sans-serif;letter-spacing:.14em;text-transform:uppercase}
.lab.row{display:flex;align-items:center;justify-content:space-between}
.lab.row small{font:600 13px Arial,sans-serif;letter-spacing:0;color:#b9ae96}
.inv .grid{gap:8px}
.inv .grid a{border-radius:12px;display:flex;align-items:center;justify-content:center;border:1px solid #3a352b}
.inv .grid svg{width:34px;height:34px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 1px 4px #000)}
.inv .grid .more{flex-direction:column;gap:6px;padding:8px;background:#1b1913;color:#e0bd6a;text-decoration:none;text-align:center;font:700 12px Arial,sans-serif}
.inv .grid .more svg{width:22px;height:22px;stroke:#e0bd6a;filter:none}
.foot{margin:22px 16px 0;text-align:center;font:600 13px Arial,sans-serif;color:#b9ae96}
[hidden]{display:none!important}
</style></head><body>`;

const MEMBER_JS = (inApp) => `<script>
try { var a = JSON.parse(localStorage.getItem('rm_account_v1') || 'null');
  if (a && a.name) { var g = document.getElementById('go'); g.href = ${JSON.stringify(inApp)}; g.textContent = 'Open in the app';
    /* signed in here: go straight to this profile in the app (5 Oct 2026). The app shows this same
       address while a profile is open, so a reload has to land back on it, not on this page. */
    try { location.replace(${JSON.stringify(inApp)}); } catch (e2) {}
    var s = document.getElementById('sub'); if (s) s.hidden = true; var t = document.getElementById('alt'); if (t) t.hidden = true; } } catch (e) {}
</script>`;

const FOUNDERS = ['tacomike417', 'misfit_tester', 'fire_l0ve', 'krazyk226'];   // same list as the app (feed/porch.html)
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4z"/></svg>';
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

/* THE BIG INVITE (5 Oct 2026, Mike picked mockup B): big cover, name in the middle, a gold
 * "Pull up a chair" box, a few Spins, the rest locked. Only what a Public person chose to show. */
function profile(c, origin) {
  const url = origin + '/' + c.handle;
  const img = c.avatar_path ? pic(c.avatar_path) : origin + '/icon-512.png';
  const spins = (Array.isArray(c.spins) ? c.spins : []).slice(0, 5);
  const name = c.real_name || '@' + c.handle;
  let since = '';
  try { if (c.created_at) since = new Date(c.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }); } catch (_) {}
  /* MY SONG (6 Oct 2026): the one extra thing a Public profile shows outside. Title and artist only,
     no cover art and no sound here. A tap opens the song on YouTube. */
  const SONG_ON = false;   // parked 6 Oct 2026 (Mike), same switch as in feed/porch.html
  const sg = SONG_ON && c.song && c.song.title ? c.song : null;
  const song = sg ? `<p class="songp"><a class="song" href="https://www.youtube.com/results?search_query=${encodeURIComponent((sg.artist ? sg.artist + ' ' : '') + sg.title)}" target="_blank" rel="noopener nofollow" aria-label="Play ${esc(sg.title)} on YouTube"><i class="rec"></i><span>${esc(sg.title)}${sg.artist ? ` <small>· ${esc(sg.artist)}</small>` : ''}</span></a></p>` : '';
  const tag = [FOUNDERS.indexOf(c.handle) >= 0 ? 'FOUNDING MISFIT' : '', since ? (FOUNDERS.indexOf(c.handle) >= 0 ? 'SINCE ' : 'MISFIT SINCE ') + since.toUpperCase() : ''].filter(Boolean).join(' · ');
  /* v4.57 (26 Dec 2026, Mike): Recover out loud = "Google can see it", so these profiles can be found in search. */
  return HEAD(`${name} on Recovery Misfits`, c.bio || 'On the Recovery Misfits Porch. Good people between meetings.', img, origin, url, 'index, follow') + `
<main class="inv">
  <div class="cover big"${c.cover_path ? ` style="background-image:url('${esc(pic(c.cover_path))}')"` : ''}>
    <a class="wm" href="/">RECOVERY MISFITS</a>
    <a class="si" id="alt" href="/account.html?signin=1">Sign in</a>
  </div>
  <div class="av mid">${c.avatar_path ? `<img src="${esc(pic(c.avatar_path))}" alt="">` : `<span>${esc(c.handle.slice(0, 2).toUpperCase())}</span>`}</div>
  <h1 class="nm">${esc(name)}</h1>
  ${c.real_name ? `<p class="at">@${esc(c.handle)}</p>` : ''}
  ${tag ? `<p class="tag">${esc(tag)}</p>` : ''}
  ${c.bio ? `<p class="bio mid">${esc(c.bio)}</p>` : ''}
  ${song}
  <div class="chair">
    <p class="k">${esc(name.toUpperCase())} IS ON THE PORCH</p>
    <p class="big">Pull up a chair.</p>
    <p class="w">Good people between meetings. Free. Use any name you want.</p>
    <a class="in" id="go" href="/account.html?next=feed">I&rsquo;m In</a>
  </div>
  ${spins.length ? `<div class="lab row"><span>LATEST SPINS</span><small>Tap one to watch</small></div><div class="grid">${spins.map((s) => `<a href="/s/${esc(s.id)}" style="background-image:url('${CDN}/${esc(s.video_guid)}/thumbnail.jpg')" aria-label="Watch a Spin">${PLAY}</a>`).join('')}<a class="more" href="/account.html?next=feed">${LOCK}<span>The rest is inside</span></a></div>` : ''}
  <p class="foot">${esc(name)} chose to make this page public.</p>
</main>
${MEMBER_JS('/feed/porch.html?u=' + encodeURIComponent(c.handle))}
</body></html>`;
}

const when = (iso) => { try { return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' }); } catch (_) { return ''; } };

function housePage(c, origin) {
  const url = origin + '/' + c.handle;
  const name = c.real_name || '@' + c.handle;
  const img = c.avatar_path ? pic(c.avatar_path) : origin + '/icon-512.png';
  const posts = (Array.isArray(c.posts) ? c.posts : []).filter((p) => p && p.id && (p.body || p.image || p.link_title));
  const spins = (Array.isArray(c.spins) ? c.spins : []).slice(0, 9);
  const first = posts.find((p) => p.body);
  const desc = (c.bio ? c.bio + ' ' : (first ? first.body.slice(0, 120) + ' ' : '')) + '· On Recovery Misfits, the sober social network.';
  const thumb = (s) => (s.fb_id ? (s.thumb_url || '') : `${CDN}/${s.video_guid}/thumbnail.jpg`);
  return HEAD(`${name} (@${c.handle}) — Recovery Misfits`, desc, img, origin, url, 'index, follow, max-image-preview:large') + `
<style>
.hp{margin:22px 16px 0}
.hp h2{margin:0 0 10px;font:500 13px "RM Rail",Oswald,sans-serif;letter-spacing:.16em;color:#e0bd6a}
.hp article{display:block;margin:0 0 10px;padding:14px;border-radius:16px;background:#1b1913;border:1px solid #3a352b;color:#f1e7cf;text-decoration:none}
.hp article p{margin:0;font:600 15px/1.5 Arial,sans-serif;white-space:pre-line;word-break:break-word}
.hp article img{display:block;width:100%;height:auto;margin-top:10px;border-radius:12px}
.hp article .lk{margin-top:8px;font:700 13px Arial,sans-serif;color:#e0bd6a}
.hp article time{display:block;margin-top:8px;font:600 12px Arial,sans-serif;color:#b9ae96}
.hp article a{color:inherit;text-decoration:none}
.hp .grid{margin:0}
.more2{display:block;margin:4px 0 0;text-align:center;color:#e0bd6a;font:700 14px Arial,sans-serif}
</style>
<main class="inv">
  <div class="cover big"${c.cover_path ? ` style="background-image:url('${esc(pic(c.cover_path))}')"` : ''}>
    <a class="wm" href="/">RECOVERY MISFITS</a>
    <a class="si" id="alt" href="/account.html?signin=1">Sign in</a>
  </div>
  <div class="av mid">${c.avatar_path ? `<img src="${esc(pic(c.avatar_path))}" alt="${esc(name)}">` : `<span>${esc(c.handle.slice(0, 2).toUpperCase())}</span>`}</div>
  <h1 class="nm">${esc(name)}</h1>
  <p class="at">@${esc(c.handle)}</p>
  ${c.bio ? `<p class="bio mid">${esc(c.bio)}</p>` : ''}
  ${c.handle === 'jaywalker' ? `<p style="text-align:center"><span class="jw-badge">JAYWALKER&rsquo;S DAILY BIG BOOK STUDY</span></p><div id="jwstudy"></div><script src="/assets/study-card.js?v=6"></script><script src="/assets/jaywalker-profile.js?v=3"></script><script>RMJaywalker.render(document.getElementById('jwstudy'))</script>` : ''}
  <div class="chair">
    <p class="k">${esc(name.toUpperCase())} IS ON THE PORCH</p>
    <p class="big">Pull up a chair.</p>
    <p class="w">Recovery Misfits is a free social network for people in recovery. Good people between meetings. Use any name you want.</p>
    <a class="in" id="go" href="/account.html?next=feed">I&rsquo;m In</a>
  </div>
  ${posts.length ? `<section class="hp"><h2>LATEST POSTS</h2>${posts.map((p) => `<article><a href="/p/${esc(p.id)}">${p.body ? `<p>${esc(p.body)}</p>` : ''}${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.link_title || 'A post by ' + name)}" loading="lazy">` : ''}${p.link_title ? `<p class="lk">${esc(p.link_title)}</p>` : ''}<time datetime="${esc(p.created_at)}">${esc(when(p.created_at))}</time></a></article>`).join('')}</section>` : ''}
  ${spins.length ? `<section class="hp"><h2>SOBER SPINS</h2><div class="grid">${spins.map((s) => `<a href="/s/${esc(s.id)}" style="background-image:url('${esc(thumb(s))}')" aria-label="${esc(s.caption ? s.caption : 'Watch a Sober Spin by ' + name)}">${PLAY}</a>`).join('')}</div></section>` : ''}
  <section class="hp"><a class="more2" href="/">What is Recovery Misfits?</a></section>
</main>
${MEMBER_JS('/feed/porch.html?u=' + encodeURIComponent(c.handle))}
</body></html>`;
}

function members(h, origin) {
  return HEAD('A profile on Recovery Misfits', 'On the Recovery Misfits Porch. Members only.', origin + '/icon-512.png', origin, origin + '/' + h) + `
<main class="gone">
  <img src="/icon-192.png" alt="" style="width:76px;height:76px;border-radius:18px;margin-bottom:18px">
  <h1>For members</h1>
  <p>This profile is only for people signed in to Recovery Misfits.</p>
  <a class="go" id="go" href="/account.html?next=feed">Join free</a>
  <a class="alt" id="alt" href="/account.html?signin=1">I have an account</a>
</main>
${MEMBER_JS('/feed/porch.html?u=' + encodeURIComponent(h))}
</body></html>`;
}
