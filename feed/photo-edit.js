/* PHOTO EDIT (v4.19, 24 Dec 2026, Mike: "let me edit the photo like rotate it and basic edit
 * functions, or write on it is a big one"; he okayed the three-screen mockup).
 *
 *   PorchPhotoEdit.edit(photoDataUrl) -> Promise<newDataUrl | null>   (null = they cancelled)
 *
 * One full-screen editor with a row of tools at the bottom:
 *   ROTATE  turns it a quarter turn each tap.
 *   CROP    drag the corners of the box. Free, Square or Tall.
 *   LIGHT   Brightness, Contrast and Warmth sliders.
 *   WRITE   type words, pick a look (Bold, Marker, Handwritten, Clean) and a color, turn on a
 *           box behind them, drag them anywhere, make them bigger or smaller. Up to 4.
 *   STICKERS hands the edited picture to the sticker screen (photo-fun.js) when Done is tapped.
 *
 * Everything happens on the phone with plain canvas pixel math (no ctx.filter, so iPhones get the
 * same result). What comes out is one ordinary JPEG, like every other photo on the Porch.
 * The phone's back button is Cancel. Phone first, 393 wide.
 */
(function () {
  'use strict';
  if (window.PorchPhotoEdit) return;

  var GOLD = '#e2b955';
  var COLORS = ['#ffffff', '#111111', '#e2b955', '#e23b3b', '#2f9e4a', '#3a7bd5', '#ff7ac6', '#ff9a2e'];
  var LOOKS = [
    ['bold', 'Bold', '900 100px Impact, "Arial Black", sans-serif'],
    ['marker', 'Marker', '400 100px "RM Marker", Impact, sans-serif'],
    ['script', 'Handwritten', '700 100px "RM Script", "Brush Script MT", cursive'],
    ['clean', 'Clean', '700 100px Arial, Helvetica, sans-serif']
  ];
  var LOOK = {}; LOOKS.forEach(function (l) { LOOK[l[0]] = l; });

  var CSS =
    '#rmPE{position:fixed;inset:0;z-index:2147482000;display:flex;flex-direction:column;background:#000;color:#f1e7cf;' +
      'font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}' +
    '#rmPE *{box-sizing:border-box}' +
    '#rmPE .pe-top{display:flex;align-items:center;justify-content:space-between;padding:calc(12px + env(safe-area-inset-top,0px)) 14px 8px}' +
    '#rmPE .pe-top button{border:0;background:none;color:#ccc;font:700 15px Arial,sans-serif;padding:10px 6px;cursor:pointer}' +
    '#rmPE .pe-top .pe-done{padding:10px 22px;border-radius:999px;background:' + GOLD + ';color:#17130b;font-weight:800}' +
    '#rmPE .pe-stage{flex:1;min-height:0;position:relative;display:flex;align-items:center;justify-content:center;padding:6px 12px}' +
    '#rmPE .pe-wrap{position:relative;max-width:100%;max-height:100%}' +
    '#rmPE canvas{display:block;max-width:100%;max-height:100%;border-radius:4px}' +
    '#rmPE .pe-crop{position:absolute;border:2px solid #fff;box-shadow:0 0 0 9999px rgba(0,0,0,.55);touch-action:none}' +
    '#rmPE .pe-crop i{position:absolute;width:30px;height:30px;touch-action:none}' +
    '#rmPE .pe-crop i::after{content:"";position:absolute;width:18px;height:18px;border:3px solid #fff}' +
    '#rmPE .pe-crop .a{left:-4px;top:-4px}.pe-crop .a::after{left:0;top:0;border-right:0!important;border-bottom:0!important}' +
    '#rmPE .pe-crop .b{right:-4px;top:-4px}.pe-crop .b::after{right:0;top:0;border-left:0!important;border-bottom:0!important}' +
    '#rmPE .pe-crop .c{left:-4px;bottom:-4px}.pe-crop .c::after{left:0;bottom:0;border-right:0!important;border-top:0!important}' +
    '#rmPE .pe-crop .d{right:-4px;bottom:-4px}.pe-crop .d::after{right:0;bottom:0;border-left:0!important;border-top:0!important}' +
    '#rmPE .pe-txt{position:absolute;transform:translate(-50%,-50%);border:2px dashed rgba(255,255,255,.85);border-radius:6px;cursor:move;touch-action:none}' +
    '#rmPE .pe-txt.on{border-color:' + GOLD + '}' +
    '#rmPE .pe-opts{min-height:118px;padding:6px 12px 4px}' +
    '#rmPE .pe-pills{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:6px 0}' +
    '#rmPE .pe-pills button{padding:8px 14px;border-radius:999px;border:1px solid #555;background:none;color:#f1e7cf;font:700 13px Arial,sans-serif;cursor:pointer}' +
    '#rmPE .pe-pills button.on{background:' + GOLD + ';border-color:' + GOLD + ';color:#17130b}' +
    '#rmPE .pe-row{display:flex;align-items:center;gap:10px;margin:8px 4px}' +
    '#rmPE .pe-row label{flex:none;width:86px;font:700 13px Arial,sans-serif;color:#ccc}' +
    '#rmPE .pe-row input[type=range]{flex:1;accent-color:' + GOLD + ';height:28px}' +
    '#rmPE .pe-row output{flex:none;width:34px;text-align:right;font:700 13px Arial,sans-serif;color:#ccc}' +
    '#rmPE .pe-colors{display:flex;gap:10px;justify-content:center;margin:8px 0}' +
    '#rmPE .pe-colors button{width:30px;height:30px;border-radius:50%;border:2px solid #444;cursor:pointer;padding:0}' +
    '#rmPE .pe-colors button.on{border-color:#fff;transform:scale(1.15)}' +
    '#rmPE .pe-in{display:flex;gap:8px;margin:6px 0}' +
    '#rmPE .pe-in input{flex:1;min-width:0;padding:11px 14px;border-radius:12px;border:1.5px solid #555;background:#141414;color:#fff;font:16px Arial,sans-serif}' +
    '#rmPE .pe-in button{flex:none;padding:0 14px;border-radius:12px;border:1px solid #555;background:none;color:#f1e7cf;font:700 13px Arial,sans-serif;cursor:pointer}' +
    '#rmPE .pe-hint{margin:6px 0 0;text-align:center;color:#999;font-size:12.5px}' +
    '#rmPE .pe-tools{display:flex;justify-content:space-around;padding:10px 4px calc(12px + env(safe-area-inset-bottom,0px));border-top:1px solid #222;background:#0d0d0c}' +
    '#rmPE .pe-tools button{width:64px;padding:0;border:0;background:none;color:#bbb;font:700 11.5px Arial,sans-serif;cursor:pointer}' +
    '#rmPE .pe-tools span{display:grid;place-items:center;width:46px;height:46px;margin:0 auto 4px;border-radius:50%;border:1px solid #444;font-size:19px;color:#f1e7cf}' +
    '#rmPE .pe-tools button.on{color:' + GOLD + '}#rmPE .pe-tools button.on span{border-color:' + GOLD + '}';

  function loadImg(src) {
    return new Promise(function (ok, bad) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = bad; im.src = src; });
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---- the picture pipeline: rotate -> crop -> light -> words ---- */
  function rotated(img, rot) {
    var w = img.naturalWidth, h = img.naturalHeight, side = rot % 180 !== 0;
    var c = document.createElement('canvas'); c.width = side ? h : w; c.height = side ? w : h;
    var g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.rotate(rot * Math.PI / 180); g.drawImage(img, -w / 2, -h / 2);
    return c;
  }
  function light(g, w, h, st) {
    if (!st.bri && !st.con && !st.warm) return;
    var d = g.getImageData(0, 0, w, h), p = d.data, n = p.length;
    var b = st.bri * 1.6, k = (259 * (st.con * 1.28 + 255)) / (255 * (259 - st.con * 1.28)), wr = st.warm * 0.45;
    var lut = new Uint8ClampedArray(256), lr = new Uint8ClampedArray(256), lb = new Uint8ClampedArray(256);
    for (var i = 0; i < 256; i++) { var v = k * (i + b - 128) + 128; lut[i] = v; lr[i] = v + wr; lb[i] = v - wr; }
    for (var j = 0; j < n; j += 4) { p[j] = lr[p[j]]; p[j + 1] = lut[p[j + 1]]; p[j + 2] = lb[p[j + 2]]; }
    g.putImageData(d, 0, 0);
  }
  function words(g, w, h, st) {
    st.texts.forEach(function (t) {
      if (!t.t) return;
      g.save();
      var px = fitPx(g, t, w);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      var x = t.x * w, y = t.y * h, tw = g.measureText(t.t).width;
      if (t.box) {
        var padX = px * 0.35, padY = px * 0.22;
        g.fillStyle = t.color === '#111111' ? 'rgba(255,255,255,.88)' : 'rgba(0,0,0,.62)';
        roundRect(g, x - tw / 2 - padX, y - px * 0.62 - padY / 2, tw + padX * 2, px * 1.24 + padY, px * 0.3); g.fill();
      } else if (t.look !== 'script') {
        g.lineJoin = 'round'; g.lineWidth = Math.max(2, px * 0.12);
        g.strokeStyle = t.color === '#111111' ? 'rgba(255,255,255,.9)' : 'rgba(0,0,0,.9)'; g.strokeText(t.t, x, y);
      } else {
        g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = px * 0.12; g.shadowOffsetY = px * 0.04;
      }
      g.fillStyle = t.color; g.fillText(t.t, x, y);
      g.restore();
    });
  }
  /* words never run off the edge: the size shrinks to fit 94% of the width */
  function fitPx(g, t, w) {
    var L = LOOK[t.look] || LOOKS[0], px = Math.max(8, Math.round(t.size * w));
    g.font = L[2].replace('100px', px + 'px');
    var tw = g.measureText(t.t).width, room = w * (t.box ? 0.86 : 0.94);
    if (tw > room) { px = Math.max(8, Math.floor(px * room / tw)); g.font = L[2].replace('100px', px + 'px'); }
    return px;
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  /* The finished picture (or a preview at maxSide). cropOff = show the whole turned picture (crop tool). */
  function render(img, st, maxSide, cropOff) {
    var R = rotated(img, st.rot), cr = cropOff ? { x: 0, y: 0, w: 1, h: 1 } : st.crop;
    var sx = cr.x * R.width, sy = cr.y * R.height, sw = cr.w * R.width, sh = cr.h * R.height;
    var s = Math.min(1, maxSide / Math.max(sw, sh));
    var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(sw * s)); c.height = Math.max(1, Math.round(sh * s));
    var g = c.getContext('2d'); g.drawImage(R, sx, sy, sw, sh, 0, 0, c.width, c.height);
    light(g, c.width, c.height, st);
    if (!cropOff) words(g, c.width, c.height, st);
    return c;
  }

  /* ---- the editor ---- */
  function edit(src) {
    return new Promise(function (resolve) {
      var fontsP = window.PorchPhotoFun && window.PorchPhotoFun.loadFonts ? window.PorchPhotoFun.loadFonts() : Promise.resolve();
      loadImg(src).then(function (img) {
        if (!document.getElementById('rmPE-css')) { var s = document.createElement('style'); s.id = 'rmPE-css'; s.textContent = CSS; document.head.appendChild(s); }
        var st = { rot: 0, crop: { x: 0, y: 0, w: 1, h: 1 }, aspect: 'free', bri: 0, con: 0, warm: 0, texts: [], sel: -1 };
        var tool = 'write', pushed = false, done = false;
        var el = document.createElement('div'); el.id = 'rmPE'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Edit photo');
        el.innerHTML =
          '<div class="pe-top"><button type="button" data-pe="cancel">Cancel</button><button type="button" class="pe-done" data-pe="done">Done</button></div>' +
          '<div class="pe-stage"><div class="pe-wrap"><canvas></canvas><div class="pe-layer"></div></div></div>' +
          '<div class="pe-opts"></div>' +
          '<div class="pe-tools">' +
            '<button type="button" data-t="rotate"><span>&#10227;</span>Rotate</button>' +
            '<button type="button" data-t="crop"><span>&#9635;</span>Crop</button>' +
            '<button type="button" data-t="light"><span>&#9728;</span>Light</button>' +
            '<button type="button" data-t="write"><span>Aa</span>Write</button>' +
            (window.PorchPhotoFun ? '<button type="button" data-t="stickers"><span>&#10024;</span>Stickers</button>' : '') +
          '</div>';
        document.body.appendChild(el);
        document.documentElement.style.overflow = 'hidden';
        var cv = el.querySelector('canvas'), layer = el.querySelector('.pe-layer'), opts = el.querySelector('.pe-opts'), wrap = el.querySelector('.pe-wrap');
        /* v5.28 (Mike, 2 Jan 2027: tapped Done and "it just all disappeared"): the editor put its own step in the phone's
           back history without telling the Porch's pile of open screens. Done then stepped back, the Porch took that step
           as "close the top screen", and shut the post being written. Now the editor sits on the Porch's pile like the
           sticker screen does, so Done (and the phone's back button) closes only the editor. */
        var onPile = false, fromPile = false;
        try { if (window.PorchBack && window.PorchBack.push) { window.PorchBack.push('photoedit', function () { fromPile = true; finish(false); }); onPile = true; } } catch (e) {}
        if (!onPile) { try { history.pushState({ rmPE: 1 }, ''); pushed = true; } catch (e) {} }

        var raf = 0;
        function paint() {
          if (raf) return;
          raf = requestAnimationFrame(function () {
            raf = 0;
            var pv = render(img, st, 1000, tool === 'crop');
            cv.width = pv.width; cv.height = pv.height; cv.getContext('2d').drawImage(pv, 0, 0);
            fitCanvas(); paintLayer();
          });
        }
        function fitCanvas() {
          var stage = el.querySelector('.pe-stage'), mw = stage.clientWidth - 24, mh = stage.clientHeight - 12;
          var s = Math.min(mw / cv.width, mh / cv.height);
          cv.style.width = Math.round(cv.width * s) + 'px'; cv.style.height = Math.round(cv.height * s) + 'px';
        }
        function box() { return { w: cv.clientWidth, h: cv.clientHeight }; }

        /* the crop box and the word boxes, drawn over the canvas */
        function paintLayer() {
          var B = box(); layer.innerHTML = '';
          layer.style.cssText = 'position:absolute;left:0;top:0;overflow:hidden;border-radius:4px;width:' + B.w + 'px;height:' + B.h + 'px';
          if (tool === 'crop') {
            var c = st.crop, d = document.createElement('div'); d.className = 'pe-crop';
            d.style.cssText = 'left:' + c.x * B.w + 'px;top:' + c.y * B.h + 'px;width:' + c.w * B.w + 'px;height:' + c.h * B.h + 'px';
            d.innerHTML = '<i class="a" data-h="a"></i><i class="b" data-h="b"></i><i class="c" data-h="c"></i><i class="d" data-h="d"></i>';
            layer.appendChild(d);
          } else if (tool === 'write') {
            var g = cv.getContext('2d');
            st.texts.forEach(function (t, i) {
              if (!t.t) return;
              g.save(); var px = fitPx(g, t, cv.width);
              var tw = g.measureText(t.t).width * (B.w / cv.width), th = px * 1.3 * (B.w / cv.width);
              g.restore();
              var d2 = document.createElement('div'); d2.className = 'pe-txt' + (i === st.sel ? ' on' : ''); d2.dataset.i = i;
              d2.style.cssText = 'left:' + t.x * B.w + 'px;top:' + t.y * B.h + 'px;width:' + (tw + 16) + 'px;height:' + (th + 8) + 'px';
              layer.appendChild(d2);
            });
          }
        }

        /* ---- the options for each tool ---- */
        function paintOpts() {
          el.querySelectorAll('.pe-tools [data-t]').forEach(function (b) { b.classList.toggle('on', b.dataset.t === tool || (tool === 'crop' && b.dataset.t === 'rotate')); });
          if (tool === 'crop') {
            opts.innerHTML = '<div class="pe-pills">' +
              [['turn', '&#10227; Turn'], ['free', 'Free'], ['square', 'Square'], ['tall', 'Tall'], ['reset', 'Reset']].map(function (a) {
                return '<button type="button" data-crop="' + a[0] + '"' + (a[0] === st.aspect ? ' class="on"' : '') + '>' + a[1] + '</button>'; }).join('') +
              '</div><p class="pe-hint">Drag the corners. Turn spins it a quarter turn.</p>';
          } else if (tool === 'light') {
            opts.innerHTML = [['bri', 'Brightness'], ['con', 'Contrast'], ['warm', 'Warmth']].map(function (a) {
              return '<div class="pe-row"><label>' + a[1] + '</label><input type="range" min="-50" max="50" step="1" value="' + st[a[0]] + '" data-l="' + a[0] + '"><output>' + (st[a[0]] > 0 ? '+' : '') + st[a[0]] + '</output></div>';
            }).join('');
          } else if (tool === 'write') {
            var t = st.texts[st.sel];
            opts.innerHTML =
              '<div class="pe-in"><input type="text" maxlength="60" placeholder="Type something…" value="' + esc(t ? t.t : '') + '" data-w="text">' +
                (t ? '<button type="button" data-w="del">Delete</button>' : '') +
                (st.texts.length < 4 && t && t.t ? '<button type="button" data-w="new">+ More</button>' : '') + '</div>' +
              '<div class="pe-pills">' + LOOKS.map(function (l) { return '<button type="button" data-look="' + l[0] + '"' + (t && t.look === l[0] ? ' class="on"' : '') + '>' + l[1] + '</button>'; }).join('') +
                '<button type="button" data-w="box"' + (t && t.box ? ' class="on"' : '') + '>Box behind it</button></div>' +
              '<div class="pe-colors">' + COLORS.map(function (c) { return '<button type="button" data-col="' + c + '" style="background:' + c + '"' + (t && t.color === c ? ' class="on"' : '') + ' aria-label="Color"></button>'; }).join('') + '</div>' +
              '<div class="pe-row"><label>Size</label><input type="range" min="4" max="22" step="0.5" value="' + (t ? t.size * 100 : 9) + '" data-w="size"><output></output></div>';
          } else opts.innerHTML = '';
        }
        function curText(make) {
          if (st.sel < 0 && make) { st.texts.push({ t: '', x: 0.5, y: 0.2 + 0.2 * (st.texts.length % 4), size: 0.09, color: '#ffffff', look: 'bold', box: false }); st.sel = st.texts.length - 1; }
          return st.texts[st.sel];
        }

        /* rotate the crop box along with the picture so it stays on the same part */
        function turn() {
          var c = st.crop; st.rot = (st.rot + 90) % 360;
          st.crop = { x: 1 - c.y - c.h, y: c.x, w: c.h, h: c.w };
          paint(); paintOpts();
        }
        function setAspect(a) {
          st.aspect = a;
          var R = rotated(img, st.rot), W = R.width, H = R.height, want = a === 'square' ? 1 : a === 'tall' ? 4 / 5 : 0;
          if (!want) { paintOpts(); return; }
          var w = W, h = w / want; if (h > H) { h = H; w = h * want; }
          st.crop = { x: (1 - w / W) / 2, y: (1 - h / H) / 2, w: w / W, h: h / H };
          paint(); paintOpts();
        }

        el.addEventListener('click', function (e) {
          var b;
          if ((b = e.target.closest('[data-pe]'))) return b.dataset.pe === 'done' ? finish(true) : finish(false);
          if ((b = e.target.closest('[data-t]'))) {
            var t = b.dataset.t;
            if (t === 'rotate') { turn(); return; }
            if (t === 'stickers') { finish(true, true); return; }
            tool = t; if (t === 'write' && !st.texts.length) curText(true);
            paintOpts(); paint();
            if (t === 'write') focusText();
            return;
          }
          if ((b = e.target.closest('[data-crop]'))) {
            var a = b.dataset.crop;
            if (a === 'turn') turn();
            else if (a === 'reset') { st.crop = { x: 0, y: 0, w: 1, h: 1 }; st.aspect = 'free'; paint(); paintOpts(); }
            else setAspect(a);
            return;
          }
          if ((b = e.target.closest('[data-look]'))) { curText(true).look = b.dataset.look; paint(); paintOpts(); return; }
          if ((b = e.target.closest('[data-col]'))) { curText(true).color = b.dataset.col; paint(); paintOpts(); return; }
          if ((b = e.target.closest('[data-w="box"]'))) { var tt = curText(true); tt.box = !tt.box; paint(); paintOpts(); return; }
          if ((b = e.target.closest('[data-w="del"]'))) { st.texts.splice(st.sel, 1); st.sel = st.texts.length - 1; if (!st.texts.length) curText(true); paint(); paintOpts(); return; }
          if ((b = e.target.closest('[data-w="new"]'))) { var prev = curText(false); st.sel = -1; var n = curText(true); if (prev) { n.look = prev.look; n.color = prev.color; n.box = prev.box; } paint(); paintOpts(); focusText(); return; }
        });
        el.addEventListener('input', function (e) {
          var t = e.target;
          if (t.dataset.l) { st[t.dataset.l] = +t.value; t.nextElementSibling.textContent = (t.value > 0 ? '+' : '') + t.value; paint(); return; }
          if (t.dataset.w === 'text') { var x = curText(true); var had = !!x.t; x.t = t.value; paint(); if (had !== !!x.t) { var pos = t.selectionStart; paintOpts(); focusText(pos); } return; }
          if (t.dataset.w === 'size') { curText(true).size = +t.value / 100; paint(); return; }
        });
        function focusText(pos) {
          var i = opts.querySelector('[data-w="text"]'); if (!i) return;
          try { i.focus({ preventScroll: true }); if (pos != null) i.setSelectionRange(pos, pos); } catch (e) {}
        }

        /* ---- dragging: crop corners and words ---- */
        var drag = null;
        layer.addEventListener('pointerdown', function (e) {
          var B = box(), r = cv.getBoundingClientRect();
          var h = e.target.closest('[data-h]'), tx = e.target.closest('.pe-txt');
          if (h) drag = { kind: 'crop', h: h.dataset.h, r: r, c: Object.assign({}, st.crop) };
          else if (tx) { st.sel = +tx.dataset.i; var t = st.texts[st.sel]; drag = { kind: 'txt', r: r, ox: (e.clientX - r.left) / B.w - t.x, oy: (e.clientY - r.top) / B.h - t.y }; paintOpts(); paintLayer(); }
          else if (e.target.closest('.pe-crop')) drag = { kind: 'move', r: r, sx: e.clientX, sy: e.clientY, c: Object.assign({}, st.crop) };
          if (drag) { e.preventDefault(); try { layer.setPointerCapture(e.pointerId); } catch (err) {} }
        });
        layer.addEventListener('pointermove', function (e) {
          if (!drag) return;
          var r = drag.r, fx = clamp((e.clientX - r.left) / r.width, 0, 1), fy = clamp((e.clientY - r.top) / r.height, 0, 1);
          if (drag.kind === 'txt') { var t = st.texts[st.sel]; t.x = clamp(fx - drag.ox, 0.02, 0.98); t.y = clamp(fy - drag.oy, 0.03, 0.97); paint(); return; }
          var c = drag.c, n = Object.assign({}, c), MIN = 0.12;
          if (drag.kind === 'move') {
            n.x = clamp(c.x + (e.clientX - drag.sx) / r.width, 0, 1 - c.w); n.y = clamp(c.y + (e.clientY - drag.sy) / r.height, 0, 1 - c.h);
          } else {
            var L = c.x, T = c.y, Rr = c.x + c.w, Bb = c.y + c.h;
            if (drag.h === 'a' || drag.h === 'c') L = clamp(fx, 0, Rr - MIN); else Rr = clamp(fx, L + MIN, 1);
            if (drag.h === 'a' || drag.h === 'b') T = clamp(fy, 0, Bb - MIN); else Bb = clamp(fy, T + MIN, 1);
            if (st.aspect !== 'free') {
              var want = st.aspect === 'square' ? 1 : 4 / 5, ar = r.width / r.height;   /* want is width/height in pixels */
              var wPx = (Rr - L) * r.width, hPx = wPx / want;
              var hF = hPx / r.height;
              if (drag.h === 'a' || drag.h === 'b') T = Bb - hF; else Bb = T + hF;
              if (T < 0 || Bb > 1) { hF = drag.h === 'a' || drag.h === 'b' ? Bb : 1 - T; var wF = hF * r.height * want / r.width;
                if (drag.h === 'a' || drag.h === 'c') L = Rr - wF; else Rr = L + wF;
                if (drag.h === 'a' || drag.h === 'b') T = Bb - hF; else Bb = T + hF; }
              void ar;
            }
            n = { x: L, y: T, w: Rr - L, h: Bb - T };
          }
          st.crop = n; paintLayer();
        });
        function up() { drag = null; }
        layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', up);
        /* tapping the picture itself while writing starts a new line there */
        cv.addEventListener('click', function (e) {
          if (tool !== 'write') return;
          var r = cv.getBoundingClientRect(), t = curText(false);
          if (t && !t.t) { t.x = (e.clientX - r.left) / r.width; t.y = (e.clientY - r.top) / r.height; paint(); focusText(); }
        });
        window.addEventListener('resize', paint);

        function close() {
          window.removeEventListener('resize', paint); window.removeEventListener('popstate', onPop);
          el.remove(); document.documentElement.style.overflow = '';
        }
        function onPop() { if (done || onPile) return; pushed = false; finish(false); }
        window.addEventListener('popstate', onPop);
        function finish(keep, stickers) {
          if (done) return; done = true;
          var out = null;
          if (keep) {
            var changed = st.rot || st.bri || st.con || st.warm || st.texts.some(function (t) { return t.t; }) ||
              st.crop.x > 0.001 || st.crop.y > 0.001 || st.crop.w < 0.999 || st.crop.h < 0.999;
            if (changed) {
              var full = render(img, st, 1600, false), q = 0.86;
              out = full.toDataURL('image/jpeg', q);
              while (out.length > 3.6e6 && q > 0.4) { q -= 0.12; out = full.toDataURL('image/jpeg', q); }
            } else out = src;
          }
          close();
          var result = keep ? { data: out, stickers: !!stickers } : null;
          if (onPile) {
            if (fromPile) { resolve(result); return; }                 /* the phone's back button: the pile already stepped back */
            var landed = false, go = function () { if (landed) return; landed = true; setTimeout(function () { resolve(result); }, 0); };
            window.addEventListener('popstate', go, { once: true });
            var popped = false; try { popped = !!window.PorchBack.pop('photoedit'); } catch (e) {}
            if (!popped) { window.removeEventListener('popstate', go); go(); }
            setTimeout(go, 700);
            return;
          }
          if (pushed) { pushed = false; try { history.back(); } catch (e) {} }
          resolve(result);
        }

        fontsP.then(paint, paint);
        curText(true); paintOpts(); paint();
      }, function () { resolve(null); });
    });
  }

  window.PorchPhotoEdit = { edit: edit };
})();
