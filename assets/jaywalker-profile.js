/* ==========================================================================
   @JAYWALKER'S PROFILE IS THE STUDY (v4.48, 25 Dec 2026). Mike approved the mockup: "I love it. It looks great."
   Order: today's full typewriter card (+ "Open today's card + answer one"), the last 3 days as small tiles,
   then the 2027 study month by month. Tap a month and it opens with all of that month's days to scroll
   through; tap again to close. The current month starts open. Months that haven't started are dimmed.
   Tap any day to open its full card (/study?day=...). Nothing shows early: only days up to today.

   RMJaywalker.render(el)   draws it into el (used by the Porch profile and the public /jaywalker page)
   ========================================================================== */
(function () {
  "use strict";
  if (window.RMJaywalker) return;
  var DB = "https://rlytvfehbglsjfvprtbp.supabase.co";
  var KEY = "sb_publishable_5r-l8Bj8PjXhq5qpp1b26g_QQ7xPQ7P";
  var MON = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
  var MONTH = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  /* one line per month (fellowship/jaywalker-curriculum-2027.txt) */
  var IDEA = [
    "I can't drink like other people.", "Something bigger than me can.", "Out of the driver's seat.",
    "Find what's in the way.", "No more secrets.", "Ready to let it go.", "Ask for it to be taken.",
    "The list of who we hurt.", "Clean up the wreckage.", "Clean house every day.",
    "Quiet the noise. Ask for direction.", "Give it away to keep it."
  ];
  var KIND = { card: "CARD", meme: "MEME", reel: "REEL", video: "VIDEO", squad: "SQUAD CHECK", recap: "RUN IT BACK", picture: "PICTURE" };

  var css = document.createElement("style");
  css.textContent =
    ".jw{color:#f1e7cf;text-align:left}" +
    ".jw .jw-h{font:900 11px Arial,sans-serif;letter-spacing:.14em;color:#e0bd6a;margin:18px 14px 8px}" +
    ".jw .jw-go{display:block;margin:12px 12px 0;padding:13px;border-radius:12px;background:#e0bd6a;color:#17130b;text-align:center;font:900 14px Arial,sans-serif;text-decoration:none}" +
    ".jw .jw-row3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:0 12px}" +
    ".jw .jw-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 12px 12px}" +
    ".jw .jw-t{display:block;border-radius:12px;background:#1b1913;border:1px solid #2e2a22;overflow:hidden;color:#f6efdc;text-decoration:none}" +
    ".jw .jw-t.rd{border-color:#e0bd6a}" +
    ".jw .jw-dn{font:700 11px 'Courier Prime',monospace;letter-spacing:.08em;padding:6px 8px;color:#f0d27d}" +
    ".jw .jw-m{position:relative;aspect-ratio:1/1;display:grid;place-items:center;padding:10px;text-align:center;background:#f1e6c9;color:#1c1913;" +
      "background-image:radial-gradient(rgba(120,90,40,.10) 1px,transparent 1.2px);background-size:5px 5px;background-position:center;background-repeat:repeat}" +
    ".jw .jw-m span{font:400 15px/1.15 'Special Elite','Courier New',monospace}" +
    ".jw .jw-row3 .jw-m span{font-size:12.5px}" +
    ".jw .jw-m.pic{background-size:cover;color:#fff}" +
    ".jw .jw-m.pic span{position:absolute;left:6px;right:6px;bottom:6px;font:800 11.5px/1.2 Arial,sans-serif;text-shadow:0 1px 6px #000}" +
    ".jw .jw-m.vid{background:radial-gradient(circle at 50% 35%,#5b3a1a,#120c06 75%);color:#fff}" +
    ".jw .jw-m.vid:before{content:'\\25B6';width:40px;height:40px;border-radius:50%;border:2px solid #fff;display:grid;place-items:center;background:rgba(0,0,0,.5);font-size:15px;padding-left:3px}" +
    ".jw .jw-m.vid span{position:absolute;left:6px;right:6px;bottom:6px;font:800 11.5px/1.2 Arial,sans-serif}" +
    ".jw .jw-m.sq{background:linear-gradient(155deg,#1f6bff,#26d0ce);color:#fff}.jw .jw-m.sq span{font:900 13px/1.2 Arial,sans-serif}" +
    ".jw .jw-m.rc{background:linear-gradient(160deg,#2a2316,#15120d);color:#f1e6c9;border:2px solid #e0bd6a}" +
    ".jw .jw-k{font:800 10px Arial,sans-serif;letter-spacing:.1em;color:#9c9484;padding:5px 8px}" +
    ".jw .jw-acc{padding:0 12px}" +
    ".jw .jw-mo{border-radius:14px;background:#1b1913;border:1px solid #2e2a22;margin:0 0 8px;overflow:hidden}" +
    ".jw .jw-mo.open{border-color:#e0bd6a}" +
    ".jw .jw-mh{display:flex;align-items:center;gap:12px;width:100%;padding:12px;border:0;background:none;color:inherit;text-align:left;cursor:pointer}" +
    ".jw .jw-mm{flex:none;width:50px;height:50px;border-radius:10px;background:#f1e6c9;color:#b3261e;display:grid;place-items:center;font:400 17px 'Special Elite',monospace;border:2px solid #b3261e;transform:rotate(-3deg)}" +
    ".jw .jw-mh b{display:block;font:400 17px 'Special Elite',monospace;color:#f1e6c9}.jw .jw-mh small{color:#9c9484;font-size:12.5px}" +
    ".jw .jw-pr{margin-left:auto;font:900 12px Arial,sans-serif;color:#17130b;background:#e0bd6a;border-radius:999px;padding:3px 8px;white-space:nowrap}" +
    ".jw .jw-ch{color:#e0bd6a;font-size:16px;margin-left:6px}.jw .jw-mo.lk{opacity:.5}.jw .jw-mo.lk .jw-ch{margin-left:auto}" +
    ".jw .jw-mo.lk .jw-mh{cursor:default}" +
    ".jw .jw-more{grid-column:1/-1;text-align:center;margin:4px;color:#f0d27d;font:800 13px Arial,sans-serif}" +
    ".jw .jw-empty{margin:12px;padding:20px 16px;border-radius:16px;border:2px dashed #3a342a;text-align:center;color:#cdbf9f}" +
    ".jw .jw-empty b{display:block;font:400 20px 'Special Elite',monospace;color:#f1e6c9;margin-bottom:6px}" +
    ".jw-badge{display:inline-block;margin:8px 0 0;font:700 11px 'Courier Prime',monospace;letter-spacing:.1em;color:#17130b;background:#e0bd6a;padding:4px 10px;border-radius:4px}";
  document.head.appendChild(css);

  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function today() { try { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  async function tok() { try { return window.RMAccount && RMAccount.signedIn && RMAccount.signedIn() ? await RMAccount.token() : null; } catch (e) { return null; } }

  function kindOf(s) {
    var k = String(s.kind || "").toLowerCase();
    if (k) return k;
    return "card";
  }
  function tile(s, read) {
    var k = kindOf(s), t = s.headline || s.takeaway || "", m;
    if (k === "video" || k === "reel") m = '<div class="jw-m vid"' + (s.media_thumb ? ' style="background:url(' + esc(s.media_thumb) + ') center/cover"' : "") + "><span>" + esc(t) + "</span></div>";
    else if ((k === "meme" || k === "picture") && s.media_thumb) m = '<div class="jw-m pic" style="background-image:url(' + esc(s.media_thumb) + ')"><span>' + esc(t) + "</span></div>";
    else if (k === "squad") m = '<div class="jw-m sq"><span>' + esc(t) + "</span></div>";
    else if (k === "recap") m = '<div class="jw-m rc"><span>' + esc(t) + "</span></div>";
    else m = '<div class="jw-m"><span>' + esc(t) + "</span></div>";
    return '<a class="jw-t' + (read ? " rd" : "") + '" href="/study?day=' + esc(s.day) + '"><div class="jw-dn">DAY ' + esc(s.day_no || "") + (read ? " \u2713" : "") + "</div>" + m +
      '<div class="jw-k">' + esc(KIND[k] || "CARD") + "</div></a>";
  }

  async function render(el) {
    if (!el) return;
    el.classList.add("jw");
    el.innerHTML = '<div class="jw-h">LOADING THE STUDY\u2026</div>';
    var t = await tok(), T = today();
    var H = { apikey: KEY, Authorization: "Bearer " + (t || KEY) };
    var rows = [];
    try { var r = await fetch(DB + "/rest/v1/porch_study?day=lte." + T + "&select=*&order=day.desc&limit=400", { headers: H }); if (r.ok) rows = await r.json(); } catch (e) {}
    var mine = {};
    if (t && rows.length) {
      try {
        var r2 = await fetch(DB + "/rest/v1/rpc/porch_study_my_days", { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, H), body: JSON.stringify({ p_from: rows[rows.length - 1].day, p_to: T }) });
        if (r2.ok) (await r2.json() || []).forEach(function (d) { mine[d] = 1; });
      } catch (e) {}
    }
    var year = +(rows[0] ? rows[0].day : (T < "2027-01-01" ? "2027-01-01" : T)).slice(0, 4);
    var h = "";
    var top = rows[0];
    if (!top) {
      h += '<div class="jw-empty"><b>The study starts January 1.</b>One step a month. A little Big Book every day. Bring a friend.</div>';
    } else {
      h += '<div class="jw-h">' + (top.day === T ? "TODAY \u00b7 DAY " : "LATEST \u00b7 DAY ") + esc(top.day_no || "") + "</div>";
      h += window.RMStudyCard ? RMStudyCard.html(top) : "";
      h += '<a class="jw-go" href="/study' + (top.day === T ? "" : "?day=" + top.day) + '">Open ' + (top.day === T ? "today\u2019s" : "the latest") + " card + answer one \u203a</a>";
      var last = rows.slice(1, 4);
      if (last.length) h += '<div class="jw-h">THE LAST FEW DAYS</div><div class="jw-row3">' + last.map(function (s) { return tile(s, mine[s.day]); }).join("") + "</div>";
    }
    /* month by month */
    var byMo = {}; rows.forEach(function (s) { var k = s.day.slice(0, 7); (byMo[k] = byMo[k] || []).push(s); });
    var curKey = T.slice(0, 7);
    h += '<div class="jw-h">THE ' + year + " STUDY \u00b7 MONTH BY MONTH</div><div class=\"jw-acc\">";
    for (var i = 0; i < 12; i++) {
      var key = year + "-" + String(i + 1).padStart(2, "0"), list = (byMo[key] || []).slice().sort(function (a, b) { return a.day < b.day ? -1 : 1; });
      var step = (list[0] && list[0].step) || i + 1;
      if (!list.length) {
        h += '<div class="jw-mo lk"><div class="jw-mh"><span class="jw-mm">' + MON[i] + '</span><div><b>Step ' + step + " study</b><small>" +
          (key > curKey ? "Starts " + MONTH[i] + " 1" : esc(IDEA[i])) + '</small></div><span class="jw-ch">\u25b8</span></div></div>';
        continue;
      }
      var read = list.filter(function (s) { return mine[s.day]; }).length;
      var days = new Date(year, i + 1, 0).getDate();
      var open = key === curKey || (key === (top && top.day.slice(0, 7)));
      h += '<div class="jw-mo' + (open ? " open" : "") + '" data-jw-mo="' + key + '"><button type="button" class="jw-mh" aria-expanded="' + open + '"><span class="jw-mm">' + MON[i] + "</span><div><b>Step " + step + " study</b><small>" + esc(IDEA[i]) + "</small></div>" +
        (t ? '<span class="jw-pr">' + read + "/" + days + "</span>" : "") + '<span class="jw-ch">' + (open ? "\u25be" : "\u25b8") + "</span></button>" +
        '<div class="jw-grid"' + (open ? "" : " hidden") + ">" + list.slice().reverse().map(function (s) { return tile(s, mine[s.day]); }).join("") +
        (key === curKey ? '<p class="jw-more">More ' + MONTH[i] + " days show up as they happen</p>" : "") + "</div></div>";
    }
    h += "</div>";
    el.innerHTML = h;
    el.querySelectorAll("[data-jw-mo] .jw-mh").forEach(function (b) {
      b.addEventListener("click", function () {
        var box = b.parentNode, g = box.querySelector(".jw-grid"), on = !box.classList.contains("open");
        box.classList.toggle("open", on); g.hidden = !on; b.setAttribute("aria-expanded", on);
        b.querySelector(".jw-ch").textContent = on ? "\u25be" : "\u25b8";
      });
    });
  }

  window.RMJaywalker = { render: render };
})();
