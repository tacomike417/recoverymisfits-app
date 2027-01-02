/* ==========================================================================
   JAYWALKER'S DAILY BIG BOOK STUDY + YOUR STREAK (v4.31, 25 Dec 2026, Mike picked mockup A: "A all day").

   Any Porch post with a row in porch_study is drawn as the study card: the gold bar with the day number,
   the pages to read, one Big Book quote with its page, the takeaway and the question. Under today's card:
   YOUR streak (big gold circle, this week's days) and the big "I READ TODAY'S PAGES" button.
   - Your streak is only shown to you (porch_study_me). The public part is "41 Misfits read today".
   - The button only counts for today (porch_study_mark). Older study posts show the card, no button.
   - Not signed in: the card, plus "Join to keep a streak".
   window.RMStudy.decorate(articleEl, row) draws one by hand (used to test it).
   ========================================================================== */
(function () {
  "use strict";
  var DB = "https://rlytvfehbglsjfvprtbp.supabase.co";
  var KEY = "sb_publishable_5r-l8Bj8PjXhq5qpp1b26g_QQ7xPQ7P";
  var seen = {}, rows = {}, me = null, counts = {};
  var DOW = ["M", "T", "W", "T", "F", "S", "S"];

  var css = document.createElement("style");
  css.textContent =
    ".stc{margin:8px 12px 0;border-radius:16px;overflow:hidden;border:2px solid #e0bd6a;background:linear-gradient(160deg,#241f15,#15120d);color:#f1e7cf}" +
    ".stc .stj-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;background:#e0bd6a;color:#17130b}" +
    ".stc .stj-bar b{font:900 13px Arial,sans-serif;letter-spacing:.05em}" +
    ".stc .stj-day{flex:none;background:#17130b;color:#f0d27d;border-radius:999px;padding:3px 10px;font:900 12px Arial,sans-serif}" +
    ".stc .stj-body{padding:14px 14px 12px}" +
    ".stc .stj-read{display:flex;align-items:center;gap:10px;margin-bottom:12px}" +
    ".stc .stj-read i{font-style:normal;font-size:26px}" +
    ".stc .stj-read b{display:block;font:900 20px Arial,sans-serif;color:#fff}.stc .stj-read span{color:#a39b8a;font-size:13px}" +
    ".stc .stj-q{margin:0 0 12px;padding:10px 12px;border-left:4px solid #e0bd6a;background:#0e0c08;border-radius:0 10px 10px 0;font:italic 15.5px Georgia,serif;color:#f6efdc}" +
    ".stc .stj-q small{display:block;margin-top:6px;font:700 11.5px Arial,sans-serif;color:#d6b36a;font-style:normal}" +
    ".stc .stj-take{font:800 15px Arial,sans-serif;color:#fff;margin:0 0 6px}" +
    ".stc .stj-ask{color:#ddd2b8;font-size:14px;margin:0}" +
    ".stc .stj-qs{margin:2px 0 8px;padding-left:22px;color:#f6efdc;font:700 14.5px/1.4 Arial,sans-serif}.stc .stj-qs li{margin:0 0 5px}" +
    ".stk{display:flex;align-items:center;gap:12px;margin:12px 12px 0;padding:12px;border-radius:14px;background:#0e0c08;border:1px solid #2e2a22;color:#f1e7cf}" +
    ".stk .stj-n{width:62px;height:62px;flex:none;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 40% 35%,#f8dc8c,#b07d22);color:#17130b;font:900 26px Arial,sans-serif;box-shadow:0 0 0 3px #17130b,0 0 0 5px #e0bd6a,0 0 18px rgba(224,189,106,.45)}" +
    ".stk .stj-t{flex:1;min-width:0;text-align:left}.stk .stj-t b{display:block;font:900 16px Arial,sans-serif;color:#fff}.stk .stj-t span{font-size:12.5px;color:#a39b8a}" +
    ".stk .stj-dots{display:flex;gap:5px;margin-top:6px}.stk .stj-dots i{width:22px;height:22px;border-radius:6px;display:grid;place-items:center;font:800 10px Arial,sans-serif;font-style:normal;background:#2b271f;color:#a39b8a}" +
    ".stk .stj-dots i.y{background:#e0bd6a;color:#17130b}.stk .stj-dots i.n{background:transparent;border:2px dashed #e0bd6a;color:#e0bd6a}" +
    ".stgo{display:block;width:calc(100% - 24px);margin:10px 12px 0;padding:14px;border:0;border-radius:14px;background:#e0bd6a;color:#17130b;font:900 16px Arial,sans-serif;letter-spacing:.02em;cursor:pointer}" +
    ".stgo.done{background:#3f8f4f;color:#fff;cursor:default}" +
    ".stwho{padding:8px 14px 0;color:#a39b8a;font-size:12.5px}" +
    ".stjoin{display:block;margin:10px 12px 0;padding:12px;border-radius:14px;border:1px dashed #e0bd6a;color:#f0d27d;text-align:center;font:800 14px Arial,sans-serif;text-decoration:none}";
  document.head.appendChild(css);

  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function A() { return window.RMAccount; }
  async function tok() { try { var a = A(); return a && a.signedIn && a.signedIn() ? await a.token() : null; } catch (e) { return null; } }
  async function rpc(name, body) {
    var t = await tok();
    var r = await fetch(DB + "/rest/v1/rpc/" + name, { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + (t || KEY), "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
    if (!r.ok) return null;
    var tx = await r.text(); try { return tx ? JSON.parse(tx) : null; } catch (e) { return null; }
  }
  async function getRows(ids) {
    var t = await tok();
    var r = await fetch(DB + "/rest/v1/porch_study?post_id=in.(" + ids.join(",") + ")&select=*", { headers: { apikey: KEY, Authorization: "Bearer " + (t || KEY) } });
    return r.ok ? r.json() : [];
  }

  function cardHTML(s) {
    return '<div class="stc"><div class="stj-bar"><b>JAYWALKER\u2019S DAILY BIG BOOK STUDY</b>' + (s.day_no ? '<span class="stj-day">DAY ' + esc(s.day_no) + "</span>" : "") + "</div>" +
      '<div class="stj-body">' +
      (s.pages ? '<div class="stj-read"><i aria-hidden="true">\ud83d\udcd6</i><div><b>Read ' + esc(s.pages) + "</b><span>" + esc([s.section ? "\u201c" + s.section + "\u201d" : "", s.minutes ? "about " + s.minutes + " minutes" : ""].filter(Boolean).join(" \u00b7 ")) + "</span></div></div>" : "") +
      (s.quote ? '<p class="stj-q">\u201c' + esc(s.quote) + "\u201d" + (s.quote_ref ? "<small>" + esc(s.quote_ref) + "</small>" : "") + "</p>" : "") +
      (s.takeaway ? '<p class="stj-take">' + esc(s.takeaway) + "</p>" : "") +
      /* v4.33 (Mike: "we need to ask questions, no more than three"): up to 3 questions from the workshop,
         one per line in porch_study.ask, numbered, then the nudge to answer in the comments. */
      (s.ask ? (function () {
        var qs = String(s.ask).split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 3);
        return '<ol class="stj-qs">' + qs.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>" +
          '<p class="stj-ask">Talk about it in the comments below \ud83d\udc47</p>';
      })() : "") +
      "</div></div>";
  }
  function streakHTML(s) {
    if (!me) return '<a class="stjoin" href="/join.html">Join to keep a reading streak</a>';
    var n = me.streak || 0, readT = !!me.read_today, t = me.today;
    var dots = (me.week || []).map(function (w, i) {
      var cls = w.read ? "y" : (w.d === t ? "n" : "");
      return "<i" + (cls ? ' class="' + cls + '"' : "") + ">" + DOW[i] + "</i>";
    }).join("");
    var line = readT ? "Read today. See you tomorrow." : n ? "Read today to make it " + (n + 1) : "Read today to start one";
    return '<div class="stk"><div class="stj-n">' + n + '</div><div class="stj-t"><b>Your streak: ' + n + (n === 1 ? " day" : " days") + "</b><span>" + line + '</span><div class="stj-dots">' + dots + "</div></div></div>" +
      (readT ? '<button type="button" class="stgo done" disabled>\u2713 Read today. Streak: ' + n + (n === 1 ? " day" : " days") + "</button>"
             : '<button type="button" class="stgo" data-study-read>I READ TODAY\u2019S PAGES</button>');
  }
  function whoHTML(s) {
    var c = counts[s.day]; if (!c) return "";
    var bits = [];
    if (c.read >= 2) bits.push(c.read + " Misfits read today");   /* no zeros or ones on the site (Mike's rule) */
    if (c.streak30 >= 2) bits.push(c.streak30 + " on a 30-day streak");
    return bits.length ? '<div class="stwho">' + bits.join(" \u00b7 ") + "</div>" : "";
  }

  function decorate(art, s) {
    if (!art || !s) return;
    var old = art.querySelector(".stwrap"); if (old) old.remove();
    var oldF = art.querySelector(".stfoot"); if (oldF) oldF.remove();
    var w = document.createElement("div"); w.className = "stwrap";
    var isToday = me ? s.day === me.today : s.day === todayNY();
    /* v4.46: the approved typewriter card (assets/study-card.js) + Share to Facebook / Text it */
    w.setAttribute("data-sc-wrap", "");
    var card = window.RMStudyCard ? RMStudyCard.html(s) : cardHTML(s);
    /* v4.61: the day's picture or video sits on top of the card (the approved media-day look) */
    var med = "";
    if (s.media && /\.mp4$/.test(s.media)) med = '<div class="rmvpw" style="margin:8px 12px 0;border-radius:14px;overflow:hidden;background:#000"><video src="' + esc(s.media) + '" poster="' + esc(s.media.replace(".mp4", "-cover.jpg")) + '" controls playsinline preload="none" style="display:block;width:100%"></video><button type="button" class="rmvp" data-rmvp aria-label="Play the video">\u25b6<small>TAP TO PLAY</small></button></div>';
    else if (s.media) med = '<div style="margin:8px 12px 0;border-radius:14px;overflow:hidden;background:#000"><img src="' + esc(s.media) + '" alt="" style="display:block;width:100%"></div>';
    w.innerHTML = med + card;
    var body = art.querySelector(".body"), ph = art.querySelector(".ph");
    var after = body || (ph && ph.nextElementSibling && ph.nextElementSibling.classList.contains("proj") ? ph.nextElementSibling : ph);
    if (after && after.parentNode) after.parentNode.insertBefore(w, after.nextSibling); else art.appendChild(w);
    /* v5.21 (Mike, 2 Jan 2027: "you have the card there, then all the comments, then the your streak and all that
       stuff, and the Facebook stuff"): the streak, I READ TODAY'S PAGES and the share buttons sit UNDER the comments,
       so the comments read as part of the study. */
    var foot = (window.RMStudyCard ? RMStudyCard.buttons(s) : "") + (isToday ? streakHTML(s) + whoHTML(s) : "");
    if (foot) {
      var f = document.createElement("div"); f.className = "stwrap stfoot"; f.innerHTML = foot;
      var cm = art.querySelector(".cm");
      if (cm && cm.parentNode) cm.parentNode.insertBefore(f, cm.nextSibling); else art.appendChild(f);
    }
  }
  function todayNY() {
    try { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date()); } catch (e) { return ""; }
  }
  function redraw() {
    Object.keys(rows).forEach(function (id) { var a = document.getElementById("p-" + id); if (a) decorate(a, rows[id]); });
    document.querySelectorAll("[data-stj-box]").forEach(function (el) { el.innerHTML = streakHTML({}) + whoHTML({ day: me && me.today }); });
  }
  /* the study page (/study) puts the streak box under its own card */
  async function streakBox(el) {
    if (!el) return; el.setAttribute("data-stj-box", "");
    if (me === null && await tok()) me = await rpc("porch_study_me", {});
    var d = (me && me.today) || todayNY();
    if (!counts[d]) counts[d] = await rpc("porch_study_count", { p_day: d }) || { read: 0, streak30: 0 };
    el.innerHTML = streakHTML({}) + whoHTML({ day: d });
  }

  var queue = [], timer = null;
  function scan() {
    document.querySelectorAll("article.post[data-post]").forEach(function (a) {
      var id = a.getAttribute("data-post");
      if (rows[id]) { if (!a.querySelector(".stwrap:not(.stfoot)")) decorate(a, rows[id]); return; }
      if (!seen[id] && /^[0-9a-f-]{36}$/.test(id)) { seen[id] = 1; queue.push(id); }
    });
    if (queue.length && !timer) timer = setTimeout(flush, 250);
  }
  async function take(ids) {
    var got = await getRows(ids).catch(function () { return []; });
    if (!got || !got.length) return false;
    if (me === null && await tok()) me = await rpc("porch_study_me", {});
    for (var i = 0; i < got.length; i++) {
      var s = got[i]; rows[s.post_id] = s;
      if (!counts[s.day]) counts[s.day] = await rpc("porch_study_count", { p_day: s.day }) || { read: 0, streak30: 0 };
    }
    return true;
  }
  async function flush() {
    timer = null; var ids = queue.splice(0, 80); if (!ids.length) return;
    if (await take(ids)) redraw();
  }
  /* v5.15: the Porch asks for a study post's card BEFORE it draws the post, so the card is there in the same beat
     and the comments under it don't jump down a second later. */
  async function prime(ids) {
    ids = (ids || []).filter(function (id) { return !rows[id] && /^[0-9a-f-]{36}$/.test(id); });
    ids.forEach(function (id) { seen[id] = 1; });
    if (ids.length) await take(ids);
  }

  document.addEventListener("click", async function (e) {
    var b = e.target.closest && e.target.closest("[data-study-read]"); if (!b) return;
    e.preventDefault(); b.disabled = true; b.textContent = "Saving\u2026";
    var r = await rpc("porch_study_mark", {});
    if (r) { me = r; var d = r.today; counts[d] = await rpc("porch_study_count", { p_day: d }) || counts[d]; }
    redraw();
  });

  var mo = new MutationObserver(function () { scan(); });
  function start() { var root = document.body; if (!root) return; mo.observe(root, { childList: true, subtree: true }); scan(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  window.RMStudy = {
    prime: prime,
    scan: scan,
    decorate: decorate,
    streakBox: streakBox,
    _me: function (m) { if (m !== undefined) me = m; return me; },
    _counts: counts
  };
})();

/* v5.03 (Mike: "i want a playbutton on so its obvious you can play that spin"): a big gold play button on the study video.
   One tap plays it; the button goes away while it plays and comes back when it ends. */
(function () {
  if (window.__rmvp) return; window.__rmvp = 1;
  var c = document.createElement("style");
  c.textContent = ".rmvpw{position:relative}.rmvp{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:84px;height:84px;border-radius:50%;border:4px solid #17130b;background:#f0d27d;color:#17130b;font:900 34px/1 Arial,sans-serif;padding:0 0 0 7px;cursor:pointer;box-shadow:0 0 0 5px rgba(240,210,125,.35),0 8px 26px rgba(0,0,0,.6)}.rmvp small{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:12px;white-space:nowrap;padding:5px 12px;border-radius:999px;background:rgba(0,0,0,.8);color:#fff;font:900 12px Arial,sans-serif;letter-spacing:.1em}.rmvpw.on .rmvp{display:none}";
  document.head.appendChild(c);
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-rmvp]"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var w = b.closest(".rmvpw"), v = w && w.querySelector("video"); if (!v) return;
    w.classList.add("on"); try { var p = v.play(); if (p && p.catch) p.catch(function () { w.classList.remove("on"); }); } catch (x) { w.classList.remove("on"); }
  }, true);
  document.addEventListener("play", function (e) { var w = e.target.closest && e.target.closest(".rmvpw"); if (w) w.classList.add("on"); }, true);
  document.addEventListener("ended", function (e) { var w = e.target.closest && e.target.closest(".rmvpw"); if (w) w.classList.remove("on"); }, true);
})();
