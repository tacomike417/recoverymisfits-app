/* "What is this?" box (v4.41, 25 Dec 2026). Mike approved the mockup: "yes i like it and that shows starting jan 1st...
   that's when we start this change". Sits under the coin + Survival Pile row on the Porch for everybody, members and
   visitors, from 1 Jan 2027 until they tap the X; then never again on that phone. Uses handles, never real names. */
(function () {
  var START = "2027-01-01", KEY = "rm-wit-closed";
  var d = new Date(), ymd = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  var force = /[?&]wit=1/.test(location.search);
  if (ymd < START && !force) return;
  try { if (localStorage.getItem(KEY) && !force) return; } catch (e) {}
  var HS = ["wildbill", "doc", "lois", "iggy", "silky", "ebster", "aa3", "wwjcd", "godsquad"];
  var css = document.createElement("style");
  css.textContent =
    ".wit{position:relative;margin:12px 12px 6px;padding:16px 16px 14px;border-radius:18px;border:2px solid #e0bd6a;background:linear-gradient(160deg,#2a2316,#15120d);box-shadow:0 8px 24px rgba(0,0,0,.45);color:#ece2cb;font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif}" +
    ".wit .wx{position:absolute;right:10px;top:10px;width:34px;height:34px;border-radius:50%;border:1.5px solid rgba(224,189,106,.6);background:#11110f;color:#f0d27d;font:900 18px/1 Arial;cursor:pointer}" +
    ".wit h2{margin:0 0 8px;font:900 20px Arial,sans-serif;color:#f0d27d;letter-spacing:.02em}" +
    ".wit>p{margin:0 0 10px;font-size:14.5px}" +
    ".wit .wr{display:flex;gap:12px;align-items:center;margin:0 0 10px;padding:10px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(224,189,106,.18);color:#f6efdc}" +
    ".wit .wr b{color:#fff}.wit .fos{color:#f0d27d;font-weight:800}" +
    ".wit .wi{flex:none;width:44px;height:44px;border-radius:12px;display:grid;place-items:center;font-size:26px;background:#e0bd6a;box-shadow:inset 0 -3px 0 rgba(0,0,0,.25)}" +
    ".wit .w2 .wi{background:#7fb0d8}.wit .w3 .wi{background:#c98a4a}" +
    ".wit .wf{display:flex;overflow:hidden;margin:-2px 0 6px 8px}" +
    ".wit .wf a{margin-left:-8px;flex:none}.wit .wf img{width:40px;height:40px;border-radius:50%;border:2px solid #e0bd6a;object-fit:cover;display:block;background:#222}" +
    ".wit .wh{display:flex;flex-wrap:wrap;gap:0 7px;font:700 11px Arial,sans-serif;color:#cdbf9f;margin:0 0 12px 2px;line-height:1.6}.wit .wh a{color:inherit;text-decoration:none}" +
    ".wit .wt{margin:4px 0 0;padding:10px;border-radius:12px;background:#e0bd6a;color:#17130b;text-align:center;font:900 13.5px Arial,sans-serif;letter-spacing:.05em;white-space:nowrap}" +
    "@media(min-width:1024px){.wit{margin:12px 0 10px}}";
  document.head.appendChild(css);
  var faces = HS.map(function (h, i) { return '<a href="/u/' + h + '" style="z-index:' + (20 - i) + ';position:relative"><img src="/assets/house/' + h + '/avatar.webp" alt="@' + h + '" loading="lazy"></a>'; }).join("");
  var handles = HS.map(function (h) { return '<a href="/u/' + h + '">@' + h + '</a>'; }).join("");
  var el = document.createElement("section");
  el.className = "wit"; el.setAttribute("aria-label", "What is this?");
  el.innerHTML = '<button type="button" class="wx" aria-label="Close">×</button>' +
    '<h2>What is this?</h2><p>Recovery Misfits is a recovery social network. Post, comment, hang out.</p>' +
    '<div class="wr"><div class="wi">💀</div><div><b>The old guys are here</b> in <span class="fos">Fellowship of the Spirit</span>. They post, comment and cheer you on. Talk to them if you want, or don\'t.</div></div>' +
    '<div class="wf">' + faces + '</div><div class="wh">' + handles + '</div>' +
    '<div class="wr w2"><div class="wi">📖</div><div><b>A daily step study.</b> One step a month, a little Big Book every day. 15 seconds or 30 minutes, your call.</div></div>' +
    '<div class="wr w3"><div class="wi">🪙</div><div><b>Your coin and Survival Pile</b> grow as your sober days do.</div></div>' +
    '<div class="wt">GOOD PEOPLE BETWEEN MEETINGS</div>';
  el.querySelector(".wx").onclick = function () { try { localStorage.setItem(KEY, "1"); } catch (e) {} el.remove(); };
  function place() {
    var a = document.getElementById("rightnow") || document.getElementById("pchips");
    if (!a) return setTimeout(place, 200);
    a.parentNode.insertBefore(el, a);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", place); else place();
})();
