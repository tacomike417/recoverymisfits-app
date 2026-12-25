/* ===========================================================================
   THE SURVIVAL PILE REVEAL -- the newest card, big, once.

   HOW IT BEHAVES (Mike, 23 Sep 2026):
     * The day somebody earns a card, it opens big over whatever page they
       are on, like the coins do, on a dark screen with white sparkles.
     * ONLY THE NEWEST CARD. Somebody with years of history gets their newest
       one and nothing else -- no "41 cards added". The rest are sitting in
       the pile for them to find.
     * Under the card: the milestone, then the date. An X to close.
     * v4.17 (24 Dec 2026, Mike): under that, a box with one sentence saying
       what the card is, then Share to the Porch and Share this card
       (Facebook symbol; it opens the one share sheet).
     * COINS OWN THEIR DAY. If a coin popped up today, the card waits until
       they open the app on a later day. The two never share a moment.
     * CARD 000 NEVER POPS. Day one belongs to the 24 Hours coin -- "That
       night..." just sits in the pile waiting for them.
     * Account only, and off until the pile is switched on (or previewed),
       exactly like the pile page itself.

   Remembers what it has shown in rm_pile_seen (card code + date), so a
   holiday card fires again each new year and a card is never shown twice.

   Loaded by nav.js on every page. Needs assets/survival-pile.js, and loads
   it itself if the page has not.
   ======================================================================== */
(function () {
  "use strict";
  if (window.__rmPileReveal) return;
  window.__rmPileReveal = true;

  var ART = "/assets/survival-pile/cards/";
  var SEEN_KEY = "rm_pile_seen";
  var COIN_DAY_KEY = "rm_coin_day";   /* the last day a coin popped up on this phone */

  function todayLocal() {
    var d = new Date(), p = function (x) { return (x < 10 ? "0" : "") + x; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function coinToday() { try { return localStorage.getItem(COIN_DAY_KEY) === todayLocal(); } catch (e) { return false; } }
  function noteCoin() { try { localStorage.setItem(COIN_DAY_KEY, todayLocal()); } catch (e) {} }

  /* Watch for a coin popping up at any moment on any page -- on load, or
     right after somebody saves their date -- and remember the day. */
  (function watchCoins() {
    if (document.querySelector(".rm-coin-reveal")) noteCoin();
    try {
      new MutationObserver(function () {
        if (document.querySelector(".rm-coin-reveal")) noteCoin();
      }).observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
  })();

  function signedIn() {
    try { return !!localStorage.getItem("rm_account_v1"); } catch (e) { return false; }
  }
  function seen() { try { return localStorage.getItem(SEEN_KEY) || ""; } catch (e) { return ""; } }
  function markSeen(k) { try { localStorage.setItem(SEEN_KEY, k); } catch (e) {} }

  function needPile() {
    if (window.RMPile) return Promise.resolve(window.RMPile);
    return new Promise(function (ok) {
      var s = document.createElement("script");
      s.src = "/assets/survival-pile.js";
      s.onload = function () { ok(window.RMPile || null); };
      s.onerror = function () { ok(null); };
      document.head.appendChild(s);
    });
  }

  function esc(x) {
    return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function milestone(e) {
    var c = e.card;
    if (c.kind === "start") return "That night...";
    if (c.kind === "misfitversary") return e.years + (e.years === 1 ? " year" : " years") + " a Misfit";
    if (c.kind === "holiday") return (c.unlocks || c.name || "") + " " + e.edition;
    return c.unlocks || "";
  }

  /* ---- styles --------------------------------------------------------------- */
  function styles() {
    if (document.getElementById("rm-pile-reveal-css")) return;
    var s = document.createElement("style");
    s.id = "rm-pile-reveal-css";
    s.textContent = [
      ".rm-pr{position:fixed;inset:0;z-index:10100;display:flex;flex-direction:column;align-items:center;justify-content:center;",
        "padding:24px 16px;background:rgba(6,6,5,.95);opacity:0;transition:opacity .35s ease;overflow:hidden}",
      ".rm-pr.on{opacity:1}",
      /* the soft white glow behind the card */
      ".rm-pr::before{content:'';position:absolute;left:50%;top:44%;width:130vmin;height:130vmin;transform:translate(-50%,-50%);",
        "background:radial-gradient(circle,rgba(255,255,255,.22) 0%,rgba(255,255,255,.07) 35%,rgba(255,255,255,0) 65%);pointer-events:none}",
      /* the sparkles */
      ".rm-pr-sp{position:absolute;inset:0;pointer-events:none}",
      ".rm-pr-sp i{position:absolute;display:block;border-radius:50%;background:#fff;",
        "box-shadow:0 0 6px 2px rgba(255,255,255,.85);opacity:0;animation:rmPrTw ease-in-out infinite}",
      ".rm-pr-sp b{position:absolute;display:block;color:#fff;font-weight:400;line-height:1;opacity:0;",
        "text-shadow:0 0 8px rgba(255,255,255,.9);animation:rmPrTw ease-in-out infinite}",
      "@keyframes rmPrTw{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}",
      /* the card: no box around it */
      ".rm-pr-card{position:relative;width:min(84vw,420px);aspect-ratio:5/7;border-radius:14px;overflow:hidden;",
        "box-shadow:0 22px 60px rgba(0,0,0,.75),0 0 40px rgba(255,255,255,.18);transform:scale(.6) translateY(30px);",
        "transition:transform .6s cubic-bezier(.2,1.4,.4,1)}",
      ".rm-pr.on .rm-pr-card{transform:none}",
      ".rm-pr-card img{width:100%;height:100%;object-fit:cover;display:block}",
      ".rm-pr-badge{position:absolute;left:50%;bottom:.6%;transform:translateX(-50%);padding:3px 14px;border-radius:999px;",
        "background:#9b2b24;color:#f6ecd6;border:2px solid #d7b253;font-weight:700;font-size:17px;line-height:1.1;",
        "box-shadow:0 2px 6px rgba(0,0,0,.5)}",
      ".rm-pr-ms{position:relative;margin:22px 0 0;text-align:center;font-weight:800;font-size:22px;line-height:1.2;color:#f6ecd6}",
      ".rm-pr-when{position:relative;margin:6px 0 0;text-align:center;font-weight:700;font-size:12px;letter-spacing:1.6px;",
        "text-transform:uppercase;color:#d7b253}",
      /* v4.17 (24 Dec 2026, Mike): a box saying what the card is, then the share buttons */
      ".rm-pr-what{position:relative;width:min(84vw,420px);box-sizing:border-box;margin:16px 0 0;padding:13px 16px;border-radius:12px;",
        "background:rgba(215,178,83,.08);border:1px solid rgba(215,178,83,.3);color:#ece2cb;font-size:15px;line-height:1.45;text-align:center}",
      ".rm-pr-acts{position:relative;width:min(84vw,420px);display:flex;flex-direction:column;gap:10px;margin:14px 0 0}",
      ".rm-pr-b{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;min-height:50px;border-radius:999px;cursor:pointer;",
        "font-family:inherit;font-weight:800;font-size:14.5px;letter-spacing:1.4px;text-transform:uppercase}",
      ".rm-pr-b svg{width:19px;height:19px}",
      ".rm-pr-gold{border:0;background:#d7b253;color:#17130b}",
      ".rm-pr-out{background:transparent;border:1.4px solid rgba(215,178,83,.5);color:#f6ecd6}",
      ".rm-pr-say{position:relative;margin:8px 0 0;min-height:16px;text-align:center;font-size:12px;color:#cfc6b4}",
      ".rm-pr{overflow-y:auto;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif}",
      "@media (max-height:740px){.rm-pr{justify-content:flex-start}.rm-pr-card{width:min(64vw,320px)}}",
      ".rm-pr-x{position:absolute;top:max(14px,env(safe-area-inset-top));right:14px;z-index:2;display:grid;place-items:center;",
        "width:44px;height:44px;border-radius:50%;border:1px solid rgba(215,178,83,.45);background:rgba(14,14,13,.9);",
        "color:#f6ecd6;font-size:22px;cursor:pointer}",
      "@media (prefers-reduced-motion:reduce){.rm-pr-sp i,.rm-pr-sp b{animation:none;opacity:.6}",
        ".rm-pr-card{transition:none;transform:none}}"
    ].join("");
    document.head.appendChild(s);
  }

  function sparkles(box) {
    var n = 70, h = "";
    for (var i = 0; i < n; i++) {
      var left = (Math.random() * 100).toFixed(1), top = (Math.random() * 100).toFixed(1);
      var dur = (1.6 + Math.random() * 2.4).toFixed(2), delay = (Math.random() * 3).toFixed(2);
      if (i % 7 === 0) {
        var fs = Math.round(10 + Math.random() * 14);
        h += '<b style="left:' + left + '%;top:' + top + '%;font-size:' + fs + 'px;animation-duration:' + dur +
             's;animation-delay:' + delay + 's">&#10022;</b>';
      } else {
        var sz = (1.5 + Math.random() * 3).toFixed(1);
        h += '<i style="left:' + left + '%;top:' + top + '%;width:' + sz + 'px;height:' + sz +
             'px;animation-duration:' + dur + 's;animation-delay:' + delay + 's"></i>';
      }
    }
    box.innerHTML = h;
  }

  /* ---- v4.17: what the card is, and the picture that gets shared ---------------- */
  function what(e) {
    var c = e.card, nm = c.name || "Survival Pile";
    return "This is your " + nm + " card, a Survival Pile card for the little milestones between the big coins.";
  }
  function cardJpg(c) {
    return new Promise(function (ok, bad) {
      var im = new Image();
      im.onload = function () {
        try {
          var cv = document.createElement("canvas");
          cv.width = im.naturalWidth; cv.height = im.naturalHeight;
          var g = cv.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0);
          cv.toBlob(function (b) { b ? ok(b) : bad(); }, "image/jpeg", 0.92);
        } catch (err) { bad(err); }
      };
      im.onerror = bad;
      im.src = ART + c.code + ".webp";
    });
  }
  /* v4.35: any picture as a jpg (the coin replay shares the coin this way) */
  function imgJpg(src) {
    return new Promise(function (ok, bad) {
      var im = new Image();
      im.onload = function () {
        try {
          var cv = document.createElement("canvas");
          cv.width = im.naturalWidth; cv.height = im.naturalHeight;
          var g = cv.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0);
          cv.toBlob(function (b) { b ? ok(b) : bad(); }, "image/jpeg", 0.92);
        } catch (err) { bad(err); }
      };
      im.onerror = bad;
      im.src = src;
    });
  }
  function needShare() {
    if (window.RMShare) return Promise.resolve(window.RMShare);
    return new Promise(function (ok) {
      var s = document.createElement("script");
      s.src = "/assets/share-sheet.js";
      s.onload = function () { ok(window.RMShare || null); };
      s.onerror = function () { ok(null); };
      document.head.appendChild(s);
    });
  }

  /* ---- open / close ---------------------------------------------------------- */
  var openEl = null, pushed = false;

  function close() {
    if (!openEl) return;
    var el = openEl; openEl = null;
    el.classList.remove("on");
    setTimeout(function () { el.remove(); }, 380);
    document.documentElement.style.overflow = "";
    if (pushed) { pushed = false; try { history.back(); } catch (e) {} }
  }

  function show(e, P) {
    styles();
    var c = e.card;
    var el = document.createElement("div");
    el.className = "rm-pr";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "New card in your Survival Pile");

    var badge = c.kind === "holiday" ? e.edition : c.kind === "misfitversary" ? e.years : null;
    el.innerHTML =
      '<div class="rm-pr-sp"></div>' +
      '<button type="button" class="rm-pr-x" aria-label="Close">&times;</button>' +
      '<div class="rm-pr-card"><img src="' + ART + esc(c.code) + '.webp" alt="' + esc(c.name || "") + '">' +
        (badge != null ? '<span class="rm-pr-badge">' + esc(badge) + '</span>' : "") + '</div>' +
      '<p class="rm-pr-ms">' + esc(milestone(e)) + '</p>' +
      '<p class="rm-pr-when">' + esc(P.fmt(e.date)) + '</p>' +
      '<div class="rm-pr-what">' + esc(what(e)) + '</div>' +
      '<div class="rm-pr-acts">' +
        '<button type="button" class="rm-pr-b rm-pr-gold" data-a="porch"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 10.5 12 4l9.5 6.5"/><path d="M5 9.5V20M19 9.5V20M2.5 20h19"/><path d="M8.5 15h7M8.5 15v5M15.5 15v5"/></svg>Share to the Porch</button>' +
        '<button type="button" class="rm-pr-b rm-pr-out" data-a="share"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.6 1.6-1.6h1.7V4.3c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.4V14h2.8v8h3.3z"/></svg>Share this card</button>' +
      '</div>' +
      '<p class="rm-pr-say" role="status" aria-live="polite"></p>' + PILE_LINK;
    replayStyles();
    sparkles(el.querySelector(".rm-pr-sp"));

    document.body.appendChild(el);
    openEl = el;
    document.documentElement.style.overflow = "hidden";
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("on"); }); });

    el.querySelector(".rm-pr-x").addEventListener("click", close);
    var say = el.querySelector(".rm-pr-say");
    el.querySelector('[data-a="porch"]').addEventListener("click", function () {
      say.textContent = "Getting it ready…";
      cardJpg(c).then(function (blob) {
        /* no close() here: its history.back() would race the trip to the Porch */
        if (window.RMToPorch) return window.RMToPorch({ blob: blob, name: "survival-pile-" + c.code + ".jpg" });
        location.href = "/feed/porch.html";
      }, function () { say.textContent = "Couldn't get the picture. Try again."; });
    });
    el.querySelector('[data-a="share"]').addEventListener("click", function () {
      needShare().then(function (S) {
        if (!S) { say.textContent = "Sharing isn't ready. Open it from your Survival Pile."; return; }
        S.open({
          title: c.name || "The Survival Pile", sub: "The Survival Pile",
          thumb: ART + c.code + ".webp",
          picture: function () { return cardJpg(c); },
          name: "survival-pile-" + c.code + ".jpg",
          link: "https://recoverymisfits.org/pile/" + encodeURIComponent(c.code) + "/",
          text: "The Survival Pile — Recovery Misfits"
        });
      });
    });
    /* Tapping the dark closes it; tapping the card does not. */
    el.addEventListener("click", function (ev) { if (ev.target === el) close(); });

    /* ONE STEP BACK, AND BACK NEVER LEAVES THE APP. */
    try { history.pushState({ rmPileReveal: 1 }, ""); pushed = true; } catch (err) { pushed = false; }
  }

  window.addEventListener("popstate", function () { if (openEl) { pushed = false; close(); } });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && openEl) close(); });

  /* ---- when it fires ----------------------------------------------------------- */
  function coinOpen() { return !!document.querySelector(".rm-coin-reveal"); }

  function afterCoinCheck(fn) {
    /* Give coins.js its moment first. A coin today means no card today. */
    setTimeout(function () {
      if (coinOpen()) noteCoin();
      if (coinToday()) return;
      fn();
    }, 1500);
  }

  function run() {
    if (!signedIn()) return;
    /* not during sign-up: see rm_walk_hold in coins.js (3 Oct 2026) */
    try { var hold = Number(localStorage.getItem("rm_walk_hold")) || 0; if (hold && Date.now() - hold < 30 * 60 * 1000) return; } catch (e) {}
    needPile().then(function (P) {
      if (!P) return;
      return P.load().then(function (cards) {
        if (!P.isOn(cards)) return;
        var sober = P.soberYMD();
        if (!sober) return;
        var list = P.earned(cards, sober, P.todayYMD(), P.joinedYMD());
        var e = list[0];
        if (!e || !e.card || !e.card.art) return;
        var key = e.card.code + "@" + e.date;
        try {
          if (localStorage.getItem("rm_welcome_skip")) {
            localStorage.removeItem("rm_welcome_skip");
            markSeen(key);
            return;
          }
        } catch (err) {}
        if (seen() === key) return;
        /* Card 000 never pops -- mark it seen and leave it in the pile. */
        if (e.card.kind === "start") { markSeen(key); return; }
        if (coinToday()) return;
        afterCoinCheck(function () {
          if (openEl || seen() === key || coinToday() || coinOpen()) return;
          markSeen(key);
          show(e, P);
        });
      });
    }).catch(function () {});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();

  /* ---- v4.35 REPLAY (25 Dec 2026, Mike: "somewhere in here we need to be able to replay the pop up survival
     card or coin you get. like if i accidentally close out the share button i cant find my way back easily i want
     that right up there in the navigation at all time"). Your coin up in the top bar opens this: your coin or your
     newest Survival Pile card, big, with Share to the Porch and Share this. It never marks anything seen and never
     counts as the day's pop-up. ---- */
  var PORCH_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 10.5 12 4l9.5 6.5"/><path d="M5 9.5V20M19 9.5V20M2.5 20h19"/><path d="M8.5 15h7M8.5 15v5M15.5 15v5"/></svg>';
  var FB_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.6 1.6-1.6h1.7V4.3c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.4V14h2.8v8h3.3z"/></svg>';
  /* v4.40 (Mike: "on the survival pile card pop up we need a thing to see the whole collection so far") */
  var PILE_LINK = '<a class="rm-pr-all" href="/survival-pile.html">\ud83c\udccf See my whole Survival Pile \u203a</a>';
  function replayStyles() {
    if (document.getElementById("rm-replay-css")) return;
    var s = document.createElement("style"); s.id = "rm-replay-css";
    s.textContent =
      ".rm-pr-tabs{position:relative;display:flex;gap:10px;width:min(84vw,420px);margin:0 0 16px}" +
      ".rm-pr-tab{flex:1;min-height:46px;border-radius:14px;border:2px solid rgba(215,178,83,.35);background:rgba(20,18,14,.9);color:#ddd2b8;font:800 14px system-ui,Arial,sans-serif;cursor:pointer}" +
      ".rm-pr-tab.on{border-color:#d7b253;background:#2a2316;color:#f0d27d}" +
      ".rm-pr-coin{position:relative;width:min(62vw,260px);aspect-ratio:1;filter:drop-shadow(0 0 26px rgba(240,210,125,.55))}" +
      ".rm-pr-coin img{width:100%;height:100%;object-fit:contain;display:block}" +
      ".rm-pr-all{position:relative;display:block;margin:12px 0 0;padding:10px 16px;color:#f0d27d;font:800 15px system-ui,Arial,sans-serif;text-decoration:underline;text-underline-offset:4px}" +
      ".rm-pr-head{position:relative;margin:0 0 12px;font:900 12px system-ui,Arial,sans-serif;letter-spacing:.16em;color:#a39b8a}";
    document.head.appendChild(s);
  }
  function replay(which) {
    if (openEl) return;
    styles(); replayStyles();
    var C = window.RMCoins, coin = C && C.current ? C.current() : null;
    var el = document.createElement("div");
    el.className = "rm-pr";
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Your coin and card");
    el.innerHTML = '<div class="rm-pr-sp"></div><button type="button" class="rm-pr-x" aria-label="Close">&times;</button>' +
      '<p class="rm-pr-head">YOUR LATEST</p><div class="rm-pr-tabs" hidden></div><div class="rm-pr-in" style="position:relative;display:flex;flex-direction:column;align-items:center"></div>';
    sparkles(el.querySelector(".rm-pr-sp"));
    document.body.appendChild(el); openEl = el;
    document.documentElement.style.overflow = "hidden";
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("on"); }); });
    el.querySelector(".rm-pr-x").addEventListener("click", close);
    el.addEventListener("click", function (ev) { if (ev.target === el) close(); });
    try { history.pushState({ rmPileReveal: 1 }, ""); pushed = true; } catch (err) { pushed = false; }

    var inner = el.querySelector(".rm-pr-in"), tabs = el.querySelector(".rm-pr-tabs"), latest = null, PP = null;
    function acts(label) {
      return '<div class="rm-pr-acts"><button type="button" class="rm-pr-b rm-pr-gold" data-a="porch">' + PORCH_SVG + 'Share to the Porch</button>' +
        '<button type="button" class="rm-pr-b rm-pr-out" data-a="share">' + FB_SVG + esc(label) + '</button></div><p class="rm-pr-say" role="status" aria-live="polite"></p>';
    }
    function wire(src, file, title, sub, link) {
      var say = inner.querySelector(".rm-pr-say");
      inner.querySelector('[data-a="porch"]').addEventListener("click", function () {
        say.textContent = "Getting it ready\u2026";
        imgJpg(src).then(function (blob) {
          if (window.RMToPorch) return window.RMToPorch({ blob: blob, name: file });
          location.href = "/feed/porch.html";
        }, function () { say.textContent = "Couldn't get the picture. Try again."; });
      });
      inner.querySelector('[data-a="share"]').addEventListener("click", function () {
        needShare().then(function (S) {
          if (!S) { say.textContent = "Sharing isn't ready. Try again in a second."; return; }
          S.open({ title: title, sub: sub, thumb: src, picture: function () { return imgJpg(src); }, name: file, link: link, text: title + " \u2014 Recovery Misfits" });
        });
      });
    }
    function paintCoin() {
      if (!coin) { inner.innerHTML = '<p class="rm-pr-ms">Add your sober date to get your coin.</p>'; return; }
      var src = C.src(coin), sob = PP && PP.soberYMD ? PP.soberYMD() : "";
      inner.innerHTML = '<div class="rm-pr-coin"><img src="' + esc(src) + '" alt="Your ' + esc(coin.label) + ' coin"></div>' +
        '<p class="rm-pr-ms">' + esc(coin.label) + '</p>' +
        (sob && PP.fmt ? '<p class="rm-pr-when">Sober since ' + esc(PP.fmt(sob)) + '</p>' : "") +
        acts("Share this coin");
      wire(src, "coin-" + coin.label.replace(/\s+/g, "-") + ".jpg", "My " + coin.label + " coin", "Recovery Misfits", "https://recoverymisfits.org/");
    }
    function paintCard() {
      if (!latest) return paintCoin();
      var c = latest.card, src = ART + c.code + ".webp";
      var badge = c.kind === "holiday" ? latest.edition : c.kind === "misfitversary" ? latest.years : null;
      inner.innerHTML = '<div class="rm-pr-card" style="transform:none"><img src="' + esc(src) + '" alt="' + esc(c.name || "") + '">' +
        (badge != null ? '<span class="rm-pr-badge">' + esc(badge) + '</span>' : "") + '</div>' +
        '<p class="rm-pr-ms">' + esc(milestone(latest)) + '</p>' +
        (PP && PP.fmt ? '<p class="rm-pr-when">' + esc(PP.fmt(latest.date)) + '</p>' : "") +
        acts("Share this card") + PILE_LINK;
      wire(src, "survival-pile-" + c.code + ".jpg", c.name || "The Survival Pile", "The Survival Pile", "https://recoverymisfits.org/pile/" + encodeURIComponent(c.code) + "/");
    }
    function pick(w) {
      Array.prototype.forEach.call(tabs.querySelectorAll(".rm-pr-tab"), function (b) { b.classList.toggle("on", b.getAttribute("data-w") === w); });
      if (w === "card") paintCard(); else paintCoin();
    }
    paintCoin();
    needPile().then(function (P) {
      PP = P; if (!P) return;
      return P.load().then(function (cards) {
        var sober = P.soberYMD();
        if (P.isOn(cards) && sober) {
          var list = P.earned(cards, sober, P.todayYMD(), P.joinedYMD());
          latest = list && list[0] && list[0].card && list[0].card.art ? list[0] : null;
        }
        if (latest) {
          tabs.innerHTML = '<button type="button" class="rm-pr-tab" data-w="coin">\ud83e\ude99 My coin</button><button type="button" class="rm-pr-tab" data-w="card">\ud83c\udccf My Survival Pile card</button>';
          tabs.hidden = false;
          tabs.addEventListener("click", function (ev) { var b = ev.target.closest(".rm-pr-tab"); if (b) pick(b.getAttribute("data-w")); });
        }
        if (openEl === el) pick(which === "card" && latest ? "card" : "coin");
      });
    }).catch(function () {});
  }

  window.RMPileReveal = { close: close, run: run, replay: replay };
})();
