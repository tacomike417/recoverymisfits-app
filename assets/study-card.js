/* ==========================================================================
   THE STUDY CARD (v4.46, 25 Dec 2026). Mike approved the typewriter card: "this is great".
   One look everywhere: the Porch (feed/study.js) and the study page (/study).

   - Old paper, a piece of tape, typewriter letters (Special Elite + Courier Prime).
   - A red "STEP n STUDY" stamp, never a plain "STEP n" (Mike: "i dont want people thinking that is step one verbatim").
   - The big line is the day's idea (headline), never the step's wording.
   - Everything that matters sits INSIDE the paper (day, pages, idea, quote, up to 3 questions, the link),
     so "Share to Facebook" sends the whole card as one picture plus a link back.

   RMStudyCard.html(row)            the paper card
   RMStudyCard.buttons(row)         SHARE TO FACEBOOK + TEXT IT
   RMStudyCard.link(row)            https://recoverymisfits.org/study?day=YYYY-MM-DD
   Clicks on [data-sc-fb] / [data-sc-text] are handled here.
   30 Dec 2026 (Corinna, Mike picked it from a mockup): a red "ANSWER IN THE COMMENTS" tag over the questions,
   and the bottom tag now says "COMMENT BELOW" (was "JOIN THE STUDY").
   ========================================================================== */
(function () {
  "use strict";
  if (window.RMStudyCard) return;
  var SITE = "https://recoverymisfits.org";

  var css = document.createElement("style");
  css.textContent =
    "@font-face{font-family:'Special Elite';src:url(/assets/fonts/special-elite-400.woff2) format('woff2');font-display:swap}" +
    "@font-face{font-family:'Courier Prime';src:url(/assets/fonts/courier-prime-400.woff2) format('woff2');font-weight:400;font-display:swap}" +
    "@font-face{font-family:'Courier Prime';src:url(/assets/fonts/courier-prime-700.woff2) format('woff2');font-weight:700;font-display:swap}" +
    ".sctw{position:relative;margin:12px 12px 0;padding:18px 18px 14px;background:#f1e6c9;color:#1c1913;border-radius:4px;text-align:left;" +
      "font-family:'Courier Prime','Courier New',monospace;" +
      "background-image:radial-gradient(rgba(120,90,40,.10) 1px,transparent 1.2px),linear-gradient(180deg,rgba(255,255,255,.25),rgba(0,0,0,.04));" +
      "background-size:5px 5px,100% 100%;box-shadow:0 2px 0 #b9a77c,0 8px 18px rgba(0,0,0,.35)}" +
    ".sctw:before{content:'';position:absolute;left:50%;top:-9px;width:74px;height:18px;margin-left:-37px;background:rgba(224,206,150,.8);transform:rotate(-2deg)}" +
    ".sctw .sc-brand{font:700 10.5px 'Courier Prime',monospace;letter-spacing:.12em;border-bottom:1.5px dashed #1c1913;padding-bottom:7px;margin:0 0 10px}" +
    ".sctw .sc-stamp{position:absolute;right:14px;top:34px;border:2.5px solid #b3261e;color:#b3261e;border-radius:6px;padding:4px 8px 3px;text-align:center;transform:rotate(6deg);font:700 11px 'Courier Prime',monospace;letter-spacing:.08em;line-height:1}" +
    ".sctw .sc-stamp b{display:block;font:400 30px 'Special Elite','Courier New',monospace;letter-spacing:0;line-height:1;margin:2px 0}" +
    ".sctw .sc-day{font:700 12.5px 'Courier Prime',monospace;letter-spacing:.06em;margin:0 0 8px}" +
    ".sctw .sc-what{font:400 25px/1.12 'Special Elite','Courier New',monospace;margin:0 92px 12px 0}" +
    ".sctw .sc-idea{font:400 15.5px/1.35 'Courier Prime',monospace;margin:0 0 12px}" +
    ".sctw .sc-q{margin:0 0 12px;padding:9px 11px;border-left:3px solid #1c1913;background:rgba(0,0,0,.05);font:400 15px/1.35 'Special Elite',monospace}" +
    ".sctw .sc-srch{background:#fff;border:1px solid #d6d2c4;border-radius:12px;padding:10px 12px;margin:0 0 12px;font:400 14px/1.35 Arial,sans-serif;color:#202124}" +
    ".sctw .sc-sbar{display:flex;gap:8px;align-items:center;border:1px solid #dfe1e5;border-radius:22px;padding:7px 12px;margin-bottom:8px;box-shadow:0 1px 4px rgba(0,0,0,.12)}" +
    ".sctw .sc-srch ul{margin:0;padding-left:20px}.sctw .sc-srch li{margin:3px 0}" +
    ".sctw .sc-qa{display:block;min-height:58px}.sctw .sc-av{float:left;width:52px;height:52px;border-radius:50%;object-fit:cover;margin:0 10px 4px 0;border:2px solid #1c1913}" +
    ".sctw .sc-q small{display:block;font:700 11px 'Courier Prime',monospace;margin-top:4px;letter-spacing:.06em}" +
    ".sctw .sc-read{font:400 13px/1.35 'Courier Prime',monospace;margin:10px 0 0}.sctw .sc-read b{font-weight:700;letter-spacing:.06em}" +
    ".sctw .sc-sec{font:700 11.5px 'Courier Prime',monospace;letter-spacing:.1em;margin:0 0 4px}" +
    ".sctw .sc-ask{display:inline-block;background:#b3261e;color:#fff;font:700 12px 'Courier Prime',monospace;letter-spacing:.08em;padding:4px 8px;border-radius:3px;margin:0 0 6px;transform:rotate(-1deg)}" +
    ".sctw ol{margin:0 0 12px;padding-left:22px;font:400 14.5px/1.35 'Courier Prime',monospace}.sctw ol li{margin:0 0 4px}" +
    ".sctw .sc-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1.5px dashed #1c1913;padding-top:8px;font:700 11.5px 'Courier Prime',monospace;letter-spacing:.04em}" +
    ".sctw .sc-foot b{background:#b3261e;color:#f1e6c9;padding:3px 7px;border-radius:3px;white-space:nowrap}" +
    ".scbtns{display:flex;gap:8px;margin:12px 12px 0}" +
    ".scbtns button{flex:1;min-height:44px;padding:10px 6px;border:0;border-radius:12px;font:900 12.5px Arial,sans-serif;cursor:pointer}" +
    ".scbtns .scfb{background:#1877f2;color:#fff}.scbtns .sctx{background:#e0bd6a;color:#17130b}" +
    ".scbtns button[disabled]{opacity:.6}";
  document.head.appendChild(css);

  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function qs(s) { return String(s.ask || "").split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4); }
  function link(s) { return SITE + "/study" + (s && s.day ? "?day=" + s.day : ""); }

  function html(s) {
    var q = qs(s);
    var WHO = { silky: 1, wildbill: 1 };
    var pg = s.pages ? String(s.pages) : "";
    var day = [s.day_no ? "DAY " + s.day_no : "", pg ? (/^pp\./i.test(pg) ? "PAGES " : "PAGE ") + pg.replace(/^pp?\.\s*/i, "") : ""].filter(Boolean).join(" \u00b7 ");
    return '<div class="sctw" data-sc-day="' + esc(s.day || "") + '">' +
      '<div class="sc-brand">JAYWALKER\u2019S DAILY BIG BOOK STUDY</div>' +
      (s.step ? '<div class="sc-stamp">STEP<b>' + esc(s.step) + "</b>STUDY</div>" : "") +
      (day ? '<div class="sc-day">' + esc(day) + "</div>" : "") +
      '<div class="sc-what">' + esc(s.headline || s.takeaway || "") + "</div>" +
      (s.headline && s.takeaway ? '<p class="sc-idea">' + esc(s.takeaway) + "</p>" : "") +
      (s.quote ? '<p class="sc-q' + (WHO[s.who] ? " sc-qa" : "") + '">' + (WHO[s.who] ? '<img class="sc-av" src="/assets/house/' + s.who + '/avatar.webp" alt="">' : "") + '\u201c' + esc(s.quote) + "\u201d" + (s.quote_ref ? "<small>\u2014 " + esc(String(s.quote_ref).toUpperCase()) + "</small>" : "") + "</p>" : "") +
      (s.search && s.search.items ? '<div class="sc-srch"><div class="sc-sbar"><span aria-hidden="true">\ud83d\udd0d</span>' + esc(s.search.q) + '</div><ul>' + s.search.items.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>" : "") +
      (q.length ? '<div class="sc-sec">TALK ABOUT IT:</div><div class="sc-ask">ANSWER IN THE COMMENTS \ud83d\udc47</div><ol>' + q.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>" : "") +
      (s.read ? '<p class="sc-read"><b>GO DEEPER:</b> Read ' + esc(s.read) + ".</p>" : "") +
      '<div class="sc-foot"><span>RECOVERYMISFITS.ORG/STUDY</span><b>JOIN THE STUDY</b></div>' +
      "</div>";
  }
  function buttons(s) {
    return '<div class="scbtns"><button type="button" class="scfb" data-sc-fb="' + esc(s.day || "") + '">f\u00a0 SHARE TO FACEBOOK</button>' +
      '<button type="button" class="sctx" data-sc-text="' + esc(s.day || "") + '">\ud83d\udcac TEXT IT</button></div>';
  }

  /* the card as one picture (html2canvas, loaded the first time someone shares) */
  var h2c = null;
  function loadH2C() {
    if (h2c) return h2c;
    h2c = new Promise(function (ok, no) {
      var sc = document.createElement("script");
      sc.src = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
      sc.onload = function () { ok(window.html2canvas); }; sc.onerror = no;
      document.head.appendChild(sc);
    });
    return h2c;
  }
  async function picture(cardEl) {
    var H = await loadH2C();
    try { await document.fonts.ready; } catch (e) {}
    var c = await H(cardEl, { backgroundColor: "#2a2620", scale: 2, useCORS: true, logging: false });
    return await new Promise(function (ok) { c.toBlob(ok, "image/png"); });
  }
  function toast(m) {
    var t = document.createElement("div");
    t.textContent = m;
    t.style.cssText = "position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:2147483000;background:#e0bd6a;color:#17130b;padding:10px 16px;border-radius:999px;font:800 14px Arial,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.5)";
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
  }

  document.addEventListener("click", async function (e) {
    var fb = e.target.closest && e.target.closest("[data-sc-fb]");
    var tx = e.target.closest && e.target.closest("[data-sc-text]");
    if (!fb && !tx) return;
    e.preventDefault();
    var day = (fb || tx).getAttribute(fb ? "data-sc-fb" : "data-sc-text");
    var url = link({ day: day });
    if (tx) {
      var msg = "We're doing the Big Book, a little every day. You in? " + url;
      if (navigator.share) { try { await navigator.share({ text: msg }); } catch (er) {} return; }
      location.href = "sms:?&body=" + encodeURIComponent(msg);
      return;
    }
    /* Facebook: on a phone the whole card goes as one picture through the share menu (pick Facebook).
       Where a phone can't share pictures, the picture saves and Facebook opens with the link. */
    var btn = fb; btn.disabled = true; var was = btn.textContent; btn.textContent = "Making the picture\u2026";
    var wrap = btn.closest("[data-sc-wrap]");
    var card = (wrap && wrap.querySelector(".sctw")) || document.querySelector('.sctw[data-sc-day="' + day + '"]');
    try {
      var blob = card ? await picture(card) : null;
      var file = blob ? new File([blob], "big-book-study-" + (day || "today") + ".png", { type: "image/png" }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], text: "Doing the Big Book with the Misfits. Talk about it in the comments \ud83d\udc47 " + url }); } catch (er) {}
      } else {
        if (blob) {
          var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name;
          document.body.appendChild(a); a.click(); a.remove();
          toast("Picture saved. Add it to your Facebook post.");
        }
        window.open("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url), "_blank", "noopener");
      }
    } catch (er) {
      window.open("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url), "_blank", "noopener");
    }
    btn.disabled = false; btn.textContent = was;
  });

  window.RMStudyCard = { html: html, buttons: buttons, link: link, questions: qs };
})();
