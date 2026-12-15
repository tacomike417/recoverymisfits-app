/* GROUP ADDRESSES: recoverymisfits.org/groups/<address> (2 Oct 2026, Mike: "I want
 * groups to have their own address set by the user").
 *
 * A Cloudflare Pages Function, like the profile links in functions/u/.
 *   Signed in on this phone/computer -> straight into the group in the app.
 *   An OPEN group ("Anybody can join") -> v3.39 (14 Dec 2026, Mike: "make the groups public and searchable,
 *       and seo'd, and if a real member who chooses not to be public posts just use (anonymous) as their
 *       username"): the whole group, readable by anybody and by Google. The latest 30 shares, the last few
 *       comments on each, who keeps it, and a Join button. Anybody whose profile isn't Public shows as
 *       (anonymous) with no picture and no link, and their photos stay inside the app. All of that is decided
 *       in the database (porch_group_public, supabase/porch_109_public_groups.sql), not here.
 *   An "Ask to join" group, or no such group -> the plain "for members" page, as before.
 * Phone first; on a computer the same page spreads out like the app's group page (cover across the top,
 * shares in the middle, About / Kept by / members on the right).
 */
const DB = 'https://rlytvfehbglsjfvprtbp.supabase.co';
const KEY = 'sb_publishable_5r-l8Bj8PjXhq5qpp1b26g_QQ7xPQ7P';   // the public key the app already ships
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const pic = (p) => (!p ? '' : String(p).charAt(0) === '/' || /^https:\/\//.test(p) ? p : `${DB}/storage/v1/object/public/porch/${p}`);

async function rpc(name, body) {
  try {
    const r = await fetch(DB + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return r.ok ? await r.json() : null;
  } catch (_) { return null; }
}

const ytId = (u) => { const m = String(u || '').match(/(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : ''; };
const ago = (iso) => {
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (!(s >= 0)) return '';
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + 'm';
  if (s < 86400) return Math.round(s / 3600) + 'h';
  if (s < 86400 * 7) return Math.round(s / 86400) + 'd';
  try { return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' }); } catch (_) { return ''; }
};
const linkify = (t) => esc(t).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" rel="nofollow ugc noopener" target="_blank">${u}</a>`);
const ANON = '(anonymous)';
const face = (w, size) => (w && !w.anon && w.avatar_path
  ? `<img class="fa" src="${esc(pic(w.avatar_path))}" alt="" width="${size}" height="${size}" loading="lazy">`
  : `<span class="fa anon" aria-hidden="true"></span>`);
const who = (w) => (w && !w.anon && w.handle ? `<a class="nm" href="/${esc(w.handle)}">${esc(w.handle)}</a>` : `<span class="nm anon">${ANON}</span>`);

function post(p, origin) {
  const yt = p.link ? ytId(p.link.url) : '';
  let media = '';
  if (p.photo) media = `<img class="photo" src="${esc(p.photo)}" alt="" loading="lazy">`;
  else if (yt) {
    media = `<a class="yt" href="https://www.youtube.com/watch?v=${yt}" target="_blank" rel="noopener nofollow">
      <span class="th" style="background-image:url('https://i.ytimg.com/vi/${yt}/hqdefault.jpg')"><i></i></span>
      <span class="lt"><small>YOUTUBE</small><b>${esc(p.link.title || 'Watch on YouTube')}</b></span></a>`;
  } else if (p.link && p.link.url) {
    media = `<a class="yt" href="${esc(p.link.url)}" target="_blank" rel="noopener nofollow ugc">${p.link.image ? `<span class="th" style="background-image:url('${esc(p.link.image)}')"></span>` : ''}<span class="lt"><small>${esc(p.link.site || '')}</small><b>${esc(p.link.title || p.link.url)}</b></span></a>`;
  }
  const cms = (p.comments || []).map((c) => `<div class="cm">${face(c.who, 28)}<p>${who(c.who)} ${linkify(c.body)}</p></div>`).join('');
  return `<article class="post">
  <header>${face(p.who, 44)}<div>${who(p.who)}<time datetime="${esc(p.created_at)}">${esc(ago(p.created_at))}</time></div></header>
  ${p.body ? `<p class="body">${linkify(p.body)}</p>` : ''}${media}
  <div class="acts"><span>&#9825;${p.likes >= 2 ? ' ' + p.likes : ''}</span><span>&#128172;${p.comment_count >= 2 ? ' ' + p.comment_count : ''}</span></div>
  ${cms ? `<div class="paper">${p.comment_count > 3 ? `<a class="more" href="/account.html?next=feed">See all ${p.comment_count} comments</a>` : ''}${cms}</div>` : ''}
</article>`;
}

function publicPage(g, slug, origin, tapes) {
  const url = origin + '/groups/' + slug;
  const title = `${g.name} — a recovery group on Recovery Misfits`;
  const desc = (g.about || 'A recovery group on Recovery Misfits.') + (g.who_for ? ' For: ' + g.who_for : '');
  const img = g.cover_path ? (pic(g.cover_path)[0] === '/' ? origin + pic(g.cover_path) : pic(g.cover_path)) : origin + '/icon-512.png';
  const posts = (g.posts || []).filter((p) => p && (p.body || p.photo || p.link));
  const keepers = (g.keepers || []).map((k) => `<div class="kp">${face(k, 36)}${who(k)}</div>`).join('');
  const faces = (g.faces || []).map((f) => `<a href="/${esc(f.handle)}" aria-label="${esc(f.handle)}">${face(f, 48)}</a>`).join('');
  const members = g.members >= 2 ? g.members + ' members' : 'Members';
  const ld = {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: g.name, description: desc, url,
    isPartOf: { '@type': 'WebSite', name: 'Recovery Misfits', url: origin + '/' },
    about: 'Recovery support group', dateModified: g.last_share_at || g.created_at,
  };
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta name="theme-color" content="#11110f">
<link rel="icon" href="/icon-192.png"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="manifest" href="/manifest.json">
<meta property="og:site_name" content="Recovery Misfits">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<script>
/* signed in here: skip this page, go straight to the group in the app */
try { var a = JSON.parse(localStorage.getItem('rm_account_v1') || 'null'); if (a && a.name) location.replace(${JSON.stringify('/feed/porch.html?g=' + encodeURIComponent(slug))}); } catch (e) {}
</script>
<style>
@font-face{font-family:"RM Head";src:url("/assets/fonts/anton-400.woff2") format("woff2");font-display:swap}
@font-face{font-family:"RM Rail";src:url("/assets/fonts/oswald-500.woff2") format("woff2");font-weight:500;font-display:swap}
*{box-sizing:border-box}
html,body{margin:0;background:#11110f;color:#f1e7cf;font-family:Arial,sans-serif}
a{color:inherit}
.top{display:flex;align-items:center;justify-content:space-between;height:54px;padding:0 16px;border-bottom:1px solid #2c281f}
.wm{color:#e0bd6a;text-decoration:none;font:400 20px/1 "RM Head",Impact,sans-serif;letter-spacing:.04em}
.si{color:#f1e7cf;font:700 14px Arial,sans-serif;text-decoration:none}
.wrap{max-width:560px;margin:0 auto;padding:0 0 calc(40px + env(safe-area-inset-bottom))}
.hero{background:#1b1913;border-bottom:1px solid #2c281f}
.cover{height:170px;background:linear-gradient(160deg,#2c2416,#11110f) center/cover}
.bar{display:flex;align-items:flex-end;gap:14px;padding:0 16px 16px;margin-top:-34px}
.tile{flex:none;width:84px;height:84px;border-radius:16px;object-fit:cover;box-shadow:0 0 0 4px #1b1913;background:#2a261d}
.bar .tx{flex:1;min-width:0}
h1{margin:0;font:400 32px/1.02 "RM Head",Impact,sans-serif;letter-spacing:.02em;word-break:break-word}
.meta{margin:6px 0 0;color:#b9ae96;font:700 13px Arial,sans-serif}
.join{display:inline-flex;align-items:center;justify-content:center;height:46px;padding:0 22px;border-radius:23px;background:linear-gradient(135deg,#f6e3a8,#e0bd6a 55%,#c9922b);color:#11110f;text-decoration:none;font:400 19px/1 "RM Head",Impact,sans-serif;letter-spacing:.04em;white-space:nowrap}
.mob-join{display:flex;margin:0 16px 16px}
.mob-about{margin:0 16px 14px;color:#ddd2b8;font:600 15px/1.45 Arial,sans-serif}
.bar .join{display:none}
.two{padding:14px 12px 0}
.side .box{background:#1b1913;border:1px solid #3a352b;border-radius:16px;padding:14px 16px;margin-bottom:12px}
.box h2{margin:0 0 10px;font:500 13px "RM Rail",Oswald,sans-serif;letter-spacing:.16em;color:#e0bd6a;display:flex;justify-content:space-between}
.box p{margin:0 0 8px;font:600 15px/1.45 Arial,sans-serif;color:#ddd2b8}
.box .dim{font-size:13.5px;color:#b9ae96}
.chips{display:flex;flex-wrap:wrap;gap:7px}
.chip{display:inline-flex;align-items:center;gap:4px;padding:6px 11px;border-radius:20px;border:1px solid #6b5a2a;color:#e0bd6a;text-decoration:none;font:700 13.5px Arial,sans-serif}
.chip small{color:#9a9080;font:600 11.5px Arial,sans-serif}
.kp{display:flex;align-items:center;gap:10px;margin:6px 0;font:700 15px Arial,sans-serif}
.faces{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}
.faces .fa{width:100%;height:auto;aspect-ratio:1/1}
.fa{display:block;flex:none;border-radius:50%;object-fit:cover;background:#2a261d}
.fa.anon{width:44px;height:44px;background:radial-gradient(circle at 50% 38%,#5a5244 0 22%,transparent 23%),radial-gradient(ellipse at 50% 100%,#5a5244 0 42%,transparent 43%),#2a261d}
.cm .fa.anon,.cm .fa{width:28px;height:28px}
.kp .fa,.kp .fa.anon{width:36px;height:36px}
.nm{font-weight:800;text-decoration:none;color:#f1e7cf}
.nm.anon{color:#b9ae96;font-style:italic}
.lab{margin:6px 4px 10px;font:500 13px "RM Rail",Oswald,sans-serif;letter-spacing:.16em;color:#e0bd6a}
.post{background:#1b1913;border:1px solid #3a352b;border-radius:16px;padding:14px;margin-bottom:12px}
.post header{display:flex;align-items:center;gap:10px}
.post header .fa{width:44px;height:44px}
.post header time{display:block;color:#8e8573;font:600 12px Arial,sans-serif;margin-top:2px}
.body{margin:12px 0 0;font:500 16px/1.5 Arial,sans-serif;white-space:pre-line;word-break:break-word}
.body a{color:#e0bd6a;word-break:break-all}
.photo{display:block;width:100%;margin-top:12px;border-radius:12px}
.yt{display:block;margin-top:12px;border:1px solid #2c281f;border-radius:12px;overflow:hidden;text-decoration:none;background:#141311}
.yt .th{display:flex;align-items:center;justify-content:center;aspect-ratio:16/9;background:#000 center/cover}
.yt .th i{width:64px;height:44px;border-radius:12px;background:rgba(0,0,0,.72) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M9 7l9 5-9 5z'/%3E%3C/svg%3E") center/26px no-repeat}
.yt .lt{display:block;padding:10px 12px}
.yt small{display:block;color:#8e8573;font:700 11px Arial,sans-serif;letter-spacing:.06em}
.yt b{display:block;margin-top:2px;font:700 14.5px/1.3 Arial,sans-serif}
.acts{display:flex;gap:18px;margin:12px 2px 0;color:#e0bd6a;font:700 14px Arial,sans-serif}
.paper{margin-top:12px;padding:8px 12px;border-radius:12px;background:#efe6d2;color:#1b1a17}
.paper .nm{color:#1b1a17}.paper .nm.anon{color:#6e675b}
.paper .more{display:block;padding:4px 0;color:#6e675b;font:700 13px Arial,sans-serif}
.cm{display:flex;gap:8px;align-items:flex-start;padding:6px 0}
.cm p{margin:4px 0 0;font:500 14px/1.4 Arial,sans-serif;word-break:break-word}
.cm a{color:#8a6118}
.end{margin:18px 4px 0;padding:18px;border-radius:20px;background:#e0bd6a;color:#12100b;text-align:center}
.end b{display:block;font:400 28px/1.05 "RM Head",Impact,sans-serif}
.end p{margin:6px 0 14px;font:600 15px/1.35 Arial,sans-serif}
.end a{display:flex;align-items:center;justify-content:center;height:52px;border-radius:26px;background:#12100b;color:#f1e7cf;text-decoration:none;font:500 17px "RM Rail",Oswald,sans-serif;letter-spacing:.14em;text-transform:uppercase}
.foot{margin:16px;text-align:center;color:#8e8573;font:600 12.5px/1.4 Arial,sans-serif}
@media (min-width:1024px){
  .top{padding:0 max(24px,calc(50% - 600px))}
  .wrap{max-width:1200px;padding:20px 24px 60px}
  .hero{border:1px solid #3a352b;border-radius:16px;overflow:hidden}
  .cover{height:280px}
  .bar{margin-top:-40px;padding:0 22px 18px}
  .tile{width:108px;height:108px}
  h1{font-size:44px}
  .bar .join{display:inline-flex}
  .mob-join,.mob-about{display:none}
  .two{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:24px;align-items:start;padding:20px 0 0}
  .side{order:2;position:sticky;top:20px}
  .main{order:1}
}
</style></head><body>
<div class="top"><a class="wm" href="/">RECOVERY MISFITS</a><a class="si" href="/account.html?signin=1">Sign in</a></div>
<div class="wrap">
  <div class="hero">
    <div class="cover"${g.cover_path ? ` style="background-image:url('${esc(pic(g.cover_path))}')"` : ''}></div>
    <div class="bar">${g.avatar_path ? `<img class="tile" src="${esc(pic(g.avatar_path))}" alt="">` : '<span class="tile"></span>'}
      <div class="tx"><h1>${esc(g.name)}</h1><p class="meta">A recovery group · ${esc(members)} · anybody can join</p></div>
      <a class="join" href="/account.html?next=feed">Join the group</a></div>
    ${g.about ? `<p class="mob-about">${esc(g.about)}</p>` : ''}
    <a class="join mob-join" href="/account.html?next=feed">Join the group</a>
  </div>
  <div class="two">
    <main class="main">
      <h2 class="lab">LATEST IN THE GROUP</h2>
      ${posts.length ? posts.map((p) => post(p, origin)).join('') : '<p class="foot">Nothing shared here yet. Be the first.</p>'}
      <div class="end"><b>Pull up a chair.</b><p>Good people between meetings. Join free and share in ${esc(g.name)}.</p><a href="/account.html?next=feed">I&rsquo;m in</a></div>
      <p class="foot">Recovery Misfits is a free recovery social network. Every path welcome.</p>
    </main>
    <aside class="side">
      <div class="box"><h2>ABOUT THIS GROUP</h2>${g.about ? `<p>${esc(g.about)}</p>` : ''}${g.who_for ? `<p class="dim"><b>For:</b> ${esc(g.who_for)}</p>` : ''}<p class="dim">Free. Use any name you want. If you'd rather not be seen here, your name shows as ${ANON}.</p></div>
      ${(tapes || []).length ? `<div class="box"><h2>SPEAKERS <a href="/tapes" style="color:#e0bd6a;text-decoration:none;letter-spacing:0;font:700 13px Arial,sans-serif">All tapes &rsaquo;</a></h2><div class="chips">${tapes.map((t) => `<a class="chip" href="/tapes/${esc(t.slug)}">#${esc(t.tag)}${t.shared >= 2 ? `<small>${esc(t.shared)}</small>` : ''}</a>`).join('')}</div></div>` : ''}
      ${keepers ? `<div class="box"><h2>KEPT BY</h2>${keepers}</div>` : ''}
      ${faces ? `<div class="box"><h2>${esc(members.toUpperCase())}</h2><div class="faces">${faces}</div></div>` : ''}
    </aside>
  </div>
</div>
</body></html>`;
}

function membersPage(g, slug, origin) {
  const title = g ? g.name + ' · a group on Recovery Misfits' : 'A group on Recovery Misfits';
  const desc = g ? (g.about || 'A group on the Recovery Misfits Porch.') : 'On the Recovery Misfits Porch. Members only.';
  const ok = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(slug);
  const inApp = '/feed/porch.html?' + (ok ? 'g=' + encodeURIComponent(slug) : 'groups=1');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#11110f">
<link rel="icon" href="/icon-192.png"><link rel="apple-touch-icon" href="/icon-192.png"><link rel="manifest" href="/manifest.json">
<meta property="og:site_name" content="Recovery Misfits">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(origin + '/groups/' + slug)}">
<meta property="og:image" content="${esc(origin + '/icon-512.png')}">
<meta name="twitter:card" content="summary">
<script>
try { var a = JSON.parse(localStorage.getItem('rm_account_v1') || 'null'); if (a && a.name) location.replace(${JSON.stringify(inApp)}); } catch (e) {}
</script>
<style>
@font-face{font-family:"RM Head";src:url("/assets/fonts/anton-400.woff2") format("woff2");font-display:swap}
@font-face{font-family:"RM Rail";src:url("/assets/fonts/oswald-500.woff2") format("woff2");font-weight:500;font-display:swap}
*{box-sizing:border-box}
html,body{margin:0;background:#11110f;color:#f1e7cf;font-family:Arial,sans-serif}
main{max-width:480px;min-height:100vh;margin:0 auto;padding:24px 16px calc(30px + env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.ic{width:76px;height:76px;border-radius:18px;margin-bottom:16px}
.k{margin:0 0 8px;font:500 13px "RM Rail",Oswald,sans-serif;letter-spacing:.16em;color:#e0bd6a}
h1{margin:0 0 10px;font:400 34px/1.05 "RM Head",Impact,sans-serif;letter-spacing:.02em;word-break:break-word}
p{margin:0 0 6px;max-width:340px;font:600 16px/1.45 Arial,sans-serif;color:#ddd2b8}
.fine{margin-top:10px;font-size:13.5px;color:#a89f8a}
.go{display:block;width:100%;max-width:340px;margin:22px 0 0;padding:16px;border-radius:16px;background:linear-gradient(135deg,#f6e3a8,#e0bd6a 55%,#c9922b);color:#11110f;text-align:center;text-decoration:none;font:400 21px/1 "RM Head",Impact,sans-serif;letter-spacing:.04em}
.alt{display:block;margin:14px 0 0;color:#ddd2b8;font:700 14px Arial,sans-serif}
</style></head><body>
<main>
  <img class="ic" src="/icon-192.png" alt="">
  ${g ? `<div class="k">A GROUP ON THE PORCH</div>
  <h1>${esc(g.name)}</h1>
  ${g.about ? `<p>${esc(g.about)}</p>` : ''}
  ${g.who_for ? `<p>For: ${esc(g.who_for)}</p>` : ''}
  <p class="fine">Only members see what's shared in this group.</p>` : `<h1>FOR MEMBERS</h1>
  <p>Groups are for people signed in to Recovery Misfits.</p>`}
  <a class="go" href="/account.html?next=feed">Join free</a>
  <p class="fine">Free. Anonymous. Every path welcome.</p>
  <a class="alt" href="/account.html?signin=1">I have an account</a>
</main>
</body></html>`;
}

export async function onRequestGet({ params, request }) {
  const slug = String(params.slug || '').toLowerCase();
  const origin = new URL(request.url).origin;
  /* THE SKIVVIES CREW (2 Nov 2026, Mike): the Skivvies group has its own front door, in Skivvies colors,
     that signs people up without the rest of the app (skivvies.html). */
  if (slug === 'skivvies') return Response.redirect(origin + '/skivvies', 302);
  const ok = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(slug);
  const pub = ok ? await rpc('porch_group_public', { p_slug: slug }) : null;
  if (pub && pub.name) {
    /* v3.41: Tape Traders gets its Speakers box (each chip opens /tapes/<speaker>) */
    const tapes = slug === 'tape-traders' ? await rpc('porch_tapes_list', {}) : null;
    return new Response(publicPage(pub, slug, origin, tapes), {
      status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
    });
  }
  const g = ok ? await rpc('porch_group_card', { p_slug: slug }) : null;
  return new Response(membersPage(g, slug, origin), {
    status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': g ? 'public, max-age=60' : 'no-store' },
  });
}
