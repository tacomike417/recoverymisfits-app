/* "What is this?" pop-up (v4.43, 25 Dec 2026). Mike approved the pop-up mockup: dark screen, gold glow, LET'S GO.
   Starts 1 Jan 2027 for everybody on the Porch, members and visitors, until LET'S GO or the X; then never again on
   that phone. Meant to pop at the end of the season video, even when it is skipped: the video calls
   RMWhatIsThis.show() on end AND on Skip. Until the video exists it pops by itself (Mike: "right").
   Handles only, never real names. Preview any day: /feed/porch.html?wit=1 */
(function () {
  var START = "2027-01-01", KEY = "rm-wit-closed";
  var HS = ["wildbill", "doc", "lois", "sisteriggy", "silky", "ebster", "aa3", "wwjcd", "godsquad"];
  var force = /[?&]wit=1/.test(location.search), shown = false;
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function closed() { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } }
  function due() { return force || (today() >= START && !closed()); }
  function styles() {
    if (document.getElementById("wit-css")) return;
    var css = document.createElement("style"); css.id = "wit-css";
    css.textContent =
      ".witd{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.78);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:14px;overflow-y:auto;animation:witf .25s ease}" +
      "@keyframes witf{from{opacity:0}to{opacity:1}}@keyframes witp{from{transform:scale(.9);opacity:0}to{transform:none;opacity:1}}" +
      ".witp{position:relative;width:100%;max-width:420px;margin:auto;padding:22px 18px 18px;border-radius:24px;border:3px solid #f0d27d;background:linear-gradient(170deg,#3a2c12,#16120b 60%);box-shadow:0 0 0 6px rgba(224,189,106,.18),0 0 60px rgba(240,210,125,.45),0 20px 50px #000;text-align:center;color:#ece2cb;font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;animation:witp .3s ease}" +
      ".witp .wx{position:absolute;right:12px;top:12px;width:36px;height:36px;border-radius:50%;border:1.5px solid rgba(240,210,125,.7);background:#11110f;color:#f0d27d;font:900 19px/1 Arial;cursor:pointer}" +
      ".witp .wk{font:900 11px Arial,sans-serif;letter-spacing:.28em;color:#e0bd6a}" +
      ".witp h2{margin:6px 0 4px;font:900 32px/1 Arial,sans-serif;color:#fff;text-shadow:0 3px 0 #8a6420,0 0 24px rgba(240,210,125,.5)}" +
      ".witp .ws{margin:0 0 14px;font-size:14.5px}" +
      ".witp .wr{display:flex;gap:12px;align-items:center;text-align:left;margin:0 0 9px;padding:10px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(224,189,106,.22);color:#f6efdc}" +
      ".witp .wr b{color:#fff}.witp .fos{color:#f0d27d;font-weight:800}" +
      ".witp .wi{flex:none;width:44px;height:44px;border-radius:12px;display:grid;place-items:center;font-size:26px;background:#e0bd6a;box-shadow:inset 0 -3px 0 rgba(0,0,0,.25)}" +
      ".witp .w2 .wi{background:#7fb0d8}.witp .w3 .wi{background:#c98a4a}" +
      ".witp .wf{display:flex;justify-content:center;margin:0 0 4px}.witp .wf a{margin:0 -7px;position:relative}" +
      ".witp .wf img{width:46px;height:46px;border-radius:50%;border:2.5px solid #f0d27d;object-fit:cover;display:block;background:#222}" +
      ".witp .wh{display:flex;flex-wrap:wrap;justify-content:center;gap:0 7px;margin:6px 0 12px;font:700 11px Arial,sans-serif;color:#cdbf9f}.witp .wh a{color:inherit;text-decoration:none}" +
      ".witp .wgo{margin:12px 0 0;width:100%;padding:15px;border:0;border-radius:14px;background:#f0d27d;color:#17130b;font:900 16px Arial,sans-serif;letter-spacing:.06em;box-shadow:inset 0 -4px 0 rgba(0,0,0,.2);cursor:pointer}" +
      ".witp .wt{margin:10px 0 0;font:900 12.5px Arial,sans-serif;letter-spacing:.14em;color:#e0bd6a}";
    document.head.appendChild(css);
  }
  function show() {
    if (shown || !due()) return; shown = true; styles();
    var faces = HS.map(function (h, i) { return '<a href="/u/' + h + '" style="z-index:' + (20 - i) + '"><img src="/assets/house/' + h + '/avatar.webp" alt="@' + h + '"></a>'; }).join("");
    var handles = HS.map(function (h) { return '<a href="/u/' + h + '">@' + h + '</a>'; }).join("");
    var el = document.createElement("div");
    el.className = "witd"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Welcome to Recovery Misfits");
    el.innerHTML = '<div class="witp"><button type="button" class="wx" aria-label="Close">×</button>' +
      '<div class="wk">WELCOME TO</div><h2>Recovery Misfits!</h2><p class="ws">Recovery Misfits is a recovery social network.<br>Post, comment, hang out.</p>' +
      '<div class="wr"><div class="wi">💀</div><div><b>The old guys showed up</b> for <span class="fos">Fellowship of the Misfit</span>. You can interact with them, or just watch them comment amongst themselves. Either way, <b>YOU BELONG HERE!</b></div></div>' +
      '<div class="wf">' + faces + '</div><div class="wh">' + handles + '</div>' +
      '<div class="wr w2"><div class="wi">📖</div><div><b>A daily step study.</b> One step a month, a little Big Book every day.</div></div>' +
      '<div class="wr w3"><div class="wi">🪙</div><div><b>Your coin and Survival Pile</b> grow as your sober days do.</div></div>' +
      '<button type="button" class="wgo">LET\'S GO</button><div class="wt">GOOD PEOPLE BETWEEN MEETINGS</div></div>';
    function done() { try { localStorage.setItem(KEY, "1"); } catch (e) {} el.remove(); document.removeEventListener("keydown", esc); }
    function esc(e) { if (e.key === "Escape") done(); }
    el.querySelector(".wx").onclick = done; el.querySelector(".wgo").onclick = done;
    el.addEventListener("click", function (e) { if (e.target === el) done(); });
    document.addEventListener("keydown", esc);
    document.body.appendChild(el);
  }
  window.RMWhatIsThis = { show: show, due: due };
  // No season video yet: pop by itself shortly after the Porch loads. When the video ships, it calls show() itself.
  function auto() { if (!window.RMSeasonVideo) setTimeout(show, 1200); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", auto); else auto();
})();
