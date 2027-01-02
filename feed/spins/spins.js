/* SOBER SPINS (30 Sep 2026, Mike). Short videos, 15 seconds max, built
 * exactly like Jeff's Infinite Loops, in black and gold, plus:
 *   RESPIN  put somebody's Spin on your own profile (they get told)
 *   MUSIC   free Freesound tracks nobody owns, picked in the maker
 *
 *   * A SOBER SPINS row at the top of the Porch, newest first.
 *   * Tap one: full screen, swipe up for the next. Plays muted; the sound pill
 *     turns it on (and it stays on). Tap pauses, double-tap is Proud of you.
 *     Proud of you, comments, Respin, Share and ⋯ down the side.
 *   * Make one from SPINS on the rail, the + tile, or the + in the player.
 *     The maker makes the video right on the phone; it uploads straight to
 *     Bunny; a pill says how it's going and when it's live.
 *   * A Spin stays until its maker deletes it (v3.18, 14 Dec 2026: no more 30 days, no more pins).
 *
 * Every Spin has a Porch share behind it (post_id), so comments, Proud of you,
 * reports and alerts are the Porch's own. Talks to porch.html through
 * window.Porch; every screen goes on the phone's back button (window.PorchBack).
 */
(function () {
  'use strict';
  if (window.PorchSpins) return;

  const CDN = 'https://vz-e533a6c3-9fe.b-cdn.net';
  const TUS = 'https://video.bunnycdn.com/tusupload';
  const TUS_LIB = 'https://cdn.jsdelivr.net/npm/tus-js-client@4.3.1/dist/tus.min.js';
  const MB_LIB = 'https://cdn.jsdelivr.net/npm/mediabunny@1.60.0/dist/bundles/mediabunny.min.mjs';
  const MAKER = '/feed/spins/spin-maker.js?v=36';
  /* HOW LONG MY SPINS CAN BE (2 Oct 2026). 15 seconds for everybody; 60 once a
     moderator upgrades the account. Asked from the Porch each time the maker opens,
     so an upgrade shows up without a refresh. */
  let MAX_S = 15.5, longInfo = { long: false, max: 15, ask: null };
  async function loadLong() {
    try {
      const r = await P().rpc('porch_long_spin_me', {});
      if (r && typeof r === 'object') { longInfo = r; MAX_S = (Number(r.max) || 15) + 0.5; }
      /* the yes, said once: this is how somebody who applied finds out */
      if (longInfo.long && longInfo.ask === 'yes') { try { if (!localStorage.getItem('rm_long_spins_told')) { localStorage.setItem('rm_long_spins_told', '1'); say("You've got 60-second Spins now."); } } catch (_) {} }
    } catch (_) { /* porch_27 not run yet: stays 15 */ }
    return longInfo;
  }
  const RAIL_N = 14;
  const COLS = 'id,user_id,post_id,video_guid,caption,muted,status,pinned,length_s,width,height,resolutions,music,created_at,expires_at,tag_group_id,views,fb_id,thumb_url,passable,rail_pos';

  const P = () => window.Porch;
  const back = () => window.PorchBack;
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const meId = () => (P() && P().me.uid) || '';
  const at = (uid) => '@' + (P() ? P().name(uid) : 'misfit');

  function srcFor(l) {
    const have = String(l.resolutions || '').match(/\d+/g);
    let r = 480;
    if (have && have.length) { const ok = have.map(Number).filter((n) => n <= 720).sort((a, b) => b - a); if (ok.length) r = ok[0]; }
    return `${CDN}/${l.video_guid}/play_${r}p.mp4`;
  }
  /* A FACEBOOK REEL AS A SPIN (v3.06, 13 Dec 2026, Mike: share a Facebook reel straight into Sober Spins).
     These Spins have fb_id (the reel's number) and no video of ours: Facebook's own player plays them, after a
     tap. Their picture is a copy kept in our storage (thumb_url), or a plain dark tile if Facebook gave none. */
  const FB_BLANK = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 160"><rect width="90" height="160" fill="#23211c"/></svg>');
  const thumbFor = (l) => (l.fb_id ? (l.thumb_url || FB_BLANK) : `${CDN}/${l.video_guid}/thumbnail.jpg`);
  const fbLink = (l) => 'https://www.facebook.com/reel/' + encodeURIComponent(l.fb_id);
  const daysLeft = (l) => Math.ceil((new Date(l.expires_at).getTime() - Date.now()) / 86400000);
  function captionHTML(t) {
    return esc(t || '').replace(/(^|[^A-Za-z0-9_])@([A-Za-z0-9._-]{3,32})/g, (m, pre, h) =>
      `${pre}<b class="sp-at" data-sp-name="${esc(h.replace(/[._-]+$/, ''))}">@${h}</b>`)
      /* HASHTAGS (4 Oct 2026): the same rule as shares and comments */
      .replace(/(^|[\s(])#([A-Za-z][A-Za-z0-9_]{1,39})/g, (m, pre, h) => `${pre}<b class="sp-at" data-sp-hash="${h.toLowerCase()}">#${h}</b>`);
  }
  const say = (t) => P() && P().toast(t);

  /* ---------------- its own look (black and gold) ---------------- */
  const CSS = `
.sp-rail{margin:12px 0 4px}
.sp-stories{gap:12px!important;padding:2px 12px 8px!important}
.sp-story{flex:none;width:76px;padding:0;border:0;background:none;color:var(--soft);cursor:pointer;text-align:center;scroll-snap-align:start}
.sp-ring{display:block;width:72px;height:72px;margin:0 auto;border-radius:50%;padding:3px;background:conic-gradient(#f6e3a8,#e0bd6a,#c9922b,#f6e3a8);box-sizing:border-box}
.sp-ring img{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;border:3px solid var(--bg,#11110f);box-sizing:border-box;background:#15130e}
.sp-nm{display:block;margin-top:6px;font:600 11.5px/1.2 Arial,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sp-mk .sp-ring{position:relative;background:conic-gradient(#f6e3a8,#e0bd6a,#c9922b,#f6e3a8);padding:3px}
.sp-cambtn .sp-cam,.sp-mk .sp-cam{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;border:3px solid var(--bg,#11110f);box-sizing:border-box;background:radial-gradient(circle at 50% 40%,#f6e3a8,#e0bd6a 60%,#c9922b);color:#17130b}
.sp-cambtn .sp-cam svg,.sp-mk .sp-cam svg{width:36px;height:36px;margin-left:2px}
.sp-badge-plus{position:absolute;right:-2px;bottom:-2px;width:24px;height:24px;border-radius:50%;background:#f1e7cf;color:#17130b;border:3px solid var(--bg,#11110f);display:grid;place-items:center;font:900 18px/1 Arial;font-style:normal}
@keyframes sp-call{0%,70%{transform:scale(1);opacity:0}80%{transform:scale(1.12);opacity:.6}100%{transform:scale(1.22);opacity:0}}
.sp-mk .sp-ring::after,.sp-cambtn .sp-ring::after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 4px rgba(224,189,106,.55);animation:sp-call 3.2s ease-out infinite;pointer-events:none;will-change:transform,opacity}
@media (prefers-reduced-motion:reduce){.sp-mk .sp-ring{animation:none}}
.sp-mk .sp-nm{color:var(--gold2);font-weight:800;overflow:visible}
/* WHAT "GIVE IT A SPIN" MEANS, WITHOUT A WORD (3 Oct 2026, Mike: "have it slide in someone holding
   a phone recording a selfie, or something cute like that ... the least intrusive thing"). Every
   seven seconds a little misfit taking a selfie slides up into the gold button, holds, and slides
   back down to the camera. A drawing of somebody else, on purpose: no red dot, no REC, nothing
   that looks like the person's own camera is on. Everybody sees it, every time. */
.sp-mk .sp-cam{position:relative;z-index:1;overflow:hidden}
.sp-mk .sp-badge-plus{z-index:2}
.sp-selfie{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:contain;background:#14110b;border-radius:50%;transform:translateY(106%);animation:sp-selfie 8s ease-in-out infinite;pointer-events:none}
.sp-mk .sp-cam svg{animation:sp-camfade 8s ease-in-out infinite}
/* HE SLIDES UP, AND THE RING GOES RED WHILE HE IS FILMING (3 Oct 2026, Mike: "it's supposed to slide
   up in there, and once he slides up you should turn the ring around red and a red glow for
   recording. You can slow this down a half a second too"). The slide takes a little over a second
   now. It always slides, even on a phone set to reduce motion: that setting was turning it into a
   fade, which is what Mike saw. The red is on the ring around the drawing of the misfit, so it reads
   as HIM recording. */
.sp-mk .sp-ring::before{content:"";position:absolute;inset:0;border-radius:50%;z-index:0;opacity:0;pointer-events:none;
  background:conic-gradient(#ff6a5c,#e5261f,#b3120e,#ff6a5c);box-shadow:0 0 14px 4px rgba(229,38,31,.75);animation:sp-rec 8s ease-in-out infinite}
@keyframes sp-selfie{0%,50%{transform:translateY(106%)}64%,86%{transform:translateY(2%)}98%,100%{transform:translateY(106%)}}
@keyframes sp-camfade{0%,50%{opacity:1}60%,90%{opacity:0}98%,100%{opacity:1}}
@keyframes sp-rec{0%,62%{opacity:0}66%{opacity:1}72%{opacity:.72}78%{opacity:1}84%{opacity:.8}87%{opacity:1}92%,100%{opacity:0}}
.sp-story:active .sp-ring{transform:scale(.95)}
.sp-story .sp-ring{position:relative}
.sp-rebadge{position:absolute;right:-2px;bottom:-2px;width:24px;height:24px;border-radius:50%;background:#e0bd6a;border:2px solid var(--bg,#11110f);display:grid;place-items:center;box-sizing:border-box}
.sp-rebadge svg{width:14px;height:14px;fill:none;stroke:#11110f;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.sp-rail h2{margin:0 12px 8px;font:500 13px "RM Rail",Oswald,sans-serif;letter-spacing:.14em;color:var(--gold);display:flex;align-items:center;gap:7px}
.sp-rail h2 svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
.sp-row{display:flex;gap:8px;overflow-x:auto;padding:0 12px 4px;scroll-snap-type:x proximity;scrollbar-width:none}
.sp-row::-webkit-scrollbar{display:none}
/* THE FILM STRIP (1 Oct 2026) */
.sp-filmrail{margin:4px 0 6px}
.sp-filmhead{display:flex;align-items:baseline;justify-content:space-between;padding:10px 14px 8px}
.sp-filmhead span{font:500 13px "RM Rail",Oswald,sans-serif;letter-spacing:.18em;color:var(--gold2,#e0bd6a)}
.sp-filmhead button{border:0;background:none;padding:4px 0;color:var(--gold2,#e0bd6a);font:700 13px Arial,sans-serif;cursor:pointer}
.sp-filmrail{margin:8px 0 4px!important}
.sp-film{position:relative;padding:15px 0;background:#050504}
.sp-holes{position:absolute;left:0;right:0;height:7px;border-radius:2px;background-image:repeating-linear-gradient(90deg,transparent 0 5px,#2a271f 5px 13px,transparent 13px 18px)}
.sp-holes.t{top:4px}.sp-holes.b{bottom:4px}
.sp-frames{gap:6px!important;padding:0 10px 0 6px!important;align-items:center}
.sp-frame{flex:none;position:relative;width:88px;height:156px;padding:0;border:0;border-radius:12px;overflow:hidden;background:#000;color:#fff;cursor:pointer;scroll-snap-align:start}
.sp-frame img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.sp-meme img{transform:scale(1.32);transform-origin:50% 40%}
.sp-fplay{position:absolute;z-index:1;left:50%;top:46%;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:rgba(0,0,0,.5);border:1.5px solid rgba(255,255,255,.85);display:grid;place-items:center;box-sizing:border-box}
.sp-fplay svg{width:14px;height:14px;margin-left:2px;fill:#fff}
.sp-film .sp-mk{width:80px;margin-right:4px}
.sp-film .sp-mk .sp-ring{width:64px;height:64px}
.sp-film .sp-mk .sp-cam svg{width:30px;height:30px}
.sp-film .sp-mk .sp-nm{font-size:11px;color:#e0bd6a}
.sp-flen{position:absolute;z-index:1;left:6px;top:6px;display:flex;align-items:center;gap:3px;padding:2px 6px;border-radius:999px;background:rgba(0,0,0,.6);font:800 10.5px Arial,sans-serif}
.sp-flen svg{width:9px;height:9px;fill:#fff}
.sp-fre{position:absolute;z-index:1;right:5px;top:5px;width:20px;height:20px;border-radius:50%;background:#e0bd6a;display:grid;place-items:center}
.sp-fre svg{width:12px;height:12px;fill:none;stroke:#11110f;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.sp-fnm{position:absolute;z-index:1;left:4px;bottom:5px;max-width:calc(100% - 8px);box-sizing:border-box;padding:2px 6px;border-radius:999px;background:rgba(0,0,0,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.55);font:800 9.5px/1.3 Arial,sans-serif;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sp-fmake{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border:2px dashed #e0bd6a;box-sizing:border-box;background:rgba(224,189,106,.07);color:#e0bd6a}
.sp-fmake::after{display:none}
.sp-fmake .sp-cam svg{width:30px;height:30px}
.sp-fmake b{font:400 17px/1.05 "RM Head",Anton,Impact,sans-serif;text-align:center}
.sp-frame:active{transform:scale(.97)}
.sp-tile{flex:0 0 108px;height:176px;border-radius:12px;position:relative;overflow:hidden;background:#15130e;border:0;padding:0;cursor:pointer;scroll-snap-align:start;color:#fff}
.sp-tile>img.sp-th{width:100%;height:100%;object-fit:cover;display:block}
.sp-tile::after{content:"";position:absolute;inset:auto 0 0 0;height:50%;background:linear-gradient(transparent,rgba(0,0,0,.75));pointer-events:none}
.sp-tile .sp-who{position:absolute;z-index:1;left:6px;right:6px;bottom:6px;display:flex;align-items:center;gap:5px;font:800 11px/1.1 Arial,sans-serif;text-shadow:0 1px 3px #000;text-align:left}
.sp-tile .sp-who span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-tile .sp-who .av{width:22px;height:22px;font-size:9px;box-shadow:0 0 0 2px var(--gold2)}
.sp-badge{position:absolute;z-index:1;top:6px;left:6px;padding:3px 7px;border-radius:999px;background:rgba(0,0,0,.65);font:800 10px/1 Arial,sans-serif;color:#fff}
.sp-tile.sp-dim>img.sp-th,.sp-gt.sp-dim img{opacity:.45}
.sp-make{background:linear-gradient(160deg,#2a2316,#100f0c)!important;display:grid;place-items:center;border:2px dashed rgba(224,189,106,.6)!important}
.sp-make b{display:block;font:900 13px/1.2 Arial,sans-serif;color:var(--gold2);text-align:center}
.sp-plus{display:block;margin:0 auto 6px;width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#f6e3a8,#e0bd6a 55%,#c9922b);color:#17130b;font:900 28px/40px Arial;text-align:center}
.sp-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2px}
.sp-gt{position:relative;aspect-ratio:9/16;border:0;padding:0;background:#15130e;overflow:hidden;cursor:pointer;color:#fff}
.sp-gt img{width:100%;height:100%;object-fit:cover;display:block}
.sp-gt .sp-len{position:absolute;left:6px;bottom:6px;font:800 11px/1 Arial,sans-serif;text-shadow:0 1px 3px #000}
.sp-gt .sp-re{position:absolute;right:6px;bottom:6px;padding:2px 6px;border-radius:999px;background:rgba(0,0,0,.65);font:800 10px/1.3 Arial,sans-serif}
.sp-note{margin:10px 16px;color:var(--faint);font-size:12.5px}

.sp{position:fixed;inset:0;background:#000;color:#fff}
.sp-plab{position:absolute;z-index:2;top:calc(62px + env(safe-area-inset-top,0px));left:14px;right:14px;font:800 13px/1.3 Arial,sans-serif;text-shadow:0 1px 4px #000;pointer-events:none}
.sp-plab span{color:#3fe0c5}
.sp-endc{display:flex;align-items:center;justify-content:center;text-align:center;background:#0d0f0f}
.sp-endc b{display:block;font:900 24px/1.25 Arial,sans-serif;color:#eaf4f1;padding:0 24px}.sp-endc small{display:block;margin-top:10px;font:700 14px Arial,sans-serif;color:#86a09a}
.sp-list{position:absolute;inset:0;overflow-y:auto;scroll-snap-type:y mandatory;overscroll-behavior:contain;scrollbar-width:none}
.sp-list::-webkit-scrollbar{display:none}
/* ON A COMPUTER (v3.32, 14 Dec 2026, Mike: "aspect ratio gets weird"): the player is one phone-shaped column in the
   middle of the screen, so the name, the caption and the Love / Talk / Share buttons sit ON the video instead of
   out at the far corners of a big monitor. Phones are unchanged. */
@media (min-width:1024px){.sp-list{left:calc(50% - min(100vw,100vh * 9 / 16) / 2);right:auto;width:min(100vw,calc(100vh * 9 / 16))}}
.sp-item{position:relative;height:100vh;height:100dvh;scroll-snap-align:start;scroll-snap-stop:always;overflow:hidden;background:#000}
/* THE VIDEO KEEPS ITS OWN SHAPE (1 Oct 2026, Mike: "does it look stretched"): some
   phones ignore object-fit on video and stretch it to fill the screen, so the box
   itself gets the video's shape (aspect-ratio) and is centered. object-fit stays as a backup. */
.sp-item video{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:100%;height:auto;max-height:100%;object-fit:contain;background:transparent}
.sp-item video:not([style*="aspect-ratio"]){width:100%;height:100%}
.sp-bg{position:absolute;inset:-40px;background:#000 center/cover no-repeat;filter:blur(28px) brightness(.45);pointer-events:none}
.sp-item.tall .sp-bg{display:none}
.sp-item.tall video{object-fit:cover;max-height:none}
.sp-item.tall.byh video{width:auto;height:100%}
.sp-item.fith video{width:auto;height:100%;max-width:100%}
.sp-fbx{position:absolute;inset:0;display:grid;place-items:center}
.sp-fbx>img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.sp-fbplay{position:relative;display:grid;justify-items:center;gap:10px;padding:10px;border:0;background:none;color:#fff;font:700 15px -apple-system,Segoe UI,Roboto,Arial,sans-serif;text-shadow:0 1px 4px rgba(0,0,0,.8);cursor:pointer}
.sp-fbplay i{width:88px;height:88px;border-radius:50%;background:rgba(0,0,0,.55);border:2px solid #fff;display:grid;place-items:center}
.sp-fbplay svg{width:42px;height:42px;fill:#fff;margin-left:6px}
.sp-fbv{position:absolute;left:50%;top:calc(60px + env(safe-area-inset-top,0px));transform:translateX(-50%);background:#000;line-height:0}
.sp-item.fbfull .sp-fbv{top:50%;transform:translate(-50%,-50%)}
.sp-fbcover{position:absolute;inset:0}
.sp-item.fbon.fbfull .sp-shade{display:block}
.sp-fbx>iframe{position:absolute;left:0;top:calc(60px + env(safe-area-inset-top,0px));width:100%;height:calc(100% - 240px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));border:0;background:#000}
.sp-item.fbon .sp-fbplay,.sp-item.fbon .sp-fbx>img,.sp-item.fbon .sp-shade{display:none}
.sp-fbfrom{display:inline-block;margin:2px 0 4px;padding:4px 10px;border-radius:999px;background:#1877f2;color:#fff;font:700 12px -apple-system,Segoe UI,Roboto,Arial,sans-serif;text-decoration:none;text-shadow:none}
.sp-shade{position:absolute;inset:auto 0 0 0;height:48%;background:linear-gradient(transparent,rgba(0,0,0,.78));pointer-events:none}
.sp-foot{position:absolute;left:14px;right:86px;bottom:calc(22px + env(safe-area-inset-bottom,0px));font:600 14px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.8)}
.sp-by{display:flex;align-items:center;gap:8px;margin-bottom:6px;padding:0;border:0;background:none;color:#fff;font:900 15px/1.2 Arial,sans-serif;cursor:pointer}
.sp-by .av{width:34px;height:34px;font-size:13px;box-shadow:0 0 0 2px var(--gold2)}
.sp-respun{display:inline-flex;align-items:center;gap:6px;margin:0 0 6px;padding:4px 10px;border-radius:999px;background:rgba(0,0,0,.5);font:800 12px/1.2 Arial,sans-serif;color:#f6e3a8}
.sp-cap{margin:0;white-space:pre-wrap;word-break:break-word;max-height:30vh;overflow:auto}
.sp-at{color:#f6e3a8;cursor:pointer;font-weight:800}
.sp-foot .gtag{margin:8px 0 0;max-width:100%;border-color:#f6e3a8;color:#fff;background:rgba(0,0,0,.35)}
.sp-foot .gtag svg{stroke:#f6e3a8}.sp-foot .gtag small,.sp-foot .gtag i{color:#f6e3a8}
.spn-form .atbar button{background:#15130e;border-color:#2e2a21;color:#f6e3a8}
.spn-grp{margin:12px 0 0}
.spn-grp p{margin:0 0 6px;font:800 13px/1.2 Arial,sans-serif;color:#c9bfa8}
.spn-grp div{display:flex;flex-wrap:wrap;gap:8px}
.spn-grp button{padding:10px 14px;border-radius:999px;border:2px solid #2e2a21;background:#15130e;color:#c9bfa8;font:800 14px/1 Arial,sans-serif;cursor:pointer}
.spn-grp button.on{background:#f6e3a8;border-color:#f6e3a8;color:#1a1300}
.spn-ok{display:flex;gap:10px;align-items:flex-start;margin:12px 0 4px;font:700 14px/1.35 Arial,sans-serif;color:#ddd2b8;text-align:left;cursor:pointer}
.spn-ok input{flex:none;width:22px;height:22px;margin:0;accent-color:#e0bd6a}
.sp-music{display:flex;align-items:center;gap:7px;max-width:100%;margin-top:8px;padding:5px 5px 5px 10px;border:0;border-radius:999px;background:rgba(0,0,0,.42);color:#fff;font:700 12.5px/1.2 Arial,sans-serif;cursor:pointer}
.sp-music span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sp-music b{flex:none;padding:5px 10px;border-radius:999px;background:#e0bd6a;color:#11110f;font:800 12px/1 Arial,sans-serif}
.sp-music i{font-style:normal;animation:spinme 4s linear infinite;display:inline-block}
@keyframes spinme{to{transform:rotate(360deg)}}
.sp-meta{margin-top:6px;font-size:12px;opacity:.8}
.sp-views{display:flex;align-items:center;gap:5px;margin-top:6px;font:800 13px/1 Arial,sans-serif;text-shadow:0 1px 3px #000}.sp-views:empty{display:none}
.eye{flex:none;width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;vertical-align:-3px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}
.sp-gt .sp-len{display:flex;align-items:center;gap:4px}.sp-gt .sp-len .eye{width:13px;height:13px}
.sp-side{position:absolute;right:8px;bottom:calc(28px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:14px;align-items:center}
.sp-side button{width:64px;border:0;background:none;color:#fff;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;font:800 11.5px/1.1 Arial,sans-serif;text-shadow:0 1px 3px #000;padding:0}
.sp-side svg{width:34px;height:34px;filter:drop-shadow(0 1px 3px rgba(0,0,0,.7));fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.sp-side .on svg{fill:#ff5fa2;stroke:#ff8fb5}
.sp-side .on.re svg{fill:none;stroke:#e0bd6a}
.sp-side .on{color:#f6e3a8}
.sp-side button:active{transform:scale(.9)}
/* PASS IT ON (v4.08, 20 Dec 2026, Mike): our own reels only. Glowing teal button. */
.sp-side .pass i{display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:#3fe0c5;box-shadow:0 0 0 4px rgba(63,224,197,.25),0 0 22px rgba(63,224,197,.55);animation:spPassGlow 1.8s ease-in-out infinite}
.sp-side .pass svg{width:26px;height:26px;stroke:#04201b;filter:none}
.sp-side .pass span{color:#3fe0c5}
@keyframes spPassGlow{50%{box-shadow:0 0 0 7px rgba(63,224,197,.12),0 0 30px rgba(63,224,197,.75)}}
.sp-snd{position:absolute;z-index:3;top:calc(8px + env(safe-area-inset-top,0px));right:10px;height:44px;padding:0 14px 0 10px;border:2px solid rgba(255,255,255,.9);border-radius:999px;background:#dc2626;color:#fff;display:flex;align-items:center;gap:6px;cursor:pointer;font:900 14px/1 Arial,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.4)}
.sp-snd svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.sp-snd .on{display:none}
.sp.sound .sp-snd{background:#16a34a}
.sp.sound .sp-snd .on{display:inline}
.sp.sound .sp-snd .off{display:none}
.sp-cambtn{padding:0;border:0;background:none;cursor:pointer;color:var(--gold2)}
.sp-cambtn .sp-ring{position:relative;display:block;border-radius:50%;padding:3px;box-sizing:border-box;background:conic-gradient(#f6e3a8,#e0bd6a,#c9922b,#f6e3a8)}
/* Give it a spin sits at the top of the side buttons (1 Oct 2026, Mike: "crammed up top, easy to miss") */
.sp-side .sp-sidecam{display:flex;flex-direction:column;align-items:center;gap:5px;margin-bottom:4px}
.sp-sidecam .sp-ring{width:58px;height:58px}
.sp-sidecam .sp-cam svg{width:28px!important;height:28px!important;fill:currentColor;stroke:none;filter:none}
.sp-sidecam .sp-badge-plus{width:20px!important;height:20px!important;font-size:15px!important;border-width:2px!important}
.sp-recount{pointer-events:none}
.sp-sidecam .sp-nm{font:800 11.5px/1.15 Arial,sans-serif;color:#f6e3a8;text-align:center;text-shadow:0 1px 3px #000}
.sp-new .sp-ring{width:52px;height:52px}
.sp-new .sp-cam svg{width:26px!important;height:26px!important}
.sp-new .sp-badge-plus{width:19px!important;height:19px!important;font-size:14px!important;border-width:2px!important}
.sp-gtmake{display:grid;place-items:center;background:#15130e}
.sp-gtmake .sp-cambtn{display:flex;flex-direction:column;align-items:center}
.sp-gtmake .sp-ring{width:72px;height:72px}
.sp-gtmake .sp-nm{margin-top:8px;font:800 12.5px Arial,sans-serif;color:var(--gold2)}
.sp-x{position:absolute;z-index:4;top:calc(10px + env(safe-area-inset-top,0px));left:10px;display:grid;place-items:center;width:42px;height:42px;border-radius:50%;border:0;background:rgba(0,0,0,.5);color:#fff;cursor:pointer}
.sp-x svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round}
.sp-top svg{width:20px;height:20px;margin:-3px 7px 0 0;vertical-align:middle;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.sp-top{position:absolute;top:calc(22px + env(safe-area-inset-top,0px));left:62px;font:500 15px "RM Rail",Oswald,sans-serif;letter-spacing:.12em;color:#f6e3a8;text-shadow:0 1px 3px #000;pointer-events:none}
.sp-paused{position:absolute;left:50%;top:50%;width:92px;height:92px;margin:-46px 0 0 -46px;border-radius:50%;background:rgba(0,0,0,.45);display:none;place-items:center;pointer-events:none}
.sp-paused svg{width:44px;height:44px;fill:#fff;margin-left:6px}
.sp-item.paused .sp-paused{display:grid}
.sp-muted{position:absolute;top:calc(66px + env(safe-area-inset-top,0px));right:10px;padding:6px 10px;border-radius:999px;background:rgba(0,0,0,.55);font:800 12px/1 Arial,sans-serif}
.sp-flash{position:absolute;left:50%;top:50%;width:110px;height:110px;margin:-55px 0 0 -55px;display:grid;place-items:center;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;transform:scale(.6)}
.sp-flash svg{width:100%;height:100%;fill:#fff;filter:drop-shadow(0 4px 14px rgba(0,0,0,.5))}
.sp-flash.on{opacity:1;transform:scale(1)}
.sp-empty{height:100dvh;display:grid;place-items:center;text-align:center;padding:24px;font:700 16px/1.5 Arial,sans-serif}

.spn{position:fixed;inset:0;background:#0c0b09;color:#fff;overflow:auto;font:500 15px/1.4 -apple-system,Segoe UI,Roboto,Arial,sans-serif}
.spn-in{max-width:520px;margin:0 auto;padding:calc(16px + env(safe-area-inset-top,0px)) 16px calc(24px + env(safe-area-inset-bottom,0px))}
.spn h2{margin:0 0 12px;font:400 26px "RM Head",Impact,sans-serif;letter-spacing:.02em;color:#fff}
.spn-prev{display:block;width:100%;max-height:52vh;border-radius:14px;background:#000;object-fit:contain}
.spn textarea{display:block;box-sizing:border-box;width:100%;margin:12px 0 0;min-height:84px;border-radius:12px;border:1px solid #2e2a21;background:#15130e;color:#fff;padding:12px;font:500 16px/1.4 Arial,sans-serif;resize:vertical}
.spn-snd{margin:12px 0 0}
.spn-snd p{margin:0 0 6px;font:800 13px/1.2 Arial,sans-serif;color:#c9bfa8}
.spn-snd div{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.spn-snd button{padding:13px 8px;border-radius:12px;border:2px solid #2e2a21;background:#15130e;color:#958c78;font:900 15px/1 Arial,sans-serif;cursor:pointer}
.spn-snd button.on[data-snd="on"]{background:#16a34a;border-color:#16a34a;color:#fff}
.spn-snd button.on[data-snd="off"]{background:#dc2626;border-color:#dc2626;color:#fff}
.spn-mus{margin:12px 0 0;padding:10px 12px;border-radius:12px;background:#2a2316;color:#f6e3a8;font:800 13.5px/1.3 Arial,sans-serif}
.spn-go{display:block;width:100%;margin:16px 0 0;padding:15px;border:0;border-radius:14px;background:linear-gradient(135deg,#f6e3a8,#e0bd6a 55%,#c9922b);color:#17130b;font:900 17px/1 Arial,sans-serif;cursor:pointer}
.spn-go[disabled]{opacity:.5}
.spn-alt{display:block;width:100%;margin:10px 0 0;padding:13px;border:1px solid #2e2a21;border-radius:14px;background:none;color:#fff;font:800 15px/1 Arial,sans-serif;cursor:pointer}
.spn-err{margin:12px 0 0;padding:12px;border-radius:12px;background:#3b0d12;color:#ffd7d9;font-weight:700}
.spn-fine{margin:10px 0 0;color:#958c78;font-size:12.5px}
.spn-x{display:grid;place-items:center;width:42px;height:42px;border-radius:50%;border:0;background:#1d1a14;color:#fff;cursor:pointer;flex:none}
.spn-x svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round}
.spn-head{display:flex;align-items:center;gap:10px;margin:0 0 12px}
.spn-head h2{margin:0}
.sp-pill{position:fixed;left:50%;bottom:calc(150px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:30001;max-width:calc(100% - 32px);padding:10px 16px;border-radius:999px;background:#100f0c;color:#fff;border:2px solid #e0bd6a;box-shadow:0 8px 26px rgba(0,0,0,.5);font:800 14px/1.2 Arial,sans-serif;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sp-card{position:fixed;left:12px;right:12px;bottom:calc(150px + env(safe-area-inset-bottom,0px));z-index:30001;max-width:440px;margin:0 auto;padding:16px 44px 16px 16px;border-radius:18px;background:#100f0c;color:#fff;border:2px solid #e0bd6a;box-shadow:0 14px 40px rgba(0,0,0,.7);font:600 15px/1.4 Arial,sans-serif;animation:spCardIn .28s ease}
.sp-card.bad{border-color:#e5484d}
.sp-card b{display:block;font:800 19px/1.2 Arial,sans-serif;margin-bottom:5px}
.sp-card p{margin:0;color:#e9dfc8}
.sp-card .sc-x{position:absolute;right:6px;top:6px;width:36px;height:36px;border:0;border-radius:50%;background:none;color:#c9bfa8;font:400 18px/1 Arial,sans-serif;cursor:pointer}
.sp-card .sc-btns{display:flex;gap:10px;margin-top:12px}
.sp-card .sc-btns button{flex:1;padding:12px;border-radius:12px;border:1px solid #3a3426;background:none;color:#e9dfc8;font:800 15px Arial,sans-serif;cursor:pointer}
.sp-card .sc-btns .go{border:0;background:#e0bd6a;color:#17130b}
@keyframes spCardIn{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}
.sp-pill .bar{display:block;height:4px;margin-top:6px;border-radius:2px;background:#2e2a21;overflow:hidden}
.sp-pill .bar i{display:block;height:100%;background:#e0bd6a;width:0;transition:width .3s}
/* the share sheet: three big doors */
.sxs{display:grid;gap:10px;padding:4px 0 6px}
.menu .sx{display:flex;align-items:center;gap:14px;width:100%;padding:14px;border:1px solid rgba(214,179,106,.22)!important;border-radius:16px;background:#15130e;text-align:left;cursor:pointer}
.menu .sx:active{transform:scale(.98)}
.sx-i{flex:none;width:52px;height:52px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(135deg,#f6e3a8,#e0bd6a 55%,#c9922b);color:#17130b}
.menu .sx-i svg{width:28px;height:28px;margin:0;fill:none;stroke:#17130b;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.sx-t{min-width:0}
.sx-t b{display:block;font:800 17px/1.2 Arial,sans-serif;color:var(--cream,#f1e7cf)}
.sx-t small{display:block;margin-top:3px;font:700 13.5px/1.2 Arial,sans-serif;color:#c9bfa8}
.sx.ready small{color:#7ee2a8}
.sp-sheet .menu button svg{width:20px;height:20px;margin:0 12px -4px 0;fill:none;stroke:var(--gold2);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
`;
  (function addCSS() { const s = document.createElement('style'); s.id = 'spins-css'; s.textContent = CSS; document.head.appendChild(s); })();

  /* ---- a full-screen layer on the phone's back button ---- */
  function pushLayer(tag, el, close) {
    const b = back(); const z = b ? b.push(tag, close) : 20050;
    el.style.zIndex = String(z || 20050);
  }
  function popLayer(tag, close) { const b = back(); if (!b || !b.pop(tag)) close(); }

  /* ======================================================================
     READING SPINS
     ====================================================================== */
  const sets = new Map();          /* 'rail' | 'prof:<uid>' -> [spins] */
  /* RESPINS RIDE THE ROW TOO (1 Oct 2026, Mike: the viral list). When somebody
     respins a Spin it comes back to the front of the row with their name on it,
     so their friends see it. Each Spin shows once, at its newest moment. */
  /* THE SHUFFLE (v3.18, 14 Dec 2026, Mike: "I don't want the spins to have any expiration date anymore. Let's just
     let somebody go through all of them... randomize them all with the newest ones as a priority").
     Every Spin, shuffled: the last 7 days (new Spins and new Respins) shuffled up front, everything older shuffled
     behind. The order is picked once per visit, so the row and the player line up; it reshuffles after 10 minutes. */
  const WEEK = 7 * 24 * 3600 * 1000;
  let order = null, orderAt = 0;
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  async function allSpins() {
    if (order && Date.now() - orderAt < 600000) return order;
    const [r, rr] = await Promise.all([
      P().rest('porch_spins?status=eq.ready&select=' + COLS + '&order=created_at.desc&limit=1000'),
      P().rest('porch_respins?select=user_id,spin_id,created_at&order=created_at.desc&limit=200').catch(() => [])
    ]);
    const muted = (u) => !!(P().isMuted && P().isMuted(u));
    const by = {}; r.forEach((l) => (by[l.id] = l));
    const cut = Date.now() - WEEK;
    const fresh = [], old = [], seen = new Set();
    /* a new Respin brings a Spin into the front group with the respinner's name on it */
    rr.forEach((x) => {
      const l = by[x.spin_id];
      if (!l || seen.has(l.id) || muted(l.user_id) || x.user_id === l.user_id || muted(x.user_id) || new Date(x.created_at).getTime() < cut) return;
      seen.add(l.id); fresh.push(Object.assign({}, l, { respunBy: x.user_id, respunAt: x.created_at }));
    });
    r.forEach((l) => {
      if (seen.has(l.id) || muted(l.user_id)) return;
      seen.add(l.id); (new Date(l.created_at).getTime() >= cut ? fresh : old).push(l);
    });
    /* OURS FIRST (v4.89, 31 Dec 2026, Mike: "bump those ahead of the game instead of the Facebook shares. I kind of
       want to wash out all that era"): Spins made here always come ahead of the old Facebook reel shares (fb_id).
       The shares aren't hidden, they just play after ours run out. Inside each group: this week's first, mixed. */
    const fb = (l) => !!l.fb_id, ours = (l) => !l.fb_id;
    order = shuffle(fresh.filter(ours)).concat(shuffle(old.filter(ours)), shuffle(fresh.filter(fb)), shuffle(old.filter(fb))); orderAt = Date.now();
    return order;
  }
  async function latest(n) {
    const all = await allSpins();
    const out = n ? all.slice(0, n) : all.slice();
    healFb(out);
    return out;
  }
  /* a Facebook reel Spin of mine that has no picture yet (the first ones didn't get one): ask for it once */
  const fbAsked = new Set();
  function healFb(list) {
    const me = meId(); if (!me) return;
    list.filter((l) => l.fb_id && !l.thumb_url && l.user_id === me && !fbAsked.has(l.id)).slice(0, 3).forEach((l) => {
      fbAsked.add(l.id);
      callSpins({ action: 'fbthumb', id: l.id }).then((r) => { if (r && r.thumb_url) { l.thumb_url = r.thumb_url; refreshRows(true); } });
    });
  }
  function tileHTML(l, set, i, mine) {
    let badge = '', dim = false;
    if (l.status === 'uploading') { badge = 'Processing…'; dim = true; }
    else if (l.status === 'failed') { badge = 'Failed'; dim = true; }
    return `<button type="button" class="sp-tile${dim ? ' sp-dim' : ''}" data-sp-open="${esc(set)}" data-sp-i="${i}" aria-label="Spin by ${esc(at(l.user_id))}">
      ${l.status === 'ready' ? `<img class="sp-th" src="${esc(thumbFor(l))}" alt="" loading="lazy">` : ''}
      ${badge ? `<span class="sp-badge">${esc(badge)}</span>` : ''}
      <span class="sp-who">${P().avatar(P().people[l.user_id])}<span>${esc(at(l.user_id))}</span></span></button>`;
  }
  const makeTile = () => `<button type="button" class="sp-tile sp-make" data-sp-make><span><span class="sp-plus">+</span><b>Give it<br>a spin</b></span></button>`;
  /* THE SOBER SPINS ICON (1 Oct 2026, Mike): the little movie clapper, everywhere Spins shows up */
  const SPIN_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true" style="color:#e0bd6a"><circle cx="6.6" cy="7" r="2.7" style="fill:currentColor;stroke:none"/><circle cx="12.9" cy="6.2" r="3.5" style="fill:currentColor;stroke:none"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M4 10.6h10.6a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM7.8 12.8v5.6l4.6-2.8z"/><path style="fill:currentColor;stroke:none" d="M17.4 13.9 22 11.3v8.6l-4.6-2.6z"/></svg>';

  const PLAY_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
  const lenTxt = (l) => { const n = Math.round(Number(l.length_s) || 0); return n ? '0:' + String(n).padStart(2, '0') : ''; };
  function frameHTML(l, i) {
    /* the meme Spins are a square picture inside a tall video (sound off, no music):
       zoom the preview in so the picture fills more of the frame (1 Oct 2026, Mike) */
    const meme = l.muted && !(l.music && l.music.name);
    return `<button type="button" class="sp-frame${meme ? ' sp-meme' : ''}" data-sp-open="rail" data-sp-i="${i}" aria-label="Spin by ${esc(at(l.user_id))}${l.respunBy ? ', respun by ' + esc(at(l.respunBy)) : ''}">
      <img src="${esc(thumbFor(l))}" alt="" loading="lazy">
      <span class="sp-fplay">${PLAY_ICO}</span>
      ${l.respunBy ? `<span class="sp-fre">${RESPIN}</span>` : ''}
      <span class="sp-fnm">${l.respunBy ? '↻ ' + esc(P().name(l.respunBy)) : esc(P().name(l.user_id))}</span></button>`;
  }
  const makeFrame = () => `<button type="button" class="sp-frame sp-fmake" data-sp-make aria-label="Make a Spin"><span class="sp-cam">${CAM_ICO}</span><b>MAKE<br>A SPIN</b></button>`;
  /* LAYOUT A (1 Oct 2026): on the Porch, Spins are story circles under the tab row */
  function storyHTML(l, i) {
    return `<button type="button" class="sp-story" data-sp-open="rail" data-sp-i="${i}" aria-label="Spin by ${esc(at(l.user_id))}${l.respunBy ? ', respun by ' + esc(at(l.respunBy)) : ''}">
      <span class="sp-ring"><img src="${esc(thumbFor(l))}" alt="" loading="lazy">${l.respunBy ? `<i class="sp-rebadge">${RESPIN}</i>` : ''}</span><span class="sp-nm">${l.respunBy ? '↻ ' : ''}${esc(P().name(l.respunBy || l.user_id))}</span></button>`;
  }
  /* GIVE IT A SPIN (1 Oct 2026, Mike: "a plus sign is not obvious, we need to get a click").
     The gold movie camera itself is the button, with a little + badge, and it breathes
     a gold glow now and then so the eye lands on it. */
  const CAM_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.6" cy="7" r="2.7" style="fill:currentColor;stroke:none"/><circle cx="12.9" cy="6.2" r="3.5" style="fill:currentColor;stroke:none"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M4 10.6h10.6a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM7.8 12.8v5.6l4.6-2.8z"/><path style="fill:currentColor;stroke:none" d="M17.4 13.9 22 11.3v8.6l-4.6-2.6z"/></svg>';
  /* the same gold camera button, anywhere a Spin gets made: story row, player, profile */
  /* 6 Oct 2026: the profile's "Give it a spin" uses this with sp-mk, which fades the camera out and turns the
     ring red, but it had no drawing of the misfit to slide in. So the camera just vanished. It gets him now. */
  const SELFIE = '<img class="sp-selfie" src="/assets/spins/selfie-misfit.webp" alt="" aria-hidden="true">';
  const camBtn = (cls, label) => `<button type="button" class="sp-cambtn ${cls}" data-sp-make aria-label="Give it a spin"><span class="sp-ring"><span class="sp-cam">${CAM_ICO}${/\bsp-mk\b/.test(cls) ? SELFIE : ''}</span><i class="sp-badge-plus">+</i></span>${label ? `<span class="sp-nm">${label}</span>` : ''}</button>`;
  const makeStory = () => `<button type="button" class="sp-story sp-mk" data-sp-make aria-label="Give it a spin"><span class="sp-ring"><span class="sp-cam">${CAM_ICO}<img class="sp-selfie" src="/assets/spins/selfie-misfit.webp" alt="" aria-hidden="true"></span><i class="sp-badge-plus">+</i></span><span class="sp-nm">Give it a spin</span></button>`;

  /* v3.97 (19 Dec 2026, Mike approved the mockup: "just mimic what Facebook has"): on a computer the Spins are
     Facebook-style story cards. Your own face with a gold + is the first card ("Make a spin"), then 4 Spins, each
     with the poster's face in a gold ring and their name. The phone keeps the film strip (CSS picks one). */
  function cardsHTML(list) {
    const mine = meId() && P().me ? (P().me.member || { handle: P().name(meId()) }) : null;
    const mk = mine ? `<button type="button" class="spc spc-mk" data-sp-make aria-label="Make a spin"><span class="spc-top">${P().avatar(mine)}</span><span class="spc-pl">+</span><span class="spc-tx">Make a spin</span></button>` : '';
    return `<div class="spc-row">${mk}${list.slice(0, mine ? 4 : 5).map((l, i) => {
      const who = l.respunBy || l.user_id;
      return `<button type="button" class="spc" data-sp-open="rail" data-sp-i="${i}" aria-label="Spin by ${esc(at(l.user_id))}"><img src="${esc(thumbFor(l))}" alt="" loading="lazy"><span class="spc-who">${P().avatar(P().people[who])}</span><span class="spc-nm">${l.respunBy ? '↻ ' : ''}${esc(P().name(who))}</span></button>`;
    }).join('')}</div>`;
  }
  async function railHTML() {
    let list = [];
    try { list = await latest(RAIL_N); } catch (_) { return ''; }
    /* THE STRIP IS HAND-PICKED WHEN ANYTHING IS PICKED (v4.88, 31 Dec 2026, Mike: "put the trailer then the 3ms then
       the rest"). Any ready Spin with a rail_pos (porch_spins.rail_pos, 1 first) makes the strip show only those, in
       that order. Nothing picked: the strip is the newest Spins, as before. */
    try { const picked = (await allSpins()).filter((l) => l.rail_pos != null && !l.respunBy).sort((a, b) => a.rail_pos - b.rail_pos); if (picked.length) list = picked; } catch (_) {}
    if (!list.length && !meId()) return '';
    await P().loadPeople(list.map((l) => l.user_id).concat(list.map((l) => l.respunBy).filter(Boolean)));
    sets.set('rail', list);
    /* somebody who has made a Spin doesn't need the selfie hint any more */
/* EVERYBODY SEES THE SELFIE MISFIT (3 Oct 2026, Mike: "the misfits graphic isn't showing up").
       It used to stop for anybody who had made a Spin, which is exactly who Mike is, so he never
       saw his own button move. That rule is gone. Clean out the old switches it left behind. */
    try { localStorage.removeItem('rm_spin_made'); if (meId()) localStorage.removeItem('rm_spin_made_' + meId()); document.documentElement.classList.remove('sp-made'); } catch (_) {}
    /* THE FILM STRIP (1 Oct 2026, Mike picked it from the mockups: the circles looked
       like profiles). Tall frames on a strip of film, each with its length, so it reads
       as video at a glance. Make is the first frame; respins carry the gold ↻. */
    /* 1 Oct 2026, Mike: shorter, the old gold "Give it a spin" camera first, a play
       button on every Spin, and the name in a little pill */
    return `<section class="sp-rail sp-filmrail" data-sp-rail aria-label="Sober Spins">
      <p class="sp-hd"><b>Spins</b>Short clips from the community</p>
      <div class="sp-film"><i class="sp-holes t"></i><i class="sp-holes b"></i>
      <div class="sp-row sp-frames">${meId() ? makeStory() : ''}${list.map((l, i) => frameHTML(l, i)).join('')}</div></div>
      ${cardsHTML(list)}</section>`;
  }
  async function paintRail() {
    const host = document.getElementById('spinrail'); if (!host) return;
    host.innerHTML = await railHTML();
  }

  /* THE SPINS TAB ON A PROFILE: their own Spins and the Spins
     they RESPUN, newest first, three across. Yours shows ones still processing. */
  async function profileGrid(grid, uid) {
    if (!grid) return;
    const mine = uid === meId();
    grid.innerHTML = '<div class="skel" style="height:160px"></div>';
    let own = [], re = [];
    try {
      own = await P().rest('porch_spins?user_id=eq.' + uid + '&select=' + COLS + '&order=created_at.desc&limit=200' + (mine ? '' : '&status=eq.ready'));
      const rr = await P().rest('porch_respins?user_id=eq.' + uid + '&select=spin_id,created_at&order=created_at.desc&limit=60');
      if (rr.length) {
        const got = await P().rest('porch_spins?id=in.(' + rr.map((r) => r.spin_id).join(',') + ')&status=eq.ready&select=' + COLS);
        const by = {}; got.forEach((s) => (by[s.id] = s));
        re = rr.map((r) => by[r.spin_id] && Object.assign({}, by[r.spin_id], { respunBy: uid, respunAt: r.created_at })).filter(Boolean);
      }
    } catch (_) { grid.innerHTML = '<p class="pempty">The Spins didn\'t load.</p>'; return; }
    const list = own.concat(re);
    await P().loadPeople(list.map((l) => l.user_id));
    const key = 'prof:' + uid; sets.set(key, list);
    grid.dataset.spGrid = uid;
    if (!list.length && !mine) { grid.innerHTML = '<p class="pempty">No Spins right now.</p>'; return; }
    grid.innerHTML = `<div class="sp-grid">
      ${mine ? `<div class="sp-gt sp-gtmake">${camBtn('sp-mk', 'Give it a spin')}</div>` : ''}
      ${list.map((l, i) => {
        let badge = '', dim = false;
        if (l.status === 'uploading') { badge = 'Processing…'; dim = true; }
        else if (l.status === 'failed') { badge = 'Failed'; dim = true; }
        return `<button type="button" class="sp-gt${dim ? ' sp-dim' : ''}" data-sp-open="${esc(key)}" data-sp-i="${i}" aria-label="Play Spin">
          ${l.status === 'ready' ? `<img src="${esc(thumbFor(l))}" alt="" loading="lazy">` : ''}
          ${badge ? `<span class="sp-badge">${esc(badge)}</span>` : ''}
          ${Number(l.views) >= 2 ? `<span class="sp-len">${EYE}${fmtN(l.views)}</span>` : l.length_s ? `<span class="sp-len">▶ ${Math.round(l.length_s)}s</span>` : ''}
          ${l.respunBy ? `<span class="sp-re">↻ ${esc(at(l.user_id))}</span>` : ''}</button>`;
      }).join('')}</div>
      ${mine ? '<p class="sp-note">Your Spins stay until you delete them. Spins you Respin show here too.</p>' : ''}`;
  }

  /* ======================================================================
     THE PLAYER
     ====================================================================== */
  let soundOn = false;
  try { soundOn = localStorage.getItem('rm-spin-sound') === 'on'; } catch (_) {}
  const saveSound = () => { try { localStorage.setItem('rm-spin-sound', soundOn ? 'on' : 'off'); } catch (_) {} };
  let sp = null, spList = [], io = null, spMore = [];
  const BATCH = 40;
  const proud = new Set(), respun = new Set(), talkN = new Map(), reN = new Map(), loveN = new Map(), passN = new Map();
  /* the Respin button shows how many people respun it (1 Oct 2026, Mike) */
  /* hearts show how many people loved it, same as Respins (1 Oct 2026, Mike) */
  /* VIEWS (4 Oct 2026, Mike: "do the most liberal counting method"). Every play counts and every loop
     counts, for anybody, the maker included. Nothing is multiplied: each one is a real play. */
  const fmtN = (n) => { n = Number(n) || 0; return n < 1000 ? String(n) : n < 10000 ? (Math.floor(n / 100) / 10) + 'K' : n < 1e6 ? Math.floor(n / 1000) + 'K' : (Math.floor(n / 1e5) / 10) + 'M'; };
  const EYE = '<svg class="eye" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const viewsLabel = (l) => { const n = Number(l.views) || 0; return n >= 2 ? fmtN(n) : ''; };      /* v179: never a zero, counts show at 2 and up. v172, Mike: "just make an eye take off the word views" */
  const lastView = new Map();
  function countView(l, el) {
    if (!l || !l.id || l.status !== 'ready') return;
    const now = Date.now(); if (now - (lastView.get(l.id) || 0) < 1500) return;      /* a stuck finger is not ten plays */
    lastView.set(l.id, now);
    l.views = (Number(l.views) || 0) + 1;
    if (el) { const v = el.querySelector('.sp-views'); if (v) v.innerHTML = EYE + viewsLabel(l); }
    try { P().rpc('porch_spin_view', { p_spin: l.id }).catch(() => {}); } catch (_) {}
  }
  const talkLabel = (l) => { const n = talkN.get(l.post_id) || 0; return n >= 2 ? fmtN(n) : 'Talk'; };
  const loveLabel = (l) => { const n = loveN.get(l.post_id) || 0; return n >= 2 ? fmtN(n) : 'Love'; };
  const reLabel = (l) => { const n = reN.get(l.id) || 0; return n >= 2 ? fmtN(n) : (l.user_id === meId() ? '' : 'Respin'); };
  const passLabel = (l) => { const n = passN.get(l.id) || 0; return n >= 2 ? fmtN(n) : 'Pass it on'; };
  const PASS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h12"/><path d="M12 6l6 6-6 6"/><path d="M20 5v14"/></svg>';
  const paintSound = () => { if (sp) sp.classList.toggle('sound', soundOn); };

  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/></svg>';
  const TALK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z"/></svg>';
  const RESPIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/></svg>';
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v14"/></svg>';
  const MORE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6" fill="#fff"/><circle cx="12" cy="12" r="1.6" fill="#fff"/><circle cx="19" cy="12" r="1.6" fill="#fff"/></svg>';

  function itemHTML(l, i) {
    const scr = (window.innerHeight || 800) / (window.innerWidth || 400);
    /* FILL THE SCREEN ONLY WHEN IT COSTS ALMOST NOTHING (3 Oct 2026, Mike: "this spin stretch, it is
       driving me crazy"). A Spin used to fill the screen whenever it was taller in shape than the
       screen. On a phone that trims a sliver. On a computer or a tablet it blew a 9:16 video up to
       the full width of the window, three times too tall, and showed the middle third of it. Now it
       only fills when the Spin and the screen are nearly the same shape. Otherwise the whole Spin
       shows, as big as fits, on the blurred backdrop. */
    const shape = l.height && l.width ? l.height / l.width : 0;
    const tall = shape ? shape >= scr * 0.92 && shape <= scr * 1.08 : false;
    const fitH = shape ? !tall && shape > scr : false;      /* taller than the screen: fit by height */
    const mine = l.user_id === meId() && !l.respunBy;
    const d = daysLeft(l);
    const isRe = respun.has(l.id), own = l.user_id === meId();
    /* a tall Spin fills the screen: by height if it's wider than the screen, else by width */
    const byH = tall && l.height / l.width < scr;
    if (l.fb_id) return fbItemHTML(l, i, mine, d, isRe, own);
    return `<section class="sp-item${tall ? ' tall' : ''}${byH ? ' byh' : ''}${fitH ? ' fith' : ''}" data-sp-item="${i}">
      <div class="sp-bg" style="background-image:url('${esc(thumbFor(l))}')"></div>
      <video playsinline loop muted preload="none" poster="${esc(thumbFor(l))}" data-src="${esc(srcFor(l))}"${l.width && l.height ? ` style="aspect-ratio:${l.width}/${l.height}"` : ''}></video>
      <div class="sp-shade"></div>
      ${series && l.part_no ? `<div class="sp-plab"><span>PART ${esc(l.part_no)}</span> · ${esc(l.talk_title || '')}${l.bb_page ? ' · p. ' + esc(l.bb_page) : ''}</div>` : ''}
      ${l.muted ? '<span class="sp-muted">🔇 No sound on this one</span>' : ''}
      <span class="sp-paused" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg></span>
      <span class="sp-flash" aria-hidden="true">${HEART}</span>
      <div class="sp-foot">
        ${l.respunBy ? `<span class="sp-respun">↻ Respun by <b data-sp-person="${esc(l.respunBy)}" style="cursor:pointer">${esc(at(l.respunBy))}</b></span><br>` : ''}
        <button type="button" class="sp-by" data-sp-person="${esc(l.user_id)}">${P().avatar(P().people[l.user_id])}<span>${esc(at(l.user_id))}</span></button>
        ${l.caption ? `<p class="sp-cap">${captionHTML(l.caption)}</p>` : ''}
        <div class="sp-views">${viewsLabel(l) ? EYE + viewsLabel(l) : ''}</div>
        ${l.tag_group_id && P().gtagHTML ? P().gtagHTML(l.tag_group_id) : ''}
        ${l.music && l.music.name ? `<button type="button" class="sp-music" data-sp-sound aria-label="Use this sound"><i>♫</i><span>${esc(l.music.name)}</span><b>Use this sound</b></button>` : ''}
        
      </div>
      <div class="sp-side">
        ${meId() ? camBtn('sp-sidecam', 'Make') : ''}
        <button type="button" data-sp-proud class="${proud.has(l.post_id) ? 'on' : ''}" aria-label="Love this">${HEART}<span class="n">${loveLabel(l)}</span></button>
        <button type="button" data-sp-talk aria-label="Comments">${TALK}<span class="n">${talkLabel(l)}</span></button>
        ${own ? `<button type="button" class="re sp-recount" aria-label="Respins">${RESPIN}<span>${reLabel(l)}</span></button>`
              : `<button type="button" data-sp-respin class="re${isRe ? ' on' : ''}" aria-label="Respin to my Spins">${RESPIN}<span>${reLabel(l)}</span></button>`}
        ${l.passable ? `<button type="button" class="pass" data-sp-pass aria-label="Pass it on"><i>${PASS}</i><span>${passLabel(l)}</span></button>` : ''}
        <button type="button" data-sp-share aria-label="Share">${SHARE}<span>Share</span></button>
        <button type="button" data-sp-more aria-label="More">${MORE}</button>
      </div></section>`;
  }

  /* a Facebook reel's page in the player: its picture and a play button. Facebook's player only goes in after the
     tap, and it stops short of the top and bottom, so there is always room to swipe to the next Spin. */
  function fbItemHTML(l, i, mine, d, isRe, own) {
    return `<section class="sp-item sp-fb" data-sp-item="${i}">
      <div class="sp-bg" style="background-image:url('${esc(thumbFor(l))}')"></div>
      <div class="sp-fbx"><img src="${esc(thumbFor(l))}" alt="">
        <button type="button" class="sp-fbplay" data-sp-fbplay aria-label="Play this Facebook reel"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg></i><span>Tap to play</span></button></div>
      <div class="sp-shade"></div>
      <span class="sp-paused" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg></span>
      <span class="sp-flash" aria-hidden="true">${HEART}</span>
      <div class="sp-foot">
        ${l.respunBy ? `<span class="sp-respun">↻ Respun by <b data-sp-person="${esc(l.respunBy)}" style="cursor:pointer">${esc(at(l.respunBy))}</b></span><br>` : ''}
        <button type="button" class="sp-by" data-sp-person="${esc(l.user_id)}">${P().avatar(P().people[l.user_id])}<span>${esc(at(l.user_id))}</span></button>
        ${l.caption ? `<p class="sp-cap">${captionHTML(l.caption)}</p>` : ''}
        <a class="sp-fbfrom" href="${esc(fbLink(l))}" target="_blank" rel="noopener nofollow ugc">From Facebook</a>
        <div class="sp-views">${viewsLabel(l) ? EYE + viewsLabel(l) : ''}</div>
        ${l.tag_group_id && P().gtagHTML ? P().gtagHTML(l.tag_group_id) : ''}
        
      </div>
      <div class="sp-side">
        ${meId() ? camBtn('sp-sidecam', 'Make') : ''}
        <button type="button" data-sp-proud class="${proud.has(l.post_id) ? 'on' : ''}" aria-label="Love this">${HEART}<span class="n">${loveLabel(l)}</span></button>
        <button type="button" data-sp-talk aria-label="Comments">${TALK}<span class="n">${talkLabel(l)}</span></button>
        ${own ? `<button type="button" class="re sp-recount" aria-label="Respins">${RESPIN}<span>${reLabel(l)}</span></button>`
              : `<button type="button" data-sp-respin class="re${isRe ? ' on' : ''}" aria-label="Respin to my Spins">${RESPIN}<span>${reLabel(l)}</span></button>`}
        <button type="button" data-sp-share aria-label="Share">${SHARE}<span>Share</span></button>
        <button type="button" data-sp-more aria-label="More">${MORE}</button>
      </div></section>`;
  }
  /* FACEBOOK'S PLAYER, RUN BY OUR SOUND PILL (v3.08, 13 Dec 2026, Mike: "turn the Facebook Reels sound on
     automatically and let ours determine if it's on or off"). Facebook's own script (sdk.js) hands back a handle
     on its player: mute, unmute, play, and a shout when the reel ends, so it loops like a Spin. The script only
     loads when somebody taps play on a Facebook reel. If it doesn't load, or never hands the player back, the
     plain Facebook player goes in instead (it plays, but its sound is Facebook's own button). */
  let fbSdk = null, fbN = 0;
  const fbWait = new Map(), fbPlayers = new WeakMap();
  function loadFbSdk() {
    if (fbSdk) return fbSdk;
    fbSdk = new Promise((res, rej) => {
      const ready = () => { try { window.FB.Event.subscribe('xfbml.ready', (msg) => { if (msg && msg.type === 'video') { const cb = fbWait.get(msg.id); if (cb) cb(msg.instance); } }); res(window.FB); } catch (e) { rej(e); } };
      if (window.FB && window.FB.XFBML) return ready();
      const prev = window.fbAsyncInit;
      window.fbAsyncInit = function () { try { if (prev) prev(); window.FB.init({ xfbml: false, version: 'v21.0' }); } catch (_) {} ready(); };
      if (!document.getElementById('fb-root')) { const r = document.createElement('div'); r.id = 'fb-root'; document.body.appendChild(r); }
      const sc = document.createElement('script'); sc.src = 'https://connect.facebook.net/en_US/sdk.js'; sc.async = true; sc.crossOrigin = 'anonymous';
      sc.onerror = () => rej(new Error('sdk'));
      document.head.appendChild(sc);
      setTimeout(() => rej(new Error('slow')), 7000);
    });
    fbSdk.catch(() => { fbSdk = null; });
    return fbSdk;
  }
  /* A MOUSE, NOT A FINGER (v3.33, 14 Dec 2026, Mike on his computer: "no sound and doesn't play"). In a browser on a
     computer, Facebook's player will not start from our side: the browser only lets a video with sound start from a
     click made INSIDE that player, and our clear cover was catching every click. So with a mouse there is no cover
     and no "Tap to play" step: the player is simply there, and the one click on Facebook's own play button starts it,
     with sound. Phones keep the cover and the swipe, where starting it from our side works. */
  const DESK = !!(window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches);
  const fbSound = (inst) => { try { if (soundOn) { inst.unmute(); inst.setVolume(1); } else inst.mute(); } catch (_) {} };
  function fbPlain(item, l) {
    const box = item.querySelector('.sp-fbx'); if (!box || !item.classList.contains('fbon') || box.querySelector('iframe')) return;
    const f = document.createElement('iframe');
    f.src = 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(fbLink(l)) + '&show_text=false&autoplay=true&allowfullscreen=true';
    f.allow = 'autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share'; f.allowFullscreen = true; f.title = 'Facebook reel'; f.scrolling = 'no';
    box.appendChild(f);
  }
  async function fbPlay(item, l) {
    const box = item.querySelector('.sp-fbx'); if (!box || item.classList.contains('fbon')) return;
    item.classList.add('fbon');
    if (!DESK) countView(l, item);
    let F; try { F = await loadFbSdk(); } catch (_) { return fbPlain(item, l); }
    if (!item.classList.contains('fbon')) return;                    /* swiped away while it loaded */
    /* FULL SIZE, LIKE OUR OWN SPINS (v3.09, 13 Dec 2026, Mike: "the reel size is a little bit smaller than our
       reels"). The reel is as wide as the screen, centered, with the caption and buttons on top of it. A finger
       can't swipe on Facebook's player, so once the player is ours to run a clear cover goes over it: a swipe
       anywhere moves to the next Spin, a tap pauses or plays, a double tap is a Love. */
    const w = Math.max(220, item.clientWidth);
    const id = 'spfb' + (++fbN);
    const wrap = document.createElement('div'); wrap.className = 'sp-fbv'; wrap.style.width = w + 'px';
    wrap.innerHTML = `<div class="fb-video" id="${id}" data-href="${esc(fbLink(l))}" data-width="${w}" data-allowfullscreen="true" data-autoplay="true" data-show-text="false"></div>`;
    box.appendChild(wrap);
    item.classList.add('fbfull');
    /* never handed the player back: the plain, smaller player goes in, which can be swiped past from above or below */
    const t = setTimeout(() => { fbWait.delete(id); if (!fbPlayers.get(item)) { wrap.remove(); item.classList.remove('fbfull'); if (item.classList.contains('fbon')) fbPlain(item, l); } }, 8000);
    fbWait.set(id, (inst) => {
      clearTimeout(t); fbWait.delete(id);
      if (!item.classList.contains('fbon')) return;
      fbPlayers.set(item, inst);
      if (DESK) {      /* v3.33: no cover; their click on Facebook's play button starts it, and that is when it counts as a view */
        let seen = false;
        try { inst.subscribe('startedPlaying', () => { fbSound(inst); if (!seen) { seen = true; countView(l, item); } }); } catch (_) {}
      } else {
        if (!box.querySelector('.sp-fbcover')) { const cv = document.createElement('div'); cv.className = 'sp-fbcover'; box.appendChild(cv); }
        fbSound(inst);
        try { inst.play(); } catch (_) {}
        fbWatch(inst, () => item.classList.contains('fbon'), () => { const cv = box.querySelector('.sp-fbcover'); if (cv) cv.remove(); });
      }
      try { inst.subscribe('finishedPlaying', () => { try { inst.seek(0); inst.play(); countView(l, item); } catch (_) {} }); } catch (_) {}
    });
    try { F.XFBML.parse(wrap); } catch (_) { clearTimeout(t); fbWait.delete(id); wrap.remove(); item.classList.remove('fbfull'); fbPlain(item, l); }
  }
  /* SOME PHONES WON'T LET US START IT (v3.99, 19 Dec 2026, Mike: Creeper on a Samsung Galaxy "could see the picture
     and the play button, but when he clicked it, it wouldn't work"). Samsung Internet, and some other phone browsers,
     won't let a page start Facebook's player with the sound on from outside it, so the reel sat still while our clear
     cover caught every tap. Now: if it hasn't started in 2.5 seconds, it tries again with the sound off (every phone
     allows that; our sound button or Facebook's turns it on). If that doesn't start it either, the cover comes off so
     the tap lands on Facebook's own play button. */
  function fbWatch(inst, alive, uncover) {
    let started = false;
    try { inst.subscribe('startedPlaying', () => { started = true; }); } catch (_) {}
    setTimeout(() => {
      if (started || !alive()) return;
      try { inst.mute(); inst.play(); } catch (_) {}
      setTimeout(() => { if (!started && alive()) uncover(); }, 2500);
    }, 2500);
  }
  /* A FACEBOOK REEL INSIDE A POST (v3.17, 13 Dec 2026, Mike: "when I shared the reel as a post, it doesn't auto
     start the sound"). The post used Facebook's plain player, which a phone always starts silent and which we
     can't reach. This hands the Porch the same player the Spins use, so the Porch can turn its sound on and run
     it. Gives back the player and its box, or fails so the plain player can go in instead. */
  async function fbInline(host, href, w) {
    const F = await loadFbSdk();
    const id = 'spfb' + (++fbN);
    const wrap = document.createElement('div'); wrap.className = 'fbpv'; wrap.style.width = w + 'px';
    wrap.innerHTML = `<div class="fb-video" id="${id}" data-href="${esc(href)}" data-width="${w}" data-allowfullscreen="true" data-autoplay="true" data-show-text="false"></div>`;
    host.appendChild(wrap);
    return new Promise((res, rej) => {
      const t = setTimeout(() => { fbWait.delete(id); wrap.remove(); rej(new Error('slow')); }, 8000);
      fbWait.set(id, (inst) => { clearTimeout(t); fbWait.delete(id); res({ inst, wrap }); });
      try { F.XFBML.parse(wrap); } catch (e) { clearTimeout(t); fbWait.delete(id); wrap.remove(); rej(e); }
    });
  }
  function fbStop(item) {
    const p = fbPlayers.get(item); if (p) { try { p.pause(); } catch (_) {} fbPlayers.delete(item); }
    item.querySelectorAll('.sp-fbx iframe, .sp-fbv, .sp-fbcover').forEach((x) => x.remove());
    item.classList.remove('fbon', 'fbfull', 'paused');
  }

  async function loadMarks(list) {
    /* each count loads on its own, so one that fails can't blank the others */
    const pids = list.map((l) => l.post_id).filter(Boolean), sids = list.map((l) => l.id);
    const tally = (rows, key, map, ids) => { ids.forEach((k) => map.set(k, 0)); rows.forEach((r) => map.set(r[key], (map.get(r[key]) || 0) + 1)); };
    const jobs = [];
    if (pids.length) {
      jobs.push(P().rest('porch_comments?post_id=in.(' + pids.join(',') + ')&select=post_id').then((rows) => tally(rows, 'post_id', talkN, pids)));
      jobs.push(P().rest('porch_reactions?kind=eq.proud&post_id=in.(' + pids.join(',') + ')&select=post_id,user_id').then((rows) => {
        tally(rows, 'post_id', loveN, pids);
        pids.forEach((k) => proud.delete(k));
        if (meId()) rows.forEach((r) => { if (r.user_id === meId()) proud.add(r.post_id); });
      }));
    }
    if (sids.length) {
      jobs.push(P().rest('porch_respins?spin_id=in.(' + sids.join(',') + ')&select=spin_id,user_id').then((rows) => {
        tally(rows, 'spin_id', reN, sids);
        sids.forEach((k) => respun.delete(k));
        if (meId()) rows.forEach((r) => { if (r.user_id === meId()) respun.add(r.spin_id); });
      }));
    }
    const pk = list.filter((l) => l.passable).map((l) => l.id);
    if (pk.length) jobs.push(P().rest('porch_spin_pass_counts?spin_id=in.(' + pk.join(',') + ')&select=spin_id,n').then((rows) => { pk.forEach((k) => passN.set(k, 0)); rows.forEach((r) => passN.set(r.spin_id, r.n)); }));
    await Promise.all(jobs.map((j) => j.catch(() => {})));
  }
  /* a Spin can be in the list twice (theirs + somebody's Respin of it): repaint every copy */
  const paintSame = (l) => spList.forEach((x, k) => { if (x.id === l.id) paintSide(k); });
  function paintSide(i) {
    if (!sp) return; const l = spList[i]; if (!l) return;
    const el = sp.querySelector(`[data-sp-item="${i}"]`); if (!el) return;
    const lv = el.querySelector('[data-sp-proud]'); lv.classList.toggle('on', proud.has(l.post_id)); lv.querySelector('.n').textContent = loveLabel(l);
    el.querySelector('[data-sp-talk] .n').textContent = talkLabel(l);
    const r = el.querySelector('[data-sp-respin]');
    if (r) { r.classList.toggle('on', respun.has(l.id)); r.querySelector('span').textContent = reLabel(l); }
    const ps = el.querySelector('[data-sp-pass] span'); if (ps) ps.textContent = passLabel(l);
  }
  function current() { if (!sp) return -1; const list = sp.querySelector('.sp-list'); return Math.round(list.scrollTop / Math.max(1, list.clientHeight)); }
  async function addMore() {
    if (!sp || !spMore.length || addMore.busy) return;
    addMore.busy = true;
    try {
      const next = spMore.splice(0, BATCH), from = spList.length;
      await Promise.all([P().loadPeople(next.map((l) => l.user_id).concat(next.map((l) => l.respunBy).filter(Boolean))), loadMarks(next)]);
      if (!sp) return;
      spList.push(...next);
      const listEl = sp.querySelector('.sp-list');
      listEl.insertAdjacentHTML('beforeend', next.map((l, k) => itemHTML(l, from + k)).join(''));
      for (let k = from; k < spList.length; k++) { const el = listEl.querySelector('[data-sp-item="' + k + '"]'); if (el && io) io.observe(el); }
    } finally { addMore.busy = false; }
  }
  function wake(i) {
    if (!sp) return;
    if (i >= spList.length - 6) addMore();
    sp.querySelectorAll('[data-sp-item]').forEach((el) => {
      const k = Number(el.getAttribute('data-sp-item')), v = el.querySelector('video');
      if (!v) { if (k !== i) fbStop(el); else if (DESK && spList[k] && spList[k].fb_id) fbPlay(el, spList[k]); return; }      /* a Facebook reel: no video of ours; it stops when you swipe away */
      if (Math.abs(k - i) <= 1 && !v.getAttribute('src')) { v.src = v.getAttribute('data-src'); v.preload = 'auto'; }
      if (k === i) {
        const l = spList[k];
        v.muted = !soundOn || !!(l && l.muted);
        el.classList.remove('paused');
        countView(l, el);
        if (!v._spLoop) {                                   /* a loop is the clock going back to the start */
          v._spLoop = true; let last = 0;
          v.addEventListener('timeupdate', () => { const t = v.currentTime; if (t + 0.6 < last && !v.paused) countView(spList[Number(el.getAttribute('data-sp-item'))], el); last = t; });
        }
        const p = v.play();
        if (p && p.catch) p.catch(() => { soundOn = false; paintSound(); v.muted = true; v.play().catch(() => {}); });
      } else { try { v.pause(); } catch (_) {} }
    });
  }
  function closePlayer() {
    if (series && sp) { const s0 = series; series = null; try { seriesSave(s0, true); } catch (_) {} try { s0.onClose && s0.onClose(); } catch (_) {} }
    if (io) { io.disconnect(); io = null; }
    if (sp) { sp.querySelectorAll('video').forEach((v) => { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (_) {} }); sp.remove(); sp = null; }
  }
  const leavePlayer = () => popLayer('spins', closePlayer);

  async function openPlayer(list, start, then) {
    if (!list || !list.length) return;
    closePlayer();
    /* GO THROUGH ALL OF THEM (v3.18): the first 40 go in now; the next 40 join as you get near the end */
    const ready = list.filter((l) => l.status === 'ready');
    start = Math.max(0, ready.indexOf(list[start]));
    const cutAt = series ? ready.length : Math.max(BATCH, start + 10);
    spList = ready.slice(0, cutAt); spMore = ready.slice(cutAt);
    start = Math.min(start, spList.length - 1);
    list = spList;
    if (!spList.length) { say('That Spin is still processing.'); return; }
    start = Math.max(0, Math.min(spList.length - 1, spList.indexOf(list[start]) >= 0 ? spList.indexOf(list[start]) : 0));
    await Promise.all([P().loadPeople(spList.map((l) => l.user_id).concat(spList.map((l) => l.respunBy).filter(Boolean))), loadMarks(spList)]);
    sp = document.createElement('div');
    sp.className = 'sp'; sp.setAttribute('role', 'dialog'); sp.setAttribute('aria-label', 'Sober Spins');
    sp.innerHTML = `<div class="sp-list">${spList.map(itemHTML).join('')}${series && series.endText ? `<section class="sp-item sp-endc" data-sp-item="${spList.length}"><div><b>${esc(series.endText)}</b><small>${esc(series.endSub || '')}</small></div></section>` : ''}</div>
      <button type="button" class="sp-x" data-sp-close aria-label="Close Spins, back to the Porch"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <span class="sp-top">${SPIN_ICO}SOBER SPINS</span>
      <button type="button" class="sp-snd" data-sp-snd aria-label="Sound on or off">
        <svg class="off" viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z" fill="#fff"/><path d="m16 9 5 6M21 9l-5 6"/></svg><span class="off">Sound off</span>
        <svg class="on" viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z" fill="#fff"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg><span class="on">Sound on</span></button>`;
    paintSound();
    document.body.appendChild(sp);
    pushLayer('spins', sp, closePlayer);
    const listEl = sp.querySelector('.sp-list');
    listEl.scrollTop = start * listEl.clientHeight;
    io = new IntersectionObserver((ents) => { ents.forEach((e) => { if (e.isIntersecting && e.intersectionRatio >= 0.6) wake(Number(e.target.getAttribute('data-sp-item'))); }); }, { root: listEl, threshold: [0.6] });
    sp.querySelectorAll('[data-sp-item]').forEach((el) => io.observe(el));
    wake(start);
    if (series) seriesStart(start);
    sp.addEventListener('click', onPlayerClick);
    /* swipe down on the first Spin closes, the way Reels and Stories do */
    let y0 = null;
    listEl.addEventListener('touchstart', (e) => { y0 = listEl.scrollTop <= 2 && e.touches.length === 1 ? e.touches[0].clientY : null; }, { passive: true });
    listEl.addEventListener('touchmove', (e) => { if (y0 != null && e.touches[0].clientY - y0 > 110) { y0 = null; leavePlayer(); } }, { passive: true });
    listEl.addEventListener('touchend', () => { y0 = null; }, { passive: true });
    if (then) setTimeout(then, 250);
  }

  let lastTap = 0, tapTimer = 0;
  function flash(el) { const f = el.querySelector('.sp-flash'); if (!f) return; f.classList.add('on'); clearTimeout(f._t); f._t = setTimeout(() => f.classList.remove('on'), 650); }

  async function onPlayerClick(e) {
    if (e.target.closest('[data-sp-close]')) { e.preventDefault(); leavePlayer(); return; }
    if (e.target.closest('[data-sp-make]')) { e.stopPropagation(); return start(); }
    if (e.target.closest('[data-sp-sound]')) {
      e.stopPropagation();
      const ls = spList[current()];
      if (!meId()) return P().gate(() => {});
      return start(ls && ls.music);
    }
    const item = e.target.closest('[data-sp-item]');
    const i = item ? Number(item.getAttribute('data-sp-item')) : current();
    const l = spList[i];
    const person = e.target.closest('[data-sp-person]');
    if (person) { const id = person.getAttribute('data-sp-person'); leavePlayer(); setTimeout(() => P().openProfile(id), 160); return; }
    const nm = e.target.closest('[data-sp-name]');
    if (nm) { const h = nm.getAttribute('data-sp-name'); leavePlayer(); setTimeout(() => P().openHandle(h), 160); return; }
    /* a #tag or the group button on a Spin: leave the player, then open it */
    const hs = e.target.closest('[data-sp-hash]');
    if (hs) { const h = hs.getAttribute('data-sp-hash'); e.preventDefault(); e.stopPropagation(); leavePlayer(); setTimeout(() => P().openTag(h), 160); return; }
    const gt = e.target.closest('[data-gtag]');
    if (gt) { const g = gt.getAttribute('data-gtag'); e.preventDefault(); e.stopPropagation(); leavePlayer(); setTimeout(() => P().openGroup(g), 160); return; }
    if (!l) return;
    if (e.target.closest('[data-sp-snd]')) {
      soundOn = !soundOn; saveSound(); paintSound();
      const cur = sp.querySelector(`[data-sp-item="${current()}"]`), lc = spList[current()];
      if (cur && fbPlayers.get(cur)) fbSound(fbPlayers.get(cur));      /* a Facebook reel: our pill runs Facebook's sound */
      if (cur && cur.querySelector('video')) { const v = cur.querySelector('video'); if (lc && lc.muted && soundOn) say('No sound on this one.'); v.muted = !soundOn || !!(lc && lc.muted); if (v.paused && !cur.classList.contains('paused')) v.play().catch(() => {}); }
      return;
    }
    if (e.target.closest('[data-sp-proud]')) { return P().gate(() => toggleProud(i)); }
    if (e.target.closest('[data-sp-talk]')) { if (l.post_id) P().openCommentsFor(l.post_id, () => { talkN.set(l.post_id, P().commentCount(l.post_id)); paintSame(l); }); return; }
    if (e.target.closest('[data-sp-respin]')) { return P().gate(() => toggleRespin(i)); }
    if (e.target.closest('[data-sp-pass]')) { P().gate(() => P().passItOn(l.id, linkFor(l), { title: at(l.user_id), text: l.caption || 'Sober Spin', thumb: thumbFor(l) })); return; }
    if (e.target.closest('[data-sp-share]')) { share(l); return; }
    if (e.target.closest('[data-sp-more]')) { openMenu(i); return; }
    if (e.target.closest('.sp-side, .sp-foot')) return;
    if (l.fb_id) {
      if (e.target.closest('[data-sp-fbplay]')) { fbPlay(item, l); return; }
      if (!item || !fbPlayers.get(item)) return;      /* not playing yet, or Facebook's plain player: its own taps */
    }
    const now = Date.now();
    if (now - lastTap < 300) {
      clearTimeout(tapTimer); lastTap = 0; flash(item);
      if (!proud.has(l.post_id)) P().gate(() => toggleProud(i));
      return;
    }
    lastTap = now;
    tapTimer = setTimeout(() => {
      const fp = fbPlayers.get(item);
      if (fp) {      /* a Facebook reel: pause and play through Facebook's player */
        try { if (item.classList.contains('paused')) { item.classList.remove('paused'); fp.play(); } else { fp.pause(); item.classList.add('paused'); } } catch (_) {}
        return;
      }
      const v = item.querySelector('video');
      if (v.paused) { item.classList.remove('paused'); v.muted = !soundOn || !!l.muted; v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); }
      else { v.pause(); item.classList.add('paused'); }
    }, 280);
  }

  async function toggleProud(i) {
    const l = spList[i]; if (!l || !l.post_id) return;
    const was = proud.has(l.post_id);
    if (was) proud.delete(l.post_id); else proud.add(l.post_id);
    loveN.set(l.post_id, Math.max(0, (loveN.get(l.post_id) || 0) + (was ? -1 : 1)));
    paintSame(l);
    try {
      if (was) await P().rest('porch_reactions?post_id=eq.' + l.post_id + '&user_id=eq.' + meId() + '&kind=eq.proud', { method: 'DELETE' });
      else await P().rest('porch_reactions', { method: 'POST', body: { post_id: l.post_id, user_id: meId(), kind: 'proud' } });
    } catch (err) {
      if (err.status === 409) return;
      if (was) proud.add(l.post_id); else proud.delete(l.post_id);
      loveN.set(l.post_id, Math.max(0, (loveN.get(l.post_id) || 0) + (was ? 1 : -1)));
      paintSame(l); say(err.status === 403 || err.status === 401 ? 'Confirm your email first, then you can cheer people on.' : "That didn't go through.");
    }
  }
  /* RESPIN: puts their Spin on your profile (and tells them). Tap again to take it off. */
  async function toggleRespin(i) {
    const l = spList[i]; if (!l) return;
    const was = respun.has(l.id);
    if (was) respun.delete(l.id); else respun.add(l.id);
    reN.set(l.id, Math.max(0, (reN.get(l.id) || 0) + (was ? -1 : 1)));
    paintSame(l);
    try {
      if (was) await P().rest('porch_respins?user_id=eq.' + meId() + '&spin_id=eq.' + l.id, { method: 'DELETE' });
      else await P().rest('porch_respins', { method: 'POST', body: { user_id: meId(), spin_id: l.id } });
      say(was ? 'Taken off your Sober Spins.' : 'Respun! It\'s on your Sober Spins now.');
    } catch (err) {
      if (err.status === 409) return;
      if (was) respun.add(l.id); else respun.delete(l.id);
      reN.set(l.id, Math.max(0, (reN.get(l.id) || 0) + (was ? 1 : -1)));
      paintSame(l); say(err.status === 403 || err.status === 401 ? 'Confirm your email first, then you can Respin.' : "That didn't go through.");
    }
  }

  /* ---- a Porch-style bottom sheet of our own ---- */
  let sheetN = 0;
  function sheet(title, inner) {
    const id = 'spsheet' + (++sheetN);
    const el = document.createElement('div');
    el.id = id; el.className = 'layer sp-sheet'; el.setAttribute('role', 'dialog');
    el.innerHTML = `<div class="dim" data-close></div><div class="sheet"><div class="g"></div>${title ? `<h3>${esc(title)}</h3>` : ''}<div class="menu">${inner}</div></div>`;
    document.body.appendChild(el);
    P().open(id);
    const obs = new MutationObserver(() => { if (!el.classList.contains('open')) { obs.disconnect(); setTimeout(() => el.remove(), 50); } });
    obs.observe(el, { attributes: true, attributeFilter: ['class'] });
    return el;
  }
  const closeSheet = () => P().closeTop();

  /* SHARE: send it to a friend in Messages, share the video itself (with the
     RECOVERY MISFITS mark), or just the link. */
  /* /s/<id>: a page anybody can open, with the Spin's picture in the link preview
     (functions/s/[id].js on Cloudflare). Members get sent on into the Porch. */
  const linkFor = (l) => location.origin + '/s/' + l.id;
  async function share(l) {
    const url = linkFor(l), title = `${at(l.user_id)} on Recovery Misfits`;
    /* THREE BIG DOORS (1 Oct 2026, Mike: least words, completely obvious): a bold
       name for what it does, and one small line of where it goes. */
    /* v3.14 (Mike: Members-only people's stuff stays on Recovery Misfits): the video file itself can only be taken
       out by its maker, or when the maker's profile is Public */
    const canOut = l.user_id === meId() || !!(P().isPub && P().isPub(l.user_id));
    const row = (k, ico, t, sub) => `<button type="button" class="sx" data-sh="${k}"><span class="sx-i">${ico}</span><span class="sx-t"><b>${t}</b><small class="sx-sub">${sub}</small></span></button>`;
    const el = sheet('', `<div class="sxs">
      ${row('dm', '<svg viewBox="0 0 24 24"><path d="M12 2.6c-5.2 0-9.4 3.8-9.4 8.6 0 2.6 1.3 4.9 3.3 6.5L5 21.4l4.2-2.1c.9.2 1.8.3 2.8.3 5.2 0 9.4-3.8 9.4-8.6S17.2 2.6 12 2.6z" style="fill:currentColor;stroke:none"/><circle cx="8" cy="11.2" r="1.3" style="fill:#e0bd6a;stroke:none"/><circle cx="12" cy="11.2" r="1.3" style="fill:#e0bd6a;stroke:none"/><circle cx="16" cy="11.2" r="1.3" style="fill:#e0bd6a;stroke:none"/></svg>', 'Send in Misfit Messages', 'To a friend on the Porch')}
      ${l.fb_id || !canOut ? '' : row('video', CAM_ICO, 'Share this video', 'YouTube · Reels · TikTok')}
      ${row('link', '<svg viewBox="0 0 24 24"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/></svg>', 'Share the link', 'Text · Messenger · Email')}
      </div>`);
    let ready = null;
    const getting = l.fb_id || !canOut ? Promise.resolve(null) : fetch(srcFor(l)).then((r) => { if (!r.ok) throw new Error('fetch'); return r.blob(); })
      .then((blob) => (ready = new File([blob], 'recovery-misfits-spin.mp4', { type: 'video/mp4' }))).catch(() => null);
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-sh]'); if (!b) return;
      const w = b.getAttribute('data-sh');
      if (w === 'dm') { await closeSheet(); P().gate(() => P().pickFriendToSend(url, { title: at(l.user_id), text: l.caption || 'Sober Spin', thumb: thumbFor(l) })); return; }
      if (w === 'link') {
        await closeSheet();
        try { if (navigator.share) { await navigator.share({ title, url }); return; } } catch (err) { if (err && err.name === 'AbortError') return; }
        try { await navigator.clipboard.writeText(url); say('Link copied.'); } catch (_) { say(url); }
        return;
      }
      let file = ready;
      if (!file) {
        const sub = b.querySelector('.sx-sub');
        b.disabled = true; sub.textContent = 'Getting it ready…';
        file = await getting;
        b.disabled = false;
        if (!file) { sub.textContent = 'YouTube · Reels · TikTok'; say("Couldn't get the video. Try the link."); return; }
        sub.textContent = 'Ready! Tap again'; b.classList.add('ready'); return;
      }
      await closeSheet();
      try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title, text: `${title} ${url}` }); return; } }
      catch (err) { if (err && err.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = 'recovery-misfits-spin.mp4';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      say('Saved. Post it anywhere!');
    });
  }

  function openMenu(i) {
    const l = spList[i]; if (!l) return;
    const mine = !!meId() && l.user_id === meId();
    const rows = mine
      ? `<button type="button" data-m="caption">✏️ Edit caption</button>
         <button type="button" data-m="copy">🔗 Copy link</button>
         <button type="button" class="bad" data-m="delete">🗑 Delete this Spin</button>`
      : `<button type="button" data-m="copy">🔗 Copy link</button>
         <button type="button" data-m="report">🚩 Report this Spin</button>
         <button type="button" data-m="mute">${P().isMuted && P().isMuted(l.user_id) ? 'Unmute' : 'Mute'} ${esc(at(l.user_id))}</button>
         <button type="button" class="bad" data-m="block">Block ${esc(at(l.user_id))}</button>`;
    const el = sheet('', rows + '<button type="button" data-close style="color:var(--muted)">Cancel</button>');
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-m],[data-why]'); if (!b) return;
      const m = b.getAttribute('data-m');
      if (m === 'copy') { try { await navigator.clipboard.writeText(linkFor(l)); say('Link copied.'); } catch (_) {} return closeSheet(); }
      if (m === 'caption') { await closeSheet(); return editCaption(i); }
      if (m === 'delete') {
        if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to delete it for good'; return; }
        b.disabled = true; b.textContent = 'Deleting…';
        const r = await callSpins({ action: 'delete', id: l.id });
        if (r.error) { b.disabled = false; return say(r.error); }
        await closeSheet(); say('Deleted.'); setTimeout(leavePlayer, 150); refreshRows(); return;
      }
      if (m === 'report') {
        el.querySelector('.menu').innerHTML = '<p style="margin:0 0 6px;font-weight:700">What\'s wrong with it?</p>' +
          [['hate', 'Hate or slurs'], ['harassment', 'Bullying or harassment'], ['sexual', 'Sexual stuff'], ['spam', 'Spam or a scam'], ['self_harm', 'Somebody might be in danger'], ['other', 'Something else (like it uses my video or music)']]
            .map((x) => `<button type="button" data-why="${x[0]}">${x[1]}</button>`).join('') + '<button type="button" data-close style="color:var(--muted)">Cancel</button>';
        return;
      }
      if (b.hasAttribute('data-why')) {
        try { await P().rest('porch_reports', { method: 'POST', body: { reporter_id: meId(), post_id: l.post_id, reason: b.getAttribute('data-why') } }); }
        catch (err) { if (err.status !== 409) { await closeSheet(); return say("That didn't send. Try again."); } }
        await closeSheet(); return say('Thanks for looking out. A real person will look at it.');
      }
      if (m === 'mute') { await closeSheet(); return P().gate(() => P().toggleMute(l.user_id)); }
      if (m === 'block') {
        if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = "Tap again: you won't see each other at all"; return; }
        try { await P().rest('porch_blocks', { method: 'POST', body: { blocker_id: meId(), blocked_id: l.user_id } }); } catch (err) { if (err.status !== 409) return say("That didn't go through."); }
        await closeSheet(); say('Blocked.'); setTimeout(leavePlayer, 150); refreshRows();
      }
    });
  }
  function editCaption(i) {
    const l = spList[i]; if (!l) return;
    const el = sheet('Edit caption', `<textarea class="field" maxlength="500" style="min-height:110px;font-size:16px">${esc(l.caption || '')}</textarea><button type="button" class="btn" data-save>Save</button>`);
    el.querySelector('[data-save]').addEventListener('click', async () => {
      const caption = el.querySelector('textarea').value.trim();
      const r = await callSpins({ action: 'caption', id: l.id, caption });
      if (r.error) return say(r.error);
      l.caption = r.caption;
      const foot = sp && sp.querySelector(`[data-sp-item="${i}"] .sp-foot`);
      if (foot) { const p = foot.querySelector('.sp-cap'); if (p) p.innerHTML = captionHTML(l.caption || ''); else if (l.caption) foot.querySelector('.sp-by').insertAdjacentHTML('afterend', `<p class="sp-cap">${captionHTML(l.caption)}</p>`); }
      closeSheet();
    });
  }

  /* its own fetch: the spins function answers with its own `status` (ready,
     uploading, failed), which the Porch's fn() would write over */
  async function callSpins(body) {
    const t = await P().tok();
    if (!t) return { error: 'Sign in first.' };
    try {
      const r = await fetch(P().DB + '/functions/v1/spins?forceFunctionRegion=us-west-2', { method: 'POST', headers: { apikey: P().KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok && !j.error) j.error = "That didn't go through. Try again.";
      return j;
    } catch (_) { return { error: 'No connection. Try again when you have signal.' }; }
  }

  /* ======================================================================
     MAKING ONE: the maker (spin-maker.js) makes the video on the phone,
     then this screen: caption, sound on/off, post. It uploads straight to
     Bunny with a pill that says how it's going.
     ====================================================================== */
  let newEl = null, picked = null, pickedURL = '', pickedMusic = null, uploading = false;
  let makerReady = null;
  const musicCache = new Map();
  /* OUR OWN 50 CLIPS (1 Oct 2026, Mike: "pick 50 happy songs and snip em down").
     assets/spin-music/list.json (scripts/install_music.mjs makes it). While it isn't
     there yet, the Freesound search keeps working as before. */
  let libReady = null;
  const library = () => libReady || (libReady = fetch('/assets/spin-music/list.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : [])).then((l) => (Array.isArray(l) ? l : [])).catch(() => []));
  const STYLE_OF = { ukulele: 'Ukulele', hiphop: 'Hip hop', rock: 'Rock', happy: 'Happy' };
  const musicApi = {
    async styles() { const l = await library(); return l.length ? ['all'].concat(Object.keys(STYLE_OF).filter((k) => l.some((t) => t.style === k))).map((k) => [k, k === 'all' ? 'All' : STYLE_OF[k]]) : null; },
    async search(q) {
      const l = await library();
      if (l.length) return l.filter((t) => !q || q === 'all' || t.style === q).map((t) => ({ id: t.id, name: t.name, by: STYLE_OF[t.style] || 'Music', secs: 20, preview: t.file }));
      const r = await callSpins({ action: 'music_search', q }); if (r.error) throw new Error(r.error); return r.tracks || [];
    },
    /* the same track is only ever fetched once per visit (1 Oct 2026) */
    file(id) {
      if (!musicCache.has(id)) {
        const p = this._file(id); musicCache.set(id, p);
        p.catch(() => musicCache.delete(id));
      }
      return musicCache.get(id);
    },
    async _file(id) {
      if (!/^\d+$/.test(String(id))) {            /* one of our own clips */
        const hit = (await library()).find((x) => x.id === id);
        const r = await fetch(hit ? hit.file : '/assets/spin-music/' + encodeURIComponent(id) + '.mp3');
        if (!r.ok) throw new Error('music');
        return r.blob();
      }
      const t = await P().tok();
      const r = await fetch(P().DB + '/functions/v1/spins?forceFunctionRegion=us-west-2', { method: 'POST', headers: { apikey: P().KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'music_file', id }) });
      if (!r.ok) throw new Error('music');
      return r.blob();
    }
  };
  function openMaker(sound, files) {
    if (!makerReady) makerReady = new Promise((ok, no) => {
      if (window.PorchSpinMaker) return ok();
      const s = document.createElement('script'); s.src = MAKER;
      s.onload = ok; s.onerror = () => { makerReady = null; no(new Error('load')); };
      document.head.appendChild(s);
    });
    Promise.all([makerReady, loadLong()]).then(() => {
      window.PorchSpinMaker.open({ music: musicApi, handle: P().name(meId()), sound: sound || null, files: files || null,
        maxSeconds: Math.floor(MAX_S), onLonger: longInfo.long ? null : askLonger,
        onDone: (file, music) => startWithFile(file, music) });
      fixMakerZ();
    }).catch(() => say("Couldn't open the maker. Check your connection."));
  }
  function fixMakerZ() { const m = document.querySelector('.lpm'); if (m && back()) m.style.zIndex = String(back().top()); }
  function start(sound) {
    if (!meId()) return P().gate(() => {});
    if (uploading) return say('One Spin is still uploading. Hang on a sec.');
    P().gate(() => openMaker(sound && sound.id ? sound : null));
  }
  /* shared into the app from the phone's gallery (1 Oct 2026) */
  function startWith(files) {
    if (!meId()) return P().gate(() => {});
    if (uploading) return say('One Spin is still uploading. Hang on a sec.');
    P().gate(() => openMaker(null, files));
  }

  /* "I NEED LONGER SPINS" (2 Oct 2026, Mike: "let people apply... based on how many you
     post and how active you are"). One small screen: what it is, a line to say what
     they'd make, Apply. A moderator sees it on the Reports screen with their numbers. */
  let longEl = null;
  function closeLonger() { if (longEl) { longEl.remove(); longEl = null; } }
  async function askLonger() {
    if (!meId()) return P().gate(() => {});
    closeLonger(); await loadLong();
    longEl = document.createElement('div'); longEl.className = 'spn'; longEl.setAttribute('role', 'dialog');
    document.body.appendChild(longEl); pushLayer('spinlong', longEl, closeLonger);
    const X = `<div class="spn-head"><button type="button" class="spn-x" data-long-close aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><h2>LONGER SPINS</h2></div>`;
    const draw = () => {
      if (!longEl) return;
      longEl.innerHTML = `<div class="spn-in">${X}` + (
        longInfo.long ? `<div class="spn-fine" style="font-size:17px;color:#fff">You've got 60-second Spins. Go make one.</div><button type="button" class="spn-go" data-long-close>OK</button>`
        : longInfo.ask === 'open' ? `<div class="spn-fine" style="font-size:17px;color:#fff">You're on the list. We'll take a look.</div><p class="spn-fine">It goes by how many Spins you post and how active you are on the Porch.</p><button type="button" class="spn-go" data-long-close>OK</button>`
        : longInfo.ask === 'no' ? `<div class="spn-fine" style="font-size:17px;color:#fff">Not yet. Keep posting, and ask again in a few weeks.</div><button type="button" class="spn-go" data-long-close>OK</button>`
        : `<p class="spn-fine" style="font-size:17px;color:#fff;margin-bottom:6px">Spins are 15 seconds. Regulars can get 60.</p>
           <p class="spn-fine">It goes by how many Spins you post and how active you are on the Porch. Somebody looks at every ask.</p>
           <form class="spn-form"><textarea maxlength="300" placeholder="What would you make with 60 seconds?"></textarea>
           <button type="submit" class="spn-go">Apply</button><p class="spn-err" hidden></p></form>`) + `</div>`;
      const f = longEl.querySelector('form');
      if (f) f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const b = f.querySelector('.spn-go'), err = f.querySelector('.spn-err'); b.disabled = true;
        try { await P().rpc('porch_long_spin_ask', { p_why: f.querySelector('textarea').value }); await loadLong(); draw(); }
        catch (_) { b.disabled = false; err.hidden = false; err.textContent = "That didn't go through. Try again in a minute."; }
      });
    };
    longEl.addEventListener('click', (e) => { if (e.target.closest('[data-long-close]')) popLayer('spinlong', closeLonger); });
    draw();
  }

  function closeNew() { if (pickedURL) { try { URL.revokeObjectURL(pickedURL); } catch (_) {} pickedURL = ''; } if (newEl) { newEl.remove(); newEl = null; } }
  const leaveNew = () => popLayer('spinnew', closeNew);
  function lengthOf(url) {
    return new Promise((ok) => {
      const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true;
      const done = (n) => { v.removeAttribute('src'); ok(n); };
      v.onloadedmetadata = () => done(isFinite(v.duration) ? v.duration : 0); v.onerror = () => done(-1);
      setTimeout(() => done(0), 8000); v.src = url;
    });
  }
  const HEAD = (t) => `<div class="spn-head"><button type="button" class="spn-x" data-spn-close aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button><h2>${t}</h2></div>`;
  async function startWithFile(file, music) {
    if (!file) return openMaker();
    if (!newEl) {
      newEl = document.createElement('div'); newEl.className = 'spn'; newEl.setAttribute('role', 'dialog');
      document.body.appendChild(newEl); pushLayer('spinnew', newEl, closeNew);
    }
    if (pickedURL) { try { URL.revokeObjectURL(pickedURL); } catch (_) {} }
    picked = file; pickedMusic = music || null; pickedURL = URL.createObjectURL(file);
    newEl.innerHTML = `<div class="spn-in">${HEAD('NEW SPIN')}<div class="spn-fine">Checking the video…</div></div>`;
    const secs = await lengthOf(pickedURL);
    if (!newEl) return;
    if (secs > MAX_S) {
      newEl.innerHTML = `<div class="spn-in">${HEAD('NEW SPIN')}<div class="spn-err">That video is ${Math.round(secs)} seconds. Spins are ${Math.floor(MAX_S)} seconds max.</div>${longInfo.long ? '' : `<button type="button" class="spn-alt" data-spn-longer>Need longer Spins?</button>`}<button type="button" class="spn-go" data-spn-maker>Back to the maker</button></div>`;
      return;
    }
    newEl.innerHTML = `<div class="spn-in">${HEAD('NEW SPIN')}
      <video class="spn-prev" src="${esc(pickedURL)}" playsinline autoplay loop muted></video>
      ${pickedMusic ? `<div class="spn-mus">♫ ${esc(pickedMusic.name)} · ${esc(pickedMusic.by)}</div>` : ''}
      <form class="spn-form">
        <textarea maxlength="500" placeholder="Say something… @ to tag people, # to add a tag"></textarea>
        <div class="atbar"></div>
        <div class="spn-grp" hidden><p>Tag a group (optional)</p><div></div><input type="hidden" name="taggroup" value=""></div>
        <div class="spn-snd"><p>Sound on your Spin</p><div>
          <button type="button" data-snd="on" class="on">🔊 Sound on</button><button type="button" data-snd="off">🔇 Sound off</button>
        </div><input type="hidden" name="muted" value=""></div>
        <label class="spn-ok"><input type="checkbox" name="facesok"><span>Other people are in this Spin, and they all said OK</span></label>
        <button type="submit" class="spn-go">Post Spin</button>
        <button type="button" class="spn-alt" data-spn-maker>Back to the maker</button>
        <p class="spn-fine">Stays until you delete it. Only post video you have the right to share.</p>
      </form></div>`;
    const form = newEl.querySelector('form');
    /* the @ and # pickers, and TAG A GROUP (4 Oct 2026): the open groups this person is in */
    try { if (P().watchAt) P().watchAt(form.querySelector('textarea'), form.querySelector('.atbar')); } catch (_) {}
    if (P().myOpenGroups) P().myOpenGroups().then((gs) => {
      if (!gs.length) return;
      const wrap = form.querySelector('.spn-grp'), box = wrap.querySelector('div'), inp = wrap.querySelector('input');
      const paint = () => { box.innerHTML = gs.map((g) => `<button type="button" data-tg="${esc(g.id)}" class="${inp.value === g.id ? 'on' : ''}">${esc(g.name)}</button>`).join(''); };
      box.addEventListener('click', (e) => { const b = e.target.closest('[data-tg]'); if (!b) return; inp.value = inp.value === b.getAttribute('data-tg') ? '' : b.getAttribute('data-tg'); paint(); });
      paint(); wrap.hidden = false;
    }, () => {});
    form.querySelectorAll('[data-snd]').forEach((b) => b.addEventListener('click', () => {
      form.querySelectorAll('[data-snd]').forEach((x) => x.classList.toggle('on', x === b));
      form.querySelector('[name=muted]').value = b.getAttribute('data-snd') === 'off' ? '1' : '';
    }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const caption = form.querySelector('textarea').value.trim(), muted = form.querySelector('[name=muted]').value === '1';
      const okFaces = form.querySelector('[name=facesok]').checked;
      const f = picked, mu = pickedMusic; if (!f) return;
      form.querySelector('.spn-go').disabled = true;
      const tagGroup = form.querySelector('[name=taggroup]').value || '';
      leaveNew(); upload(f, caption, muted, mu, okFaces, tagGroup);
    });
  }
  document.addEventListener('click', (e) => {
    if (newEl && e.target.closest('[data-spn-close]')) { e.preventDefault(); leaveNew(); }
    if (newEl && e.target.closest('[data-spn-longer]')) { e.preventDefault(); leaveNew(); setTimeout(askLonger, 260); return; }
    if (newEl && e.target.closest('[data-spn-maker]')) { e.preventDefault(); leaveNew(); setTimeout(openMaker, 260); }
  });

  /* ---- uploading, with a pill that says how it's going ---- */
  let pill = null;
  function pillSay(html, onTap) {
    if (!pill) { pill = document.createElement('div'); pill.className = 'sp-pill'; document.body.appendChild(pill); pill.addEventListener('click', () => { if (pill && pill._tap) pill._tap(); }); }
    pill.innerHTML = html; pill._tap = onTap || null;
  }
  function pillGone(ms) { const p = pill; setTimeout(() => { if (pill === p && p) { p.remove(); pill = null; } }, ms || 0); }
  let tusReady = null;
  function loadTus() {
    if (window.tus) return Promise.resolve(window.tus);
    if (!tusReady) tusReady = new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = TUS_LIB; s.async = true;
      s.onload = () => (window.tus ? ok(window.tus) : no(new Error('no tus'))); s.onerror = () => { tusReady = null; no(new Error('load')); };
      document.head.appendChild(s);
    });
    return tusReady;
  }
  /* THE ORIGINAL GOES UP (v184, 5 Oct 2026). A member's Spin came out choppy: 389 frames where there were about
     465. The re-make on the phone was losing one frame in six, and the video host then evened what was left out to
     25 a second. So the phone no longer re-makes a normal video at all; the video host does that on real servers
     and keeps every frame. Only a very big file (over SHRINK_OVER) is still re-made here to get it up at all, and
     then the result is counted: if it kept under 97% of the frames, it is thrown away and the original goes up. */
  const SHRINK_OVER = 80 * 1024 * 1024, HOST_MAX = 200 * 1024 * 1024;
  async function framesIn(M, blob, upTo) {
    try {
      const inp = new M.Input({ source: new M.BlobSource(blob), formats: M.ALL_FORMATS });
      const vt = await inp.getPrimaryVideoTrack(); if (!vt) return 0;
      const st = await vt.computePacketStats();
      const secs = Math.min(Number(await vt.computeDuration()) || 0, upTo || 1e9);
      return Math.round((Number(st.averagePacketRate) || 0) * secs);
    } catch (_) { return 0; }
  }
  async function shrink(file, onP) {
    if (!('VideoEncoder' in window) || file.size <= SHRINK_OVER) return file;
    try {
      const M = await import(MB_LIB);
      const input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
      const vt = await input.getPrimaryVideoTrack(); if (!vt) return file;
      const w = vt.displayWidth, h = vt.displayHeight, short = Math.min(w, h);
      const size = short > 720 ? (w <= h ? { width: 720 } : { height: 720 }) : {};
      const end = MAX_S;
      const output = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
      const conv = await M.Conversion.init({ input, output, video: Object.assign({ codec: 'avc', bitrate: 4000000 }, size), audio: { codec: 'aac', bitrate: 128000 }, trim: { start: 0, end }, showWarnings: false });
      if (!conv.isValid || (conv.discardedTracks || []).length) return file;
      conv.onProgress = (p) => onP && onP(p);
      await conv.execute();
      const buf = output.target.buffer;
      if (!buf || buf.byteLength < 1000 || buf.byteLength >= file.size) return file;
      const small = new File([buf], 'spin.mp4', { type: 'video/mp4' });
      /* count the frames before trusting it */
      const had = await framesIn(M, file, end), got = await framesIn(M, small, end);
      const kept = had > 0 && got > 0 ? got / had : 0;
      if (kept < 0.97 && file.size <= HOST_MAX) return file;      /* it lost frames (or couldn't be counted): send the real one */
      return small;
    } catch (_) { return file; }
  }
  /* IT UPLOADS IN THE BACKGROUND (v185, Mike: "they don't want to sit there and watch it ... really over confirm
     that they did the right thing ... then you get the notification, you click view, just like how Facebook and
     Instagram does it"). No bar, no percentages. One card says they did it and can keep browsing; one card when it
     is live, with Watch it; one card if it didn't work. The upload only lives while the Porch page is open, so the
     browser asks before they leave it mid-upload. */
  let card = null, cardT = 0;
  function cardGone() { clearTimeout(cardT); if (card) { card.remove(); card = null; } }
  function cardSay(o) {
    cardGone();
    card = document.createElement('div'); card.className = 'sp-card' + (o.bad ? ' bad' : ''); card.setAttribute('role', 'status');
    card.innerHTML = `<button type="button" class="sc-x" data-sc-x aria-label="Close">✕</button><b>${o.title}</b><p>${o.text}</p>` +
      (o.go ? `<div class="sc-btns"><button type="button" class="go" data-sc-go>${o.go}</button><button type="button" data-sc-x>${o.later || 'Later'}</button></div>` : '');
    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-sc-go]')) { const f = o.onGo; cardGone(); if (f) f(); return; }
      if (e.target.closest('[data-sc-x]')) cardGone();
    });
    document.body.appendChild(card);
    if (o.ms) cardT = setTimeout(cardGone, o.ms);
  }
  window.addEventListener('beforeunload', (e) => { if (uploading) { e.preventDefault(); e.returnValue = ''; } });
  const spinFailed = (why) => { uploading = false; cardSay({ bad: true, title: "😕 Your Spin didn't go up", text: esc(why) + ' Nothing was posted. You can try it again.' }); refreshRows(); };
  async function upload(file, caption, muted, music, okFaces, tagGroup) {
    uploading = true;
    cardSay({ title: '🎉 You did it!', text: "Your Spin is on its way up. You don't have to wait here. Keep hanging out on the Porch and we'll tell you the second it's ready to watch.", ms: 9000 });
    file = await shrink(file);
    const [tus, made] = await Promise.all([loadTus().catch(() => null), callSpins({ action: 'start', caption, muted, bytes: file.size, music: music ? { id: music.id, name: music.name, by: music.by } : null, tag_group: tagGroup || undefined })]);
    if (made.error || !tus) return spinFailed(made.error || "The uploader couldn't load.");
    const up = new tus.Upload(file, {
      endpoint: TUS, retryDelays: [0, 3000, 5000, 10000, 20000], chunkSize: 8 * 1024 * 1024,
      headers: { AuthorizationSignature: made.signature, AuthorizationExpire: String(made.expire), VideoId: made.guid, LibraryId: String(made.library) },
      metadata: { filetype: file.type || 'video/mp4', title: 'spin' },
      onError: () => spinFailed('The upload stopped. Check your connection.'),
      onSuccess: () => waitReady(made.id, 0, okFaces)
    });
    up.start();
  }
  function waitReady(id, tries, okFaces) {
    setTimeout(async () => {
      const r = await callSpins({ action: 'done', id, faces_ok: !!okFaces });
      if (r.status === 'ready') {
        uploading = false;
        try { if (window.RMSound && window.RMSound.pop) window.RMSound.pop(); } catch (_) {}
        cardSay({ title: '✅ Your Spin is live!', text: 'It uploaded and it looks good. Everybody on the Porch can see it now.', go: 'Watch it', later: 'Later', ms: 45000,
          onGo: async () => { const d = await P().rest('porch_spins?id=eq.' + id + '&select=' + COLS); if (d[0]) openPlayer([d[0]], 0); } });
        refreshRows(); return;
      }
      if (r.status === 'failed' || tries > 120) return spinFailed(r.error || "That video didn't work.");
      waitReady(id, tries + 1, okFaces);
    }, tries < 5 ? 2000 : 4000);
  }

  async function refreshRows(keep) {
    if (keep !== true) order = null;      /* something was added or taken away: shuffle again */
    paintRail();
    document.querySelectorAll('[data-sp-grid]').forEach((el) => profileGrid(el, el.dataset.spGrid));
  }

  /* ---- taps on the rows (Porch and profiles) ---- */
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-sp-make]') && !e.target.closest('.sp')) { e.preventDefault(); e.stopPropagation(); start(); return; }
    const t = e.target.closest('[data-sp-open]'); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    const list = sets.get(t.getAttribute('data-sp-open')) || [];
    const l = list[Number(t.getAttribute('data-sp-i'))]; if (!l) return;
    if (l.status !== 'ready') {
      say(l.status === 'failed' ? "That one didn't work. Deleting it so you can try again." : 'Still processing. Give it a minute.');
      if (l.status === 'failed' && l.user_id === meId()) callSpins({ action: 'delete', id: l.id }).then(refreshRows);
      return;
    }
    const ready = list.filter((x) => x.status === 'ready');
    jcOpen(l).then((ok) => { if (!ok) openPlayer(ready, ready.indexOf(l)); });
  }, true);

  /* ---- the SPINS button on the rail: newest Spins, or the maker if there are none ---- */
  async function openLatest() {
    let list = [];
    try { list = await latest(0); } catch (_) {}
    if (!list.length) { say('No Spins yet. Give it a spin!'); return start(); }
    openPlayer(list, 0);
  }
  /* a link: ?spin=<id> (and from an alert: the Spin's post, maybe a comment) */
  /* KEEP SWIPING (3 Oct 2026, Mike: "when you click a spin in the normal feed I think it should
     let you keep swiping spins"). The one they tapped plays first; the latest Spins line up
     behind it. Same for a Spin opened from a link or a message. */
  /* v5.19: a Joe & Charlie Spin plays as their Big Book study, in part order (assets/jc-profile.js) */
  async function jcOpen(l, then) {
    try { return !!(window.RMJoeCharlie && window.RMJoeCharlie.openFromSpin && await window.RMJoeCharlie.openFromSpin(l, then)); } catch (_) { return false; }
  }
  async function andMore(first) {
    let rest = [];
    try { rest = await latest(0); } catch (_) {}
    return [first].concat(rest.filter((l) => l.id !== first.id));
  }
  async function openById(id, commentId) {
    try {
      const d = await P().rest('porch_spins?id=eq.' + id + '&select=' + COLS);
      if (!d[0]) return say('That Spin is gone.');
      if (await jcOpen(d[0], commentId ? () => P().openCommentsFor(d[0].post_id, null, commentId) : null)) return;
      openPlayer(await andMore(d[0]), 0, commentId ? () => P().openCommentsFor(d[0].post_id, null, commentId) : null);
    } catch (_) { say("That Spin didn't load."); }
  }
  async function openPost(postId, commentId) {
    try {
      const d = await P().rest('porch_spins?post_id=eq.' + postId + '&select=' + COLS);
      if (!d[0]) return say('That Spin is gone.');
      if (await jcOpen(d[0], commentId ? () => P().openCommentsFor(postId, null, commentId) : null)) return;
      openPlayer(await andMore(d[0]), 0, commentId ? () => P().openCommentsFor(postId, null, commentId) : null);
    } catch (_) { say("That Spin didn't load."); }
  }

  /* RESPIN FROM THE FEED (v3.12, 13 Dec 2026): the Respin pill under a Spin on the Porch. Same as the Respin
     button in the player. Answers true (respun), false (taken off), or null (didn't go through). */
  async function respin(id) {
    if (!meId() || !/^[0-9a-f-]{36}$/.test(String(id))) return null;
    try {
      const have = await P().rest('porch_respins?user_id=eq.' + meId() + '&spin_id=eq.' + id + '&select=spin_id');
      if (have.length) { await P().rest('porch_respins?user_id=eq.' + meId() + '&spin_id=eq.' + id, { method: 'DELETE' }); respun.delete(id); say('Taken off your Sober Spins.'); refreshRows(); return false; }
      await P().rest('porch_respins', { method: 'POST', body: { user_id: meId(), spin_id: id } });
      respun.add(id); say("Respun! It's on your Sober Spins now."); refreshRows(); return true;
    } catch (err) {
      say(err && (err.status === 403 || err.status === 401) ? 'Confirm your email first, then you can Respin.' : "That didn't go through.");
      return null;
    }
  }

  /* a Facebook reel shared in from the phone's Share menu, as a Spin (the Porch asks Post or Spin first) */
  async function shareFb(url, caption) {
    say('Adding it to Sober Spins…');
    const r = await callSpins({ action: 'fb', url: String(url || ''), caption: String(caption || '') });
    if (r.error || !r.id) { cardSay({ bad: true, title: "😕 That reel didn't go up", text: esc(r.error || "That didn't go through.") + ' Nothing was posted.' }); return; }
    try { if (window.RMSound && window.RMSound.pop) window.RMSound.pop(); } catch (_) {}
    cardSay({ title: '✅ Your Spin is live!', text: 'That Facebook reel is in Sober Spins now.', go: 'Watch it', later: 'Later', ms: 45000,
      onGo: async () => { const d = await P().rest('porch_spins?id=eq.' + r.id + '&select=' + COLS); if (d[0]) openPlayer([d[0]], 0); } });
    refreshRows();
  }

  /* A SERIES (v4.80, 27 Dec 2026, Mike approved the Joe & Charlie profile mockup): one account's Spins in a set order
     (Joe & Charlie's Big Book study parts). Only that list, swipe up = the next part, an end card past the last one
     ("Part N drops tomorrow at 8 AM"), a PART N label on each. The spot you're at (part + seconds) is handed back
     through onPos every few seconds and when the player closes (X or the phone's back button), then onClose runs.
     openSeries(list, startIndex, { startAt, endText, endSub, onPos(item, seconds), onClose() }) */
  let series = null;
  function seriesSave(s0, force) {
    if (!s0 || !s0.onPos || !sp) return;
    const i = current(), l = spList[i]; if (!l) return;
    const v = sp.querySelector(`[data-sp-item="${i}"] video`); const t = v ? v.currentTime || 0 : 0;
    const now = Date.now(); if (!force && now - (s0.savedAt || 0) < 5000) return;
    s0.savedAt = now; s0.onPos(l, t);
  }
  function seriesStart(i) {
    const s0 = series, v = sp && sp.querySelector(`[data-sp-item="${i}"] video`);
    if (v && s0.startAt > 1) {
      const go = () => { try { v.currentTime = s0.startAt; } catch (_) {} };
      if (v.readyState >= 1) go(); else v.addEventListener('loadedmetadata', go, { once: true });
    }
    sp.querySelectorAll('[data-sp-item] video').forEach((x) => x.addEventListener('timeupdate', () => { if (series === s0) seriesSave(s0, false); }));
  }
  async function openSeries(list, start, opts) {
    closePlayer();
    series = Object.assign({ savedAt: 0 }, opts || {});
    await openPlayer(list, start || 0);
    if (!sp) series = null;
  }

  window.PorchSpins = { openSeries, bumpPass: (id) => { passN.set(id, (passN.get(id) || 0) + 1); if (sp) spList.forEach((x, k) => { if (x.id === id) paintSide(k); }); }, fbWatch, paintRail, profileGrid, openLatest, openById, openPost, start, startWith, refreshRows, askLonger, shareFb, respin, fbInline };
})();
