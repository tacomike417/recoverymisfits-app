/* ==========================================================================
   THE CREW'S PROFILES (v4.81, 28 Dec 2026). Mike approved every mockup on 27 Dec
   (fellowship/profile-mockups/<name>/index.html; decisions in fellowship/jan1-plan.txt, "CREW PROFILES").
   Each Fellowship of the Misfit handle gets its OWN page, built around what that character is there to do:

     @wildbill  big hero, "Here for", today's Big Book line over his latest reel, the month's lines
     @doc       black and white typewriter page, today's card, the wall of his cards
     @lois      purple influencer page: ring picture, highlight bubbles, her posts
     @silky     hospital ID badge + chart, prescription-pad notes
     @ebster    The Messenger: counters, "Got a God shot?", the polaroid wall
     @sisteriggy Sister Iggy's Recruiting Office (sepia): the nun box, this week's poster, High five, coming orders
     @aa3       The Man on the Bed: the service sheet, counters, From the Porch, slogan cards
     @godsquad  glowing gold: he never posts, so the page is his latest comments and where he left them

   Same idea as Jaywalker's and Joe & Charlie's pages (feed/porch.html, openProfile): the Porch draws the normal
   profile first, then hands the page here. The real Friend/Message row is MOVED in (not copied), the real bio, wall
   line and friends strip go underneath, and every post opens the same way it does anywhere else (data-openpost).
   Nobody else's profile comes through this file.

   HARD RULE (Mike, 27 Dec): never make up words for Wild Bill or Doc. Their pages only ever show what they
   actually posted, plus "Trust God. Clean house. Help others." (Doc's bio, Mike confirmed).
   NO ZEROS: a count under 2 is never shown as a number.

   RMCrew.has(handle)            is this one of the eight
   RMCrew.render(page, ctx)      ctx = { m: member row, uid, posts: postsFor(uid), mine: it's my own page }
   RMCrew.clear(page)            takes the crew look back off the page (the next profile is somebody else's)
   RMCrew.iggyHF()               the "High five Sister Iggy" banner (her profile + her poster posts on the Porch)
   ========================================================================== */
(function () {
  "use strict";
  if (window.RMCrew) return;
  var CDN = "https://vz-e533a6c3-9fe.b-cdn.net";
  var A = "/assets/house/", AV = "?v=1";
  var MONTH = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  var MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var SPIN_COLS = "id,user_id,post_id,video_guid,caption,muted,status,pinned,length_s,width,height,resolutions,music,created_at,expires_at,tag_group_id,views,fb_id,thumb_url,passable";
  var CREW = ["wildbill", "doc", "lois", "silky", "ebster", "sisteriggy", "aa3", "godsquad"];   /* v5.25: Sister Iggy's handle is @sisteriggy (her pictures and page look keep the short name) */
  /* Sister Iggy's weekly orders, in order, recycled (fellowship/sister-iggy-orders.txt) */
  var ORDERS = ["go to a meeting","get a sponsor","call your sponsor","get a home group","make the coffee","read the Big Book","raise your hand","pick up a chip","get phone numbers","set up chairs","share in a meeting","stay for the meeting after the meeting","work the steps","welcome the new guy","make the coffee","greet at the door","pray in the morning","say thanks at night","go to 90 meetings in 90 days","chair a meeting","take a commitment","clean up after","call a newcomer","go to a business meeting","do service","keep coming back"];

  function P() { return window.Porch; }
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function br(x) { return esc(x).replace(/\n/g, "<br>"); }
  function pic(x) { var p = P(); return p && p.pic ? p.pic(x) : x; }
  function etDay(d) { try { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(d ? new Date(d) : new Date()); } catch (e) { return (d ? new Date(d) : new Date()).toISOString().slice(0, 10); } }
  function md(d) { var p = etDay(d).split("-"); return MON[Number(p[1]) - 1] + " " + Number(p[2]); }
  function isToday(d) { return etDay(d) === etDay(); }
  function unquote(t) { return String(t || "").trim().replace(/^[\u201c\u201d"'\u2018]+/, "").replace(/[\u201c\u201d"'\u2019]+$/, "").trim(); }
  function cmt(id) { var n = 0; try { n = Number(P().commentCount(id)) || 0; } catch (e) {} return n >= 2 ? "\ud83d\udcac " + n + " \u00b7 " : ""; }
  function meta(p) { return cmt(p.id) + md(p.created_at); }
  function own(ctx) { return (ctx.posts || []).filter(function (p) { return p.user_id === ctx.uid && !p.reshare_of && !p.wall_of; }); }
  function hasPic(p) { return !!(p.photo_paths && p.photo_paths.length); }
  function img1(p) { return esc(pic(p.photo_paths[0])); }

  /* ------------------------------------------------------------------ the looks */
  var F = "/assets/fonts/";
  var css = document.createElement("style");
  css.textContent = [
    "@font-face{font-family:Bangers;src:url(" + F + "bangers-400.ttf) format('truetype');font-display:swap}",
    "@font-face{font-family:'CW Poppins';font-weight:400;src:url(" + F + "poppins-400.woff2) format('woff2');font-display:swap}",
    "@font-face{font-family:'CW Poppins';font-weight:600;src:url(" + F + "poppins-600.woff2) format('woff2');font-display:swap}",
    "@font-face{font-family:'CW Poppins';font-weight:800;src:url(" + F + "poppins-800.ttf) format('truetype');font-display:swap}",
    "@font-face{font-family:'CW Bask';font-style:italic;src:url(" + F + "libre-baskerville-400i.woff2) format('woff2');font-display:swap}",
    "@font-face{font-family:'CW Elite';src:url(" + F + "special-elite-400.woff2) format('woff2');font-display:swap}",
    "@font-face{font-family:'CW Caveat';src:url(" + F + "caveat-600.woff2) format('woff2');font-display:swap}",
    "@font-face{font-family:'CW Apple';src:url(" + F + "homemade-apple-400.woff2) format('woff2');font-display:swap}",
    "@font-face{font-family:'CW Courier';font-weight:400;src:url(" + F + "courier-prime-400.woff2) format('woff2');font-display:swap}",
    "@font-face{font-family:'CW Marker';src:url(" + F + "permanent-marker-400.woff2) format('woff2');font-display:swap}",
    "@font-face{font-family:'CW Alfa';src:url(" + F + "alfa-slab-one-400.woff2) format('woff2');font-display:swap}",
    "@font-face{font-family:'CW Oswald';font-weight:500;src:url(" + F + "oswald-500.woff2) format('woff2');font-display:swap}",
    "@font-face{font-family:'CW Oswald';font-weight:700;src:url(" + F + "cand-oswald-700.woff2) format('woff2');font-display:swap}",
    "@font-face{font-family:'CW Kalam';src:url(" + F + "kalam-400.woff2) format('woff2');font-display:swap}",
    "@font-face{font-family:'CW Corm';font-style:italic;src:url(" + F + "cormorant-garamond-600i.woff2) format('woff2');font-display:swap}",

    /* shared frame: the cover becomes the hero (the back button stays in it), the normal name row is hidden,
       the real buttons sit in .cw-btns, everything the site normally shows goes in the dark .cw-tail */
    ".page.crew{--cwbg:#0f0e0c;background:var(--cwbg);padding-bottom:0!important;display:flex;flex-direction:column}",
    ".page.crew>*{flex:none;width:100%}.page.crew>.cw-tail{flex:1 0 auto}",
    ".page.crew>.pahead{display:none}",
    ".page.crew>.pcover{height:300px;background-position:center 30%;background-size:cover;max-width:560px;margin:0 auto}",
    ".page.crew>.pcover::after{background:linear-gradient(180deg,transparent 40%,var(--cwbg) 100%)}",
    ".cw{font-family:'CW Poppins',Poppins,Arial,sans-serif;max-width:560px;margin:0 auto;text-align:left;box-sizing:border-box}",
    ".cw *{box-sizing:border-box}.cw h1,.cw h2,.cw p{margin:0}",
    ":where(.cw) button{font:inherit;color:inherit;cursor:pointer}",
    ".cw-who{position:absolute;left:16px;right:16px;bottom:14px;z-index:2;text-align:left}",
    ".cw-who h1{margin:0}",
    ".cw-btns{padding:8px 14px 0}.cw-btns:empty{display:none}",
    ".cw-btns .pa-btns{margin:0;max-width:none!important;display:flex}.cw-btns .fwrap{display:flex!important;gap:8px;width:100%!important}",
    ".cw-btns .fol{flex:1!important;min-width:0!important;margin:0;justify-content:center;height:38px;min-height:38px!important;padding:0 10px!important;font:600 13px 'CW Poppins',Poppins,Arial,sans-serif;border-radius:12px;box-shadow:none}",
    ".cw-btns .fol svg{width:16px;height:16px}",
    ".cw-open{display:block;width:100%;padding:0;border:0;background:none;text-align:inherit}",
    ".cw-tail{background:#0f0e0c;margin-top:26px;padding-bottom:calc(var(--railh,170px) + 24px)}",
    ".cw-tail>.cw-tin{max-width:560px;margin:0 auto}",
    ".cw-tail .pa-body{border-top:0;margin-top:0;padding-top:12px;padding-bottom:10px}",
    ".cw-tail .cw-th{margin:8px 14px 8px;font:800 11px Arial,sans-serif;letter-spacing:.14em;color:#a89a80}",
    ".cw-tail .grid{padding:0 2px}",
    "@media (min-width:1024px){.cw-tail .grid{grid-template-columns:repeat(3,1fr)!important}}",

    /* ---- WILD BILL */
    ".page.crew-wildbill{--cwbg:#120d08}",
    ".crew-wildbill .cw{color:#eaf4f1}",
    ".crew-wildbill .cw-who h1{font:400 46px/.9 Bangers,Impact,sans-serif;letter-spacing:2px;color:#fff;text-shadow:0 3px 10px #000}",
    ".crew-wildbill .cw-who .h{font-size:12px;color:#f2b552;font-weight:800;letter-spacing:1.5px;margin-top:4px;font-family:'CW Poppins',Arial,sans-serif}",
    ".crew-wildbill .cw-btns{padding-top:6px}.crew-wildbill .cw-btns .fol{background:#1d160e;border:1px solid #3a2c1a;color:#eaf4f1}",
    ".crew-wildbill .cw-btns .fol:first-child{background:#f2b552;color:#1a1006;border:0}",
    ".wb-why{margin:14px 14px 0;font-size:13px;line-height:1.5;color:#e8dcc4}.wb-why b{color:#f2b552}",
    ".wb-today{display:block;width:calc(100% - 24px);margin:14px 12px 0;padding:0;border-radius:20px;overflow:hidden;position:relative;background:#000;border:2px solid #f2b552;min-height:420px;text-align:left}",
    ".wb-today .bg{position:absolute;inset:0;background:#000 center/cover;opacity:.55}",
    ".wb-snd{position:absolute;top:10px;right:10px;background:rgba(0,0,0,.6);border-radius:999px;font-size:11px;font-weight:600;padding:4px 10px;color:#eaf4f1;z-index:1}",
    ".wb-tq{position:relative;min-height:420px;display:flex;flex-direction:column;justify-content:center;padding:44px 26px 26px}",
    ".wb-tl{font-size:11px;font-weight:800;letter-spacing:2px;color:#f2b552;text-shadow:0 1px 6px #000}",
    ".wb-q{font:italic 400 23px/1.35 'CW Bask','Libre Baskerville',Georgia,serif;margin-top:10px;text-shadow:0 2px 8px #000;color:#eaf4f1}",
    ".wb-q.long{font-size:18px}",
    ".wb-pg{margin-top:12px;font-size:12px;font-weight:600;color:#d9c9a6;text-shadow:0 1px 6px #000}",
    ".wb-sec{display:flex;justify-content:space-between;align-items:baseline;padding:18px 14px 8px}",
    ".wb-sec b{font-size:14px;font-weight:800}.wb-sec span{font-size:11px;color:#a89a80}",
    ".wb-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;padding:0 12px}",
    ".wb-tile{aspect-ratio:9/14;border-radius:10px;border:0;background:#1d160e center/cover;padding:8px;display:flex;flex-direction:column;justify-content:space-between;text-align:left;overflow:hidden;min-width:0}",
    ".wb-tile i{font:italic 400 10.5px/1.35 'CW Bask','Libre Baskerville',Georgia,serif;color:#eaf4f1;display:-webkit-box;-webkit-line-clamp:9;-webkit-box-orient:vertical;overflow:hidden}",
    ".wb-tile s{text-decoration:none;font-size:9.5px;color:#f2b552;font-weight:800}",
    ".wb-tile.soon{background:#1d160e;border:1px dashed #3a2c1a;align-items:center;justify-content:center;text-align:center;font-size:10.5px;color:#a89a80;cursor:default}",

    /* ---- DOC */
    ".page.crew-doc{--cwbg:#000}",
    ".page.crew-doc>.pcover{height:330px;background-position:center 20%;filter:grayscale(.25)}",
    ".page.crew-doc>.pcover::after{background:linear-gradient(180deg,transparent 45%,#000 100%)}",
    ".crew-doc .cw{color:#eee;font-family:'CW Elite','RM Type','Special Elite',monospace}",
    ".dc-who{padding:0 16px;margin-top:-58px;position:relative;z-index:2}",
    ".dc-who h1{font:400 44px/1.15 'CW Elite','RM Type',monospace;letter-spacing:4px;color:#fff}",
    ".dc-who div{font-size:13px;color:#bbb;margin-top:2px}",
    ".crew-doc .cw-btns{padding-top:12px}.crew-doc .cw-btns .fol{border:1px solid #444;border-radius:4px;background:#000;color:#eee;font:400 13px 'CW Elite','RM Type',monospace}",
    ".crew-doc .cw-btns .fol:first-child{background:#fff;color:#000;border:0}",
    ".dc-bio{margin:18px 16px 0;font-size:15px;color:#ddd}.dc-bio b{font-weight:normal;color:#888}",
    ".dc-sec{padding:22px 16px 10px;font-size:12px;color:#888;letter-spacing:2px}",
    ".dc-cards{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 12px}",
    ".dc-card{aspect-ratio:1;background:#0b0b0b;border:1px solid #222;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:12px;color:#f2f2f2;min-width:0;overflow:hidden;font-family:'CW Elite','RM Type',monospace!important}",
    ".dc-card p{font-size:17px;line-height:1.45;max-width:100%;overflow-wrap:anywhere}",
    ".dc-card small{margin-top:10px;font-size:9px;color:#777;letter-spacing:1px}",
    ".dc-card.big{grid-column:1/3;aspect-ratio:auto;padding:34px 16px}.dc-card.big p{font-size:26px}",
    ".dc-card.pic{padding:0;position:relative}.dc-card.pic img{width:100%;height:100%;object-fit:cover;display:block}.dc-card.big.pic img{height:auto}",
    ".dc-card.pic small{position:absolute;left:0;right:0;bottom:6px;margin:0;text-shadow:0 1px 3px #000;color:#bbb}",
    ".dc-card.wait{border-style:dashed;border-color:#333;cursor:default}.dc-card.wait p{color:#8a8a8a}",

    /* ---- LOIS */
    ".page.crew-lois{--cwbg:#110818;background:linear-gradient(180deg,#2a1240 0,#170a24 420px,#110818 780px)}",
    ".page.crew-lois>.pcover{height:46px;background:none!important}.page.crew-lois>.pcover::after{display:none}",
    ".crew-lois .cw{color:#fff}",
    ".lo-head{display:flex;align-items:center;gap:16px;padding:6px 16px 0}",
    ".lo-ring{width:96px;height:96px;border-radius:50%;padding:4px;background:conic-gradient(#ff5fa2,#b06bff,#ffb86b,#ff5fa2);flex:none;box-shadow:0 0 22px rgba(255,95,162,.45),0 0 44px rgba(176,107,255,.3)}",
    ".lo-ring div{width:100%;height:100%;border-radius:50%;border:3px solid #2a1240;background:#24103a center/cover}",
    ".lo-nm h1{font-size:22px;font-weight:800;line-height:1.2}.lo-nm .h{font-size:12px;color:#d7b8ff}",
    ".lo-stats{display:flex;gap:16px;margin-top:6px;font-size:12px;color:#e9dcff;flex-wrap:wrap}.lo-stats:empty{display:none}.lo-stats b{color:#fff}",
    ".lo-stats .pa-stats{display:contents}.lo-stats .pa-stats>*{display:inline;background:none;border:0;padding:0;margin:0;color:#e9dcff;font:400 12px 'CW Poppins',Arial,sans-serif;min-width:0}",
    ".lo-stats .pa-stats b{font:600 12px 'CW Poppins',Arial,sans-serif;color:#fff;margin-right:4px;display:inline}.lo-stats .pa-stats small{font:400 12px 'CW Poppins',Arial,sans-serif;color:#e9dcff;display:inline}.lo-stats .pa-stats .pa-vw{display:none}",
    ".lo-bio{padding:12px 16px 0;font-size:13.5px;line-height:1.5}",
    ".lo-tag{display:inline-block;margin-top:6px;background:#3b1d5c;border:1px solid #6b3fa0;border-radius:999px;padding:2px 10px;font-size:11px;color:#e3c9ff}",
    ".crew-lois .cw-btns{padding:12px 16px 0}.crew-lois .cw-btns .fol{background:#3b1d5c;border:0;border-radius:10px;color:#fff}",
    ".crew-lois .cw-btns .fol:first-child{background:linear-gradient(90deg,#ff5fa2,#b06bff);color:#fff}",
    ".lo-hl{display:flex;gap:14px;padding:16px 16px 4px;overflow-x:auto;scrollbar-width:none}.lo-hl::-webkit-scrollbar{display:none}",
    ".lo-hl div{text-align:center;font-size:10.5px;color:#e3c9ff;flex:none}",
    ".lo-hl i{display:flex;width:58px;height:58px;border-radius:50%;border:2px solid #6b3fa0;align-items:center;justify-content:center;font-style:normal;font-size:22px;background:#24103a;margin-bottom:4px}",
    ".lo-post{display:block;width:calc(100% - 24px);margin:14px 12px 0;padding:0;background:#1d0e2e;border-radius:18px;overflow:hidden;border:1px solid #3b1d5c;text-align:left}",
    ".lo-post img{width:100%;height:330px;object-fit:cover;display:block}",
    ".lo-cap{padding:10px 12px 12px;font-size:13.5px;line-height:1.45;color:#fff}.lo-cap b{color:#ff8fc0;font-weight:800}",
    ".lo-cap .meta{margin-top:6px;font-size:11px;color:#b9a0d6}",
    ".lo-sec{padding:18px 14px 8px;font-size:13px;font-weight:800}",
    ".lo-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;padding:0 12px}",
    ".lo-t{aspect-ratio:4/5;border-radius:8px;border:0;padding:0;background:#24103a center/cover;position:relative;overflow:hidden;min-width:0}",
    ".lo-t span{position:absolute;left:5px;right:5px;bottom:5px;font-size:9.5px;font-weight:600;text-shadow:0 1px 3px #000;line-height:1.25;color:#fff;text-align:left;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
    ".lo-t.card{background:linear-gradient(160deg,#8e4bd6,#5b2a9a);display:flex;align-items:center;justify-content:center;text-align:center;padding:8px;font:600 21px/1.05 'CW Caveat','RM Hand',cursive;color:#fff6e0}",
    ".lo-t.card em{font-style:normal;display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden}.lo-t.card.sm{font-size:16px}",
    ".lo-t.wait{cursor:default;opacity:.92}",

    /* ---- SILKY */
    ".page.crew-silky{--cwbg:#e9efe9}",
    ".page.crew-silky>.pcover{height:230px;background-position:center 15%;filter:sepia(.2)}.page.crew-silky>.pcover::after{display:none}",
    ".crew-silky .cw{color:#1d2a2a}",
    ".sk-badge{margin:-46px 14px 0;position:relative;z-index:2;background:#fff;border-radius:14px;box-shadow:0 6px 18px rgba(0,0,0,.25);display:flex;overflow:hidden}",
    ".sk-badge .stripe{width:12px;background:#1f8a70;flex:none}.sk-badge .in{display:flex;gap:12px;align-items:center;padding:12px;min-width:0}",
    ".sk-badge .av{width:64px;height:64px;border-radius:8px;background:#dfe7e2 center/cover;flex:none}",
    ".sk-badge h1{font-size:19px;font-weight:800;line-height:1.3}",
    ".sk-badge .r{font:400 11.5px/1.4 'CW Courier','Courier New',monospace;color:#4b5f5a}",
    ".crew-silky .cw-btns{padding:12px 14px 0}.crew-silky .cw-btns .fol{background:#fff;border:1px solid #c9d6d0;border-radius:10px;color:#1d2a2a}",
    ".crew-silky .cw-btns .fol:first-child{background:#1f8a70;color:#fff;border:0}",
    ".sk-chart{margin:14px 14px 0;background:#fff;border:1px solid #c9d6d0;border-radius:10px;font:400 12.5px 'CW Courier','Courier New',monospace}",
    ".sk-chart div{display:flex;border-bottom:1px solid #e1e8e4;padding:7px 10px}.sk-chart div:last-child{border:0}",
    ".sk-chart b{width:96px;flex:none;color:#7a8c86;font-weight:400}",
    ".sk-sec{padding:18px 14px 8px;font-size:13px;font-weight:800;color:#1f8a70;letter-spacing:1px}",
    ".sk-rx{display:block;width:calc(100% - 28px);margin:0 14px 12px;background:#fffdf4;border:1px solid #d9d2b4;border-radius:6px;padding:14px 16px 12px;position:relative;box-shadow:0 2px 6px rgba(0,0,0,.08);transform:rotate(-.6deg);text-align:left;color:#222}",
    ".sk-rx:nth-of-type(even){transform:rotate(.5deg)}",
    ".sk-rx .hd{display:flex;justify-content:space-between;font:400 10px 'CW Courier','Courier New',monospace;color:#8a8160;border-bottom:1px dashed #d9d2b4;padding-bottom:6px}",
    ".sk-rx .big{font:400 34px/1 Georgia,serif;color:#1f8a70;margin-top:8px}",
    ".sk-rx .op{font:400 15px 'CW Apple','Homemade Apple',cursive;color:#283a7a;margin-top:2px}",
    ".sk-rx .q{display:block;font:400 16px/1.45 Georgia,serif;margin-top:8px;color:#222}",
    ".sk-rx img{display:block;width:100%;margin-top:8px;border-radius:3px}",
    ".sk-rx .src{margin-top:8px;font:400 10.5px 'CW Courier','Courier New',monospace;color:#8a8160}",
    ".sk-rx .sig{text-align:right;font:400 14px 'CW Apple','Homemade Apple',cursive;color:#283a7a;margin-top:6px}",
    ".sk-rx.wait{cursor:default}.sk-rx.wait .q{color:#8a8160;font-style:italic}",

    /* ---- EBSTER */
    ".page.crew-ebster{--cwbg:#14100c}",
    ".page.crew-ebster>.pcover{height:320px;background-position:center 20%}.page.crew-ebster>.pcover::after{background:linear-gradient(180deg,transparent 35%,#14100c 100%)}",
    ".crew-ebster .cw{color:#fff}",
    ".crew-ebster .cw-who{bottom:12px}.crew-ebster .cw-who h1{font:400 40px/1.15 'CW Marker','Permanent Marker',cursive;color:#ffd27a;text-shadow:0 3px 10px #000}",
    ".crew-ebster .cw-who div{font:600 12px 'CW Poppins',Arial,sans-serif;color:#f0d9b0}",
    ".crew-ebster .cw-btns .fol{background:#241b12;border:1px solid #4a3620;color:#fff}.crew-ebster .cw-btns .fol:first-child{background:#ffd27a;color:#1d1408;border:0}",
    ".eb-why{margin:14px 14px 0;font-size:13.5px;line-height:1.5;color:#f0e2c8}.eb-why b{color:#ffd27a}",
    ".eb-count{margin:14px 14px 0;display:flex;gap:8px}",
    ".eb-count div{flex:1;background:#241b12;border:1px solid #4a3620;border-radius:12px;padding:10px 4px;text-align:center;min-width:0}",
    ".eb-count b{display:block;font:400 24px/1.2 'CW Marker','Permanent Marker',cursive;color:#ffd27a}.eb-count span{font-size:10.5px;color:#cbb48c}",
    ".eb-ask{margin:14px 14px 0;border:2px dashed #ffd27a;border-radius:14px;padding:12px;font-size:13px;line-height:1.45;color:#fff}.eb-ask b{color:#ffd27a}",
    ".eb-ask button{display:block;width:100%;margin-top:8px;background:#241b12;border:0;border-radius:10px;padding:9px 11px;color:#9c8866!important;font-size:12.5px;text-align:left}",
    ".eb-sec{padding:18px 14px 6px;font:400 20px 'CW Marker','Permanent Marker',cursive;color:#ffd27a}",
    ".eb-wall{padding:4px 14px 0}",
    ".eb-pol{display:block;width:100%;background:#fbf6ea;color:#2a2118!important;padding:10px 10px 14px;border:0;border-radius:3px;box-shadow:0 6px 16px rgba(0,0,0,.45);margin-bottom:18px;text-align:left}",
    ".eb-pol:nth-child(odd){transform:rotate(-1.5deg)}.eb-pol:nth-child(even){transform:rotate(1.2deg)}",
    ".eb-pol img{width:100%;aspect-ratio:1;object-fit:cover;display:block;background:#e8dfc9}",
    ".eb-pol .t{font:600 22px/1.15 'CW Caveat','RM Hand',cursive;margin-top:8px;color:#1d1408}",
    ".eb-pol p{font-size:13px;line-height:1.5;margin-top:4px;white-space:pre-line;display:-webkit-box;-webkit-line-clamp:8;-webkit-box-orient:vertical;overflow:hidden}",
    ".eb-pol .m{font-size:11px;color:#7d6a50;margin-top:8px}",
    ".eb-pol.wait{cursor:default}.eb-pol .dev{width:100%;aspect-ratio:4/3;background:linear-gradient(160deg,#3a3026,#1d1711);display:flex;align-items:center;justify-content:center;font:400 30px 'CW Marker',cursive;color:#8a7350}",

    /* ---- SISTER IGGY */
    ".page.crew-iggy{--cwbg:#efe6d2}",
    ".page.crew-iggy>.pcover{height:280px;background-position:center 30%;filter:sepia(.35) contrast(1.05);border-bottom:6px solid #3a2414}.page.crew-iggy>.pcover::after{display:none}",
    ".ig-banner{background:#c0622b;color:#efe6d2;text-align:center;font:700 13px 'CW Oswald',Oswald,Arial,sans-serif;letter-spacing:4px;padding:7px;max-width:560px;margin:0 auto}",
    ".crew-iggy .cw{color:#2a1a0e}",
    ".ig-who{text-align:center;padding:14px 16px 0}",
    ".ig-who h1{font:400 34px/1 'CW Alfa','Alfa Slab One',serif;color:#3a2414;letter-spacing:1px}",
    ".ig-who .h{font:500 13px 'CW Oswald',Oswald,Arial,sans-serif;letter-spacing:2px;color:#c0622b;margin-top:4px}",
    ".crew-iggy .cw-btns{padding:12px 14px 0}.crew-iggy .cw-btns .fol{background:transparent;border:2px solid #3a2414;border-radius:4px;color:#2a1a0e;font:700 14px 'CW Oswald',Oswald,Arial,sans-serif;letter-spacing:1px;text-transform:uppercase}",
    ".crew-iggy .cw-btns .fol:first-child{background:#3a2414;color:#efe6d2}",
    ".ig-why{margin:14px 16px 0;font-size:13.5px;line-height:1.5;text-align:center}",
    ".ig-nun{margin:14px 14px 0;background:#3a2414;color:#efe6d2;padding:14px;border:3px solid #c0622b}",
    ".ig-nun .q{font:700 16px/1.2 'CW Oswald',Oswald,Arial,sans-serif;letter-spacing:1px;color:#f2b552}",
    ".ig-nun p{font-size:13px;line-height:1.5;margin-top:8px}.ig-nun b{color:#f2b552}.ig-nun .s{font-size:12px;color:#c9bfa8}",
    ".ig-stats{display:flex;margin:14px 14px 0;border:2px solid #3a2414}",
    ".ig-stats div{flex:1;text-align:center;padding:8px 4px;border-right:2px solid #3a2414;min-width:0}.ig-stats div:last-child{border:0}",
    ".ig-stats b{display:block;font:400 20px/1.3 'CW Alfa','Alfa Slab One',serif;color:#c0622b}.ig-stats span{font:500 10.5px 'CW Oswald',Oswald,Arial,sans-serif;letter-spacing:1px}",
    ".ig-sec{padding:20px 14px 8px;font:700 14px 'CW Oswald',Oswald,Arial,sans-serif;letter-spacing:3px;color:#3a2414;text-align:center}",
    ".ig-poster{display:block;width:calc(100% - 28px);margin:0 14px;padding:0;background:#f6efdd;border:6px solid #3a2414}",
    ".ig-poster img{width:100%;display:block}",
    ".crew-iggy .ihf{margin:10px 14px 0}",
    ".ig-arch{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 14px}",
    ".ig-mini{background:#f6efdd;border:4px solid #3a2414;padding:10px 8px;text-align:center;min-width:0}",
    ".ig-mini .a{font:400 18px/1 'CW Alfa','Alfa Slab One',serif;color:#c0622b}",
    ".ig-mini .b{font:700 14px/1.15 'CW Oswald',Oswald,Arial,sans-serif;margin-top:6px}",
    ".ig-mini .c{font:500 10px 'CW Oswald',Oswald,Arial,sans-serif;letter-spacing:1px;color:#7a6c55;margin-top:6px}",
    ".ig-past{padding:0!important;border:4px solid #3a2414;background:#f6efdd;min-width:0}.ig-past img{width:100%;display:block}",

    /* ---- AA #3 */
    ".page.crew-aa3{--cwbg:#3a2a1c}",
    ".page.crew-aa3>.pcover{height:290px;background-position:center 25%}",
    ".crew-aa3 .cw{color:#2a1a0e}",
    ".crew-aa3 .cw-who{bottom:10px;color:#fff}",
    ".a3-num{display:inline-block;background:#f2b552;color:#2a1a0e;font:700 13px 'CW Oswald',Oswald,Arial,sans-serif;letter-spacing:2px;padding:2px 10px;border-radius:4px}",
    ".crew-aa3 .cw-who h1{font:700 40px/1.05 'CW Oswald',Oswald,Arial,sans-serif;letter-spacing:1px;text-shadow:0 3px 10px #000;color:#fff}",
    ".crew-aa3 .cw-who .h{font:600 12px 'CW Poppins',Arial,sans-serif;color:#f0d9b0}",
    ".crew-aa3 .cw-btns .fol{background:#2a1d12;border:1px solid #5a4230;color:#f0e2c8;border-radius:10px}.crew-aa3 .cw-btns .fol:first-child{background:#f2b552;color:#2a1a0e;border:0}",
    ".a3-clip{margin:16px 14px 0;background:#f4ead3;border-radius:10px;padding:30px 14px 14px;position:relative;box-shadow:0 6px 16px rgba(0,0,0,.4)}",
    ".a3-clip:before{content:'';position:absolute;top:-10px;left:50%;margin-left:-45px;width:90px;height:26px;background:linear-gradient(#bdbdbd,#7c7c7c);border-radius:6px 6px 4px 4px;box-shadow:0 2px 4px rgba(0,0,0,.4)}",
    ".a3-clip h2{font:700 18px 'CW Oswald',Oswald,Arial,sans-serif;letter-spacing:1px;border-bottom:2px solid #2a1a0e;padding-bottom:4px}",
    ".a3-clip .sub{font-size:12px;color:#6b5640;margin-top:4px}",
    ".a3-row{display:flex;align-items:center;gap:10px;border-bottom:1px solid #d9cba8;padding:8px 0;font:400 17px 'CW Kalam',Kalam,'CW Caveat',cursive}",
    ".a3-row i{width:20px;height:20px;border:2px solid #2a1a0e;border-radius:3px;flex:none;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:16px;color:#1f8a3a;font-weight:700;font-family:Arial,sans-serif}",
    ".a3-row s{text-decoration:line-through;color:#8a7458}.a3-row b{margin-left:auto;font:600 11px 'CW Poppins',Arial,sans-serif;color:#6b5640;white-space:nowrap}",
    ".a3-stats{display:flex;gap:8px;margin:14px 14px 0}",
    ".a3-stats div{flex:1;background:#2a1d12;border:1px solid #5a4230;border-radius:12px;padding:10px 6px;text-align:center;color:#f0e2c8;min-width:0}",
    ".a3-stats b{display:block;font:700 24px/1.3 'CW Oswald',Oswald,Arial,sans-serif;color:#f2b552}.a3-stats span{font-size:10.5px}",
    ".a3-sec{padding:18px 14px 8px;font:700 15px 'CW Oswald',Oswald,Arial,sans-serif;letter-spacing:2px;color:#f2b552}",
    ".a3-post{display:block;width:calc(100% - 28px);margin:0 14px 14px;padding:0;background:#2a1d12;border:1px solid #5a4230;border-radius:16px;overflow:hidden;color:#f0e2c8!important;text-align:left}",
    ".a3-post img{width:100%;height:300px;object-fit:cover;display:block}",
    ".a3-post .c{padding:10px 12px 12px;font-size:14px;line-height:1.45;white-space:pre-line}.a3-post .m{font-size:11px;color:#b39b78;margin-top:6px}",
    ".a3-post.wait{cursor:default;border-style:dashed}.a3-post.wait .c{color:#b39b78}",
    ".a3-slog{display:block;width:calc(100% - 28px);margin:0 14px 14px;background:#0b0b0b;border:1px solid #222;border-radius:4px;padding:40px 16px 16px;text-align:center;box-shadow:0 6px 16px rgba(0,0,0,.4)}",
    ".a3-slog div{font:400 34px/1.2 'CW Elite','RM Type',monospace;color:#f2f2f2;overflow-wrap:anywhere}.a3-slog div.sm{font-size:22px}",
    ".a3-slog span{display:block;margin-top:16px;font:400 10px 'CW Elite','RM Type',monospace;letter-spacing:1px;color:#777}",

    /* ---- GODSQUAD */
    ".page.crew-godsquad{--cwbg:#1a1006;background:radial-gradient(ellipse 120% 700px at 50% 0,#5a3612 0,#1a1006 55%,#0e0904 100%) #0e0904}",
    ".page.crew-godsquad>.pcover{height:380px;background-position:center 20%}.page.crew-godsquad>.pcover::after{background:linear-gradient(180deg,transparent 50%,#1a1006 100%)}",
    ".crew-godsquad .cw{color:#fff5e0}",
    ".gs-who{text-align:center;margin-top:-40px;position:relative;z-index:2}",
    ".gs-who h1{font:400 48px/1.15 Bangers,Impact,sans-serif;letter-spacing:3px;color:#ffe08a;text-shadow:0 0 18px rgba(255,200,80,.8),0 0 40px rgba(255,160,40,.5)}",
    ".gs-who .h{font-size:12px;color:#e8c98a;font-weight:600;letter-spacing:1px}",
    ".crew-godsquad .cw-btns{padding:12px 14px 0}.crew-godsquad .cw-btns .fol{background:rgba(255,224,138,.08);border:1px solid rgba(255,224,138,.35);border-radius:999px;color:#fff5e0}",
    ".crew-godsquad .cw-btns .fol:first-child{background:#ffe08a;color:#2a1a06;border:0}",
    ".gs-quiet{margin:16px 14px 0;text-align:center;font:italic 600 20px/1.35 'CW Corm','Cormorant Garamond',Georgia,serif;color:#fff1cc}",
    ".gs-quiet small{display:block;font:400 11.5px 'CW Poppins',Arial,sans-serif;color:#c9a86a;margin-top:6px}",
    ".gs-stat{margin:16px 14px 0;display:flex;gap:8px}",
    ".gs-stat div{flex:1;text-align:center;border:1px solid rgba(255,224,138,.25);border-radius:14px;padding:10px 4px;background:rgba(255,224,138,.05);min-width:0}",
    ".gs-stat b{display:block;font-size:22px;line-height:1.3;color:#ffe08a;font-weight:800}.gs-stat span{font-size:10.5px;color:#d9bd86}",
    ".gs-sec{padding:20px 14px 8px;font-size:12px;letter-spacing:3px;color:#ffe08a;font-weight:800;text-align:center}",
    ".gs-c{display:block;width:calc(100% - 28px);margin:0 14px 10px;padding:12px 30px 12px 14px;border-radius:16px;background:rgba(255,240,200,.06);border:1px solid rgba(255,224,138,.18);position:relative;text-align:left;color:#fff5e0!important}",
    ".gs-c:before{content:'\\2726';position:absolute;right:12px;top:10px;color:#ffe08a;opacity:.6}",
    ".gs-c .on{font-size:11px;color:#c9a86a}",
    ".gs-c .q{display:block;font:italic 600 19px/1.35 'CW Corm','Cormorant Garamond',Georgia,serif;margin-top:4px;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden}",
    ".gs-c.wait{cursor:default}",

    /* ---- HIGH FIVE SISTER IGGY (her profile and under her posters on the Porch) */
    ".ihf{position:relative;background:#2a1a0e right center/cover;border:3px solid #c0622b;padding:16px 12px;min-height:190px;text-align:left;display:flex;flex-direction:column;justify-content:center;font-family:'CW Poppins',Poppins,Arial,sans-serif;box-sizing:border-box;overflow:visible;clear:both}",
    ".ihf:before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(26,16,8,.92) 0,rgba(26,16,8,.6) 50%,rgba(26,16,8,0) 75%)}",
    ".ihf>*{position:relative}",
    ".ihf-b{align-self:flex-start;font:700 18px/1.2 'CW Oswald',Oswald,Arial,sans-serif;letter-spacing:1px;background:#f2b552;color:#2a1a0e;border:0;border-radius:999px;padding:10px 22px;cursor:pointer;box-shadow:0 3px 0 #9a5a22;text-align:center}",
    ".ihf-b:active{transform:translateY(2px);box-shadow:0 1px 0 #9a5a22}",
    ".ihf-m{max-width:58%;font-size:12.5px;color:#efe6d2;margin-top:8px;line-height:1.4}.ihf-m b{color:#f2b552}",
    ".ihf-coin{position:absolute!important;left:72%;top:40px;width:54px;height:54px;margin-left:-27px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3b0,#f2b552 45%,#b8761f 100%);border:3px solid #8a5418;display:flex;align-items:center;justify-content:center;color:#7a4a12;font-size:26px;opacity:0;pointer-events:none;z-index:3}",
    ".ihf-coin.go{animation:ihfUp 1.1s ease-out forwards}",
    "@keyframes ihfUp{0%{opacity:0;transform:translateY(0) scale(.4) rotateY(0)}15%{opacity:1}60%{opacity:1;transform:translateY(-110px) scale(1.15) rotateY(720deg)}100%{opacity:0;transform:translateY(-130px) scale(1) rotateY(1080deg)}}",
    ".ihf-burst{position:absolute!important;left:72%;top:66px;width:0;height:0;pointer-events:none;z-index:3}",
    ".ihf-burst i{position:absolute;width:8px;height:8px;border-radius:50%;background:#f2b552;animation:ihfPop .7s ease-out forwards}",
    "@keyframes ihfPop{from{transform:translate(0,0) scale(1);opacity:1}to{transform:var(--t) scale(.2);opacity:0}}",
    ".post .ihf{margin:10px 0 2px;border-radius:10px}",
    "@media (prefers-reduced-motion:reduce){.ihf-coin.go{animation-duration:.01s}.ihf-burst i{animation-duration:.01s}}"
  ].join("\n");
  document.head.appendChild(css);

  /* ------------------------------------------------------------------ HIGH FIVE SISTER IGGY
     Built like High Five Bob (supabase/porch_163_iggy_high_five.sql): the database keeps one row per person per
     WEEK and only hands back numbers. others = people besides you this week (house accounts' count too, so it's
     never empty), mine, can, streak = weeks in a row. Tap = a gold coin pops with a little burst and a short coin
     sound, every time; it only counts once a week. It means nothing else. Never a zero: under 2, no number. */
  var hf = { at: 0, busy: false, mine: false, others: 0, streak: 0, can: false };
  function hfMsg() {
    var n = hf.others, nn = Number(n).toLocaleString("en-US"), t;
    if (hf.mine) t = n >= 2 ? "You and <b>" + nn + "</b> other Misfits high-fived Sister Iggy this week" : "You high-fived Sister Iggy this week";
    else t = n >= 2 ? "<b>" + nn + "</b> Misfits high-fived Sister Iggy this week" : "Tap to high five her";
    if (hf.mine && hf.streak >= 2) t += "<br>\ud83d\udd25 <b>" + hf.streak + " weeks in a row</b>";
    return t;
  }
  function hfBtn() { return hf.mine ? "\u270b High fived!" : "\u270b High five<br>Sister Iggy"; }
  function hfPaint() {
    document.querySelectorAll("[data-ihf]").forEach(function (el) {
      var b = el.querySelector(".ihf-b"), m = el.querySelector(".ihf-m");
      if (b) b.innerHTML = hfBtn(); if (m) m.innerHTML = hfMsg();
    });
  }
  function hfTake(s) {
    if (!s) return;
    hf.mine = !!s.mine; hf.others = Number(s.others) || 0; hf.streak = Number(s.streak) || 0; hf.can = !!s.can; hf.at = Date.now();
    hfPaint();
  }
  function hfLoad() {
    if (hf.busy || Date.now() - hf.at < 120000 || !P()) return;
    hf.busy = true;
    P().rpc("porch_iggy_week", {}).then(function (s) { hf.busy = false; hfTake(s); }, function () { hf.busy = false; hf.at = Date.now() - 90000; });
  }
  function iggyHF() {
    setTimeout(hfLoad, 0);
    return '<div class="ihf" data-ihf style="background-image:url(' + A + "iggy/highfive-banner.webp" + AV + ')">' +
      '<button type="button" class="ihf-b" data-ihf-tap>' + hfBtn() + "</button>" +
      '<div class="ihf-m" aria-live="polite">' + hfMsg() + "</div>" +
      '<div class="ihf-coin" aria-hidden="true"><span>\u2605</span></div><div class="ihf-burst" aria-hidden="true"></div></div>';
  }
  var actx = null;
  function ding() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      [[988, 0], [1319, 0.08]].forEach(function (x) {
        var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + x[1];
        o.type = "square"; o.frequency.value = x[0];
        g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + (x[1] ? 0.35 : 0.09));
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.4);
      });
    } catch (e) {}
  }
  function hfPop(el) {
    var c = el.querySelector(".ihf-coin"), b = el.querySelector(".ihf-burst");
    if (c) { c.classList.remove("go"); void c.offsetWidth; c.classList.add("go"); }
    if (b) {
      b.innerHTML = "";
      for (var i = 0; i < 14; i++) {
        var e = document.createElement("i"), a = i / 14 * 6.283, r = 50 + Math.random() * 30;
        e.style.setProperty("--t", "translate(" + Math.cos(a) * r + "px," + Math.sin(a) * r + "px)"); b.appendChild(e);
      }
    }
    ding();
  }
  var hfSending = false;
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest ? e.target.closest("[data-ihf-tap]") : null;
    if (!t) return;
    e.stopPropagation(); e.preventDefault();
    var el = t.closest("[data-ihf]"), p = P();
    hfPop(el);
    if (!p) return;
    if (!(p.me && p.me.uid)) { p.toast("Sister Iggy felt that. Join free and yours counts too."); return; }
    if (hf.mine || hfSending) return;
    hfSending = true;
    p.rpc("porch_iggy_high_five", {}).then(function (s) {
      hfSending = false; hfTake(s);
      if (s && !s.mine) p.toast("Sister Iggy felt that. Confirm your email and yours counts too.");
    }, function () { hfSending = false; p.toast("That high five didn't go through. Try again when you have signal."); });
  }, true);

  /* ------------------------------------------------------------------ the eight pages
     Each returns the HTML that goes under the hero. '<div class="cw-btns"></div>' is where the real buttons land. */
  var BTNS = '<div class="cw-btns"></div>';
  function who(h1, sub) { return '<div class="cw-who"><h1>' + h1 + "</h1>" + sub + "</div>"; }

  /* WILD BILL. His reels are Spins; the words on the page are the caption he posted, nothing else. */
  function billLine(cap) {
    var t = String(cap || "").replace(/(^|\s)#[\w-]+/g, " ").replace(/\s+\n/g, "\n").trim(), pg = "";
    var m = /[\s,;(\[\u2014\u2013-]*(?:(?:the\s+)?Big Book|BB|Alcoholics Anonymous)?[\s,]*\bp(?:age|g|p)?\.?\s*(\d{1,3}(?:\s*[-\u2013]\s*\d{1,3})?)[)\].]*$/i.exec(t);
    if (m && m.index > 0) { pg = m[1].replace(/\s+/g, ""); t = t.slice(0, m.index); }
    return { q: unquote(t), pg: pg };
  }
  function thumb(s) { return s.fb_id && s.thumb_url ? s.thumb_url : CDN + "/" + s.video_guid + "/thumbnail.jpg"; }
  function billBody(spins) {
    var h = BTNS + '<div class="wb-why"><b>Here for:</b> One line from the Big Book every morning, straight from the book.</div>';
    if (spins === null) return h + '<div class="skel" style="height:420px;margin:14px 12px 0;border-radius:20px"></div>';
    if (!spins.length) {
      return h + '<div class="wb-today" style="cursor:default"><span class="bg" style="background-image:url(' + A + "wildbill/hero.webp" + AV + ');background-position:center 20%"></span>' +
        '<span class="wb-tq"><span class="wb-tl">TODAY\u2019S LINE</span><span class="wb-pg" style="margin-top:10px;font-size:14px">The first line is on its way.</span></span></div>' +
        '<div class="wb-sec"><b>The month\u2019s lines</b><span>one a day</span></div>' +
        '<div class="wb-grid"><div class="wb-tile soon">First line<br>coming</div></div>';
    }
    var s0 = spins[0], l0 = billLine(s0.caption), mo0 = etDay(s0.created_at).slice(0, 7), step0 = Number(mo0.slice(5));
    h += '<button type="button" class="wb-today" data-cw-spin="' + esc(s0.id) + '"><span class="bg" style="background-image:url(\'' + esc(thumb(s0)) + '\')"></span>' +
      '<span class="wb-snd">\u25b6 Watch ' + (isToday(s0.created_at) ? "today\u2019s" : "the latest") + " reel</span>" +
      '<span class="wb-tq"><span class="wb-tl">' + (isToday(s0.created_at) ? "TODAY\u2019S LINE" : "LATEST LINE \u00b7 " + md(s0.created_at).toUpperCase()) + " \u00b7 STEP " + step0 + "</span>" +
      (l0.q ? '<span class="wb-q' + (l0.q.length > 170 ? " long" : "") + '">\u201c' + br(l0.q) + "\u201d</span>" : "") +
      (l0.pg ? '<span class="wb-pg">Big Book, p. ' + esc(l0.pg) + "</span>" : "") + "</span></button>";
    /* the month's lines, then any earlier months, newest first; today's is the big one above */
    var groups = [], by = {};
    spins.slice(1).forEach(function (s) { var k = etDay(s.created_at).slice(0, 7); if (!by[k]) { by[k] = []; groups.push(k); } by[k].push(s); });
    if (!by[mo0]) { by[mo0] = []; groups.unshift(mo0); }
    groups.forEach(function (k) {
      var mi = Number(k.slice(5));
      h += '<div class="wb-sec"><b>Step ' + mi + " lines \u00b7 " + MONTH[mi - 1] + "</b><span>one a day</span></div><div class=\"wb-grid\">" +
        by[k].map(function (s) {
          var l = billLine(s.caption);
          return '<button type="button" class="wb-tile" data-cw-spin="' + esc(s.id) + '" style="background-image:linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,.75)),url(\'' + esc(thumb(s)) + '\')">' +
            "<i>" + (l.q ? "\u201c" + esc(l.q) + "\u201d" : "") + "</i><s>" + (l.pg ? "p. " + esc(l.pg) : esc(md(s.created_at))) + "</s></button>";
        }).join("") + (k === mo0 ? '<div class="wb-tile soon">Tomorrow\u2019s line<br>coming</div>' : "") + "</div>";
    });
    return h;
  }
  function bill(ctx, slot) {
    slot.innerHTML = billBody(null);
    var p = P();
    p.rest("porch_spins?user_id=eq." + ctx.uid + "&status=eq.ready&select=" + SPIN_COLS + "&order=created_at.desc&limit=120").then(function (r) { return r || []; }, function () { return []; }).then(function (spins) {
      if (!slot.isConnected) return;
      var held = slot.querySelector(".cw-btns"), kids = held ? Array.prototype.slice.call(held.childNodes) : [];
      slot.innerHTML = billBody(spins);
      var nb = slot.querySelector(".cw-btns"); kids.forEach(function (k) { nb.appendChild(k); });
    });
    return { used: [], cover: who("WILD BILL", '<div class="h">@wildbill \u00b7 FELLOWSHIP OF THE MISFIT</div>') };
  }

  /* DOC. Every card is whatever he posted. The wall of identical cards is the joke. */
  function docCard(p, big) {
    var d = md(p.created_at).toUpperCase();
    if (hasPic(p)) return '<button type="button" class="dc-card pic' + (big ? " big" : "") + '" data-openpost="' + esc(p.id) + '"><img src="' + img1(p) + '" alt="' + esc(p.body || "") + '" loading="lazy"><small>' + d + "</small></button>";
    var t = String(p.body || "").trim();
    if (t.length <= 90 && t.indexOf("\n") < 0) t = t.replace(/([.!?])\s+/g, "$1\n");
    return '<button type="button" class="dc-card' + (big ? " big" : "") + '" data-openpost="' + esc(p.id) + '"><p' + (t.length > 90 ? ' style="font-size:' + (big ? 17 : 12) + 'px"' : "") + ">" + br(t) + "</p><small>" + d + "</small></button>";
  }
  function doc(ctx, slot) {
    var mineL = own(ctx), h = '<div class="dc-who"><h1>DOC</h1><div>@doc \u00b7 Fellowship of the Misfit</div></div>' + BTNS +
      '<div class="dc-bio"><b>Bio:</b> Trust God. Clean house. Help others.</div>';
    if (!mineL.length) {
      h += '<div class="dc-sec">TODAY</div><div class="dc-cards"><div class="dc-card big wait"><p>Trust God.<br>Clean house.<br>Help others.</p><small>FIRST CARD COMING</small></div></div>';
    } else {
      h += '<div class="dc-sec">' + (isToday(mineL[0].created_at) ? "TODAY" : "LATEST") + '</div><div class="dc-cards">' + docCard(mineL[0], true) + "</div>";
      if (mineL.length > 1) h += '<div class="dc-sec">EVERYTHING DOC HAS EVER POSTED</div><div class="dc-cards">' + mineL.slice(1).map(function (p) { return docCard(p, false); }).join("") + "</div>";
    }
    slot.innerHTML = h;
    return { used: mineL };
  }

  /* LOIS. */
  function loisTile(p) {
    if (hasPic(p)) return '<button type="button" class="lo-t" data-openpost="' + esc(p.id) + '" style="background-image:url(\'' + img1(p) + '\')">' + (p.body ? "<span>" + esc(p.body) + "</span>" : "") + "</button>";
    var t = String(p.body || "").trim();
    return '<button type="button" class="lo-t card' + (t.length > 34 ? " sm" : "") + '" data-openpost="' + esc(p.id) + '"><em>' + br(t) + "</em></button>";
  }
  function lois(ctx, slot) {
    var mineL = own(ctx), m = ctx.m, feat = mineL.filter(hasPic)[0], rest = mineL.filter(function (p) { return p !== feat; });
    var h = '<div class="lo-head"><div class="lo-ring"><div style="background-image:url(\'' + esc(pic(m.avatar_path || A + "lois/avatar.webp")) + '\')"></div></div>' +
      '<div class="lo-nm"><h1>Lois</h1><div class="h">@lois \u00b7 Fellowship of the Misfit</div><div class="lo-stats">' +
      (mineL.length >= 2 ? "<span><b>" + mineL.length + "</b> posts</span>" : "") + "</div></div></div>" +
      '<div class="lo-bio">Wife of a sober man \ud83d\udc9c Al-Anon girl. Proud, a little sassy, and taking it one day at a time.<br><span class="lo-tag">\ud83d\udc9c My man is sober</span></div>' + BTNS +
      '<div class="lo-hl" aria-hidden="true"><div><i>\ud83d\udc9c</i>My Man</div><div><i>\ud83d\udecd\ufe0f</i>Shopping</div><div><i>\u2615</i>Al-Anon</div><div><i>\ud83c\udf39</i>Date Night</div><div><i>\ud83c\udfe0</i>Home</div></div>';
    if (feat) h += '<button type="button" class="lo-post" data-openpost="' + esc(feat.id) + '"><img src="' + img1(feat) + '" alt="" loading="lazy">' +
      '<div class="lo-cap"><b>lois</b> ' + br(feat.body || "") + '<div class="meta">' + cmt(feat.id) + (isToday(feat.created_at) ? "Today" : md(feat.created_at)) + "</div></div></button>";
    h += '<div class="lo-sec">Posts</div><div class="lo-grid">' +
      (rest.length ? rest.map(loisTile).join("") : feat ? "" : '<div class="lo-t card wait"><em>First post<br>coming \ud83d\udc9c</em></div>') + "</div>";
    slot.innerHTML = h;
    /* the site's own friends/groups count (it fills in a moment after the page opens) sits next to her post count */
    try { var st = ctx.page.querySelector(".pahead .pa-stats"); if (st) slot.querySelector(".lo-stats").appendChild(st); } catch (e) {}
    return { used: mineL };
  }

  /* SILKY. Prescription pad: "In my opinion..." + the line he posted. */
  function rx(p) {
    var t = String(p.body || "").trim().replace(/^in my opinion[\s.,:;\u2026-]*/i, ""), src = "The Doctor\u2019s Opinion, Big Book";
    var lines = t.split("\n"), last = lines[lines.length - 1];
    if (lines.length > 1 && /doctor.?s opinion|big book/i.test(last) && last.length < 80) { src = last.replace(/^[\s\u2014\u2013-]+/, ""); lines.pop(); t = lines.join("\n").trim(); }
    return '<button type="button" class="sk-rx" data-openpost="' + esc(p.id) + '"><div class="hd"><span>RX \u00b7 DR. SILKY</span><span>' + md(p.created_at).toUpperCase() + "</span></div>" +
      (hasPic(p) ? '<img src="' + img1(p) + '" alt="' + esc(p.body || "") + '" loading="lazy">'
        : '<div class="big">\u211e</div><div class="op">In my opinion...</div><span class="q">\u201c' + br(unquote(t)) + '\u201d</span><div class="src">' + esc(src) + "</div>") +
      '<div class="sig">\u2014 Silky</div></button>';
  }
  function silky(ctx, slot) {
    var mineL = own(ctx), m = ctx.m;
    slot.innerHTML = '<div class="sk-badge"><div class="stripe"></div><div class="in"><div class="av" style="background-image:url(\'' + esc(pic(m.avatar_path || A + "silky/avatar.webp")) + '\')"></div><div>' +
      '<h1>Silky</h1><div class="r">@silky \u00b7 Fellowship of the Misfit<br>The Doctor \u00b7 Attending, Detox Ward</div></div></div></div>' + BTNS +
      '<div class="sk-chart"><div><b>Specialty</b>Why one drink is never just one</div><div><b>Rounds</b>Every few days</div><div><b>Bedside</b>Kind. Patient. Seen it all.</div></div>' +
      '<div class="sk-sec">LATEST DOCTOR\u2019S NOTES</div>' +
      (mineL.length ? mineL.map(rx).join("")
        : '<div class="sk-rx wait"><div class="hd"><span>RX \u00b7 DR. SILKY</span><span>SOON</span></div><div class="big">\u211e</div><div class="op">In my opinion...</div><span class="q">First note coming.</span><div class="sig">\u2014 Silky</div></div>');
    return { used: mineL };
  }

  /* EBSTER. */
  function polaroid(p) {
    var t = String(p.body || "").trim(), title = "", nl = t.indexOf("\n");
    if (nl > 0 && nl <= 60) { title = t.slice(0, nl).trim(); t = t.slice(nl + 1).trim(); }
    return '<button type="button" class="eb-pol" data-openpost="' + esc(p.id) + '">' + (hasPic(p) ? '<img src="' + img1(p) + '" alt="" loading="lazy">' : "") +
      (title ? '<div class="t">' + esc(title) + "</div>" : "") + (t ? "<p>" + esc(t) + "</p>" : "") + '<div class="m">' + meta(p) + "</div></button>";
  }
  function ebster(ctx, slot) {
    var mineL = own(ctx), n = mineL.length;
    slot.innerHTML = BTNS + '<div class="eb-why"><b>Here for:</b> God as <i>you</i> understand Him. I collect God shots, the little moments that were not a coincidence.</div>' +
      '<div class="eb-count"><div><b>' + (n >= 2 ? n : "Soon") + "</b><span>God shots</span></div><div><b>143</b><span>people brought</span></div><div><b>12</b><span>chairs short</span></div></div>" +
      '<div class="eb-ask"><b>Got a God shot?</b> Tell me in the comments. The best ones get a spot on my wall.' +
        '<button type="button" data-cw-ask="' + esc(n ? mineL[0].id : "") + '">Write your God shot...</button></div>' +
      '<div class="eb-sec">God Shots</div><div class="eb-wall">' +
      (n ? mineL.map(polaroid).join("") : '<div class="eb-pol wait"><div class="dev">?</div><div class="t">Still developing...</div><div class="m">First God shot coming</div></div>') + "</div>";
    return { used: mineL, cover: who("Ebster", "<div>@ebster \u00b7 Fellowship of the Misfit \u00b7 The Messenger</div>") };
  }

  /* SISTER IGGY. Sepia, burnt orange, deep brown. The nun box is word for word what Mike approved. */
  function iggy(ctx, slot) {
    var mineL = own(ctx), posters = mineL.filter(hasPic), cur = posters[0], n = Math.max(1, posters.length), coming = "";
    for (var i = 0; i < 4; i++) coming += '<div class="ig-mini"><div class="a">I WANT YOU</div><div class="b">...to ' + esc(ORDERS[(n + i) % ORDERS.length]) + '</div><div class="c">WEEK ' + (n + i + 1) + "</div></div>";
    slot.innerHTML = '<div class="ig-who"><h1>SISTER IGGY</h1><div class="h">@SISTERIGGY \u00b7 FELLOWSHIP OF THE MISFIT</div></div>' + BTNS +
      '<div class="ig-why">Already did whatever you\u2019re planning. Now I want <b>you</b> to show up.</div>' +
      '<div class="ig-nun"><div class="q">WHY IS A NUN TELLING ME TO GO TO A MEETING?</div>' +
        "<p>Because the real one helped start this thing. <b>Sister Ignatia</b> ran admissions at St. Thomas Hospital in Akron, Ohio. Starting in 1939 she worked side by side with Dr. Bob, AA\u2019s co-founder, getting drunks into the hospital when nobody else would. With her help, Dr. Bob guided some 5,000 alcoholics to recovery. People called her the <b>\u201cAngel of Alcoholics Anonymous.\u201d</b></p>" +
        "<p>She also started the <b>coin system in AA</b>: every guy leaving her ward got a medallion and promised to give it back before he ever drank again.</p>" +
        '<p class="s">Ask your sponsor about her. \ud83d\ude09</p></div>' +
      '<div class="ig-stats"><div><b>52</b><span>POSTERS A YEAR</span></div><div><b>9,412</b><span>CUPS POURED</span></div><div><b>1</b><span>DAY OFF (NEVER)</span></div></div>' +
      '<div class="ig-sec">\u2605 THIS WEEK\u2019S ORDERS \u2605</div>' +
      (cur ? '<button type="button" class="ig-poster" data-openpost="' + esc(cur.id) + '"><img src="' + img1(cur) + '" alt="' + esc(cur.body || "This week\u2019s orders from Sister Iggy") + '"></button>'
           : '<div class="ig-poster"><img src="' + A + "iggy/poster-go-to-a-meeting.webp" + AV + '" alt="Sister Iggy pointing: I want you to go to a meeting"></div>') +
      iggyHF() +
      '<div class="ig-sec">\u2605 COMING ORDERS \u2605</div><div class="ig-arch">' + coming + "</div>" +
      (posters.length > 1 ? '<div class="ig-sec">\u2605 PAST ORDERS \u2605</div><div class="ig-arch">' + posters.slice(1).map(function (p) {
        return '<button type="button" class="ig-past" data-openpost="' + esc(p.id) + '"><img src="' + img1(p) + '" alt="' + esc(p.body || "") + '" loading="lazy"></button>'; }).join("") + "</div>" : "");
    var b = document.createElement("div"); b.className = "ig-banner"; b.textContent = "\u2605 SISTER IGGY\u2019S RECRUITING OFFICE \u2605";
    ctx.page.insertBefore(b, ctx.page.firstChild);
    return { used: posters };
  }

  /* AA #3. The service sheet and the counters are the gag from the mockup; the posts are his. */
  function aa3(ctx, slot) {
    var mineL = own(ctx), pics = mineL.filter(hasPic), slog = mineL.filter(function (p) { return !hasPic(p); });
    slot.innerHTML = BTNS +
      '<div class="a3-clip"><h2>THIS WEEK\u2019S SERVICE SHEET</h2><div class="sub">Grab one. Somebody did it for you.</div>' +
        '<div class="a3-row"><i>\u2713</i><s>Make the coffee, Tues 7pm</s><b>AA #3</b></div><div class="a3-row"><i>\u2713</i><s>Set up chairs, Thurs</s><b>AA #3</b></div>' +
        '<div class="a3-row"><i></i>Chair the Saturday meeting<b>open</b></div><div class="a3-row"><i></i>Greet at the door, Sunday<b>open</b></div><div class="a3-row"><i></i>Call a newcomer<b>open</b></div></div>' +
      '<div class="a3-stats"><div><b>412</b><span>chairs stacked</span></div><div><b>96</b><span>pots of coffee</span></div><div><b>3</b><span>number in line</span></div></div>' +
      '<div class="a3-sec">FROM THE PORCH</div>' +
      (pics.length ? pics.map(function (p) {
        return '<button type="button" class="a3-post" data-openpost="' + esc(p.id) + '"><img src="' + img1(p) + '" alt="" loading="lazy"><div class="c">' + esc(p.body || "") + '<div class="m">' + meta(p) + "</div></div></button>"; }).join("")
        : '<div class="a3-post wait"><div class="c">First one from the porch is coming. Save him a chair.</div></div>') +
      (slog.length ? '<div class="a3-sec">SLOGANS</div>' + slog.map(function (p) {
        var t = String(p.body || "").trim();
        return '<button type="button" class="a3-slog" data-openpost="' + esc(p.id) + '"><div' + (t.length > 40 ? ' class="sm"' : "") + ">" + br(t) + "</div><span>AA #3 \u00b7 " + md(p.created_at) + "</span></button>"; }).join("") : "");
    return { used: mineL, cover: who("The Man on the Bed", '<div class="h">@aa3 \u00b7 Fellowship of the Misfit \u00b7 Akron, Ohio</div>').replace("<h1>", '<span class="a3-num">AA #3</span><h1>') };
  }

  /* GODSQUAD. He never posts: the page is his real latest comments and where he left them. */
  function agoS(d) {
    var s = (Date.now() - new Date(d).getTime()) / 1000;
    return s < 3600 ? Math.max(1, Math.floor(s / 60)) + "m" : s < 86400 ? Math.floor(s / 3600) + "h" : s < 7 * 86400 ? Math.floor(s / 86400) + "d" : md(d);
  }
  function godsquad(ctx, slot) {
    slot.innerHTML = '<div class="gs-who"><h1>GODSQUAD</h1><div class="h">@godsquad \u00b7 Fellowship of the Misfit</div></div>' + BTNS +
      '<div class="gs-quiet">I don\u2019t post. I show up in the comments.<small>Look for the glow under your post.</small></div>' +
      '<div class="gs-stat"><div><b data-gs-n>\u2726</b><span>comments</span></div><div><b>NO</b><span>posts. ever.</span></div><div><b>\u221e</b><span>prayers sent</span></div></div>' +
      '<div class="gs-sec">\u2726 LATELY IN THE COMMENTS \u2726</div><div data-gs-list><div class="skel" style="height:86px;margin:0 14px;border-radius:16px"></div></div>';
    var p = P(), box = slot.querySelector("[data-gs-list]"), nEl = slot.querySelector("[data-gs-n]");
    (async function () {
      var cs = [], by = {}, total = 0;
      try {
        cs = (await p.rest("porch_comments?user_id=eq." + ctx.uid + "&select=id,post_id,body,created_at&order=created_at.desc&limit=12")) || [];
        var ids = cs.map(function (c) { return c.post_id; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
        if (ids.length) {
          var ps = (await p.rest("porch_posts?id=in.(" + ids.join(",") + ")&select=id,user_id,need,photo_paths")) || [];
          ps.forEach(function (x) { by[x.id] = x; });
          await p.loadPeople(ps.map(function (x) { return x.user_id; }));
        }
        cs = cs.filter(function (c) { return by[c.post_id]; }).slice(0, 8);
        /* how many in all: the count comes back in a header, no rows */
        try {
          var t = await p.tok();
          var r = await fetch(p.DB + "/rest/v1/porch_comments?user_id=eq." + ctx.uid + "&select=id", { method: "HEAD", headers: { apikey: p.KEY, Authorization: "Bearer " + (t || p.KEY), Prefer: "count=exact" } });
          total = Number(String(r.headers.get("content-range") || "").split("/")[1]) || 0;
        } catch (e) {}
      } catch (e) { cs = []; }
      if (!slot.isConnected) return;
      total = Math.max(total, cs.length);
      if (total >= 2) nEl.textContent = Number(total).toLocaleString("en-US");
      box.innerHTML = cs.length ? cs.map(function (c) {
        var po = by[c.post_id], hnd = p.name(po.user_id), kind = po.need === "moment" ? "reel" : "post";
        return '<button type="button" class="gs-c" data-cw-cmt="' + esc(c.post_id) + '" data-cw-cid="' + esc(c.id) + '"><div class="on">on @' + esc(hnd) + "\u2019s " + kind + " \u00b7 " + agoS(c.created_at) + '</div><span class="q">' + esc(c.body || "") + "</span></button>";
      }).join("") : '<div class="gs-c wait"><div class="on">nothing yet</div><span class="q">Still listening.</span></div>';
    })();
    return { used: [] };
  }

  var PAGES = { wildbill: bill, doc: doc, lois: lois, silky: silky, ebster: ebster, iggy: iggy, aa3: aa3, godsquad: godsquad };
  var HERO = { wildbill: 1, doc: 1, silky: 1, ebster: 1, iggy: 1, aa3: 1, godsquad: 1 };

  function clear(pg) {
    if (!pg) return;
    pg.className = pg.className.split(/\s+/).filter(function (c) { return c && c.indexOf("crew") !== 0; }).join(" ");
  }
  function has(h) { return CREW.indexOf(String(h || "").toLowerCase()) >= 0; }

  function render(pg, ctx) {
    var h = String(ctx.m.handle || "").toLowerCase(); if (h === "sisteriggy") h = "iggy"; var fn = PAGES[h], slot = pg.querySelector("#crewpg");
    if (!fn || !slot) return;
    ctx.page = pg;
    clear(pg); pg.classList.add("crew", "crew-" + h);
    var cover = pg.querySelector(".pcover"), body = pg.querySelector(".pa-body");
    slot.className = "cw";
    var out = fn(ctx, slot) || { used: [] };
    if (cover) {
      if (HERO[h]) cover.style.backgroundImage = "url('" + A + h + "/hero.webp" + AV + "')";
      if (out.cover) cover.insertAdjacentHTML("beforeend", out.cover);
    }
    /* the REAL Friend / Message row (or my own Edit / Share row) moves up under the hero */
    var btns = body && body.querySelector(".pa-btns"), hold = slot.querySelector(".cw-btns");
    if (btns && hold) hold.appendChild(btns);
    /* underneath, on the site's own dark: their bio, "Misfit since", the wall line, friends, then anything
       this page didn't already show (Spins, posts on their wall, reshares) in the usual grid */
    var tail = document.createElement("div"); tail.className = "cw-tail";
    var tin = document.createElement("div"); tin.className = "cw-tin"; tail.appendChild(tin);
    if (body) tin.appendChild(body);
    var used = {}; (out.used || []).forEach(function (p) { used[p.id] = 1; });
    var left = (ctx.posts || []).filter(function (p) { return !used[p.id]; }), p = P();
    if (h !== "wildbill") tin.insertAdjacentHTML("beforeend", '<div id="pfspins" class="sprow" hidden></div>');
    if (left.length && p && p.tile) tin.insertAdjacentHTML("beforeend", '<p class="cw-th">SHARES</p><div class="grid">' + left.map(p.tile).join("") + "</div>");
    slot.parentNode.insertBefore(tail, slot.nextSibling);

    if (slot._cwWired) return;
    slot._cwWired = true;
    slot.addEventListener("click", function (e) {
      var t = e.target, p = P();
      var sp = t.closest("[data-cw-spin]");
      if (sp) { if (window.PorchSpins) window.PorchSpins.openById(sp.getAttribute("data-cw-spin")); else p.toast("Spins are loading. Try again in a sec."); return; }
      var ask = t.closest("[data-cw-ask]");
      if (ask) {
        var id = ask.getAttribute("data-cw-ask");
        if (id) p.gate(function () { p.openCommentsFor(id); });
        else { var w = pg.querySelector("[data-wall]"); if (w) w.click(); else p.gate(function () { p.toast("His first God shot is coming. Tell him then."); }); }
        return;
      }
      var c = t.closest("[data-cw-cmt]");
      if (c && p.openPostAt) p.openPostAt(c.getAttribute("data-cw-cmt"), c.getAttribute("data-cw-cid"));
    });
  }

  window.RMCrew = { has: has, render: render, clear: clear, iggyHF: iggyHF, CREW: CREW };
})();
