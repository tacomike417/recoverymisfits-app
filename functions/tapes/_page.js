/* THE TAPE PAGES (v3.41, 15 Dec 2026, Mike: a hashtag section on Tape Traders, and "when you click like Sandy B
 * it takes you to /sandy-b/ tapes" — he loved the mockup). Shared by /tapes (every speaker) and /tapes/<speaker>.
 * Public and made for Google: a short true write-up, every talk of theirs traded in the group, how many times,
 * who traded it last and the best comment. All of it comes from porch_tapes_list() / porch_tapes_speaker()
 * (supabase/porch_111_tape_speakers.sql). Anybody whose profile isn't Public shows as (anonymous).
 * Phone first; on a computer the talks sit in the middle and More speakers / Join on the right.
 * Signed in: the gold button opens Tape Traders in the app instead of the sign-up.
 */
export const DB = 'https://rlytvfehbglsjfvprtbp.supabase.co';
const KEY = 'sb_publishable_5r-l8Bj8PjXhq5qpp1b26g_QQ7xPQ7P';   // the public key the app already ships
export const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const pic = (p) => (!p ? '' : String(p).charAt(0) === '/' || /^https:\/\//.test(p) ? p : `${DB}/storage/v1/object/public/porch/${p}`);

export async function rpc(name, body) {
  try {
    const r = await fetch(DB + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    });
    return r.ok ? await r.json() : null;
  } catch (_) { return null; }
}

const face = (w) => (w && !w.anon && w.avatar_path ? `<img class="fa" src="${esc(pic(w.avatar_path))}" alt="" width="26" height="26" loading="lazy">` : '<span class="fa anon"></span>');
const who = (w) => (w && !w.anon && w.handle ? `<a class="nm" href="/${esc(w.handle)}">${esc(w.handle)}</a>` : '<span class="nm anon">(anonymous)</span>');
export const chips = (list, here) => (list || []).map((s) =>
  `<a class="chip${s.slug === here ? ' on' : ''}" href="/tapes/${esc(s.slug)}">#${esc(s.tag)}${s.shared >= 2 ? `<small>${esc(s.shared)}</small>` : ''}</a>`).join('');

export function talkCard(t) {
  const times = t.shared >= 2 ? `Traded ${t.shared} times` : 'Traded once';
  return `<article class="talk">
  <a class="tt" href="https://www.youtube.com/watch?v=${esc(t.id)}" target="_blank" rel="noopener nofollow" style="background-image:url('https://i.ytimg.com/vi/${esc(t.id)}/hqdefault.jpg')" aria-label="Play ${esc(t.title)} on YouTube"><i></i></a>
  <div class="tx"><h2><a href="https://www.youtube.com/watch?v=${esc(t.id)}" target="_blank" rel="noopener nofollow">${esc(t.title)}</a></h2>
  <p class="m">${times}${t.last_by ? ` · last by ${t.last_by.anon ? '(anonymous)' : esc(t.last_by.handle)}` : ''}</p>
  ${t.best && t.best.body ? `<p class="q">${face(t.best.who)}<span>${who(t.best.who)} ${esc(t.best.body)}</span></p>` : ''}</div>
</article>`;
}

export function page({ origin, path, title, desc, img, hero, main, side, ld }) {
  const url = origin + path;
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
<meta property="og:image" content="${esc(img || origin + '/icon-512.png')}">
<meta name="twitter:card" content="summary_large_image">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
<style>
@font-face{font-family:"RM Head";src:url("/assets/fonts/anton-400.woff2") format("woff2");font-display:swap}
@font-face{font-family:"RM Rail";src:url("/assets/fonts/oswald-500.woff2") format("woff2");font-weight:500;font-display:swap}
*{box-sizing:border-box}
html,body{margin:0;background:#11110f;color:#f1e7cf;font-family:Arial,sans-serif}
a{color:inherit}
.top{display:flex;align-items:center;justify-content:space-between;height:54px;padding:0 16px;border-bottom:1px solid #2c281f}
.wm{color:#e0bd6a;text-decoration:none;font:400 20px/1 "RM Head",Impact,sans-serif;letter-spacing:.04em}
.si{color:#f1e7cf;font:700 14px Arial,sans-serif;text-decoration:none}
.wrap{max-width:560px;margin:0 auto;padding:14px 12px calc(40px + env(safe-area-inset-bottom))}
.hero{background:#1b1913;border:1px solid #3a352b;border-radius:16px;padding:18px;margin-bottom:14px}
.k{margin:0;font:500 12px "RM Rail",Oswald,sans-serif;letter-spacing:.18em;color:#e0bd6a}
.k a{text-decoration:none}
h1{margin:6px 0 0;font:400 40px/1 "RM Head",Impact,sans-serif;letter-spacing:.02em;text-transform:uppercase}
.blurb{margin:10px 0 0;font:600 15.5px/1.5 Arial,sans-serif;color:#ddd2b8;max-width:640px}
.stats{display:flex;gap:22px;margin-top:14px}
.stats b{display:block;font:400 32px/1 "RM Head",Impact,sans-serif;color:#e0bd6a}
.stats span{font:600 13px Arial,sans-serif;color:#b9ae96}
.talk{display:flex;flex-direction:column;gap:12px;background:#1b1913;border:1px solid #3a352b;border-radius:16px;padding:12px;margin-bottom:12px}
.tt{display:flex;align-items:center;justify-content:center;flex:none;width:100%;aspect-ratio:16/9;border-radius:10px;background:#000 center/cover}
.tt i{width:60px;height:42px;border-radius:12px;background:rgba(0,0,0,.72) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M9 7l9 5-9 5z'/%3E%3C/svg%3E") center/24px no-repeat}
.talk h2{margin:0;font:700 17px/1.3 Arial,sans-serif}.talk h2 a{text-decoration:none}
.m{margin:5px 0 0;color:#8e8573;font:600 13px Arial,sans-serif}
.q{display:flex;align-items:center;gap:8px;margin:10px 0 0;padding:7px 10px;border-radius:10px;background:#efe6d2;color:#1b1a17;font:500 14px/1.35 Arial,sans-serif}
.q .nm{font-weight:800;text-decoration:none;color:#1b1a17}.q .nm.anon{color:#6e675b;font-style:italic}
.fa{flex:none;width:26px;height:26px;border-radius:50%;object-fit:cover;background:#2a261d}
.box{background:#1b1913;border:1px solid #3a352b;border-radius:16px;padding:14px 16px;margin-bottom:12px}
.box h3{margin:0 0 10px;font:500 13px "RM Rail",Oswald,sans-serif;letter-spacing:.16em;color:#e0bd6a}
.box p{margin:0 0 12px;font:600 14px/1.4 Arial,sans-serif;color:#b9ae96}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border-radius:20px;border:1px solid #6b5a2a;color:#e0bd6a;text-decoration:none;font:700 14px Arial,sans-serif}
.chip small{color:#9a9080;font:600 12px Arial,sans-serif}
.chip.on{background:#e0bd6a;color:#12100b}.chip.on small{color:#3b3220}
.join{display:flex;align-items:center;justify-content:center;height:50px;border-radius:25px;background:linear-gradient(135deg,#f6e3a8,#e0bd6a 55%,#c9922b);color:#11110f;text-decoration:none;font:400 19px/1 "RM Head",Impact,sans-serif;letter-spacing:.04em}
.spk{display:block;text-decoration:none}
.spk h2{margin:0;font:400 26px/1 "RM Head",Impact,sans-serif;text-transform:uppercase}
.foot{margin:16px;text-align:center;color:#8e8573;font:600 12.5px/1.4 Arial,sans-serif}
@media (min-width:1024px){
  .top{padding:0 max(24px,calc(50% - 600px))}
  .wrap{max-width:1200px;padding:20px 24px 60px}
  .hero{display:flex;align-items:center;gap:30px;padding:26px 28px}
  .hero .tx{flex:1}
  h1{font-size:56px}
  .stats{flex-direction:column;gap:12px;text-align:right;margin:0}
  .stats b{font-size:38px}
  .two{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:24px;align-items:start}
  .side{position:sticky;top:20px}
  .talk{flex-direction:row;gap:16px}
  .tt{width:240px}
}
</style></head><body>
<div class="top"><a class="wm" href="/">RECOVERY MISFITS</a><a class="si" href="/account.html?signin=1" id="si">Sign in</a></div>
<div class="wrap">
  ${hero}
  <div class="two"><main class="main">${main}</main><aside class="side">${side}</aside></div>
  <p class="foot">Recovery Misfits is a free recovery social network. Every path welcome.</p>
</div>
<script>
/* signed in: the gold button opens Tape Traders in the app */
try { var a = JSON.parse(localStorage.getItem('rm_account_v1') || 'null');
  if (a && a.name) { document.querySelectorAll('[data-join]').forEach(function (j) { j.href = '/feed/porch.html?g=tape-traders'; j.textContent = 'Open Tape Traders'; });
    var s = document.getElementById('si'); if (s) s.hidden = true; } } catch (e) {}
</script>
</body></html>`;
}

export const joinBox = `<div class="box"><h3>TRADE TAPES WITH US</h3><p>Post a talk that helped you, hear what helped somebody else. Free. Use any name you want.</p><a class="join" data-join href="/account.html?next=feed">Join Tape Traders</a></div>`;
