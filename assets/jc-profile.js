/* ==========================================================================
   @WWJCD'S PROFILE IS JOE & CHARLIE'S BIG BOOK STUDY (v4.80, 27 Dec 2026). Mike approved the mockup
   (fellowship/jc-spins/profile-mockup.html): the amber study box, then a big "Pick up where you left off" button
   (part, talk title, how far in) with a small "↺ Start from the beginning" capsule, then the parts grouped by
   step/month ("Step 1 · January"). Each card: PART N · date, talk title, Big Book page, length. Only parts already
   posted show; the next one is a dashed "Part N · Jan X, 8 AM" card. Tap a part: the Sober Spins player with ONLY
   Joe & Charlie, in part order (swipe up = next part, an end card "Part N drops tomorrow at 8 AM" past the last one).
   X and the phone's back button come back here. Your spot (part + seconds) is kept on the server for signed-in
   people (porch_jc_progress, porch_162_jc_parts.sql), so it follows you from phone to computer.

   RMJoeCharlie.render(el)   draws it into el (the Porch profile, feed/porch.html)
   ========================================================================== */
(function () {
  "use strict";
  if (window.RMJoeCharlie) return;
  var CDN = "https://vz-e533a6c3-9fe.b-cdn.net";
  var MONTH = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  var MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var COLS = "id,user_id,post_id,video_guid,caption,muted,status,pinned,length_s,width,height,resolutions,music,created_at,expires_at,tag_group_id,views,fb_id,thumb_url,passable";

  var css = document.createElement("style");
  css.textContent =
    "@font-face{font-family:Bangers;src:url(/assets/fonts/bangers-400.ttf) format('truetype');font-display:swap}" +
    "@font-face{font-family:Poppins;font-weight:800;src:url(/assets/fonts/poppins-800.ttf) format('truetype');font-display:swap}" +
    ".jc{color:#eaf4f1;text-align:left;padding-bottom:6px}" +
    ".jc-hero{margin:12px 12px 4px;padding:14px;border:2px solid #e0bd6a;border-radius:18px;background:#1b1913}" +
    ".jc-hero h3{margin:0;font:400 26px/1 Bangers,Impact,'Arial Black',sans-serif;letter-spacing:1px;color:#fff}" +
    ".jc-hero .t{color:#e0bd6a;font:800 11px Arial,sans-serif;letter-spacing:1.5px;margin-top:4px}" +
    ".jc-hero p{font:500 12.5px/1.45 Arial,sans-serif;color:#d8d2c2;margin:8px 0 0}" +
    ".jc-res{margin:12px 12px 0;display:flex;align-items:center;gap:8px}" +
    ".jc-cont{flex:1;min-width:0;display:flex;align-items:center;gap:10px;background:#3fe0c5;color:#04201b;border:0;border-radius:14px;padding:11px 14px;font:800 14px Poppins,Arial,sans-serif;text-align:left;cursor:pointer}" +
    ".jc-cont small{display:block;font-weight:600;font-size:11px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jc-cont>div{min-width:0}" +
    ".jc-over{white-space:nowrap;background:#0f1414;color:#eaf4f1;border:1px solid #243232;border-radius:999px;padding:8px 12px;font:600 12px Arial,sans-serif;cursor:pointer}" +
    ".jc-sec{display:flex;justify-content:space-between;align-items:baseline;padding:14px 14px 8px}" +
    ".jc-sec b{font:800 14px Poppins,Arial,sans-serif}.jc-sec span{font:500 11px Arial,sans-serif;color:#86a09a}" +
    ".jc-part{display:flex;gap:12px;width:calc(100% - 24px);margin:0 12px 10px;padding:10px;background:#151b1b;border:1px solid #243232;border-radius:16px;cursor:pointer;color:inherit;text-align:left;font:inherit}" +
    ".jc-th{width:86px;height:130px;border-radius:12px;background:#000 center/cover;position:relative;flex:none}" +
    ".jc-th:after{content:'\\25B6';position:absolute;inset:0;margin:auto;width:34px;height:34px;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;display:flex;align-items:center;justify-content:center;font-size:14px;padding-left:3px;box-sizing:border-box}" +
    ".jc-pi{display:flex;flex-direction:column;justify-content:center;gap:3px;min-width:0}" +
    ".jc-pn{color:#3fe0c5;font:800 11px Arial,sans-serif;letter-spacing:1.5px}" +
    ".jc-pt{font:800 16px/1.2 Poppins,Arial,sans-serif;color:#eaf4f1}" +
    ".jc-pm{font:500 12px Arial,sans-serif;color:#86a09a}" +
    ".jc-next{margin:0 12px 10px;padding:14px;border:1px dashed #243232;border-radius:16px;color:#86a09a;font:500 13px Arial,sans-serif;display:flex;justify-content:space-between;gap:8px}" +
    ".jc-next b{color:#eaf4f1}";
  document.head.appendChild(css);

  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function P() { return window.Porch; }
  function etToday() { try { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function addDay(d, n) { var x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
  function md(d) { var p = String(d).split("-"); return MON[Number(p[1]) - 1] + " " + Number(p[2]); }
  function monthOf(d) { return MONTH[Number(String(d).split("-")[1]) - 1]; }
  function clock(s) { s = Math.max(0, Math.round(Number(s) || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function when(next) {
    if (!next) return "";
    var t = etToday();
    return next.day === t ? "today at 8 AM" : next.day === addDay(t, 1) ? "tomorrow at 8 AM" : md(next.day) + " at 8 AM";
  }

  var state = { parts: [], all: [], spins: {}, next: null, steps: {}, me: null };

  async function load() {
    var p = P(), parts = [], info = null, me = null;
    try { parts = await p.rest("porch_jc_parts?posted_at=not.is.null&select=part_no,step,day,talk_title,bb_page,length_s,spin_id&order=part_no.asc"); } catch (e) { parts = []; }
    try { info = await p.rpc("porch_jc_next", {}); } catch (e) { info = null; }
    if (p.me && p.me.uid) { try { me = await p.rpc("porch_jc_me", {}); } catch (e) { me = null; } }
    var ids = parts.map(function (x) { return x.spin_id; }).filter(Boolean), spins = {};
    if (ids.length) {
      try { (await p.rest("porch_spins?id=in.(" + ids.join(",") + ")&status=eq.ready&select=" + COLS)).forEach(function (s) { spins[s.id] = s; }); } catch (e) {}
    }
    /* v5.20 (Mike, 2 Jan 2027: "you can go through the whole Joe and Charlie thing on your own but then on the porch
       we just post one a day"): every part that has its video plays in the Spins player, posted to the Porch or not.
       A part not posted yet has no Porch post behind it, so no comments or hearts on it until its day. */
    var all = [];
    try { all = (await p.rpc("porch_jc_all", {})) || []; } catch (e) { all = []; }
    var jcU = null; for (var sk in spins) { jcU = spins[sk].user_id; break; }
    state.all = all.map(function (x) {
      var real = x.spin_id && spins[x.spin_id];
      var base = real || { id: "00000000-0000-4000-8000-" + ("000000000000" + x.part_no).slice(-12), user_id: jcU, post_id: null,
        video_guid: x.video_guid, caption: x.caption, muted: false, status: "ready", pinned: false, length_s: x.length_s,
        width: 1080, height: 1920, resolutions: x.resolutions, music: null, created_at: x.day + "T13:00:00Z",
        expires_at: "9999-12-31T00:00:00Z", views: 0, passable: false };
      return Object.assign({}, base, { part_no: x.part_no, talk_title: x.talk_title, bb_page: x.bb_page });
    }).filter(function (x) { return x.user_id && x.video_guid; });
    state.parts = parts.filter(function (x) { return spins[x.spin_id]; });
    state.spins = spins;
    state.next = info && info.next ? info.next : null;
    state.steps = info && info.steps ? info.steps : {};
    state.me = me && me.part_no ? me : null;
  }

  function list() {
    if (state.all && state.all.length) return state.all;
    return state.parts.map(function (x) { return Object.assign({}, state.spins[x.spin_id], { part_no: x.part_no, talk_title: x.talk_title, bb_page: x.bb_page }); });
  }
  function play(el, i, at) {
    var p = P(), l = list();
    if (!l.length || !window.PorchSpins || !window.PorchSpins.openSeries) return;
    var nx = l.length > state.parts.length ? null : state.next;      /* the whole study is in the list: no "drops tomorrow" card */
    return window.PorchSpins.openSeries(l, Math.max(0, Math.min(i, l.length - 1)), {
      startAt: at || 0,
      endText: nx ? "Part " + nx.part_no + " drops " + when(nx) : "",
      endSub: nx ? "Joe & Charlie \u00b7 Jaywalker\u2019s Big Book Study" : "",
      onPos: function (item, t) {
        state.me = { part_no: item.part_no, pos_s: t };
        if (p.me && p.me.uid) p.rpc("porch_jc_save", { p_part: item.part_no, p_pos: Math.round(t * 10) / 10 }).then(function () {}, function () {});
      },
      onClose: function () { if (el && el.isConnected) paint(el); }
    });
  }

  function paint(el) {
    var parts = state.parts, nx = state.next, me = state.me, h = "";
    h += '<div class="jc-hero"><h3>JOE &amp; CHARLIE<br>BIG BOOK STUDY</h3><div class="t">PART OF JAYWALKER\u2019S BIG BOOK STUDY</div>' +
      "<p>The whole Big Book, page by page, from their tapes. A new part every morning. Start at Part 1 and keep swiping.</p></div>";
    if (parts.length) {
      var ri = 0, rt = 0;
      var every = state.all && state.all.length ? state.all : parts;
      if (me) { for (var k = 0; k < every.length; k++) if (every[k].part_no === me.part_no) { ri = k; rt = Number(me.pos_s) || 0; } }
      var rp = every[ri];
      h += '<div class="jc-res"><button type="button" class="jc-cont" data-jc-resume>\u25b6<div>Pick up where you left off<small>Part ' + rp.part_no + " \u00b7 " + esc(rp.talk_title) + " \u00b7 " + clock(rt) + " in</small></div></button>" +
        '<button type="button" class="jc-over" data-jc-start>\u21ba Start from the beginning</button></div>';
      el._jcResume = { i: ri, t: rt };
    }
    /* by step, in order; the next part's card goes under its own step */
    var groups = [], by = {};
    parts.forEach(function (x, i) { if (!by[x.step]) { by[x.step] = { step: x.step, day: x.day, items: [] }; groups.push(by[x.step]); } by[x.step].items.push({ x: x, i: i }); });
    if (nx && !by[nx.step]) { by[nx.step] = { step: nx.step, day: nx.day, items: [] }; groups.push(by[nx.step]); }
    groups.forEach(function (g) {
      var all = Number(state.steps[g.step]) || 0;
      h += '<div class="jc-sec"><b>Step ' + g.step + " \u00b7 " + monthOf(g.day) + "</b><span>" + g.items.length + (all ? " of " + all : "") + " out</span></div>";
      g.items.forEach(function (o) {
        var x = o.x, s = state.spins[x.spin_id];
        h += '<button type="button" class="jc-part" data-jc-i="' + o.i + '"><span class="jc-th" style="background-image:url(\'' + esc(CDN + "/" + s.video_guid + "/thumbnail.jpg") + '\')"></span>' +
          '<span class="jc-pi"><span class="jc-pn">PART ' + x.part_no + " \u00b7 " + md(x.day).toUpperCase() + '</span><span class="jc-pt">' + esc(x.talk_title) + "</span>" +
          (x.bb_page ? '<span class="jc-pm">Big Book p. ' + esc(x.bb_page) + "</span>" : "") +
          (x.length_s || s.length_s ? '<span class="jc-pm">' + clock(x.length_s || s.length_s) + "</span>" : "") + "</span></button>";
      });
      if (nx && nx.step === g.step) h += '<div class="jc-next"><span><b>Part ' + nx.part_no + "</b> \u00b7 next part of the Big Book</span><span>" + md(nx.day) + ", 8 AM</span></div>";
    });
    el.innerHTML = '<div class="jc">' + h + "</div>";
  }

  async function render(el) {
    if (!el) return;
    el.innerHTML = '<div class="jc"><div class="skel" style="height:160px;margin:12px"></div></div>';
    await load();
    if (!el.isConnected) return;
    paint(el);
    if (el._jcWired) return;
    el._jcWired = true;
    el.addEventListener("click", function (e) {
      var t = e.target;
      if (t.closest("[data-jc-resume]")) { var r = el._jcResume || { i: 0, t: 0 }; play(el, r.i, r.t); return; }
      if (t.closest("[data-jc-start]")) { play(el, 0, 0); return; }
      var c = t.closest("[data-jc-i]"); if (c) play(el, Number(c.getAttribute("data-jc-i")), 0);
    });
  }

  /* v5.19 (Mike, 2 Jan 2027: "keep the whole Joe and Charlie Big Book study in order ... whenever I swipe up, it goes to
     the next one"): a Joe & Charlie Spin opened from ANYWHERE (the Porch, the Spins strip, a link, an alert) plays as the
     study, in part order, starting at the part that was tapped. Answers false for any other Spin, and the regular
     player takes it. spin = the Spin's row (id, user_id). */
  var jcUid = null, jcAt = 0;
  async function openFromSpin(spin, then) {
    try {
      if (!spin || !spin.id || !window.PorchSpins || !window.PorchSpins.openSeries) return false;
      if (jcUid && spin.user_id !== jcUid) return false;                       /* somebody else's Spin */
      if (!state.spins[spin.id] && Date.now() - jcAt > 30000) {
        await load(); jcAt = Date.now();
        for (var k in state.spins) { jcUid = state.spins[k].user_id; break; }
      }
      var l = list(), i = -1;
      for (var n = 0; n < l.length; n++) if (l[n].id === spin.id) i = n;
      if (i < 0) return false;
      await play(null, i, 0);
      if (then) { try { then(); } catch (e) {} }
      return true;
    } catch (e) { return false; }
  }

  window.RMJoeCharlie = { render: render, openFromSpin: openFromSpin };
})();
