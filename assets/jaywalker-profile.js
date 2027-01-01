/* ==========================================================================
   @JAYWALKER'S PROFILE IS THE STUDY (v4.61, 27 Dec 2026). Mike approved the study page mockup ("thats fine")
   and then: "why wouldnt it just live on the jaywalkers profile ... its just unique to him".
   Order: the month pills (next month locked), your progress ("You joined in X of Y days", "🔥 N in a row" at 2+),
   the day strip (✓ = you talked about it in the comments, • = missed, TODAY in gold, future days dimmed with a 🔒),
   then the full post for the day you picked. Tapping a locked day: "Day N opens tomorrow morning. See you then."
   Mike: the lock "gives you a reason to come back tomorrow." Nothing shows early: only days up to today.
   ?day=YYYY-MM-DD opens that day (the /study links on the cards land here).

   RMJaywalker.render(el)   draws it into el (used by the Porch profile and the public /u/jaywalker page)
   ========================================================================== */
(function () {
  "use strict";
  if (window.RMJaywalker) return;
  var DB = "https://rlytvfehbglsjfvprtbp.supabase.co";
  var KEY = "sb_publishable_5r-l8Bj8PjXhq5qpp1b26g_QQ7xPQ7P";
  var MONTH = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  var DOW = ["SUN","MON","TUE","WED","THU","FRI","SAT"];
  var KIND = { card: "CARD", meme: "MEME", reel: "REEL", video: "VIDEO", check: "CHECK-IN", picture: "PICTURE", milestone: "MILESTONE", done: "STEP DONE" };
  var AV = "/assets/house/jaywalker/avatar.webp";

  var css = document.createElement("style");
  css.textContent =
    ".jw{color:#f1e7cf;text-align:left}" +
    ".jw .jw-mos{display:flex;gap:8px;padding:12px 12px 4px;overflow-x:auto;scrollbar-width:none}.jw .jw-mos::-webkit-scrollbar{display:none}" +
    ".jw .jw-mo{flex:1 0 140px;border-radius:12px;border:1px solid #3a342a;background:#1b1913;padding:7px 10px;font:800 12px Arial,sans-serif;color:#cdbf9f;text-align:left;cursor:pointer}" +
    ".jw .jw-mo small{display:block;font:700 10px Arial,sans-serif;letter-spacing:.08em;color:#8f8676}" +
    ".jw .jw-mo.on{background:#e0bd6a;color:#17130b;border-color:#e0bd6a}.jw .jw-mo.on small{color:#4a3c18}" +
    ".jw .jw-mo.lk{opacity:.55;cursor:default}" +
    ".jw .jw-prog{margin:8px 12px 2px;display:flex;justify-content:space-between;gap:8px;font:800 13px Arial,sans-serif;color:#f0d27d}" +
    ".jw .jw-prog i{font-style:normal;color:#cdbf9f;font-weight:700;white-space:nowrap}" +
    ".jw .jw-strip{display:flex;gap:7px;overflow-x:auto;padding:12px 12px 12px;scrollbar-width:none;cursor:grab}.jw .jw-strip::-webkit-scrollbar{display:none}" +
    ".jw .jw-d{flex:0 0 54px;height:66px;border-radius:12px;border:1px solid #3a342a;background:#1b1913;color:#cdbf9f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;position:relative;cursor:pointer;user-select:none;padding:0}" +
    ".jw .jw-d small{font:800 10px Arial,sans-serif;letter-spacing:.06em;color:#8f8676}" +
    ".jw .jw-d b{font:900 19px Arial,sans-serif;color:#f1e7cf}" +
    ".jw .jw-d em{font-style:normal;font:900 11px Arial,sans-serif;color:#6fcf7a;height:13px}" +
    ".jw .jw-d.miss em{color:#6a6356}" +
    ".jw .jw-d.today{border:2px solid #e0bd6a;background:#2a2416}.jw .jw-d.today small{color:#e0bd6a}" +
    ".jw .jw-d.sel{box-shadow:0 0 0 3px #f0d27d inset}" +
    ".jw .jw-d.lock{opacity:.42;background:#151410}.jw .jw-d.lock em{color:#cdbf9f}" +
    ".jw .jw-tag{position:absolute;top:-7px;left:50%;transform:translateX(-50%);font:900 8.5px Arial,sans-serif;letter-spacing:.08em;background:#e0bd6a;color:#17130b;border-radius:999px;padding:1px 6px}" +
    ".jw .jw-post{margin:4px 10px 12px;border:2px solid #2e2a22;border-radius:18px;background:#1b1913;overflow:hidden;padding-bottom:12px}" +
    ".jw .jw-hd{display:flex;align-items:center;gap:10px;padding:10px 12px}" +
    ".jw .jw-hd img{width:40px;height:40px;border-radius:50%;border:2px solid #e0bd6a;object-fit:cover}" +
    ".jw .jw-hd b{display:block;font-size:14.5px;color:#fff}.jw .jw-hd span{font-size:12px;color:#9c9484}" +
    ".jw .jw-kind{margin-left:auto;font:900 10px Arial,sans-serif;letter-spacing:.08em;color:#17130b;background:#e0bd6a;border-radius:999px;padding:3px 9px}" +
    ".jw .jw-open{margin:0 14px 10px;font:800 15.5px/1.3 Arial,sans-serif;color:#fff}" +
    ".jw .jw-media{margin:0 12px;border-radius:14px;overflow:hidden;background:#000}.jw .jw-media img,.jw .jw-media video{display:block;width:100%}" +
    ".jw .jw-talk{display:block;width:calc(100% - 24px);margin:12px 12px 0;padding:13px;border-radius:12px;border:0;background:#e0bd6a;color:#17130b;text-align:center;font:900 14px Arial,sans-serif;text-decoration:none;cursor:pointer}" +
    ".jw .jw-talk.did{background:#2b3a26;color:#b9f0b0}" +
    ".jw .jw-empty{margin:12px;padding:20px 16px;border-radius:16px;border:2px dashed #3a342a;text-align:center;color:#cdbf9f}" +
    ".jw .jw-empty b{display:block;font:400 20px 'Special Elite',monospace;color:#f1e6c9;margin-bottom:6px}" +
    ".jw-toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%) translateY(20px);opacity:0;transition:.25s;background:#f1e7cf;color:#17130b;border-radius:14px;padding:12px 16px;font:800 14px Arial,sans-serif;max-width:340px;width:max-content;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.6);z-index:99999;pointer-events:none}" +
    ".jw-toast.show{opacity:1;transform:translateX(-50%)}" +
    ".jw-badge{display:inline-block;margin:8px 0 0;font:700 11px 'Courier Prime',monospace;letter-spacing:.1em;color:#17130b;background:#e0bd6a;padding:4px 10px;border-radius:4px}";
  document.head.appendChild(css);

  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function today() { try { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function dt(d) { return new Date(d + "T12:00:00"); }
  async function tok() { try { return window.RMAccount && RMAccount.signedIn && RMAccount.signedIn() ? await RMAccount.token() : null; } catch (e) { return null; } }
  function inPorch() { return !!document.getElementById("feed"); }

  var tt;
  function toast(m) {
    var t = document.querySelector(".jw-toast");
    if (!t) { t = document.createElement("div"); t.className = "jw-toast"; document.body.appendChild(t); }
    t.textContent = m; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("show"); }, 2600);
  }

  async function render(el) {
    if (!el) return;
    el.classList.add("jw");
    el.innerHTML = '<div class="jw-empty">Loading the study\u2026</div>';
    var t = await tok(), T = today();
    var H = { apikey: KEY, Authorization: "Bearer " + (t || KEY) };
    async function get(path) { try { var r = await fetch(DB + "/rest/v1/" + path, { headers: H }); return r.ok ? await r.json() : []; } catch (e) { return []; } }
    async function rpc(name) { try { var r = await fetch(DB + "/rest/v1/rpc/" + name, { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, H), body: "{}" }); return r.ok ? await r.json() : []; } catch (e) { return []; } }

    var got = await Promise.all([get("porch_study?day=lte." + T + "&select=*&order=day.asc&limit=400"), rpc("porch_study_calendar"), t ? rpc("porch_study_my_talks") : Promise.resolve([]), t ? rpc("porch_study_preview") : Promise.resolve([])]);
    var rows = got[0] || [], cal = got[1] || [], talks = {};
    (got[2] || []).forEach(function (d) { talks[typeof d === "string" ? d : d.porch_study_my_talks] = 1; });
    var byDay = {}; rows.forEach(function (s) { byDay[s.day] = s; });
    /* preview (27 Dec 2026, Mike: let Corinna see the entire study): the server only answers for people on porch_study_previewers */
    (got[3] || []).forEach(function (r) { var s = r && r.porch_study_preview ? r.porch_study_preview : r; if (s && s.day && !byDay[s.day]) { byDay[s.day] = s; rows.push(s); } });
    cal.forEach(function (c) { if (!byDay[c.day] && c.day <= T) { /* planned but not posted yet (before 5 AM): still locked */ } });
    var days = cal.length ? cal.map(function (c) { return c.day; }) : rows.map(function (s) { return s.day; });
    var calOf = {}; cal.forEach(function (c) { calOf[c.day] = c; });
    rows.forEach(function (s) { if (!calOf[s.day]) { calOf[s.day] = { day: s.day, day_no: s.day_no, step: s.step }; days.push(s.day); } });
    days = days.filter(function (d, i) { return days.indexOf(d) === i; }).sort();
    var open = function (d) { return !!byDay[d]; };

    /* the day to show: ?day=, else today, else the latest open day */
    var want = ""; try { want = new URLSearchParams(location.search).get("day") || sessionStorage.getItem("rm_jw_day") || ""; sessionStorage.removeItem("rm_jw_day"); } catch (e) {}
    var openDays = days.filter(open);
    var sel = open(want) ? want : open(T) ? T : openDays.length ? (T < openDays[0] ? openDays[0] : openDays[openDays.length - 1]) : "";
    var months = []; days.forEach(function (d) { var k = d.slice(0, 7); if (months.indexOf(k) < 0) months.push(k); });
    var mo = sel ? sel.slice(0, 7) : (months[0] || T.slice(0, 7));

    function streak() {
      var k = 0, i = openDays.length - 1;
      if (i >= 0 && openDays[i] === T && !talks[T]) i--;           /* today isn't over yet */
      for (; i >= 0 && talks[openDays[i]]; i--) k++;
      return k;
    }

    function paint() {
      var h = "";
      /* month pills, plus the next month, locked */
      var last = months[months.length - 1];
      var pills = months.slice();
      if (last) { var y = +last.slice(0, 4), m = +last.slice(5, 7); var nx = m === 12 ? (y + 1) + "-01" : y + "-" + String(m + 1).padStart(2, "0"); pills.push(nx); }
      h += '<div class="jw-mos">' + pills.map(function (k) {
        var first = days.filter(function (d) { return d.slice(0, 7) === k; })[0];
        var step = first ? calOf[first].step : (last && calOf[days[days.length - 1]] ? calOf[days[days.length - 1]].step + 1 : null);
        var mi = +k.slice(5, 7) - 1;
        var locked = !first || !days.some(function (d) { return d.slice(0, 7) === k && open(d); });
        if (locked) return '<div class="jw-mo lk">\ud83d\udd12 ' + MONTH[mi].toUpperCase() + "<small>" + (step ? "STEP " + step + " \u00b7 " : "") + "OPENS " + MONTH[mi].slice(0, 3).toUpperCase() + " 1</small></div>";
        return '<button type="button" class="jw-mo' + (k === mo ? " on" : "") + '" data-jw-mo="' + k + '">' + MONTH[mi].toUpperCase() + "<small>STEP " + esc(step) + "</small></button>";
      }).join("") + "</div>";

      /* your progress */
      var inMo = days.filter(function (d) { return d.slice(0, 7) === mo; }), openMo = inMo.filter(open);
      if (t && openMo.length) {
        var did = openMo.filter(function (d) { return talks[d]; }).length, k = streak();
        h += '<div class="jw-prog"><span>You joined in ' + did + " of " + openMo.length + (openMo.length === 1 ? " day" : " days") + "</span><i>" + (k >= 2 ? "\ud83d\udd25 " + k + " in a row" : "") + "</i></div>";
      }

      /* the day strip */
      h += '<div class="jw-strip">' + inMo.map(function (d) {
        var c = "jw-d", em = "", x = dt(d);
        if (!open(d)) { c += " lock"; em = "\ud83d\udd12"; }
        else if (t && talks[d]) em = "\u2713";
        else if (t && d < T) { c += " miss"; em = "\u2022"; }
        if (d === T) c += " today";
        if (d === sel) c += " sel";
        return '<button type="button" class="' + c + '" data-jw-day="' + d + '">' + (d === T ? '<span class="jw-tag">TODAY</span>' : "") +
          "<small>" + DOW[x.getDay()] + "</small><b>" + x.getDate() + "</b><em>" + em + "</em></button>";
      }).join("") + "</div>";

      /* the post */
      var s = byDay[sel];
      if (!s || sel.slice(0, 7) !== mo) {
        var first = openDays[0];
        h += first ? "" : '<div class="jw-empty"><b>The study starts January 1.</b>One step a month. A little Big Book every day. Come back on the 1st.</div>';
      } else {
        var media = "";
        if (s.media && /\.mp4$/.test(s.media)) media = '<div class="jw-media rmvpw"><video src="' + esc(s.media) + '" poster="' + esc(s.media.replace(".mp4", "-cover.jpg")) + '" controls playsinline preload="none"></video><button type="button" class="rmvp" data-rmvp aria-label="Play the video">\u25b6<small>TAP TO PLAY</small></button></div>';
        else if (s.media) media = '<div class="jw-media"><img src="' + esc(s.media) + '" alt=""></div>';
        var did2 = t && talks[s.day];
        var talk = s.preview
          ? '<div class="jw-talk did">\ud83d\udc41 Preview \u00b7 comments open on ' + esc(dt(s.day).toLocaleDateString("en-US", { month: "short", day: "numeric" })) + "</div>"
          : inPorch()
          ? '<button type="button" class="jw-talk' + (did2 ? " did" : "") + '" data-openpost="' + esc(s.post_id) + '">' + (did2 ? "\u2713 You talked about this one. See the comments" : "Talk about it in the comments \ud83d\udc47") + "</button>"
          : '<a class="jw-talk" href="/p/' + esc(s.post_id) + '">Talk about it in the comments \ud83d\udc47</a>';
        h += '<article class="jw-post" data-sc-wrap><div class="jw-hd"><img src="' + AV + '" alt=""><div><b>@jaywalker</b><span>Day ' + esc(s.day_no) + " \u00b7 " +
          (s.day === T ? "today" : dt(s.day).toLocaleDateString("en-US", { month: "short", day: "numeric" })) + '</span></div><span class="jw-kind">' + esc(KIND[s.kind] || "CARD") + "</span></div>" +
          (s.opener ? '<p class="jw-open">' + esc(s.opener) + "</p>" : "") + media +
          (window.RMStudyCard ? RMStudyCard.html(s) + RMStudyCard.buttons(s) : "") + talk + "</article>";
      }
      el.innerHTML = h;

      var strip = el.querySelector(".jw-strip"), on = strip && strip.querySelector(".sel, .today");
      if (on) strip.scrollLeft = on.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft - strip.clientWidth / 2 + 27;
      if (strip) { var dn = false, x0 = 0, l0 = 0, moved = false;
        strip.addEventListener("mousedown", function (e) { dn = true; moved = false; x0 = e.pageX; l0 = strip.scrollLeft; });
        window.addEventListener("mouseup", function () { dn = false; });
        strip.addEventListener("mousemove", function (e) { if (dn) { if (Math.abs(e.pageX - x0) > 4) moved = true; strip.scrollLeft = l0 - (e.pageX - x0); } });
        strip.addEventListener("click", function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
      }
    }

    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-jw-day]");
      if (b) {
        var d = b.dataset.jwDay;
        if (!open(d)) {
          var n = calOf[d] ? calOf[d].day_no : "";
          var tm = new Date(dt(T).getTime() + 86400000).toISOString().slice(0, 10);
          toast(d === tm || d === T ? "Day " + n + " opens " + (d === T ? "this" : "tomorrow") + " morning. See you then. \ud83d\udd12"
            : "Day " + n + " opens " + dt(d).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }) + ". \ud83d\udd12");
          return;
        }
        sel = d; paint(); return;
      }
      var m = e.target.closest("[data-jw-mo]");
      if (m) { mo = m.dataset.jwMo; var od = days.filter(function (d) { return d.slice(0, 7) === mo && open(d); }); sel = od.indexOf(T) > -1 ? T : od[od.length - 1] || ""; paint(); }
    });
    paint();
  }

  window.RMJaywalker = { render: render };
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
